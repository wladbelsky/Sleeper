#!/usr/bin/env python3
"""Bake the real world into js/data/*.js (stage 0): cities, the rail graph, countries, map outlines.

Run it in Docker (tools/build_world.ps1): needs numpy, scipy, pillow, pyshp, shapely. Sources are downloaded once into
data_src/ (git-ignored):
  - GeoNames cities15000 + countryInfo + admin1 + alternateNamesV2 (~190 MB) (CC BY 4.0)
  - Natural Earth 1:50m admin-0 countries, lakes, rivers (public domain)
  - Terrain tiles, terrarium encoding, zoom 4 (AWS open data; SRTM, ETOPO, GMTED and others)
  - Köppen-Geiger climate 1991–2020 (Beck et al. 2023, Scientific Data 10, 724), 0.1 degree (the archive is 131 MB)

The graph: cities >= 100k (suburbs merged into the big city they touch), a Gabriel graph over them per hemisphere,
each edge routed over land with A* on a 0.1 degree grid (slope and altitude cost), never from one landmass to another
(`Coast`: the true shores; on the grid a strait of 20 km is no water at all); the islands and continents it leaves apart
are joined by the cheapest crossings: a bridge / tunnel up to BRIDGE_KM of water, a train ferry beyond. Then the lines
that are missing (`complete`): where the way between two neighbours of one country is a great way round, or abroad.
Nothing joins the hemispheres (no Bering link)."""
import heapq, io, json, math, os, pickle, sys, unicodedata, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import shapefile
import shapely
from PIL import Image, ImageDraw
from scipy.spatial import ConvexHull, cKDTree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'data_src')
OUT = os.path.join(ROOT, 'js', 'data')
RES = 10  # grid cells per degree
W, H = 360 * RES, 180 * RES
R_EARTH = 6371.0

MIN_POP = 100_000
SPLIT_LON = -30.0  # west of it: the Americas
LAND_MAX_KM = 1400  # longest land edge kept
DETOUR_MAX = 1.8  # A* length / great circle: beyond it the edge is dropped (the graph goes round through cities)
# the exceptions: under the Channel there is a tunnel (countries of the two shores)
TUNNELS = [{'FR', 'GB'}]
BRIDGE_KM = 60  # water crossed: up to it a bridge or tunnel, beyond a train ferry
SHORT_WATER_KM = 25  # a Gabriel edge over this little water is kept as a bridge even inside one landmass
DETOUR_ADD = 250  # … or up to this many km longer (round a lake: Irkutsk – Ulan-Ude)
BORDER_HUG = 40  # km abroad between two stretches of one country: the line hugs the border, no border post
ABROAD = 3  # cost of a domestic line's step through another country
GAP_KM = 1.1  # half of the widest water that is no strait: a river's mouth, the Bosporus, the channels between city islands
LAND_SHARE = 0.5  # of a grid cell that has to be land for a line to run there
# the lines that are missing: two neighbours of one country with no way of less than AROUND × their distance (and FAR_ROUND
# km more) between them are given one of their own, if it is no longer than WORTH of that
AROUND, FAR_ROUND, WORTH = 2.2, 250, 0.7
HOME_KM = 2600  # the longest of them
FERRY_KM = 1000  # … over the sea: one country's own ferry, or (`STRANGERS` × round) one to another country
STRANGERS = 4
COUNTRY_OF = {}  # city id -> country index (set in build_graph)
SKIP_CODES = {'PPLX', 'PPLH', 'PPLQ', 'PPLW', 'PPLCH'}


def log(*a):
    print(*a, flush=True)


def fetch(url, name):
    path = os.path.join(SRC, name)
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        log('  fetch', url)
        req = urllib.request.Request(url, headers={'User-Agent': 'python-urllib'})
        with urllib.request.urlopen(req, timeout=120) as r:
            data = r.read()
        with open(path + '.part', 'wb') as f:
            f.write(data)
        os.replace(path + '.part', path)
    return path


def fetch_all():
    log('sources')
    g = 'https://download.geonames.org/export/dump/'
    for n in ['cities15000.zip', 'countryInfo.txt', 'admin1CodesASCII.txt', 'alternateNamesV2.zip']:
        fetch(g + n, 'geonames/' + n)
    ne = 'https://naciscdn.org/naturalearth/'
    for kind, n in [
        ('50m/cultural', 'ne_50m_admin_0_countries'),
        ('50m/physical', 'ne_50m_lakes'),
        ('10m/physical', 'ne_10m_rivers_lake_centerlines'),
    ]:
        fetch(f'{ne}{kind}/{n}.zip', f'ne/{n}.zip')
    tiles = [(x, y) for x in range(16) for y in range(16)]
    with ThreadPoolExecutor(8) as ex:
        list(
            ex.map(
                lambda t: fetch(
                    f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/4/{t[0]}/{t[1]}.png',
                    f'terrarium/4_{t[0]}_{t[1]}.png',
                ),
                tiles,
            )
        )
    fetch('https://ndownloader.figshare.com/files/61012822', 'climate/koppen_geiger_tif.zip')


# ---------- grids ----------
def to_px(lon, lat):
    return (lon + 180) * RES, (90 - lat) * RES


def cell_of(lat, lon):
    return min(H - 1, max(0, int((90 - lat) * RES))), min(W - 1, max(0, int((lon + 180) * RES)))


def cell_ll(r, c):
    return 90 - (r + 0.5) / RES, (c + 0.5) / RES - 180


def read_shp(name):
    z = zipfile.ZipFile(os.path.join(SRC, 'ne', name + '.zip'))
    base = [n for n in z.namelist() if n.endswith('.shp')][0][:-4]
    return shapefile.Reader(
        shp=io.BytesIO(z.read(base + '.shp')),
        dbf=io.BytesIO(z.read(base + '.dbf')),
        shx=io.BytesIO(z.read(base + '.shx')),
        encoding='utf-8',
    )


def rings(shape):
    pts, parts = shape.points, list(shape.parts) + [len(shape.points)]
    for i in range(len(parts) - 1):
        yield pts[parts[i] : parts[i + 1]]


def signed_area(ring):
    return sum(ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1] for i in range(len(ring) - 1)) / 2


# Natural Earth's short or damaged names, as one writes them
COUNTRY_FIX = {
    'N. Cyprus': 'Northern Cyprus',
    'The Netherlands': 'Netherlands',
    'Curacao': 'Curaçao',
    'Timor Leste': 'Timor-Leste',
    'Aland Islands': 'Åland Islands',
    'Sao Tome and Principe': 'São Tomé and Príncipe',
    'Saint Barthelemy': 'Saint Barthélemy',
    'Vatican': 'Vatican City',
    'Cabo Verde': 'Cape Verde',
}  # fmt: skip
RIVER_FIX = {
    'Syr Dar': 'Syr Darya',
    'Lule lv': 'Lule',
    'Stora Lule lv': 'Stora Lule',
    'Purificacin': 'Purificación',
    'R. des Outaouais': 'Ottawa',
    'Red of the South': 'Red River of the South',
    'Casiquiare canal': 'Casiquiare',
    'S. Fork Kuskokwim': 'South Fork Kuskokwim',
    'S. Fork Republican': 'South Fork Republican',
    'W. Branch Susquehanna': 'West Branch Susquehanna',
    'Clutha / Mata-Au': 'Clutha',
    'New': 'New River',
    'Back': 'Back River',
    'Green': 'Green River',
    'Lua Tributary': 'Lua',
    'Mlzes': 'Mélèzes',
    'Buh He': 'Buh',
    'Gongnaisi He': 'Gongnaisi',
    'Konqi He': 'Konqi',
    'Qin He': 'Qin',
    'Toxkan He': 'Toxkan',
    'Tuotuo He': 'Tuotuo',
    'Yurungkax He': 'Yurungkax',
}  # fmt: skip


def countries_grid():
    log('countries')
    sf = read_shp('ne_50m_admin_0_countries')
    fields = [f[0] for f in sf.fields[1:]]
    recs = []
    for sr in sf.iterShapeRecords():
        d = dict(zip(fields, sr.record))
        iso = d.get('ISO_A2_EH') or '-99'
        if iso == '-99':
            iso = d.get('ISO_A2') or '-99'
        if iso == '-99':
            iso = d['ADM0_A3']
        area = sum(abs(signed_area(r)) for r in rings(sr.shape))
        recs.append((area, iso, COUNTRY_FIX.get(d['NAME'], d['NAME']), d['CONTINENT'], sr.shape))
    recs.sort(key=lambda r: -r[0])  # big first: enclaves are drawn over the country round them
    img = Image.new('I', (W, H), 0)
    dr = ImageDraw.Draw(img)
    meta = []
    for i, (_, iso, name, cont, shp) in enumerate(recs):
        idx = i + 1
        for ring in rings(shp):
            if signed_area(ring) < 0:  # clockwise: an outer ring
                dr.polygon([to_px(x, y) for x, y in ring], fill=idx)
        for ring in rings(shp):
            if signed_area(ring) > 0:
                dr.polygon([to_px(x, y) for x, y in ring], fill=0)
        meta.append({'iso': iso, 'name': name, 'cont': cont, 'shape': shp})
    grid = np.array(img, dtype=np.int32)
    log('  ', len(meta), 'countries')
    return grid, meta


