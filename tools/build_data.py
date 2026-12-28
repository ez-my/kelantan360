"""Bina data 3D untuk setiap kawasan daripada OpenStreetMap, tapak bangunan Microsoft
dan ketinggian Terrain Tiles.

Guna: python3 tools/build_data.py <folder_sumber> <folder_output>
Folder sumber: osm/<kawasan>.json (Overpass, out geom), msb/<quadkey>.gz, dem/, stongdem/, pasudem/, kelantan.json
Unit: meter dari titik asal. x = timur, z = selatan. Koordinat disimpan dalam desimeter.
"""
import sys, json, gzip, math, os
import numpy as np
from PIL import Image
from shapely.geometry import Polygon, LineString, box, Point, shape
from shapely.ops import unary_union, polygonize, linemerge
from shapely.strtree import STRtree

SRC, OUT = sys.argv[1], sys.argv[2]
AREAS = {
    'kota':   (6.1305, 102.2378, 1250, '132230223'),
    'wat':    (6.1302, 102.1376, 750, '132230223'),
    'rantau': (6.0153, 101.9827, 750, '132230223'),
    'nilam':  (6.0273, 102.2411, 650, '132230223'),
    'irama':  (6.0778, 102.3952, 850, '132230223'),
    'stong':  (5.3390, 101.9620, 3400, '132232001'),
    'machim': (6.18608, 102.10881, 700, '132230223'),
    'guillemard': (5.76182, 102.14964, 1000, '132230223'),
    'geting': (6.21800, 102.12720, 850, '132230223'),
    'pasu':   (5.79395, 102.33717, 900, '132230223'),
    'wmai':   (6.17807, 102.18858, 700, '132230223'),
    'krai':   (5.53083, 102.19636, 850, '132232001'),
    'gmus':   (4.88390, 101.96928, 1000, '132232003'),
    'reng':   (5.71560, 101.74640, 1000, '132230222'),
    'bakar':  (5.72000, 102.26000, 900, '132230223'),
    'lojing': (4.67490, 101.48710, 1100, '132232002'),
    'brunei': (5.93460, 102.12986, 1000, '132230223'),
    'condong': (5.85888, 102.22815, 700, '132230223'),
    'suri':   (6.21630, 102.22290, 900, '132230223'),
    'bali':   (5.90000, 102.47850, 1200, '132230223'),
}
# Kawasan berbukit: folder DEM, zum, jejari, bilangan titik, aras sungai, had tanah pamah yang diratakan
HILLY = {
    'krai': ('kraidem', 14, 1300, 131, 23, 0),
    'gmus': ('gmusdem', 14, 1500, 201, 83, 20),
    'reng': ('rengdem', 14, 1500, 201, 82, 0),
    'bakar': ('bakardem', 14, 1400, 187, 62, 0),
    'lojing': ('lojingdem', 14, 1800, 201, 600, 0),
}
ROADW = dict(trunk=15, primary=14, secondary=11, tertiary=9, unclassified=6.5, residential=6, living_street=6,
             service=4.2, track=3, footway=2, path=1.5, pedestrian=5, trunk_link=7, primary_link=7,
             secondary_link=7, tertiary_link=6)
KIND = {('natural', 'water'): 'water', ('natural', 'beach'): 'sand', ('natural', 'sand'): 'sand',
        ('natural', 'wood'): 'wood', ('natural', 'scrub'): 'wood', ('landuse', 'forest'): 'wood',
        ('landuse', 'grass'): 'grass', ('leisure', 'park'): 'grass', ('leisure', 'pitch'): 'pitch',
        ('landuse', 'meadow'): 'grass', ('landuse', 'cemetery'): 'grass', ('natural', 'grassland'): 'grass',
        ('natural', 'bare_rock'): 'rock', ('amenity', 'parking'): 'paved', ('landuse', 'retail'): 'paved',
        ('landuse', 'commercial'): 'paved', ('amenity', 'marketplace'): 'paved', ('waterway', 'riverbank'): 'water'}


def projector(la0, lo0):
    kx = 111320 * math.cos(math.radians(la0))
    return lambda lo, la: ((lo - lo0) * kx, -(la - la0) * 110574)


