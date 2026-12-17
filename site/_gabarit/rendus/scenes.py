"""Scènes d'utilisation des accessoires (2e et 3e images de la boutique), en GLB pour rendu.html."""
import trimesh, numpy as np, sys
from trimesh.transformations import rotation_matrix as RM
B="/mnt/user-data/uploads/08_Banque_modèles_3D/Boutique/"; OUT="/home/claude/rendus/glb/"
PIN="#2F4A3A"; BLEU="#688197"
def col(m,c): m=m.copy(); m.metadata["coul"]=c.lstrip("#"); return m
def sauver(nom,pieces,vc=()):
    sc=trimesh.Scene()
    for i,p in enumerate(pieces): sc.add_geometry(p,node_name=f"{nom}_c{p.metadata['coul']}_{i}",geom_name=f"{nom}_c{p.metadata['coul']}_{i}")
    for i,p in enumerate(vc): sc.add_geometry(p,node_name=f"vc_{nom}_{i}",geom_name=f"vc_{nom}_{i}")
    sc.export(OUT+nom+".glb"); print(nom,sum(len(p.faces) for p in list(pieces)+list(vc)))
def cyl(a,b,r,c,sections=24):
    m=trimesh.creation.cylinder(radius=r,segment=[a,b],sections=sections); return col(m,c)
def tube(pts,r,c):
    return [cyl(pts[i],pts[i+1],r,c,10) for i in range(len(pts)-1)]
q=sys.argv[1:]

def support_complet():
    s=trimesh.load(B+"12-support-plaque/support-plaque-v4-2-socle.stl"); l=trimesh.load(B+"12-support-plaque/support-plaque-v4-2-logo.stl")
    br=trimesh.load(B+"12-support-plaque/support-plaque-v4-2-bras.stl"); out=[col(s,PIN),col(l,BLEU)]
    for cx in (-65,65):
        v=br.vertices; m=trimesh.Trimesh(np.c_[cx-15+v[:,2],63.9+(v[:,0]-4.46),v[:,1]+18.2],br.faces[:,::-1],process=False); m.fix_normals(); out.append(col(m,PIN))
    return out
if "support-maquette" in q:
    zone=trimesh.load(OUT+"test-zone.glb",force="scene")
    T=trimesh.transformations.concatenate_matrices(trimesh.transformations.translation_matrix([0,94.9,163.7]),RM(np.radians(-15),[1,0,0]),RM(np.radians(90),[1,0,0]))
    vc=[]
    for node in zone.graph.nodes_geometry:
        M,g=zone.graph[node]; m=zone.geometry[g].copy(); m.apply_transform(M); m.apply_transform(T); vc.append(m)
    sauver("support-maquette",support_complet(),vc)
def diffuseur(x=0,y=0,rot=0,bouchon=True):
    c=trimesh.load(B+"27-diffuseur-odeur-chasse/diffuseur-v2-corps-toits.stl"); out=[c]
    if bouchon:
        b=trimesh.load(B+"27-diffuseur-odeur-chasse/diffuseur-v2-bouchon.stl"); b.apply_transform(RM(np.pi,[1,0,0])); b.apply_translation([0,0,78.8]); out.append(b)
    for m in out: m.apply_transform(RM(np.radians(rot),[0,0,1])); m.apply_translation([x,y,0])
    return [col(m,PIN) for m in out]
if "diffuseur-3" in q:
    p=diffuseur(-34,0,0)+diffuseur(34,0,40)+diffuseur(0,-58,-30)
    sauver("diffuseur-3",p)
if "diffuseur-branche" in q:
    p=diffuseur(0,0,0)
    p+= [cyl([-85,0,150],[85,4,154],8,"#5B4130"), cyl([40,2,152],[75,25,172],4,"#5B4130")]
    p+= tube([[0,0,80],[0,0,110],[0,1,143]],0.9,"#2B2B2B")
    sauver("diffuseur-branche",p)