def elevation_grid():
    log('elevation')
    N = 16 * 256
    merc = np.zeros((N, N), dtype=np.float32)
    for x in range(16):
        for y in range(16):
            a = np.asarray(Image.open(os.path.join(SRC, 'terrarium', f'4_{x}_{y}.png')).convert('RGB'), dtype=np.float32)
            merc[y * 256 : (y + 1) * 256, x * 256 : (x + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    lat = 90 - (np.arange(H) + 0.5) / RES
    lat = np.clip(lat, -85.05, 85.05)
    phi = np.radians(lat)
    py = ((1 - np.log(np.tan(phi) + 1 / np.cos(phi)) / math.pi) / 2 * N).astype(int).clip(0, N - 1)
    lon = (np.arange(W) + 0.5) / RES - 180
    px = ((lon + 180) / 360 * N).astype(int).clip(0, N - 1)
    return merc[py][:, px]


# ---------- cities ----------
SCRIPTS = {
    'cyr': [(0x0400, 0x04FF)],
    'han': [(0x4E00, 0x9FFF), (0x3040, 0x30FF)],
    'hangul': [(0xAC00, 0xD7AF)],
    'greek': [(0x0370, 0x03FF)],
    'hebrew': [(0x0590, 0x05FF)],
    'arabic': [(0x0600, 0x06FF), (0x0750, 0x077F)],
    'thai': [(0x0E00, 0x0E7F)],
    'lao': [(0x0E80, 0x0EFF)],
    'khmer': [(0x1780, 0x17FF)],
    'myanmar': [(0x1000, 0x109F)],
    'georgian': [(0x10A0, 0x10FF)],
    'armenian': [(0x0530, 0x058F)],
    'ethiopic': [(0x1200, 0x137F)],
    'deva': [(0x0900, 0x097F)],
    'beng': [(0x0980, 0x09FF)],
    'guru': [(0x0A00, 0x0A7F)],
    'gujr': [(0x0A80, 0x0AFF)],
    'orya': [(0x0B00, 0x0B7F)],
    'taml': [(0x0B80, 0x0BFF)],
    'telu': [(0x0C00, 0x0C7F)],
    'knda': [(0x0C80, 0x0CFF)],
    'mlym': [(0x0D00, 0x0D7F)],
    'sinh': [(0x0D80, 0x0DFF)],
}
COUNTRY_SCRIPT = {
    **{c: 'cyr' for c in 'RU BY UA KZ KG BG RS MK MN TJ'.split()},
    **{c: 'han' for c in 'CN TW HK MO JP'.split()},
    **{c: 'hangul' for c in 'KR KP'.split()},
    **{c: 'arabic' for c in 'SA AE EG IQ SY JO LB YE OM KW QA BH LY DZ MA TN SD IR AF PK'.split()},
    'GR': 'greek', 'CY': 'greek', 'IL': 'hebrew', 'TH': 'thai', 'LA': 'lao', 'KH': 'khmer', 'MM': 'myanmar',
    'GE': 'georgian', 'AM': 'armenian', 'ET': 'ethiopic', 'ER': 'ethiopic', 'BD': 'beng', 'LK': 'sinh',
    'NP': 'deva', 'IN': 'deva',
}
INDIA_STATE_SCRIPT = {  # GeoNames admin1 codes of India
    '25': 'taml', '13': 'mlym', '19': 'knda', '02': 'telu', '40': 'telu', '28': 'beng', '09': 'gujr',
    '23': 'guru', '21': 'orya', '26': 'beng',
}


def in_script(s, sc):
    rngs = SCRIPTS[sc]
    letters = [ch for ch in s if ch.isalpha()]
    return letters and all(any(a <= ord(ch) <= b for a, b in rngs) for ch in letters)


# Cyrillic names come in several languages (Russian, Ukrainian, Belarusian, Kazakh, Tajik, Serbian…): letters only
# another language has rule a candidate out, then the one closest to the English name wins
CYR_NOT = {
    'RU': set('іїєґўқғңөұүһәҷӣӯјљњћђџ'),
    'BY': set('їєґқғңөұүһәҷӣӯјљњћђџ'),
    'UA': set('ыэўёъқғңөұүһәҷӣӯјљњћђџ'),
    'KZ': set('іїєґўҷӣӯјљњћђџ'),
    'KG': set('іїєґўқғұһәҷӣӯјљњћђџ'),
    'TJ': set('іїєґўқңөұүһәјљњћђџ'),
    'BG': set('ыэёіїєґўқғңөұүһәҷӣӯјљњћђџ'),
    'RS': set('ыэёйщъьюяіїєґўқғңөұүһәҷӣӯ'),
    'MK': set('ыэёйщъьюяіїєґўқғңөұүһәҷӣӯ'),
    'MN': set('іїєґўқғңұһәҷӣӯјљњћђџ'),
}
TRANSLIT = dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюяіїєґўқғңөұүһәҷӣӯ',
    'a b v g d e e zh z i y k l m n o p r s t u f kh ts ch sh shch - y - e yu ya i yi ye g u q g n o u u h a j i u'.split()))


def translit(s):
    return ''.join(TRANSLIT.get(ch, ch) for ch in s.lower()).replace('-', '')


