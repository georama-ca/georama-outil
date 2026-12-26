"""Assemble les modèles de la boutique en GLB colorés (pour les rendus uniformes)."""
import trimesh, numpy as np, sys
from trimesh.visual.material import PBRMaterial
B="/mnt/user-data/uploads/08_Banque_modèles_3D/Boutique/"
OUT="/home/claude/rendus/glb/"
PIN="#2F4A3A"; BLEU="#688197"
def hexrgb(h): h=h.lstrip('#'); return [int(h[i:i+2],16) for i in (0,2,4)]+[255]
def piece(m,coul,rough=0.75):
    m=m.copy(); m.metadata["coul"]=coul.lstrip("#"); m.visual=trimesh.visual.TextureVisuals(material=PBRMaterial(baseColorFactor=hexrgb(coul),roughnessFactor=rough,metallicFactor=0.0)); return m
def sauver(nom,pieces):
    sc=trimesh.Scene()
    for i,p in enumerate(pieces): sc.add_geometry(p,node_name=f"{nom}_c{p.metadata['coul']}_{i}",geom_name=f"{nom}_c{p.metadata['coul']}_{i}")
    sc.export(OUT+nom+".glb"); print(nom, sum(len(p.faces) for p in pieces))
quoi=sys.argv[1:]
if "montages" in quoi:
    sauver("montages",[piece(trimesh.load(B+"07-porte-montages-peche/porte-montages-peche.stl"),PIN),piece(trimesh.load(B+"07-porte-montages-peche/porte-montages-peche-logo.stl"),BLEU)])
if "gabarit" in quoi:
    # version INVERSE en PETG Basic orange (décision d'Anne-Marie, 17 déc.) ; la bande du haut du STL est debout (0,6 à 81,6 mm) :
    # elle est remise à plat dans le prolongement du cercle, comme sur le gabarit imprimé (photo du moulin à scie)
    g=trimesh.load(B+"01-gabarit-sciage/stencil billot/inverse/gabarit_INVERSE_P2x4_10po.stl")
    v=g.vertices.copy(); bande=np.where(v[:,2]>5)[0]
    haut=v[:,2]>5; fb=haut[g.faces].any(axis=1); g.update_faces(~fb); g.remove_unreferenced_vertices()
    tab=trimesh.creation.box(extents=[50,81,1.6]); tab.apply_translation([0,127+40.5,0.8])
    g=trimesh.util.concatenate([g,tab])
    if "--miroir" in sys.argv: g.apply_transform(np.diag([-1,1,1,1])); g.invert()
    sauver("gabarit",[piece(g,"#FF671F")])
if "support" in quoi:
    s=trimesh.load(B+"12-support-plaque/support-plaque-v4-2-socle.stl"); l=trimesh.load(B+"12-support-plaque/support-plaque-v4-2-logo.stl")
    br=trimesh.load(B+"12-support-plaque/support-plaque-v4-2-bras.stl")
    pieces=[piece(s,PIN),piece(l,BLEU)]
    for cx in (-65,65):
        v=br.vertices.copy(); px,py,pz=v[:,0],v[:,1],v[:,2]
        nv=np.c_[cx-15+pz, 63.9+(px-4.46), py+18.2]
        m=trimesh.Trimesh(nv,br.faces[:,::-1] if True else br.faces,process=False); m.fix_normals()
        pieces.append(piece(m,PIN))
    sauver("support",pieces)
if "diffuseur" in quoi:
    c=trimesh.load(B+"27-diffuseur-odeur-chasse/diffuseur-v2-corps-toits.stl"); bo=trimesh.load(B+"27-diffuseur-odeur-chasse/diffuseur-v2-bouchon.stl")
    bo.apply_transform(trimesh.transformations.rotation_matrix(np.pi,[1,0,0])); bo.apply_translation([0,0,71+7.8])
    sauver("diffuseur",[piece(c,PIN),piece(bo,PIN)])
if "cribbage" in quoi:
    # couleurs des 4 gammes, d'après config.GAMMES de Georama Production (terrain, arbres, chemins, eau) ; chalet brun, pickup rouge
    # (terrain, arbres, chemins, eau, chalet, pickup) ; demande d'Anne-Marie du 17 déc. pour le chalet et le pickup
    GAM={"boreal":("#009639","#034638","#7F7E83","#0086D6","#034638","#034638"),
         "sapiniere":("#034638","#009639","#7F7E83","#0086D6","#7F7E83","#7F7E83"),
         "terre":("#DBC8B6","#034638","#4F2C1D","#688197","#034638","#034638"),
         "arctique":("#FFFFFF","#7F7E83","#7F7E83","#0086D6","#7F7E83","#7F7E83")}
    sc=trimesh.load(B+"26-cribbage-montagne/cribbage-v3.3mf",force="scene")
    parts=[]
    for node in sc.graph.nodes_geometry:
        T,gname=sc.graph[node]; g=sc.geometry[gname].copy(); g.apply_transform(T); parts.append((gname.lower(),g))
    for gam,(ter,arb,che,eau,cha,cam) in GAM.items():
        coul={"cribbage terrain":ter,"cribbage arbres":arb,"cribbage sentiers":che,"cribbage lac":eau,"cribbage lac logo":arb,"cribbage chalet":cha,"cribbage camion":cam}
        pieces=[piece(g,coul[max((k for k in coul if k in n),key=len)]) for n,g in parts]
        sauver("cribbage-"+gam,pieces)
