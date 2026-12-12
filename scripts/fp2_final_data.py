"""FP2 final: police-stop tow comparison, event-level snowfall and street exposure.

Run order: scripts/audit_professor_feedback.py (ACS context CSV; needs pyproj) -> this script ->
scripts/fp3_export_web_data.py (website JSON). Each step reads only committed files, so any step can be rerun alone.

Stdlib only and offline by default. Inputs, all hash-checked before use:
  datasetsForFP2/            stored snow-emergency tow layers, MSP weather, ACS rows, PW street centerline
  data/fp2-final-raw/        frozen Police Stop Data download (query, cutoff and SHA-256 in STORAGE_MANIFEST.json)
`--refresh` re-runs the frozen police query and rewrites data/fp2-final-raw/. Writes aggregate tables to
output/fp2-final/. No vehicle or person-level fields are saved.
"""

# Public CLI uses the locked offline pipeline; legacy internals remain for archived analyses/tests.
import os as _os, sys as _sys, subprocess as _subprocess
from pathlib import Path as _Path
if __name__ == '__main__' and _os.environ.get('DATA_PIPELINE_INTERNAL') != '1':
    if len(_sys.argv)>1:
        raise SystemExit('Use python scripts/data_pipeline.py build/check; acquisition is a separate reviewed snapshot update.')
    raise SystemExit(_subprocess.call([_sys.executable,str(_Path(__file__).with_name('data_pipeline.py')),'build']))
import csv
import gzip
import hashlib
import json
import math
import random
import sys
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
PKG = ROOT / 'datasetsForFP2'
RAW = ROOT / 'data/fp2-final-raw'
OUT = ROOT / 'output/fp2-final'
OUT.mkdir(parents=True, exist_ok=True)
CHI = ZoneInfo('America/Chicago')
ARC = 'https://services.arcgis.com/afSMGVsC7QlRK1kZ/arcgis/rest/services'

# Ordinary-day calendar. No tow layer is published after December 2025 and a Snow Emergency was declared on
# 2026-03-15, so police-stop tows on or after this local date are not used.
CUTOFF = date(2026, 1, 1)
# Day 1 of declared Snow Emergencies that have no downloadable tow layer.
EXTRA_DAY1 = {
    date(2022, 1, 22): 'ArcGIS item Snow_Emergency_Xerxes_Tows_2022 (tiles only): "1/22/22 thru 1/24/22"',
    date(2022, 3, 6): 'ArcGIS item Snow_Emergency_Zenith_Tows_2022 (tiles only): "3/6/22 thru 3/8/22"',
    date(2025, 3, 5): 'City bulletin "Snow Emergency Declared March 5th 2025" (content.govdelivery.com/accounts/MPLS/bulletins/3d566e6)',
}
WINDOW = range(-1, 3)  # day before Day 1 through Day 3
POLICE_WHERE = (f"UPPER(callDisposition) LIKE '%TOW%' AND responseDate < "
                f"TIMESTAMP '{datetime(*CUTOFF.timetuple()[:3], tzinfo=CHI).astimezone(timezone.utc):%Y-%m-%d %H:%M:%S}'")
POLICE_FIELDS = 'OBJECTID,responseDate,problem,reason,callDisposition,lat,long'


def sha(b):
    return hashlib.sha256(b).hexdigest()


def stored(rel, base=PKG):
    """Bytes of a stored file after checking both hashes in its package's STORAGE_MANIFEST.json."""
    entry = next(e for e in json.loads((base / 'STORAGE_MANIFEST.json').read_text(encoding='utf-8-sig'))['files']
                 if e['original_path'] == rel)
    raw = (base / entry['stored_path']).read_bytes()
    assert sha(raw) == entry['stored_sha256'], rel
    data = gzip.decompress(raw) if entry['compression'] == 'gzip' else raw
    assert sha(data) == entry['original_sha256'], rel
    return json.loads(data)