def edit(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def native_name(alt, cc, adm1, ascii_name):
    sc = COUNTRY_SCRIPT.get(cc)
    if cc == 'IN':
        sc = INDIA_STATE_SCRIPT.get(adm1, 'deva')
    if not sc:
        return ''
    cands = []
    for a in alt.split(','):
        a = a.strip()
        if a and in_script(a, sc) and not any(0x0300 <= ord(ch) <= 0x036F or ch in '()' for ch in a):
            cands.append(a)
    if not cands:
        return ''
    if sc == 'cyr':
        bad = CYR_NOT.get(cc, set())
        ok = [a for a in cands if not (set(a.lower()) & bad)] or cands
        target = ascii_name.lower()
        return min(ok, key=lambda a: (edit(translit(a), target) / max(1, len(target)), ok.index(a)))
    if sc == 'han':
        # simplified Chinese for mainland China, the traditional forms (Japanese kanji) elsewhere: Tokyo is 東京, not 东京
        simp = lambda a: any(ch in SIMPLIFIED for ch in a)
        kana = lambda a: any(0x3040 <= ord(ch) <= 0x30FF for ch in a)
        if cc == 'CN':
            return next((a for a in cands if simp(a)), cands[0])
        ok = [a for a in cands if not simp(a)] or cands
        if cc == 'JP':
            ok.sort(key=lambda a: (kana(a), len(a)))  # the kanji name first, the kana reading only if nothing else
        return ok[0]
    return cands[0]


# common characters that exist only in simplified Chinese (enough to tell the forms of a city name apart)
SIMPLIFIED = set(
    '东门马广长阳岛冈汉宁庆鲁苏兴云厦齐乌济贵张邓连铁关辽龙沈滨锦营抚顺辆车县乡镇华湾陆杨扬泽阴顶峡丰义乐儿亚'
    '伟传伤争严间问闻阀阁阔开闭闸韩须顾颜风飞饭馆驻骑鱼鸟鸡鹤齿宾实'
)


# what is spoken where, if not the first of GeoNames' languages of the country
INDIA_STATE_LANG = {
    '25': 'ta', '13': 'ml', '19': 'kn', '02': 'te', '40': 'te', '28': 'bn', '09': 'gu', '23': 'pa', '21': 'or',
    '26': 'bn', '16': 'mr', '03': 'as',
}
BELGIUM_FRENCH = {'WAL'}
# names that themselves end in the word for city (Japan: the four; China: two old towns)
KEEP_SHI = {'四日市', '廿日市', '八日市', '野々市', '沙市', '津市'}
# 'the city of', 'the district of', 'the municipality of' round a name
WORDS_BEFORE = (
    'Kota ', 'Kabupaten ', 'Lungsod ng ', 'Thành phố ', 'Thành Phố ', 'Ciudad de ', 'Cidade de ', 'Cidade da ',
    'Bandar ', 'Mkoa wa ', 'ولاية ', 'مدينة ', 'مدینه ', 'محافظة ', 'قرية ', 'شعبية ', 'شهرستان ', 'استان ', 'شهر ',
    'เทศบาลนคร', 'เทศบาลเมือง', 'อำเภอ', 'จังหวัด', 'ក្រុង',
)  # fmt: skip
WORDS_AFTER = (
    ' उपमहानगरपालिका', ' महानगरपालिका', ' नगरपालिका', ' ജില്ല', ' উপজেলা', ' জেলা', ' шаары', 'မြို့',
    '특별자치시', '직할시', '직할', '광역시', '특별시', '시', '읍',
)  # fmt: skip
# where the tagged names are wrong themselves (a district's, a Kurdish one, letters out of order)
NAME_FIX = {
    ('Phnom Penh', 'KH'): 'ភ្នំពេញ', ('Kunshan', 'CN'): '昆山', ('Sanandaj', 'IR'): 'سنندج',
    ('Colombo', 'LK'): 'කොළඹ', ('Mohammedia', 'MA'): 'المحمدية', ('Al Khums', 'LY'): 'الخمس',
    ('Al Ajaylat', 'LY'): 'العجيلات', ('Kaohsiung', 'TW'): '高雄',
}  # fmt: skip


def fold(s):
    s = unicodedata.normalize('NFD', s.replace('ı', 'i').replace('ł', 'l').replace('đ', 'd').replace('Đ', 'D'))
    return ''.join(ch for ch in s.lower() if ch.isalnum() or ch == ' ')


def bare(n):
    """a name without its vowel marks (Arabic script) and the words for 'city of' round it"""
    n = ''.join(ch for ch in n if not (0x064B <= ord(ch) <= 0x0652 or ord(ch) in (0x0670, 0x200E, 0x200F)))
    n = n.replace('\u0671', '\u0627').strip()
    for w in WORDS_BEFORE:
        if n.startswith(w) and len(n) - len(w) >= 2:
            n = n[len(w) :]
    for w in WORDS_AFTER:
        if n.endswith(w) and len(n) - len(w) >= 2:
            return n[: -len(w)]
    return n


def tagged_names(ids):
    """{city id: {language: [(rank, name), …]}} for the ids: the preferred name first; none that is historic, slang
    or a short form"""
    out = {}
    z = zipfile.ZipFile(os.path.join(SRC, 'geonames', 'alternateNamesV2.zip'))
    with z.open('alternateNamesV2.txt') as raw:
        for n, line in enumerate(raw):
            f = line.decode('utf-8').rstrip('\r\n').split('\t')
            gid = int(f[1])
            if gid not in ids or not (2 <= len(f[2].split('-')[0]) <= 3):
                continue
            f += [''] * (8 - len(f))
            if f[6] == '1' or f[7] == '1':
                continue
            rank = (f[4] != '1', f[5] == '1', '-' in f[2], n)
            out.setdefault(gid, {}).setdefault(f[2].split('-')[0], []).append((rank, f[3].strip()))
    for langs in out.values():
        for lang in langs:
            langs[lang].sort()
    return out


def country_langs():
    out = {}
    for line in open(os.path.join(SRC, 'geonames', 'countryInfo.txt'), encoding='utf-8'):
        if line.startswith('#'):
            continue
        f = line.rstrip('\r\n').split('\t')
        out[f[0]] = [l.split('-')[0] for l in f[15].split(',') if l]
    return out


def local_name(c, langs, spoken):
    """the name in the language of the place, from the tagged names; '' where it is written as the name we have;
    None if there is none"""
    cc = c['cc']
    if (c['name'], cc) in NAME_FIX:
        return NAME_FIX[c['name'], cc]
    sc = COUNTRY_SCRIPT.get(cc)
    lang = (spoken.get(cc) or [''])[0]
    if cc == 'IN':
        lang = INDIA_STATE_LANG.get(c['adm1'], 'hi')
        sc = {'mr': 'deva', 'as': 'beng'}.get(lang, INDIA_STATE_SCRIPT.get(c['adm1'], 'deva'))
    elif cc == 'BE':
        lang = 'fr' if c['adm1'] in BELGIUM_FRENCH else 'nl'
    elif cc == 'CH':
        lang = 'fr' if c['adm1'] in ('GE', 'VD', 'NE', 'JU') else 'de'
    elif cc == 'ZA':
        lang = 'en'
    found = [(r, n) for r, n in langs.get(lang, []) if n and not any(ch in '(),،/;' for ch in n)]
    if not sc:
        return latin_name(c, [e for e in found if all(ord(ch) < 0x250 or 0x1E00 <= ord(ch) < 0x1F00 or ch in '’‘' for ch in e[1])])
    names = [bare(n) for _, n in found]
    names = [n for n in names if in_script(n, sc)]
    if not names:
        return None
    if sc == 'han':
        simp = lambda a: any(ch in SIMPLIFIED for ch in a)
        kana = lambda a: any(0x3040 <= ord(ch) <= 0x30FF for ch in a)
        if cc == 'CN':
            names.sort(key=lambda a: not simp(a))
        else:
            names.sort(key=lambda a: (kana(a) if cc == 'JP' else 0, simp(a)))
        n = names[0]
        if n not in KEEP_SHI or (cc == 'JP' and n == '津市'):
            if len(n) > (1 if cc == 'JP' else 2) and n[-1] in '市鎮' or n == '東京都':
                n = n[:-1]
        return n
    # (the article dropped in one of them: بصرة beside البصرة)
    return 'ال' + names[0] if sc == 'arabic' and 'ال' + names[0] in names else names[0]


def latin_name(c, found):
    """in Latin letters too: Munich is München — but only another name, not a longer, a shorter or a plainer one"""
    name = c['name']
    if not found or any(n.lower() == name.lower() for _, n in found):
        return ''
    (rank, first), a = found[0], fold(name)
    for n in (first, bare(first)):
        b = fold(n)
        if a.replace(' ', '') == b.replace(' ', ''):
            marks = lambda s: sum(ord(ch) > 127 for ch in s)
            return n if marks(n) > marks(name) else ''
        if set(a.split()) <= set(b.split()) or set(b.split()) <= set(a.split()):
            return ''
    # (not the preferred one, and nothing like the name we have: a district's, an old one)
    if rank[0] and edit(a, fold(first)) > 0.6 * len(a):
        return ''
    return first


def load_cities():
    log('cities')
    z = zipfile.ZipFile(os.path.join(SRC, 'geonames', 'cities15000.zip'))
    rows = []
    for line in z.read('cities15000.txt').decode('utf-8').splitlines():
        f = line.split('\t')
        pop = int(f[14] or 0)
        if pop < MIN_POP or f[7] in SKIP_CODES:
            continue
        rows.append(
            {
                'gid': int(f[0]),
                'name': f[1],
                'ascii': f[2],
                'lat': float(f[4]),
                'lon': float(f[5]),
                'cc': f[8],
                'adm1': f[10],
                'pop': pop,
                'cap': f[7] == 'PPLC',
                # (what it is the capital of: 0 the country, 1 a state or a province, 2 less)
                'rank': {'PPLC': 0, 'PPLA': 1}.get(f[7], 2),
                'nat': native_name(f[3], f[8], f[10], f[2]),
                'tz': f[17],
            }
        )
    rows.sort(key=lambda c: -c['pop'])
    kept, vec, rad, own = [], [], [], []
    for c in rows:
        v = unit(c['lat'], c['lon'])
        if kept:
            # a suburb: inside the merge radius of any bigger city already kept (not only the nearest one: Kawaguchi is
            # nearer Saitama, but inside Tokyo's)
            d = 2 * R_EARTH * np.arcsin(np.minimum(1.0, np.linalg.norm(np.array(vec) - v, axis=1) / 2))
            # (… of its own country: Brazzaville is no suburb of Kinshasa, nor El Paso of Ciudad Juárez)
            near = np.nonzero((d < np.array(rad)) & (np.array(own) == c['cc']))[0]
            if len(near):
                kept[int(near[np.argmin(d[near])])].setdefault('took', []).append(c)
                continue
        kept.append(c)
        own.append(c['cc'])
        vec.append(v)
        rad.append(8 + 6 * math.log10(max(1.0, c['pop'] / 1e6)) + (6 if c['pop'] > 5e6 else 0))
    log('  ', len(rows), '>= 100k,', len(kept), 'after merging suburbs')
    # a suburb with more people than the city it belongs to (Zapopan by Guadalajara): the place is the city's
    for i, c in enumerate(kept):
        better = [q for q in c.pop('took', []) if q['cc'] == c['cc'] and q['rank'] < c['rank'] and q['pop'] > 0.3 * c['pop']]
        if better:
            q = min(better, key=lambda q: (q['rank'], -q['pop']))
            log('  ', c['name'], '→', q['name'], q['cc'])
            for k in ('gid', 'name', 'ascii', 'cap', 'nat', 'adm1', 'tz'):
                c[k] = q[k]
    # their names as they are written there: the tagged ones; an untagged guess (above) only where there is none
    tagged, spoken = tagged_names({c['gid'] for c in kept}), country_langs()
    changed = 0
    for c in kept:
        n = local_name(c, tagged.get(c['gid'], {}), spoken)
        if n is not None and n != c['nat']:
            changed += 1
            c['nat'] = n
    log('  ', changed, 'native names from the tagged data')
    return kept


def unit(lat, lon):
    la, lo = math.radians(lat), math.radians(lon)
    return np.array([math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)])


