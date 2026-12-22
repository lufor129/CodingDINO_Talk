import json,os,runpy
def points(p):return [[round(x,2),round(y,2)] for x,y in list(p.simplify(.15).exterior.coords)[:-1]]
data=[]
for d in ['TEM_8x3','TEM_3D']:
 script=open('../'+d+'/profile.py').read().split('json.dump')[0]
 m={};exec(script.replace('holes=[]','holes=[];bars=[]').replace("  name='Stack","  bars.append(core);name='Stack"),m)
 data.append(dict(base=points(m['base']),bars=list(map(points,m['bars'])),cuts=list(map(points,m.get('cuts',m.get('fills')))),core=points(m['core']) if d=='TEM_3D' else []))
json.dump(data,open('data.json','w'))