def dm(pts):
    out = []
    for x, z in pts:
        out += [round(x * 10), round(z * 10)]
    return out


def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for p in getattr(g, 'geoms', []) for p in polys(p)]


def lines(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    return [l for p in getattr(g, 'geoms', []) for l in lines(p)]


def solid(p):
    """Belah poligon berlubang (pulau di tengah air) kepada kepingan tanpa lubang"""
    if not p.interiors: return [p]
    c = Polygon(p.interiors[0]).centroid.x; a, b, d, e = p.bounds
    return [r for w in (box(a - 1, b - 1, c, e + 1), box(c, b - 1, d + 1, e + 1)) for q in polys(p.intersection(w)) for r in solid(q)]


def ring(p):
    c = list(p.exterior.coords)[:-1]
    a = sum(c[i - 1][0] * c[i][1] - c[i][0] * c[i - 1][1] for i in range(len(c)))
    return c if a > 0 else c[::-1]


def build(name, la0, lo0, R, qk):
    P = projector(la0, lo0)
    clip = box(-R, -R, R, R)
    els = json.load(open(f'{SRC}/osm/{name}.json'))['elements']
    B, roads, areas, rivers, trees, seen, coast = [], [], [], [], [], set(), []

    def geo(g): return [P(q['lon'], q['lat']) for q in g if q]

    for e in els:
        t = e.get('tags', {})
        if (e['type'], e['id']) in seen: continue
        seen.add((e['type'], e['id']))
        if e['type'] == 'node':
            if t.get('natural', 'tree') == 'tree' and 'name' not in t: trees.append(P(e['lon'], e['lat'])); continue
        if e['type'] == 'relation':
            ls = [LineString(geo(m['geometry'])) for m in e.get('members', []) if m.get('geometry') and m.get('role') in ('outer', '') and len(m['geometry']) > 1]
            g = unary_union(list(polygonize(unary_union(ls)))) if ls else Polygon()
            hl = [LineString(geo(m['geometry'])) for m in e.get('members', []) if m.get('geometry') and m.get('role') == 'inner' and len(m['geometry']) > 1]
            if hl and t.get('natural') == 'water': g = g.difference(unary_union(list(polygonize(unary_union(hl)))))
        else:
            pts = geo(e.get('geometry', []))
            if len(pts) < 2: continue
            g = Polygon(pts).buffer(0) if len(pts) > 3 and pts[0] == pts[-1] else LineString(pts)
        if 'building' in t:
            for p in polys(g):
                if p.area < 6: continue
                try: lv = float(''.join(c for c in t.get('building:levels', '') if c in '0123456789.') or 0)
                except ValueError: lv = 0
                B.append((p.simplify(.3), lv, t.get('building'), 'o', e['id']))
        elif 'highway' in t and g.geom_type == 'LineString':
            w = ROADW.get(t['highway'])
            if w:
                for l in lines(g.intersection(clip)):
                    roads.append([w, 1 if t.get('bridge') else 0] + dm(l.simplify(.4).coords))
        elif 'waterway' in t and g.geom_type == 'LineString':
            w = dict(river=16, canal=8, stream=4, ditch=2.5).get(t['waterway'])
            if w and not (name == 'kota' and t['waterway'] == 'river'):
                for l in lines(g.intersection(clip)): rivers.append([w] + dm(l.simplify(.8).coords))
        elif t.get('natural') == 'coastline': coast.append(g)
        else:
            k = next((v for (a, b), v in KIND.items() if t.get(a) == b), None)
            if t.get('waterway') == 'river': k = 'water'
            if t.get('generator:method') == 'photovoltaic': k = 'solar'
            if k:
                for p in [r for q in polys(g.intersection(clip)) for r in solid(q)]:
                    if p.area > 40: areas.append([k] + dm(ring(p.simplify(.8))))
    # Pesisir digabungkan dahulu supaya laut dibina sekali sahaja; laut di sebelah kanan arah garisan
    for g in lines(linemerge(coast) if len(coast) > 1 else coast[0]) if coast else []:
        c = list(g.coords)
        if c[0] == c[-1] or g.distance(clip) > 0: continue
        (x0, z0), (x1, z1) = c[0], c[-1]
        d = math.hypot(x1 - x0, z1 - z0); nx, nz = -(z1 - z0) / d, (x1 - x0) / d
        ux, uz = (x1 - x0) / d, (z1 - z0) / d; F = 9000
        a, b = (x1 + ux * F, z1 + uz * F), (x0 - ux * F, z0 - uz * F)
        sea = Polygon([b] + c + [a, (a[0] + nx * F, a[1] + nz * F), (b[0] + nx * F, b[1] + nz * F)]).buffer(0)
        for p in polys(sea.intersection(box(-R * 5, -R * 5, R * 5, R * 5))): areas.append(['sea'] + dm(ring(p.simplify(1))))
    # Bangunan Microsoft yang belum ada dalam OSM
    tree = STRtree([b[0] for b in B]) if B else None
    dlat, dlon = R / 110574, R / (111320 * math.cos(math.radians(la0)))
    add = []
    with gzip.open(f'{SRC}/msb/{qk}.gz', 'rt') as f:
        for ln in f:
            i = ln.find('[[['); j = ln.find(',', i); k = ln.find(']', j)
            lo, la = float(ln[i + 3:j]), float(ln[j + 1:k])
            if abs(lo - lo0) > dlon or abs(la - la0) > dlat: continue
            p = Polygon([P(*c) for c in json.loads(ln)['geometry']['coordinates'][0]]).buffer(0)
            if p.geom_type != 'Polygon' or p.area < 14: continue
            if tree is not None and any(B[q][0].intersection(p).area > .12 * p.area for q in tree.query(p)): continue
            add.append((p.simplify(.4), 0, 'yes', 'm', 0))
    B += add
    out = []
    for p, lv, k, s, i in B:
        if not p.within(clip) or p.geom_type != 'Polygon': continue
        c = [(round(x, 1), round(z, 1)) for x, z in ring(p)]
        if len(c) < 3: continue
        out.append([i, round(lv * 10), 1 if k == 'roof' else 0] + dm(c))
    big = sorted(((round(b[0].area), round(b[0].centroid.x), round(b[0].centroid.y), b[3], b[4]) for b in B if b[0].centroid.distance(Point(0, 0)) < 230), reverse=True)[:9]
    print(name, 'osm', len(B) - len(add), 'ms', len(add), 'jalan', len(roads), 'dekat:', big)
    d = dict(origin=[la0, lo0], R=R, b=out, roads=roads, areas=areas, rivers=rivers, trees=[c for t in trees for c in dm([t])])
    if name == 'stong': d['dem'] = dem_grid('stongdem', 13, la0, lo0, 3600, 181)
    if name in HILLY:
        f, z, r2, n, base, flat = HILLY[name]; g = dem_grid(f, z, la0, lo0, r2, n, 1); wet = unary_union([Polygon([(a[i] / 10, a[i + 1] / 10) for i in range(1, len(a), 2)]).buffer(0) for a in areas if a[0] == 'water'] or [Point(9e9, 9e9)])
        for q in range(n * n):
            v = g['h'][q] - base; P0 = Point(-r2 + 2 * r2 * (q % n) / (n - 1), -r2 + 2 * r2 * (q // n) / (n - 1)); w = wet.distance(P0)
            if flat: v = float(np.interp(v, [14, 24, 40, 60, 100, 146], [14, 46, 74, 93, 119, 152])) if v > 14 else v  # DEM 30 m melicinkan tebing kapur, jadi curamkan semula
            if flat and v < flat: v = flat * .45 + (v - flat * .45) * (.25 + .75 * max(0, v / flat) ** 3)
            g['h'][q] = round(-2.5 if w == 0 else max(v, min(3, .4 + w * .12)), 1)
        d['dem'] = g
    if name == 'pasu': d['dem'] = dem_grid('pasudem', 14, la0, lo0, 1500, 151, 1)
    json.dump(d, open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))


def sampler(folder, z):
    cache = {}
    def h(la, lo):
        n = 2 ** z * 256
        X = (lo + 180) / 360 * n - .5; Y = (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n - .5
        def px(i, j):
            k = (i // 256, j // 256)
            if k not in cache:
                f = f'{SRC}/{folder}/{z}_{k[0]}_{k[1]}.png'
                a = np.asarray(Image.open(f).convert('RGB')).astype(float) if os.path.exists(f) else np.zeros((256, 256, 3)) + [128, 0, 0]
                cache[k] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
            return cache[k][j % 256, i % 256]
        i, j = int(X), int(Y); u, v = X - i, Y - j
        return (px(i, j) * (1 - u) + px(i + 1, j) * u) * (1 - v) + (px(i, j + 1) * (1 - u) + px(i + 1, j + 1) * u) * v
    return h


def dem_grid(folder, z, la0, lo0, R, n, dp=None):
    h = sampler(folder, z); kx = 111320 * math.cos(math.radians(la0))
    g = [round(h(la0 - (-R + 2 * R * j / (n - 1)) / 110574, lo0 + (-R + 2 * R * i / (n - 1)) / kx), dp) for j in range(n) for i in range(n)]
    print(folder, min(g), max(g))
    return dict(R=R, n=n, h=g)


def overview():
    g = max((r for r in json.load(open(f'{SRC}/kelantan.json')) if r['osm_id'] == 4443571), key=lambda r: 1)['geojson']
    st = shape(g); h = sampler('dem', 10)
    W, S, E, N = 101.28, 4.50, 102.72, 6.32; nx, ny = 200, 253
    H, M = [], []
    from shapely.prepared import prep
    p = prep(st)
    for j in range(ny):
        for i in range(nx):
            lo, la = W + (E - W) * i / (nx - 1), N - (N - S) * j / (ny - 1)
            H.append(max(0, round(h(la, lo)))); M.append('1' if p.contains(Point(lo, la)) else '0')
    b = [[round(x, 4), round(y, 4)] for x, y in st.simplify(.003).exterior.coords]
    json.dump(dict(bbox=[W, S, E, N], nx=nx, ny=ny, h=H, m=''.join(M), border=b), open(f'{OUT}/kelantan.json', 'w'), separators=(',', ':'))
    print('kelantan', max(H), len(b))


# Jajahan, admin_level 6 dalam OpenStreetMap. Lojing (jajahan kecil) dipotong keluar daripada Gua Musang.
DAERAH = dict(kb=6311590, tumpat=9404252, pmas=6900420, bachok=4443634, pputeh=4443639, machang=4443638, tmerah=6900418, jeli=4443636, krai=4443637, gmus=4443635, lojing=9404202)


def daerah():
    """Sumber: daerah/*.json, jawapan carian Nominatim dengan polygon_geojson=1. Setiap poligon dikecilkan sedikit supaya ada celah antara kepingan."""
    import glob
    from shapely.ops import polylabel
    g = {x['osm_id']: shape(x['geojson']) for f in glob.glob(f'{SRC}/daerah/*.json') for x in json.load(open(f)) if x['osm_type'] == 'relation' and 'olygon' in x['geojson']['type']}
    P = {k: g[i].buffer(0) for k, i in DAERAH.items()}; P['gmus'] = P['gmus'].difference(P['lojing']); out = {}
    for k, q in P.items():
        q = q.buffer(-.0032).simplify(.0012); q = max(q.geoms, key=lambda x: x.area) if q.geom_type == 'MultiPolygon' else q
        c = polylabel(q, .002); out[k] = dict(c=[round(c.x, 4), round(c.y, 4)], r=[round(v, 4) for xy in q.exterior.coords[:-1] for v in xy])
    json.dump(out, open(f'{OUT}/daerah.json', 'w'), separators=(',', ':'))
    print('daerah', {k: len(v['r']) // 2 for k, v in out.items()})


for k, v in AREAS.items():
    if len(sys.argv) < 4 or k in sys.argv[3:]: build(k, *v)
if len(sys.argv) < 4 or 'kelantan' in sys.argv[3:]: overview()
if len(sys.argv) < 4 or 'daerah' in sys.argv[3:]: daerah()
