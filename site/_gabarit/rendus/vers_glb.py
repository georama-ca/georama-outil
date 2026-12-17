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
    # version INVERSE (demande d'Anne-Marie, 17 déc.)
    g=trimesh.load(B+"01-gabarit-sciage/stencil billot/inverse/gabarit_INVERSE_P2x4_10po.stl")
    haut=g.vertices[:,2]>5; g.update_faces(~haut[g.faces].any(axis=1)); g.remove_unreferenced_vertices()  # languette de 4 sommets sans épaisseur (artefact)
    if "--retourne" in sys.argv: g.apply_transform(trimesh.transformations.rotation_matrix(np.pi,[0,1,0])); g.apply_translation([0,0,-g.bounds[0][2]])
    sauver("gabarit",[piece(g,PIN)])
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
    sc=trimesh.load(B+"26-cribbage-montagne/cribbage-v3.3mf",force="scene")
    coul={"Cribbage terrain":"#5DA34A","Cribbage lac":"#1E7FD0","Cribbage lac logo":"#24583A","Cribbage sentiers":"#9C9A93","Cribbage arbres":"#24583A","Cribbage chalet":"#7B4E2E","Cribbage camion":"#B73A2E"}
    pieces=[]
    for n,g in sc.dump(concatenate=False) and [(k,v) for k,v in sc.geometry.items()] or []:
        pass
    for node in sc.graph.nodes_geometry:
        T,gname=sc.graph[node]; g=sc.geometry[gname].copy(); g.apply_transform(T)
        nm=max((k for k in coul if k.lower() in gname.lower()), key=len, default=None)
        print(node,gname,nm,len(g.faces))
        pieces.append(piece(g,coul.get(nm,"#888888")))
    sauver("cribbage",pieces)
