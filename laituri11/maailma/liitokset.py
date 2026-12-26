"""Tulosta karttojen reunapisteet yhteisessä koordinaatistossa.
Aja lähdekoodin juuressa python3 laituri11/maailma/liitokset.py.
Tarvitsee vain muunnosvaiheessa pyprojin. Ei verkkohakuja.
"""
import json
from pathlib import Path
from math import hypot
from pyproj import Transformer

root = Path(__file__).parent
segments = {}
points = []
for key in ('hki-asema', 'hki-lansi', 'tre', 'jyv'):
    data = json.loads((root / key / 'alue.json').read_text(encoding='utf-8'))
    assert data['id'] == key and data['schema'] == 1
    e0, n0 = data['origin']
    to_world = Transformer.from_crs(data['crs'], 3067, always_xy=True)
    to_local = Transformer.from_crs(3067, data['crs'], always_xy=True)
    for link in data['links']:
        lid = link['id']
        x, z = link['x'], link['z']
        east, north = to_world.transform(e0 + x, n0 - z, errcheck=True)
        a, b = to_local.transform(east, north, errcheck=True)
        assert hypot(a - e0 - x, n0 - b - z) < .001
        point = dict(id=key + '/' + lid, name=link['name'],
                     E=round(east, 1), N=round(north, 1))
        if lid in ('sauma1', 'sauma2') and key.startswith('hki-'):
            assert x == 0
            segments.setdefault(lid, []).append(point)
        else:
            points.append(point)
assert set(segments) == {'sauma1', 'sauma2'}
for seam in segments.values():
    assert len(seam) == 2
    assert (seam[0]['E'], seam[0]['N']) == (seam[1]['E'], seam[1]['N'])
assert len(set(p['id'] for p in points)) == len(points)
print(json.dumps(dict(schema=1, crs=3067, seams=segments, ends=points),
                 ensure_ascii=False, indent=2))