def chord_km(a, b):
    return 2 * R_EARTH * math.asin(min(1.0, np.linalg.norm(a - b) / 2))


def tree_query(vec, v):
    # (few thousand points: a linear nearest is fine here)
    arr = np.array(vec)
    i = int(np.argmin(((arr - v) ** 2).sum(1)))
    return i


def gc_km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R_EARTH * math.asin(min(1.0, math.sqrt(h)))


def gc_points(a, b, step_km=5):
    va, vb = unit(*a), unit(*b)
    ang = math.acos(max(-1.0, min(1.0, float(va @ vb))))
    n = max(2, int(ang * R_EARTH / step_km))
    out = []
    for i in range(n + 1):
        t = i / n
        if ang < 1e-9:
            v = va
        else:
            v = (math.sin((1 - t) * ang) * va + math.sin(t * ang) * vb) / math.sin(ang)
        out.append((math.degrees(math.asin(max(-1, min(1, v[2])))), math.degrees(math.atan2(v[1], v[0]))))
    return out


# ---------- the true shores ----------
class Coast:
    """The landmasses and the lakes as they are drawn on the map (1:50m), not as the grid has them"""

    T = 5  # degrees a tile

    def __init__(self, meta):
        log('shores')
        polys = []
        for m in meta:
            outer = [shapely.Polygon(r) for r in rings(m['shape']) if signed_area(r) < 0]
            polys += [p if p.is_valid else shapely.make_valid(p) for p in outer]
        land = shapely.union_all([p.buffer(GAP_KM / 111.2) for p in polys])
        self.mass = sorted(shapely.get_parts(land), key=lambda p: -p.area)
        lakes = [shapely.Polygon(r) for s in read_shp('ne_50m_lakes').shapes() for r in rings(s) if signed_area(r) < 0]
        self.lakes = shapely.STRtree(lakes)
        self.lake = lakes
        self.tiles = {}
        self.parts = shapely.STRtree(self.mass)
        log('  ', len(self.mass), 'landmasses,', len(lakes), 'lakes')

    def tile(self, i, j):
        """the land in a tile, less its lakes"""
        t = self.tiles.get((i, j))
        if t is None:
            T = self.T
            box = shapely.box(i * T, j * T, (i + 1) * T, (j + 1) * T)
            got = [shapely.clip_by_rect(self.mass[k], *box.bounds) for k in self.parts.query(box)]
            wet = [self.lake[k] for k in self.lakes.query(box)]
            t = shapely.union_all(got)
            if wet:
                t = shapely.difference(t, shapely.union_all([p if p.is_valid else shapely.make_valid(p) for p in wet]))
            shapely.prepare(t)
            self.tiles[i, j] = t
        return t

    def dry(self, la, lo):
        """is there land at the points → [bool]"""
        la, lo = np.asarray(la, float), (np.asarray(lo, float) + 180) % 360 - 180
        out = np.zeros(len(la), bool)
        key = np.floor(lo / self.T).astype(int) * 1000 + np.floor(la / self.T).astype(int)
        for k in np.unique(key):
            at = key == k
            j = (k + 500) % 1000 - 500
            out[at] = shapely.contains_xy(self.tile((k - j) // 1000, j), lo[at], la[at])
        return out

    def mass_of(self, lat, lon):
        """the landmass a place is on, or the nearest"""
        return int(self.parts.query_nearest(shapely.Point(lon, lat))[0])

    def labels(self):
        """by cell of the grid: 1 + the landmass most of its land belongs to; 0 where there is too little of it"""
        q = 6  # (six by six looks a cell)
        out = np.zeros((H, W), np.int32)
        best = np.zeros((H, W), np.int16)
        for k, p in enumerate(self.mass):
            x0, y0, x1, y1 = p.bounds
            c0, c1 = max(0, int((x0 + 180) * RES) - 1), min(W - 1, int((x1 + 180) * RES) + 1)
            r0, r1 = max(0, int((90 - y1) * RES) - 1), min(H - 1, int((90 - y0) * RES) + 1)
            w, h = c1 - c0 + 1, r1 - r0 + 1
            if w * h * q * q > 4e6:
                # (a continent: in bands)
                step = max(1, int(4e6 / (w * q * q)))
            else:
                step = h
            for a in range(r0, r1 + 1, step):
                b = min(r1 + 1, a + step)
                img = Image.new('L', (w * q, (b - a) * q), 0)
                dr = ImageDraw.Draw(img)
                part = shapely.clip_by_rect(p, c0 / RES - 180, 90 - b / RES, (c1 + 1) / RES - 180, 90 - a / RES)
                for g in shapely.get_parts(part):
                    if g.geom_type != 'Polygon' or g.is_empty:
                        continue
                    xy = lambda ring: [(((x + 180) * RES - c0) * q - 0.5, ((90 - y) * RES - a) * q - 0.5) for x, y in ring]
                    dr.polygon(xy(g.exterior.coords), fill=1)
                    for hole in g.interiors:
                        dr.polygon(xy(hole.coords), fill=0)
                # (and its lakes: water, but for what lies in a corner of a cell)
                for k2 in self.lakes.query(part):
                    dr.polygon(xy(self.lake[k2].exterior.coords), fill=0)
                n = np.asarray(img, np.int16).reshape(b - a, q, w, q).sum((1, 3))
                sub, was = out[a:b, c0 : c1 + 1], best[a:b, c0 : c1 + 1]
                more = n > was
                sub[more] = k + 1
                was[more] = n[more]
        out[best < LAND_SHARE * q * q] = 0
        return out


# ---------- routing ----------
class Grid:
    def __init__(self, country, elev, coast):
        self.country = country
        self.coast = coast
        self.mass = coast.labels()
        self.land = self.mass > 0
        self.elev = np.where(self.land, np.maximum(elev, 0), 0).astype(np.float32)
        # the land at the water's edge: a line runs along it on the level, whatever stands behind (Baikal, the Riviera)
        sea = np.pad(~self.land, 1, mode='edge')
        self.shore = self.land & np.any([np.roll(sea, s, (0, 1))[1:-1, 1:-1] for s in ((1, 0), (-1, 0), (0, 1), (0, -1))], axis=0)
        self.cosl = np.cos(np.radians(90 - (np.arange(H) + 0.5) / RES))

    def snap(self, lat, lon):
        """the cell a city's lines begin in: its own, or the nearest of its landmass; a small island has at least that one"""
        r, c = cell_of(lat, lon)
        own = self.coast.mass_of(lat, lon) + 1
        if self.mass[r, c] == own:
            return r, c
        best = None
        for d in range(1, 4):
            for dr in range(-d, d + 1):
                for dc in range(-d, d + 1):
                    rr, cc = r + dr, c + dc
                    if 0 <= rr < H and 0 <= cc < W and self.mass[rr, cc] == own:
                        k = dr * dr + dc * dc
                        if best is None or k < best[0]:
                            best = (k, rr, cc)
            if best:
                return best[1], best[2]
        self.mass[r, c] = own
        self.land[r, c] = True
        return r, c

    def water_km(self, a, b):
        """total water and longest water run along the great circle a→b (km)"""
        pts = gc_points(a, b, 0.5)
        step = gc_km(a, b) / max(1, len(pts) - 1)
        tot = run = best = 0.0
        for dry in self.coast.dry([p[0] for p in pts], [p[1] for p in pts])[1:-1]:
            run = 0 if dry else run + step
            tot += 0 if dry else step
            best = max(best, run)
        return tot, best

    def astar(self, s, t, pad, home=-1):
        (r0, c0), (r1, c1) = s, t
        if abs(c1 - c0) > W / 2:
            return None
        rmin, rmax = max(0, min(r0, r1) - pad), min(H - 1, max(r0, r1) + pad)
        cmin, cmax = max(0, min(c0, c1) - pad), min(W - 1, max(c0, c1) + pad)
        mass, elev, cosl, country, shore = self.mass, self.elev, self.cosl, self.country, self.shore
        own = mass[r0, c0]
        if mass[r1, c1] != own:
            return None
        ky = 111.2 / RES

        def hfun(r, c):
            dx = (c - c1) * ky * cosl[(r + r1) // 2]
            dy = (r - r1) * ky
            return math.sqrt(dx * dx + dy * dy)

        g = {s: 0.0}
        prev = {s: None}
        pq = [(hfun(*s), 0.0, s)]
        nb = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
        while pq:
            f, gc, u = heapq.heappop(pq)
            if u == t:
                break
            if gc > g.get(u, 1e18):
                continue
            r, c = u
            hu = elev[r, c]
            for dr, dc in nb:
                rr, cc = r + dr, c + dc
                if rr < rmin or rr > rmax or cc < cmin or cc > cmax or mass[rr, cc] != own:
                    continue
                dx, dy = dc * ky * cosl[r], dr * ky
                d = math.sqrt(dx * dx + dy * dy)
                hv = elev[rr, cc]
                slope = abs(hv - hu) / (d * 1000)
                if shore[r, c] and shore[rr, cc]:
                    slope *= 0.25
                    hv = min(hv, 1200)
                w = d * (1 + 60 * slope + max(0.0, hv - 1200) / 1500)
                if home >= 0 and country[rr, cc] != home + 1:
                    w *= ABROAD  # a domestic line keeps to its own country where it can
                ng = gc + w
                v = (rr, cc)
                if ng < g.get(v, 1e18):
                    g[v] = ng
                    prev[v] = u
                    heapq.heappush(pq, (ng + hfun(rr, cc), ng, v))
        if t not in prev:
            return None
        path = []
        u = t
        while u is not None:
            path.append(u)
            u = prev[u]
        return path[::-1]


def path_km(pts):
    return sum(gc_km(pts[i], pts[i + 1]) for i in range(len(pts) - 1))


def line_of(path, pa, pb):
    """a way over the grid as points from city to city, and a cell for each of them (two in one cell have a line, too)"""
    if len(path) < 2:
        path = [path[0], path[0]]
    pts = [cell_ll(r, c) for r, c in path]
    pts[0], pts[-1] = pa, pb
    return pts, path


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0]), np.array(pts[-1])
    ab = b - a
    n = np.linalg.norm(ab)
    best, idx = -1, 0
    for i in range(1, len(pts) - 1):
        p = np.array(pts[i])
        d = np.linalg.norm(p - a) if n == 0 else abs(ab[0] * (a[1] - p[1]) - ab[1] * (a[0] - p[0])) / n
        if d > best:
            best, idx = d, i
    if best <= eps:
        return [pts[0], pts[-1]]
    return rdp(pts[: idx + 1], eps)[:-1] + rdp(pts[idx:], eps)


def borders_along(grid, cells, pts, ends=None):
    """[km, from country, to country] wherever the path changes country; flickers along a border are dropped"""
    ids = [int(grid.country[r, c]) for r, c in cells]
    km = [0.0]
    for i in range(1, len(pts)):
        km.append(km[-1] + gc_km(pts[i - 1], pts[i]))
    runs = []
    for i, k in enumerate(ids):
        if k == 0:
            continue
        if runs and runs[-1][0] == k:
            runs[-1][2] = km[i]
        else:
            runs.append([k, km[i], km[i]])
    # a run shorter than BORDER_HUG km between two runs of one country is a border hugged, not crossed
    changed = True
    while changed:
        changed = False
        for i in range(1, len(runs) - 1):
            if runs[i][2] - runs[i][1] < BORDER_HUG and runs[i - 1][0] == runs[i + 1][0]:
                runs[i - 1][2] = runs[i + 1][2]
                del runs[i : i + 2]
                changed = True
                break
    # nor is a short stub at either end in another country than the city's own: its cell fell across the border (a
    # city on a border river: Blagoveshchensk on the Amur); a city right by the border keeps its border (Manzhouli)
    if ends:
        ca, cb = ends[0] + 1, ends[1] + 1
        if len(runs) > 1 and runs[0][0] != ca and runs[0][2] - runs[0][1] < BORDER_HUG:
            runs.pop(0)
        if len(runs) > 1 and runs[-1][0] != cb and runs[-1][2] - runs[-1][1] < BORDER_HUG:
            runs.pop()
    clean = runs
    return [[round((clean[i - 1][2] + clean[i][1]) / 2, 1), clean[i - 1][0] - 1, clean[i][0] - 1] for i in range(1, len(clean))]


def gabriel_2d(pts, every=False):
    """Gabriel edges of a few points on a local plane (lon scaled by the cosine of the mean latitude); `every`: all those
    of the Delaunay triangles"""
    n = len(pts)
    if n < 4:
        return [(i, j) for i in range(n) for j in range(i + 1, n)]
    from scipy.spatial import Delaunay

    k = math.cos(math.radians(sum(p[0] for p in pts) / n))
    P = np.array([(p[1] * k, p[0]) for p in pts])
    try:
        tri = Delaunay(P)
    except Exception:
        return [(i, i + 1) for i in range(n - 1)]
    nbr = {i: set() for i in range(n)}
    for sx in tri.simplices:
        for a in sx:
            for b in sx:
                if a != b:
                    nbr[a].add(b)
    out = []
    for a in range(n):
        for b in nbr[a]:
            if a < b:
                m, r2 = (P[a] + P[b]) / 2, ((P[a] - P[b]) ** 2).sum() / 4
                if every or all(((P[c] - m) ** 2).sum() >= r2 for c in (nbr[a] | nbr[b]) - {a, b}):
                    out.append((a, b))
    return out


def build_graph(cities, grid, meta):
    log('graph')
    # (the largest of an ISO code's records: Australia has three, two of them specks in the ocean)
    iso_index = {}
    for k, m in enumerate(meta):
        iso_index.setdefault(m['iso'], k)
    for i, c in enumerate(cities):
        c['id'] = i
        c['hemi'] = 'W' if c['lon'] < SPLIT_LON else 'E'
        c['cell'] = grid.snap(c['lat'], c['lon'])
        r, cc = c['cell'] if c['cell'] else cell_of(c['lat'], c['lon'])
        # the country GeoNames gives; the grid only where it has no match (a city on a border river falls either side
        # of a 0.1 degree cell: Blagoveshchensk on the Amur)
        c['country'] = iso_index.get(c['cc'], int(grid.country[r, cc]) - 1)
        COUNTRY_OF[i] = c['country']
    edges = []
    for hemi in 'EW':
        ids = [c['id'] for c in cities if c['hemi'] == hemi and c['cell']]
        V = np.array([unit(cities[i]['lat'], cities[i]['lon']) for i in ids])
        hull = ConvexHull(V)
        nbr = {k: set() for k in range(len(ids))}
        for s in hull.simplices:
            for a in range(3):
                for b in range(3):
                    if a != b:
                        nbr[s[a]].add(s[b])
        cand = set()
        for a in nbr:
            for b in nbr[a]:
                if a < b:
                    m, r = (V[a] + V[b]) / 2, np.linalg.norm(V[a] - V[b]) / 2
                    if all(np.linalg.norm(V[c] - m) >= r for c in (nbr[a] | nbr[b]) - {a, b}):
                        cand.add((a, b))
        n_glob = len(cand)
        pairs_all = sorted(cand)
        # the same within each country: a border in the way of the nearest neighbours (Chinese cities between Chita
        # and Blagoveshchensk) must not leave a country without its own line
        home_of = {}
        bycountry = {}
        for k, i in enumerate(ids):
            bycountry.setdefault(cities[i]['country'], []).append(k)
        for ci, ks in bycountry.items():
            if len(ks) < 2:
                continue
            pairs = gabriel_2d([(cities[ids[k]]['lat'], cities[ids[k]]['lon']) for k in ks])
            for x, y in pairs:
                a, b = sorted((ks[x], ks[y]))
                if (a, b) not in cand:
                    cand.add((a, b))
                    home_of[(a, b)] = ci
        log(f'  {hemi}: {len(ids)} cities, {n_glob} Gabriel edges + {len(cand) - n_glob} domestic')
        cache = os.path.join(SRC, f'cache_{hemi}.pkl')
        key = (6, GAP_KM, LAND_SHARE, len(ids), LAND_MAX_KM, DETOUR_MAX, DETOUR_ADD, ABROAD, SHORT_WATER_KM, MIN_POP, len(cand))
        land_edges, short_water = [], []
        if os.path.exists(cache):
            with open(cache, 'rb') as f:
                ck, land_edges, short_water = pickle.load(f)
            if ck == key:
                log('  (land routes from the cache)')
                cand = []
        if cand:
            land_edges, short_water = [], []
        done = 0
        for a, b in sorted(cand):
            A, B = cities[ids[a]], cities[ids[b]]
            pa, pb = (A['lat'], A['lon']), (B['lat'], B['lon'])
            d = gc_km(pa, pb)
            if d > LAND_MAX_KM:
                continue
            span = max(abs(A['cell'][0] - B['cell'][0]), abs(A['cell'][1] - B['cell'][1]))
            home = home_of.get((a, b), A['country'] if A['country'] == B['country'] else -1)
            path = grid.astar(A['cell'], B['cell'], max(8, int(span * 0.3)), home)
            done += 1
            if done % 500 == 0:
                log('   ', done)
            if path:
                pts, path = line_of(path, pa, pb)
                km = path_km(pts)
                if km <= max(DETOUR_MAX * d + 15, d + DETOUR_ADD):
                    land_edges.append((A['id'], B['id'], km, path, pts))
                    continue
            wt, wrun = grid.water_km(pa, pb)
            if 0.5 <= wt <= SHORT_WATER_KM and d < 300:
                short_water.append((A['id'], B['id'], d, wt))
        if cand:
            with open(cache, 'wb') as f:
                pickle.dump((key, land_edges, short_water), f)
        for e in land_edges:
            edges.append(edge_record(e[0], e[1], 'land', e[2], 0, grid, e[3], e[4]))
        for a, b, d, wt in short_water:
            edges.append(sea_record(cities, a, b, 'bridge', d, wt, grid))
        # join what the land leaves apart: Kruskal over components, cheapest water first
        comp = components(len(cities), [(e['a'], e['b']) for e in edges], [c['id'] for c in cities if c['hemi'] == hemi and c['cell']])
        groups = {}
        for i in ids:
            groups.setdefault(comp[i], []).append(i)
        log(f'  {hemi}: {len(groups)} landmasses to join')
        if len(groups) > 1:
            gl = list(groups.items())
            trees = {k: (cKDTree(np.array([unit(cities[i]['lat'], cities[i]['lon']) for i in v])), v) for k, v in gl}
            near = {}  # (landmass, landmass) -> the closest few city pairs between them
            for k, v in gl:
                for i in v:
                    vi = unit(cities[i]['lat'], cities[i]['lon'])
                    for k2, (tr, v2) in trees.items():
                        if k2 <= k:
                            continue
                        dd, jj = tr.query(vi, k=1)
                        d = 2 * R_EARTH * math.asin(min(1.0, float(dd) / 2))
                        if d <= 4500:
                            lst = near.setdefault((k, k2), [])
                            lst.append((d, i, v2[int(jj)]))
                            if len(lst) > 12:
                                lst.sort()
                                del lst[6:]
            links = []
            for lst in near.values():
                lst.sort()
                for d, i, j in lst[:4]:
                    pa, pb = (cities[i]['lat'], cities[i]['lon']), (cities[j]['lat'], cities[j]['lon'])
                    wt, _ = grid.water_km(pa, pb)
                    links.append((wt + 0.25 * d, i, j, d, wt))
            links.sort()
            parent = {k: k for k in groups}

            def find(x):
                while parent[x] != x:
                    parent[x] = parent[parent[x]]
                    x = parent[x]
                return x

            # (the tunnels first: there is one, whatever else is a little nearer)
            for two in TUNNELS:
                x, y = sorted(two)
                best = None
                for i in (i for i in ids if cities[i]['cc'] == x):
                    for j in (j for j in ids if cities[j]['cc'] == y):
                        pa, pb = (cities[i]['lat'], cities[i]['lon']), (cities[j]['lat'], cities[j]['lon'])
                        d = gc_km(pa, pb)
                        if d < 250:
                            wt, _ = grid.water_km(pa, pb)
                            if wt <= BRIDGE_KM and (best is None or wt + 0.25 * d < best[0]):
                                best = (wt + 0.25 * d, i, j, d, wt)
                if best:
                    links.insert(0, best)
            for cost, i, j, d, wt in links:
                ra, rb = find(comp[i]), find(comp[j])
                if ra == rb:
                    continue
                parent[ra] = rb
                if wt <= BRIDGE_KM:
                    # little water on the straight line: maybe only the edge length kept them apart (Perth, Darwin)
                    A, B = cities[i], cities[j]
                    span = max(abs(A['cell'][0] - B['cell'][0]), abs(A['cell'][1] - B['cell'][1]))
                    path = grid.astar(A['cell'], B['cell'], max(8, int(span * 0.3)))
                    if path:
                        pts, path = line_of(path, (A['lat'], A['lon']), (B['lat'], B['lon']))
                        edges.append(edge_record(i, j, 'land', path_km(pts), 0, grid, path, pts))
                        continue
                kind = 'bridge' if wt <= BRIDGE_KM else 'ferry'
                if {cities[i]['cc'], cities[j]['cc']} in TUNNELS:
                    kind = 'tunnel'
                edges.append(sea_record(cities, i, j, kind, d, wt, grid))
        complete(cities, grid, edges, ids, bycountry, [(ids[a], ids[b]) for a, b in pairs_all])
    log('  ', len(edges), 'edges,', sum(e['kind'] == 'ferry' for e in edges), 'ferries,', sum(e['kind'] == 'bridge' for e in edges), 'bridges')
    return edges


def way_round(adj, a, b, most):
    """km of the shortest way over the graph from a to b (a km of ferry counts as two), inf if it is longer than most"""
    far, pq = {a: 0.0}, [(0.0, a)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == b:
            return d
        if d > far[u]:
            continue
        for v, w in adj.get(u, ()):
            if d + w <= most and d + w < far.get(v, 1e18):
                far[v] = d + w
                heapq.heappush(pq, (d + w, v))
    return math.inf


def complete(cities, grid, edges, ids, bycountry, neighbours):
    """The lines that are missing. A pair that A* found no way for in its narrow frame, or only a long one, was dropped,
    and whether a country hangs together nobody asked: Atyrau – Aktau went by way of Aktobe, Helsinki – Oulu by Murmansk,
    Rome – Cagliari by Gibraltar. The nearest pairs first, each asked for with what has been added so far"""
    adj = {}

    def put(e):
        w = e['km'] * (2 if e['kind'] == 'ferry' else 1)
        adj.setdefault(e['a'], []).append((e['b'], w))
        adj.setdefault(e['b'], []).append((e['a'], w))

    have = set()
    for e in edges:
        put(e)
        have.add((min(e['a'], e['b']), max(e['a'], e['b'])))
    ll = lambda i: (cities[i]['lat'], cities[i]['lon'])
    mine, pairs = {}, {}
    for ci, ks in bycountry.items():
        if len(ks) < 2:
            continue
        own = [ids[k] for k in ks]
        for x, y in gabriel_2d([ll(i) for i in own], True):
            pairs[min(own[x], own[y]), max(own[x], own[y])] = ci
    for a, b in neighbours:
        pairs.setdefault((min(a, b), max(a, b)), -1)
    added = []
    for d, a, b, ci in sorted((gc_km(ll(a), ll(b)), a, b, ci) for (a, b), ci in pairs.items()):
        if (a, b) in have or d > HOME_KM:
            continue
        A, B = cities[a], cities[b]
        most = max(AROUND * d, d + FAR_ROUND) if ci >= 0 else STRANGERS * d
        if way_round(adj, a, b, most) < math.inf:
            continue
        way = way_round(adj, a, b, 30000)
        e = None
        if ci >= 0 and grid.mass[A['cell']] == grid.mass[B['cell']]:
            span = max(abs(A['cell'][0] - B['cell'][0]), abs(A['cell'][1] - B['cell'][1]))
            path = grid.astar(A['cell'], B['cell'], max(25, int(span * 0.7)), ci)
            if path:
                pts, path = line_of(path, ll(a), ll(b))
                km = path_km(pts)
                home = sum(grid.country[r, c] == ci + 1 for r, c in path) / len(path)
                if km <= min(HOME_KM, WORTH * way) and home > 0.6:
                    e = edge_record(a, b, 'land', km, 0, grid, path, pts)
        elif d <= (FERRY_KM if ci >= 0 else 0.8 * FERRY_KM):
            wt, _ = grid.water_km(ll(a), ll(b))
            bridge = wt <= BRIDGE_KM
            # (over the sea in a straight line: not where most of that lies over land)
            if (d < 300 if bridge else wt > 0.3 * d) and d + wt <= WORTH * way:
                e = sea_record(cities, a, b, 'bridge' if bridge else 'ferry', d, wt, grid)
        if e:
            edges.append(e)
            put(e)
            added.append((e, d, way))
    log(f'  {len(added)} lines that were missing')
    for e, d, way in added:
        log(f"     {e['kind']:6} {cities[e['a']]['name']} {cities[e['a']]['cc']} – {cities[e['b']]['name']} {cities[e['b']]['cc']}: {e['km']:.0f} km (straight {d:.0f}, was {way:.0f})")


def components(n, pairs, members):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in pairs:
        parent[find(a)] = find(b)
    return {m: find(m) for m in members}


def enc(pts):
    out, pl, po = [], 0, 0
    for la, lo in pts:
        a, o = round(la * 100), round(lo * 100)
        out += [a - pl, o - po]
        pl, po = a, o
    return out


def edge_record(a, b, kind, km, water, grid, cells, pts):
    simple = rdp(pts, 0.04)
    return {
        'a': a,
        'b': b,
        'kind': kind,
        'km': round(km, 1),
        'water': round(water, 1),
        'p': enc(simple),
        'bx': borders_along(grid, cells, pts, (COUNTRY_OF.get(a, -1), COUNTRY_OF.get(b, -1))),
        'top': int(max(grid.elev[r, c] for r, c in cells)),
    }


def sea_record(cities, a, b, kind, d, wt, grid):
    pa, pb = (cities[a]['lat'], cities[a]['lon']), (cities[b]['lat'], cities[b]['lon'])
    pts = gc_points(pa, pb, 5)
    cells = [cell_of(*p) for p in pts]
    rec = edge_record(a, b, kind, d, wt, grid, cells, pts)
    rec['p'] = enc(rdp(pts, 0.04))
    if kind == 'ferry':
        # (a ship goes from one country to the other, whoever's islands lie on the straight line: the border is in the middle
        # of the widest water)
        ca, cb = COUNTRY_OF[a], COUNTRY_OF[b]
        rec['bx'] = []
        if ca != cb:
            fine = gc_points(pa, pb, 1)
            best = (0, 0)
            run = 0
            for k, dry in enumerate(grid.coast.dry([p[0] for p in fine], [p[1] for p in fine])):
                run = 0 if dry else run + 1
                best = max(best, (run, k - run / 2))
            rec['bx'] = [[round(d * best[1] / (len(fine) - 1), 1), ca, cb]]
    return rec


# ---------- the land along the lines ----------
LAND_KM = 8  # km between two samples along an edge
RINGS = ((4, 16), (16, 60))  # km from the line: the hills beside it, the mountains behind them
RING_M = (30, 60)  # m a step of what stands in them


def climate_grid():
    """Koeppen class 1 … 30 at 0.1 degree; the sea takes the nearest land's"""
    z = zipfile.ZipFile(os.path.join(SRC, 'climate', 'koppen_geiger_tif.zip'))
    a = np.asarray(Image.open(io.BytesIO(z.read('1991_2020/koppen_geiger_0p1.tif'))))
    assert a.shape == (H, W) and a.max() == 30, (a.shape, a.max())
    from scipy.ndimage import distance_transform_edt

    ix = distance_transform_edt(a == 0, return_distances=False, return_indices=True)
    return a[tuple(ix)]


def char(v):
    """0 … 89 as one character of a JS string (no quote, no backslash)"""
    c = 35 + min(89, max(0, int(round(v))))
    return chr(c + 1 if c >= 92 else c)


def edge_points(p):
    """an edge's polyline as js/world.js reads it"""
    la = lo = 0
    out = []
    for i in range(0, len(p), 2):
        la += p[i]
        lo += p[i + 1]
        out.append((la / 100, lo / 100))
    return out


def land_along(edges, grid):
    """Every LAND_KM along each edge four characters: the climate, the height of the line (60 m a step), how high the
    hills beside it (4–16 km off) and the mountains behind (16–60 km) stand over it: the height a tenth of the land
    in that ring reaches — on whichever side: the scenery shows the mountains of a place behind the line, whichever
    way the train runs"""
    log('land')
    clim = climate_grid()
    elev = np.maximum(grid.elev, 0)
    out = []
    n = 0
    for e in edges:
        pts = edge_points(e['p'])
        if len(pts) < 2:
            pts = pts * 2
        km = [0.0]
        for a, b in zip(pts, pts[1:]):
            km.append(km[-1] + gc_km(a, b))
        m = max(1, int(round(e['km'] / LAND_KM)))
        s = ''
        j = 0
        for i in range(m + 1):
            k = km[-1] * i / m
            while j < len(km) - 2 and km[j + 1] < k:
                j += 1
            t = (k - km[j]) / max(1e-9, km[j + 1] - km[j])
            la = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t
            lo = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t
            r, c = cell_of(la, lo)
            ck = max(0.15, math.cos(math.radians(la)))
            dr = int(RINGS[-1][1] / 11.12) + 1
            dc = int(RINGS[-1][1] / (11.12 * ck)) + 1
            rr = np.clip(np.arange(r - dr, r + dr + 1), 0, H - 1)
            cc = np.arange(c - dc, c + dc + 1) % W
            box = elev[np.ix_(rr, cc)]
            y = (90 - (rr + 0.5) / RES - la) * 111.2
            x = (np.arange(c - dc, c + dc + 1) + 0.5) / RES - 180 - lo
            d = np.hypot(y[:, None], x[None, :] * 111.2 * ck)
            here = float(elev[r, c])
            s += char(clim[r, c]) + char(here / 60)
            for (d0, d1), q in zip(RINGS, RING_M):
                v = np.sort(box[(d >= d0) & (d < d1)])
                s += char((v[int(len(v) * 0.9)] - here) / q if len(v) else 0)
            n += 1
        out.append(s)
    log(f'  {n} samples')
    return {'step': LAND_KM, 'ring': RING_M, 'e': out}


# ---------- the crossings of the sea ----------
def sea_along(edges, grid):
    """Where along its crossing edges a line is over the sea: { edge: [km0, km1, km0, km1, …] }. A bridge: every
    stretch of water of 2 km and more (land under 2 km between two is an island it runs over); a ferry: one passage,
    from the shore it leaves to the shore it comes to — over whatever islands the straight line has in between (the
    ship goes round them), but not over a bay or a lake far from the sea it is there for"""
    log('sea')
    out = {}
    for i, e in enumerate(edges):
        if e['kind'] == 'land':
            continue
        pts = edge_points(e['p'])
        km = [0.0]
        for a, b in zip(pts, pts[1:]):
            km.append(km[-1] + gc_km(a, b))
        n = max(2, int(round(e['km'])))
        runs = []
        n *= 4
        at = km[-1] * (np.arange(n) + 0.5) / n
        dry = grid.coast.dry(np.interp(at, km, [p[0] for p in pts]), np.interp(at, km, [p[1] for p in pts]))
        for q in range(n):
            if not dry[q]:
                x = e['km'] * q / n
                y = e['km'] * (q + 1) / n
                if runs and x - runs[-1][1] < 2:
                    runs[-1][1] = y
                else:
                    runs.append([x, y])
        size = lambda r: r[1] - r[0]
        if e['kind'] in ('ferry', 'tunnel'):
            m = max(runs, key=size)
            a, b = m
            for r in reversed([r for r in runs if r[1] <= m[0]]):
                if size(r) >= 25 or a - r[1] < 30:
                    a = r[0]
            for r in [r for r in runs if r[0] >= m[1]]:
                if size(r) >= 25 or r[0] - b < 30:
                    b = r[1]
            runs = [[a, b]]
        else:
            runs = [r for r in runs if size(r) >= 2] or [max(runs, key=size)]
        # (a city on the shore: the line has some way to go to the water)
        near = min(4, e['km'] * 0.08)
        runs = [[max(r[0], near), min(r[1], e['km'] - near)] for r in runs]
        out[i] = [round(v, 1) for r in runs for v in r if r[1] > r[0]]
    log(f'  {len(out)} crossings')
    return out


# ---------- the water along the lines ----------
FINE = 40  # cells per degree of the mask the shores are looked up in
SHORE_KM = (14, 45)  # km: how near water counts as beside the line; how far off its other shore is looked for
# m across, as it is drawn (by Natural Earth's rank; the great ones by hand: 600 m is twenty seconds of the train)
RIVER_M = {1: 420, 2: 380, 3: 280, 4: 200, 5: 140, 6: 90, 7: 75, 8: 60, 9: 48}
RIVER_BIG = {
    'Volga': 560, 'Amazon': 600, 'Amazonas': 600, 'Yangtze': 520, 'Congo': 540, 'Mississippi': 460, 'Dnipro': 460,
    'Danube': 340, 'Rhine': 260, 'Nile': 380, 'Ob': 480, 'Yenisey': 500, 'Lena': 540, 'Amur': 480, 'Ganges': 440,
    'Brahmaputra': 520, 'Mekong': 420, 'Paraná': 480, 'Thames': 120, 'Seine': 130, 'Elbe': 180, 'Yellow River': 420,
    # (a great river's upper course has its rank, not its width)
    'Madison': 70, 'Tuotuo': 120, 'Tongtian': 180, 'Jinsha': 260, 'Za': 110, 'Maquan': 150, 'Yarlung': 220,
    'Ider': 80, 'Kagera': 130, 'Sengge Zangbo': 90, 'Weir': 110, 'Shire': 150, 'Teslin': 160,
}  # fmt: skip


def rivers():
    """[(name, width, [(lon, lat), …])]: the named rivers, through their reservoirs too (a lake's own line, of a name no
    river has, is none); the arms and the parts of one river under one name"""
    out = []
    for sr in read_shp('ne_10m_rivers_lake_centerlines').iterShapeRecords():
        d = sr.record.as_dict()
        name = (d['name_en'] or d['name'] or '').strip()
        for w in (' River', ' river'):
            # (the Yellow River, the Red River: a colour is no name by itself)
            if name.endswith(w) and name.split(' ')[0] not in ('Yellow', 'Red', 'Orange', 'White', 'Black', 'Pearl', 'Blue'):
                name = name[: -len(w)]
        if name in ('Yellow', 'Red', 'Orange', 'White', 'Black', 'Pearl', 'Blue'):
            name += ' River'
        name = {'Grande': 'Rio Grande', 'Yenisei': 'Yenisey', 'Dnieper': 'Dnipro'}.get(name, name)
        name = RIVER_FIX.get(name, name)
        w = RIVER_BIG.get(name, RIVER_M.get(int(d['scalerank']), 40))
        for ring in rings(sr.shape):
            out.append((name, w, ring, d['featurecla'].startswith('River')))
    real = {name for name, _, _, river in out if river}
    return [(name, w, ring) for name, w, ring, _ in out if name in real]


def crossings(edges):
    """by edge: [[km, river], …] where a line over land crosses a river. Both lines are simplified: one that runs
    along a river weaves over it — a river crossed again within WEAVE km is not crossed at all, or once"""
    WEAVE = 60
    names, width, cell = [], [], {}
    for name, w, pts in rivers():
        if not name:
            continue
        if name not in names:
            names.append(name)
            width.append(w)
        k = names.index(name)
        width[k] = max(width[k], w)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            if abs(x1 - x0) > 90:
                continue
            for cx in range(math.floor(min(x0, x1)), math.floor(max(x0, x1)) + 1):
                for cy in range(math.floor(min(y0, y1)), math.floor(max(y0, y1)) + 1):
                    cell.setdefault((cx, cy), []).append((x0, y0, x1, y1, k))
    out = {}
    n = 0
    for i, e in enumerate(edges):
        if e['kind'] != 'land':
            continue
        pts, hits, km = edge_points(e['p']), {}, 0.0
        for (la, lo), (lb, lp) in zip(pts, pts[1:]):
            step = gc_km((la, lo), (lb, lp))
            for cx in range(math.floor(min(lo, lp)), math.floor(max(lo, lp)) + 1):
                for cy in range(math.floor(min(la, lb)), math.floor(max(la, lb)) + 1):
                    for x0, y0, x1, y1, k in cell.get((cx, cy), ()):
                        d = (lp - lo) * (y1 - y0) - (lb - la) * (x1 - x0)
                        if abs(d) < 1e-12:
                            continue
                        s = ((x0 - lo) * (y1 - y0) - (y0 - la) * (x1 - x0)) / d
                        u = ((x0 - lo) * (lb - la) - (y0 - la) * (lp - lo)) / d
                        if 0 <= s < 1 and 0 <= u < 1:
                            hits.setdefault(k, set()).add(round(km + s * step, 1))
            km += step
        got = []
        for k, at in hits.items():
            run = []
            for q in sorted(at) + [1e9]:
                if run and q - run[-1] > WEAVE:
                    if len(run) % 2:
                        got.append([run[len(run) // 2], k])
                    run = []
                run.append(q)
        if got:
            f = e['km'] / max(1e-6, km)
            out[i] = [v for q, k in sorted(got) for v in (round(q * f, 1), k)]
            n += len(got)
    log(f'  {n} rivers crossed on {len(out)} edges, {len(names)} rivers')
    return names, width, out


def water_along(edges, meta):
    """The rivers a line crosses, and for every sample of the land (LAND_KM) the open water beside it: `.` none; 1–9
    how much of the half of the country round it that looks to the water is water, the horizon free; a–i the same,
    another shore in sight (a lake, a fjord, a strait)"""
    log('water')
    fw, fh = 360 * FINE, 180 * FINE
    px = lambda ring: [((x + 180) * FINE, (90 - y) * FINE) for x, y in ring]
    img = Image.new('L', (fw, fh), 1)
    dr = ImageDraw.Draw(img)
    for m in sorted(meta, key=lambda m: -sum(abs(signed_area(r)) for r in rings(m['shape']))):
        for ring in rings(m['shape']):
            if signed_area(ring) < 0:
                dr.polygon(px(ring), fill=0)
    for shp in read_shp('ne_50m_lakes').shapes():
        for ring in rings(shp):
            dr.polygon(px(ring), fill=1 if signed_area(ring) < 0 else 0)
    wet = np.asarray(img)
    ky = 111.2 / FINE
    out = []
    n = 0
    for e in edges:
        pts = edge_points(e['p'])
        if len(pts) < 2:
            pts = pts * 2
        km = [0.0]
        for a, b in zip(pts, pts[1:]):
            km.append(km[-1] + gc_km(a, b))
        m = max(1, int(round(e['km'] / LAND_KM)))
        s, j = '', 0
        for i in range(m + 1):
            k = km[-1] * i / m
            while j < len(km) - 2 and km[j + 1] < k:
                j += 1
            t = (k - km[j]) / max(1e-9, km[j + 1] - km[j])
            la = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t
            lo = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t
            ck = max(0.15, math.cos(math.radians(la)))
            r, c = int((90 - la) * FINE), int((lo + 180) * FINE)
            R = SHORE_KM[1]
            dr_, dc = int(R / ky) + 1, int(R / (ky * ck)) + 1
            # (every third cell is enough for the outer ring)
            near = None
            for (r0, r1), st in (((0, SHORE_KM[0]), 1), (SHORE_KM, 3)):
                a, b = int(r1 / ky) + 1, int(r1 / (ky * ck)) + 1
                rr = np.arange(r - a, r + a + 1, st)
                cc = np.arange(c - b, c + b + 1, st)
                box = wet[np.ix_(np.clip(rr, 0, fh - 1), cc % fw)]
                y = (r - rr)[:, None] * ky
                x = (cc - c)[None, :] * ky * ck
                d = np.hypot(x, y)
                ok = (d >= r0) & (d < r1)
                if near is None:
                    if not (box[ok] > 0).any():
                        break
                    best = (0, 0)
                    for h in range(12):
                        q = math.radians(h * 30)
                        half = ok & (x * math.cos(q) + y * math.sin(q) > 0)
                        best = max(best, (float(box[half].mean()), h))
                    near = best
                else:
                    q = math.radians(near[1] * 30)
                    cone = ok & (x * math.cos(q) + y * math.sin(q) > 0.87 * d)
                    free = float(box[cone].mean())
            if near is None or near[0] < 0.12:
                s += '.'
            else:
                g = min(9, max(1, int(round(near[0] * 9))))
                s += str(g) if free > 0.72 else 'abcdefghi'[g - 1]
                n += 1
        out.append(s)
    log(f'  {n} samples by the water')
    names, width, by = crossings(edges)
    return {'names': names, 'width': width, 'r': by, 'w': out}


# ---------- outlines for the map ----------
def outlines(meta):
    log('outlines')
    out = []
    for m in meta:
        polys = []
        for ring in rings(m['shape']):
            if signed_area(ring) >= 0 or abs(signed_area(ring)) < 0.02:
                continue
            s = rdp([(y, x) for x, y in ring], 0.06)
            if len(s) >= 4:
                polys.append(enc(s))
        out.append(polys)
    return out


def write_js(name, var, obj):
    os.makedirs(OUT, exist_ok=True)
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write("'use strict';\n/* Generated by tools/build_world.py — do not edit by hand */\n")
        f.write(f'const {var} = {s};\n')
    log(f'  {name}: {len(s) // 1024} KB')


def main():
    fetch_all()
    country, meta = countries_grid()
    grid = Grid(country, elevation_grid(), Coast(meta))
    cities = load_cities()
    edges = build_graph(cities, grid, meta)
    log('write')
    info = {}
    for line in open(os.path.join(SRC, 'geonames', 'countryInfo.txt'), encoding='utf-8'):
        if line.startswith('#'):
            continue
        f = line.rstrip('\n').split('\t')
        info[f[0]] = f[4]
    used = [c for c in cities if c['cell']]
    remap = {c['id']: i for i, c in enumerate(used)}
    write_js(
        'cities.js',
        'DATA_CITIES',
        {
            'name': [c['name'] for c in used],
            'nat': [c['nat'] for c in used],
            'cc': [c['cc'] for c in used],
            'country': [c['country'] for c in used],
            'lat': [round(c['lat'] * 1e4) for c in used],
            'lon': [round(c['lon'] * 1e4) for c in used],
            'pop': [c['pop'] for c in used],
            'cap': [1 if c['cap'] else 0 for c in used],
            'hemi': ''.join(c['hemi'] for c in used),
            # the city's time zone (IANA), for the clock: an index into `tzs`
            'tzs': (tzs := sorted({c['tz'] for c in used})),
            'tz': [tzs.index(c['tz']) for c in used],
        },
    )
    kept = [{**e, 'a': remap[e['a']], 'b': remap[e['b']]} for e in edges if e['a'] in remap and e['b'] in remap]
    write_js('graph.js', 'DATA_GRAPH', kept)
    write_js('land.js', 'DATA_LAND', land_along(kept, grid))
    write_js('water.js', 'DATA_WATER', {**water_along(kept, meta), 'sea': sea_along(kept, grid)})
    write_js(
        'countries.js',
        'DATA_COUNTRIES',
        [{'iso': m['iso'], 'name': info.get(m['iso'], m['name']), 'cont': m['cont']} for m in meta],
    )
    write_js('outlines.js', 'DATA_OUTLINES', outlines(meta))
    log('done')


if __name__ == '__main__':
    main()