def get(url, **params):
    with urllib.request.urlopen(f'{url}?{urllib.parse.urlencode(params)}', timeout=120) as r:
        data = json.load(r)
    assert 'error' not in data, data
    return data


def refresh_police():
    rows, offset = [], 0
    while True:
        page = get(f'{ARC}/Police_Stop_Data/FeatureServer/0/query', where=POLICE_WHERE, outFields=POLICE_FIELDS,
                   f='json', returnGeometry='false', resultOffset=offset, resultRecordCount=1000, orderByFields='OBJECTID')
        rows += page['features']
        if not page.get('exceededTransferLimit') and len(page['features']) < 1000:
            break
        offset += len(page['features'])
    data = json.dumps(rows, separators=(',', ':'), sort_keys=True).encode()
    packed = gzip.compress(data, compresslevel=9, mtime=0)
    RAW.mkdir(parents=True, exist_ok=True)
    (RAW / 'police_stop_tows.json.gz').write_bytes(packed)
    (RAW / 'STORAGE_MANIFEST.json').write_text(json.dumps({
        'note': 'Frozen inputs for scripts/fp2_final_data.py; rerun with --refresh to replace.',
        'files': [{
            'original_path': 'police_stop_tows.json', 'stored_path': 'police_stop_tows.json.gz', 'compression': 'gzip',
            'original_bytes': len(data), 'stored_bytes': len(packed),
            'original_sha256': sha(data), 'stored_sha256': sha(packed), 'records': len(rows),
            'source': f'{ARC}/Police_Stop_Data/FeatureServer/0', 'where': POLICE_WHERE, 'out_fields': POLICE_FIELDS,
            'accessed_utc': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        }]}, indent=2) + '\n')


if '--refresh' in sys.argv:
    refresh_police()

# ---------- neighborhoods ----------
geo = json.loads((ROOT / 'static/data/neighborhoods.geojson').read_text())
polys = []
for f in geo['features']:
    g = f['geometry']
    parts = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
    xs, ys = [p[0] for r in parts for p in r[0]], [p[1] for r in parts for p in r[0]]
    polys.append((f['properties']['name'], parts, (min(xs), min(ys), max(xs), max(ys))))


def inside(x, y, ring):
    hit = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            hit = not hit
    return hit


def hood(x, y):
    for name, parts, (x0, y0, x1, y1) in polys:
        if x0 <= x <= x1 and y0 <= y <= y1:
            for rings in parts:
                if inside(x, y, rings[0]) and not any(inside(x, y, h) for h in rings[1:]):
                    return name
    return None


# ---------- 1. historical snow-emergency layers: event table ----------
def parse_when(v):
    if v is None or v == '':
        return None
    if isinstance(v, (int, float)):
        return datetime.fromtimestamp(v / 1000, timezone.utc).date()  # stored as date-only UTC midnight
    s = ' '.join(str(v).split()).lower()
    for fmt in ('%m/%d/%Y %I:%M%p', '%m/%d/%Y %I:%M:%S%p', '%m/%d/%y %I:%M %p', '%m/%d/%Y'):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            pass
    raise ValueError(v)


def day_of(a):
    for k in ('Day', 'Day_identi', 'Day_Identi', 'Day_ID'):
        if k in a and a[k] is not None:
            return int(str(a[k]).replace('Day', '').strip())
    return None


weather = {r['date']: r for r in stored('prepared/weather_msp_daily_2015_2026.json')['rows']}


def snow_mm(d):
    v = weather.get(d.isoformat(), {}).get('SNOW')
    return None if v is None else v['value']


