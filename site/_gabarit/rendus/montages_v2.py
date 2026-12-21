import trimesh, numpy as np, sys
from trimesh.transformations import rotation_matrix as RM
S="/mnt/user-data/uploads/07-porte-montages-peche/porte-montages-peche-v2-1couleur.stl"; OUT="/home/claude/rendus/glb/"
PIN="#2F4A3A"
def col(m,c): m=m.copy(); m.metadata["coul"]=c.lstrip("#"); return m
def sauver(nom,pieces):
    sc=trimesh.Scene()
    for i,p in enumerate(pieces): sc.add_geometry(p,node_name=f"{nom}_c{p.metadata['coul']}_{i}",geom_name=f"{nom}_c{p.metadata['coul']}_{i}")
    sc.export(OUT+nom+".glb"); print(nom)
def cyl(a,b,r,c,sections=24): return col(trimesh.creation.cylinder(radius=r,segment=[a,b],sections=sections),c)
def tube(pts,r,c): return [cyl(pts[i],pts[i+1],r,c,10) for i in range(len(pts)-1)]
def porte(x=0,y=0,rot=0,z=0):
    a=col(trimesh.load(S),PIN); a.apply_transform(RM(np.radians(rot),[0,0,1])); a.apply_translation([x,y,z]); return [a]
m=trimesh.load(S); print(m.bounds)
sauver("montages",porte())
sauver("montages-2",porte(-10,-38,-8)+porte(12,36,6))
p=porte(); LIGNE="#F2E600"; pts=[]; ys=27.6; e=0.35
for k,xf in enumerate([-31.5,-18.5,-5.5,7.5,20.5,33.5]):
    dx=0.25*(k%3); pts+=[[xf+dx,-ys,5+e],[xf+dx,ys,5+e],[xf+dx,ys,-e],[xf+dx+6.5,-ys,-e]]
pts=pts[:-1]+[[33.5,-ys,5+e],[40,-31,5.5],[52,-40,3]]
p+=tube(pts,0.45,LIGNE); p+=tube([[52,-40,3],[55,-46,2],[55,-52,2],[52,-55,2],[49,-52,2],[49.5,-49,2]],0.7,"#8C8C8C")
sauver("montages-ligne",p)
