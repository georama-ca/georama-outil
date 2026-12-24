"""Pièces des accessoires (artefacts 3D d'Anne-Marie) -> GLB pour les vidéos (p-*.glb, une pièce par nœud) et pour « Voir en 3D » (v-*.glb, palettes en variantes)."""
import json, base64, struct, sys, numpy as np, trimesh
A='/tmp/acc/'; OUT='/tmp/film/glb/'
def built(d):
    b=json.load(open(A+d+'/built.json')); r=[]
    for x in b['bodies']:
        s=b['shapes'][x['shape']]
        f=lambda v,t: np.frombuffer(base64.b64decode(v),t) if isinstance(v,str) else np.array(v,t)
        P=f(s['positions'],'<f4').reshape(-1,3); I=f(s['indices'],'<u4').reshape(-1,3)
        m=trimesh.Trimesh(P,I,process=False); m.merge_vertices(merge_norm=True,merge_tex=True); m.apply_transform(np.array(x['matrix'],float).reshape(4,4).T); r.append((x['id'].split('#')[-1],m))
    return r
def stl(n):
    r=base64.b64decode(open(A+n+'.b64').read()); c=struct.unpack('<I',r[80:84])[0]
    a=np.frombuffer(r,np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]),c,84)['v'].reshape(-1,3)
    m=trimesh.Trimesh(a,np.arange(len(a)).reshape(-1,3),process=False); m.merge_vertices(); return m
def lin(h): return [(((int(h[i:i+2],16)/255)+.055)/1.055)**2.4 if int(h[i:i+2],16)/255>.04045 else int(h[i:i+2],16)/255/12.92 for i in(1,3,5)]+[1]
def glb(chemin,noeuds,variantes=None):
    """noeuds : [(nom, maillage, [couleurs])]. Sans normales : facettes nettes, fichier léger."""
    B=b''; acc=[];bv=[];mats=[];mesh=[];nod=[]
    def ajoute(a,cible,typ,comp,mm=False):
        nonlocal B
        B+=b'\0'*(-len(B)%4); bv.append({"buffer":0,"byteOffset":len(B),"byteLength":a.nbytes,"target":cible}); B+=a.tobytes()
        d={"bufferView":len(bv)-1,"componentType":comp,"count":a.size//(3 if typ=="VEC3" else 1),"type":typ}
        if mm: d["min"]=a.min(0).tolist(); d["max"]=a.max(0).tolist()
        acc.append(d); return len(acc)-1
    for nom,m,cs in noeuds:
        k=len(mats); mats+=[{"name":f"{nom}-{i}","doubleSided":True,"pbrMetallicRoughness":{"baseColorFactor":lin(c),"metallicFactor":0,"roughnessFactor":.62}} for i,c in enumerate(cs)]
        p={"attributes":{"POSITION":ajoute(m.vertices.astype('<f4'),34962,"VEC3",5126,True)},"indices":ajoute(m.faces.astype('<u4').ravel(),34963,"SCALAR",5125),"material":k}
        if variantes and len(cs)>1: p["extensions"]={"KHR_materials_variants":{"mappings":[{"material":k+i,"variants":[i]} for i in range(len(cs))]}}
        mesh.append({"primitives":[p],"name":nom}); nod.append({"mesh":len(mesh)-1,"name":nom})
    g={"asset":{"version":"2.0","generator":"Georama pieces.py"},"scene":0,"scenes":[{"nodes":list(range(len(nod)))}],"nodes":nod,"meshes":mesh,"materials":mats,"accessors":acc,"bufferViews":bv}
    if variantes: g["extensionsUsed"]=["KHR_materials_variants"]; g["extensions"]={"KHR_materials_variants":{"variants":[{"name":v} for v in variantes]}}
    B+=b'\0'*(-len(B)%4); g["buffers"]=[{"byteLength":len(B)}]; j=json.dumps(g).encode(); j+=b' '*(-len(j)%4)
    open(chemin,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(B))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B),b'BIN\0')+B); print(chemin,sum(len(m.faces) for _,m,_ in noeuds),'triangles')
def debout(m):   # Z vers le haut (mm) -> Y vers le haut (m)
    m=m.copy(); v=m.vertices; m.vertices=np.c_[v[:,0],v[:,2],-v[:,1]]/1000; return m
PIN='#1d5a41'; T=trimesh.transformations
# support : corps de la couleur du socle de la palette, logo contrasté (mêmes couleurs que les images de la boutique)
G={"boreal":("#1a1a1a","#009639"),"sapiniere":("#4F2C1D","#7F7E83"),"arctique":("#7F7E83","#FFFFFF"),"terre":("#4F2C1D","#DBC8B6")}
s=built('support'); glb(OUT+'p-support.glb',[(n,m,[G['boreal'][n=='relief']]) for n,m in s])
glb(OUT+'v-support.glb',[(n,debout(m),[c[n=='relief'] for c in G.values()]) for n,m in s],list(G))
m=built('montages')[0][1]; glb(OUT+'p-montages.glb',[('montages',m,[PIN])]); glb(OUT+'v-montages.glb',[('montages',debout(m),[PIN])])
m=built('gabarit')[0][1]; glb(OUT+'p-gabarit.glb',[('gabarit',m,[PIN])])
# gabarit debout, face de lecture vers l'avant : x -> -x, y -> haut, z -> arrière
g=m.copy(); v=g.vertices; g.vertices=np.c_[-v[:,0],v[:,1],-v[:,2]]/1000; glb(OUT+'v-gabarit.glb',[('gabarit',g,[PIN])])
c=stl('diffuseur/corps'); b=stl('diffuseur/bouchon'); glb(OUT+'p-diffuseur.glb',[('corps',c,[PIN]),('bouchon',b,[PIN])])
b2=b.copy(); b2.apply_transform(T.concatenate_matrices(T.translation_matrix([0,0,79.536]),T.rotation_matrix(np.radians(60),[0,0,1]),T.rotation_matrix(np.pi,[1,0,0]))); glb(OUT+'v-diffuseur.glb',[('corps',debout(c),[PIN]),('bouchon',debout(b2),[PIN])])
j=json.load(open(A+'gabarit/try')); json.dump([x['prism'] for x in j['props']['marques']['shapes']],open('marques.json','w'))