events, day1s = [], set(EXTRA_DAY1)
for path in sorted((PKG / 'raw/city').glob('*Tows*.json')):
    feats = stored(path.relative_to(PKG).as_posix())['features']
    days = Counter(day_of(f['attributes']) for f in feats)
    dates = [parse_when(f['attributes'].get('Call_Taken', f['attributes'].get('Call_taken', f['attributes'].get('Service_Da'))))
             for f in feats if day_of(f['attributes']) == 1]
    dates = [d for d in dates if d]
    name = path.stem.split('__')[0].replace('Snow_Emergency_', '').replace('SnowEmergency', '')
    clean = set(days) == {1, 2, 3}  # quarantines Day=0 rows and layers missing a phase
    start = min(dates) if dates else None
    if start:
        day1s.add(start)
    storm = [snow_mm(start - timedelta(k)) for k in range(3)] if start else []
    events.append({
        'layer': name, 'start_date': start.isoformat() if start else '', 'clean_day1_3': clean,
        'tows': sum(v for k, v in days.items() if k in (1, 2, 3)),
        'day1': days[1], 'day2': days[2], 'day3': days[3], 'day0_quarantined': days[0],
        'snow_3day_mm': sum(storm) if storm and None not in storm else '',
        'winter': f'{start.year - (start.month < 7)}/{str(start.year + (start.month >= 7))[2:]}' if start else '',
    })
events.sort(key=lambda e: e['start_date'])
emergency_days = {d + timedelta(k) for d in day1s for k in WINDOW}

# ---------- 2. police-stop tows (frozen download) ----------
police = stored('police_stop_tows.json', RAW)
problems = Counter(f['attributes']['problem'] for f in police)
ordinary, all_police = Counter(), Counter()
police_rows = 0
for f in police:
    a = f['attributes']
    if a['responseDate'] is None or not a['lat'] or not a['long']:  # 0/0 is a missing location, not a place
        continue
    d = datetime.fromtimestamp(a['responseDate'] / 1000, timezone.utc).astimezone(CHI).date()
    assert d < CUTOFF, d
    police_rows += 1
    n = hood(a['long'], a['lat'])
    all_police[n] += 1
    if d.month in (11, 12, 1, 2, 3) and d not in emergency_days:  # winter, outside every known event window
        ordinary[n] += 1

# ---------- 3. street centerline exposure ----------
M_PER_DEG, CURB_OFFSET_M = 111_320, 12


def street_kept(a):
    """Public streets that carry curb parking rules: City, County, Park Board and State surface streets.
    Drops freeways and ramps (STREET_TYPE Highway), University, private and Navy roads, and unbuilt segments."""
    return (a['JURISDICTION'] in ('CITY', 'COUNTY', 'PARK BOARD', 'STATE')
            and a['STREET_TYPE'] != 'Highway' and a['SYMBOL_NAME'] != 'ROAD_NONEX')


def curb_points(paths):
    """Points 12 m to each side of the length midpoint of a polyline (lon/lat), or None for empty geometry."""
    c = math.cos(math.radians(paths[0][0][1])) if paths and paths[0] else 1
    segs = [(p, q, math.hypot((q[0] - p[0]) * c, q[1] - p[1]) * M_PER_DEG)
            for path in paths for p, q in zip(path, path[1:])]
    segs = [s for s in segs if s[2] > 0]
    if not segs:
        return None
    rest = sum(s[2] for s in segs) / 2
    for p, q, seg in segs:
        if rest <= seg:
            break
        rest -= seg
    t = min(1, rest / seg)
    mx, my = p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])
    ux, uy = (q[0] - p[0]) * c * M_PER_DEG / seg, (q[1] - p[1]) * M_PER_DEG / seg  # unit direction, metres
    dx, dy = -uy * CURB_OFFSET_M / (M_PER_DEG * c), ux * CURB_OFFSET_M / M_PER_DEG
    return (mx + dx, my + dy), (mx - dx, my - dy)


