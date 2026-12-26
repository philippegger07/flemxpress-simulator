import json,re
from urllib.request import urlopen
from concurrent.futures import ThreadPoolExecutor
R='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
def ls(m): return sorted(set(re.findall(r'S2[ABC]_32TNS_\d+_\d_L2A',urlopen(f'{R}?list-type=2&prefix=sentinel-s2-l2a-cogs/32/T/NS/{m}/&delimiter=/').read().decode())))
def j(i):
    y=i[10:14];m=int(i[14:16])
    try:
        d=json.load(urlopen(f'{R}sentinel-s2-l2a-cogs/32/T/NS/{y}/{m}/{i}/{i}.json'));return i,d['properties']['eo:cloud_cover'],d['bbox']
    except Exception as e: return i,999,[0]*4
with ThreadPoolExecutor(16) as ex:
    ids=sum(ex.map(ls,['2025/6','2025/7','2025/9','2026/6','2026/7','2026/8','2026/9','2024/7','2024/8','2024/9']),[])
    for r in sorted(ex.map(j,ids),key=lambda r:r[1])[:60]:
        if r[2][0]<9.1 and r[2][2]>9.5: print(r)