if "diffuseur-ouvert" in q:
    p=diffuseur(0,0,0,bouchon=False)
    b=trimesh.load(B+"27-diffuseur-odeur-chasse/diffuseur-v2-bouchon.stl"); b.apply_translation([62,-10,0])   # bouchon posé à côté, filet en l'air
    p.append(col(b,PIN))
    sauver("diffuseur-ouvert",p)
def porte(x=0,y=0,rot=0,z=0,tilt=0):
    a=trimesh.load(B+"07-porte-montages-peche/porte-montages-peche.stl"); l=trimesh.load(B+"07-porte-montages-peche/porte-montages-peche-logo.stl")
    out=[col(a,PIN),col(l,BLEU)]
    for m in out:
        if tilt: m.apply_transform(RM(np.radians(tilt),[1,0,0]))
        m.apply_transform(RM(np.radians(rot),[0,0,1])); m.apply_translation([x,y,z])
    return out
if "montages-2" in q:
    sauver("montages-2",porte(-10,-38,-8)+porte(12,36,6))
if "montages-ligne" in q:
    p=porte()
    LIGNE="#F2E600"; pts=[]; ys=27.6; e=0.35
    fentes=[-31.5,-18.5,-5.5,7.5,20.5,33.5]
    for k,xf in enumerate(fentes):
        dx=0.25*(k%3)
        pts+= [[xf+dx,-ys,5+e],[xf+dx,ys,5+e],[xf+dx,ys,-e],[xf+dx+6.5,-ys,-e]]
    pts=pts[:-1]+[[33.5,-ys,5+e],[40,-31,5.5],[52,-40,3]]
    p+=tube(pts,0.45,LIGNE)
    hame=[[52,-40,3],[55,-46,2],[55,-52,2],[52,-55,2],[49,-52,2],[49.5,-49,2]]
    p+=tube(hame,0.7,"#8C8C8C")
    sauver("montages-ligne",p)
if "gabarit-billot" in q:
    g=trimesh.load(B+"01-gabarit-sciage/stencil billot/inverse/gabarit_INVERSE_P2x4_10po.stl"); g.apply_transform(np.diag([-1,1,1,1])); g.invert()
    H=180; g.apply_translation([0,0,H+0.6])
    bois=[cyl([0,0,0],[0,0,H-6],136,"#4A3424",64), cyl([0,0,H-6],[0,0,H-0.8],129,"#5C4128",64), cyl([0,0,0],[0,0,H],127,"#D8B98C",96)]
    cernes=[]
    for r in (25,48,70,92,112):
        a=trimesh.creation.annulus(r_min=r,r_max=r+1.6,height=0.2,sections=96); a.apply_translation([3,-2,H+0.25]); cernes.append(col(a,"#B38E5D"))
    sauver("gabarit-billot",[col(g,PIN)]+bois+cernes)
if "cribbage-pions" in q:
    gam=sys.argv[sys.argv.index("cribbage-pions")+1]
    sc=trimesh.load(OUT+f"cribbage-{gam}.glb",force="scene")
    pieces=[]
    for node in sc.graph.nodes_geometry:
        M,gname=sc.graph[node]; m=sc.geometry[gname].copy(); m.apply_transform(M)
        c=gname.split("_c")[1][:6]; m.metadata["coul"]=c; pieces.append(m)
    pion=trimesh.load(B+"26-cribbage-montagne/cribbage-v3-pions-joueur1.stl").split(only_watertight=False)[0]
    trous=np.load("/tmp/trous.npy"); tz=np.load("/tmp/trous_z.npy")
    def place(hx,hy,c):
        i=np.argmin(np.hypot(trous[:,0]-hx,trous[:,1]-hy)); x,y=trous[i]; z=tz[i]
        m=pion.copy(); m.apply_translation([0,30,-1.5]); m.apply_transform(RM(np.radians(-90),[0,1,0])); m.apply_translation([x,y,z-7-20]); return col(m,c)
    pieces+=[place(115.5,13,"#D6001C"),place(141,13,"#D6001C"),place(135,12.6,"#FFFFFF"),place(165.3,13.2,"#FFFFFF")]
    sauver(f"cribbage-pions-{gam}",pieces)