streets = stored('raw/city/PW_Street_Centerline__0.json')['features']
street_km, route_km, street_skipped = defaultdict(float), defaultdict(float), Counter()
for f in streets:
    a = f['attributes']
    sides = curb_points((f.get('geometry') or {}).get('paths') or [])
    if not street_kept(a):
        street_skipped['not a public parking street'] += 1
        continue
    if not sides or not a['SEGMENT_LENGTH']:
        street_skipped['no geometry or length'] += 1
        continue
    km = a['SEGMENT_LENGTH'] * 0.0003048 / 2  # SEGMENT_LENGTH is feet; each curb side gets half
    route = str(a['SNOW_EMERGENCY_ROUTE']).upper() in ('Y', 'YES', '1', 'TRUE')
    for x, y in sides:  # boundary streets split between the neighborhoods on either side
        n = hood(x, y)
        street_km[n] += km
        if route:
            route_km[n] += km

# ---------- 4. neighborhood table ----------
ctx = {r['neighborhood']: r for r in csv.DictReader((ROOT / 'output/professor-feedback/neighborhood_snow_context.csv').open())}
acs = stored('prepared/city_acs2024_observations.json')['rows']
young = {r['map_neighborhood']: float(r['Percent Universe']) * 100 for r in acs
         if r['Topic'] == 'age' and r['Desc1'] == '18 - 24 years' and r['Race Ethnicity'] == 'all'
         and r['Subuniverse'] == 'all' and r['Percent Universe'] not in ('', None)}
snow = {f['properties']['name']: f['properties']['total'] for f in geo['features']}
snow_total, ord_total = sum(snow.values()), sum(v for k, v in ordinary.items() if k)


def num(v):
    return float(v) if v not in ('', None) else None


hoods = []
for name in sorted(snow):
    c = ctx[name]
    sk = street_km.get(name, 0)
    hoods.append({
        'neighborhood': name, 'snow_tows_9_events': snow[name],
        'snow_share_pct': 100 * snow[name] / snow_total,
        'police_stop_tows': ordinary.get(name, 0),
        'police_stop_share_pct': 100 * ordinary.get(name, 0) / ord_total,
        'share_diff_pp': 100 * snow[name] / snow_total - 100 * ordinary.get(name, 0) / ord_total,
        'street_km': round(sk, 2), 'snow_route_km': round(route_km.get(name, 0), 2),
        'snow_tows_per_street_km': snow[name] / sk if sk else None,
        'population': num(c['population_estimate']), 'area_km2': num(c['gross_polygon_km2']),
        'age_18_24_pct': young.get(name), 'renter_pct': num(c['renter_households_percent']),
        'no_vehicle_pct': num(c['households_no_vehicle_percent']), 'poverty_pct': num(c['people_below_poverty_percent']),
    })
for h in hoods:
    h['pop_density_per_km2'] = h['population'] / h['area_km2'] if h['population'] and h['area_km2'] else None


def ranks(xs):
    order = sorted(range(len(xs)), key=lambda i: xs[i])
    r = [0.0] * len(xs)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and xs[order[j + 1]] == xs[order[i]]:
            j += 1
        for k in range(i, j + 1):
            r[order[k]] = (i + j) / 2
        i = j + 1
    return r


def spearman(xs, ys):
    """(rho rounded to 0.01, n); rho is None when either side has no variance."""
    pairs = [(x, y) for x, y in zip(xs, ys) if x is not None and y is not None]
    rx, ry = ranks([p[0] for p in pairs]), ranks([p[1] for p in pairs])
    mx, my = sum(rx) / len(rx), sum(ry) / len(ry)
    den = (sum((a - mx) ** 2 for a in rx) * sum((b - my) ** 2 for b in ry)) ** 0.5
    cov = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    return (round(cov / den, 2) if den else None), len(pairs)


def boot_ci(xs, ys, n=4000):
    """Percentile 95% interval of resampled rho: drop 2.5% of draws on each side."""
    rng = random.Random(5609)
    pairs = [(x, y) for x, y in zip(xs, ys) if x is not None and y is not None]
    vals = sorted(v for v in (spearman(*zip(*[rng.choice(pairs) for _ in pairs]))[0] for _ in range(n)) if v is not None)
    k = int(0.025 * len(vals))
    return [vals[k], vals[len(vals) - 1 - k]]


attrs = ['age_18_24_pct', 'renter_pct', 'no_vehicle_pct', 'poverty_pct', 'pop_density_per_km2', 'street_km']
assoc = {a: spearman([h[a] for h in hoods], [h['snow_tows_per_street_km'] for h in hoods]) for a in attrs}
ci = {a: boot_ci([h[a] for h in hoods], [h['snow_tows_per_street_km'] for h in hoods]) for a in attrs}

clean = [e for e in events if e['clean_day1_3'] and e['start_date'] and e['snow_3day_mm'] != '']
snow_xy = [e['snow_3day_mm'] for e in clean], [e['tows'] for e in clean]
summary = {
    'police_stop_tows_downloaded': len(police), 'police_stop_tows_with_date_xy': police_rows,
    'police_stop_problem_counts': dict(problems.most_common()),
    'police_unmatched_neighborhood': all_police.get(None, 0),
    'winter_police_stop_tows': ord_total, 'snow_tows_9_events_mapped': snow_total,
    'street_segments': len(streets), 'street_segments_skipped': dict(street_skipped),
    'street_km_total': round(sum(v for k, v in street_km.items() if k), 1),
    'street_km_unmatched': round(street_km.get(None, 0), 1),
    'historical_layers': len(events), 'clean_dated_events': len(clean),
    'event_tows_vs_snow_spearman': spearman(*snow_xy),
    'event_tows_vs_snow_bootstrap_95ci': boot_ci(*snow_xy),
    'associations_spearman_rho_n': {'snow_tows_per_street_km': assoc},
    'per_street_km_bootstrap_95ci': ci,
    'emergency_calendar': {'layer_day1_dates': len(day1s - set(EXTRA_DAY1)),
                           'extra_day1_without_layer': {d.isoformat(): s for d, s in EXTRA_DAY1.items()},
                           'police_cutoff_exclusive': CUTOFF.isoformat()},
    'definitions': {
        'police_stop_tows': f'Police Stop Data calls with a TOW disposition, Nov-Mar, Nov 2016 through {CUTOFF - timedelta(1)}, '
                            'excluding the day before through Day 3 of every known Snow Emergency. Mostly suspicious-vehicle '
                            'calls; not parking-enforcement tows and not an ordinary-day baseline.',
        'share_diff_pp': 'Neighborhood share of nine-event snow tows minus its share of winter police-stop tows. Different tow '
                         'types: describes where each kind of tow lands, not a storm effect.',
        'street_km': 'Public Works centerline km of City, County, Park Board and State surface streets (no freeways, ramps, '
                     'University, private or Navy roads); each segment is split between the neighborhoods 12 m to either '
                     'side of its length midpoint. Not parkable curb length.',
        'snow_3day_mm': 'MSP airport snowfall on the Day 1 date and two prior days.',
    },
}


def write(name, rows):
    with (OUT / name).open('w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


write('events.csv', events)
write('neighborhoods.csv', hoods)
(OUT / 'summary.json').write_text(json.dumps(summary, indent=2) + '\n')
print(json.dumps({k: v for k, v in summary.items() if k != 'definitions'}, indent=2))

# self-check
assert snow_total == 5355, snow_total
assert len(hoods) == 87 and all(h['street_km'] > 0 for h in hoods)
assert abs(sum(h['share_diff_pp'] for h in hoods)) < 1e-6
assert spearman([1, 2, 3], [3, 2, 1])[0] == -1.0 and spearman([1, 1, 1], [1, 2, 3])[0] is None
two = curb_points([[[-93.0, 45.0], [-93.0, 45.002]]])  # north-south segment: curbs west and east of its middle
assert all(abs(p[1] - 45.001) < 1e-9 for p in two) and two[0][0] < -93.0 < two[1][0]
assert curb_points([]) is None and curb_points([[[-93.0, 45.0]]]) is None
assert date(2022, 1, 21) in emergency_days and date(2022, 1, 24) in emergency_days and date(2022, 1, 25) not in emergency_days
