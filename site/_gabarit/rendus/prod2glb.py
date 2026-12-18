"""apercu3d.json de Georama Production -> GLB à couleurs par sommet (terrain, socle, arbres, objets, repères)."""
import json, base64, sys, numpy as np, trimesh
src, out = sys.argv[1], sys.argv[2]
d = json.load(open(src))
pal = np.array(d["palette"], dtype=np.uint8); W, H = d["W"], d["H"]
# --gamme g [--profil p] : recolore d'après config.GAMMES de Georama Production (même logique que la production)
if "--gamme" in sys.argv:
    import importlib.util
    spec = importlib.util.spec_from_file_location("gconfig", "/home/claude/rendus/prod/gconfig.py"); C = importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
    gam = sys.argv[sys.argv.index("--gamme")+1]; prof = sys.argv[sys.argv.index("--profil")+1] if "--profil" in sys.argv else ""
    G = dict(C.GAMMES[gam]); G["rivieres"] = C.RIVIERES_GAMMES[gam]
    if prof == "ville": G.update(C.VILLE_COULEURS.get(gam, {}))
    hexrgb = lambda h: [int(h.lstrip("#")[i:i+2], 16) for i in (0, 2, 4)]
    pal = np.array([hexrgb(G[k]) if k in G else list(pal[i]) for i, k in enumerate(d["cles"])], dtype=np.uint8)
    d["socle"] = d["cles"].index("socle") if "socle" in d["cles"] else d["socle"]
    # Côtés (socle) des rendus de la boutique : couleur principale de la gamme (1re pastille de « Vos couleurs »), demande d'Anne-Marie du 17 déc.
    PRINC = {"boreal": "#009639", "sapiniere": "#034638", "arctique": "#FFFFFF", "terre": "#DBC8B6"}
    if gam in PRINC: pal[d["socle"]] = hexrgb(PRINC[gam])
b64 = lambda s, dt: np.frombuffer(base64.b64decode(s), dtype=dt)
t = d["terrain"]; nx, ny = t["nx"], t["ny"]
Z = b64(t["z"], "<f4").reshape(ny, nx).astype(np.float64); C = b64(t["c"], np.uint8).reshape(ny, nx)
xs = -W/2 + np.arange(nx)*t["pas_x"]; ys = -H/2 + np.arange(ny)*t["pas_y"]
X, Y = np.meshgrid(xs, ys)
V = np.c_[X.ravel(), Y.ravel(), Z.ravel()]
idx = np.arange(nx*ny).reshape(ny, nx)
a, b, c_, d_ = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()
F = np.r_[np.c_[a, b, c_], np.c_[a, c_, d_]]
cles = d["cles"]
if "--profondeurs" in sys.argv:          # lac en 3 profondeurs (couleurs de la gamme) d'après la hauteur du fond
    eau = C == cles.index("eau"); surf = np.percentile(Z[eau], 97); prof = surf - Z
    fond = eau & (prof > 0.6)
    q1, q2 = np.percentile(prof[fond], [40, 80])
    C = C.copy()
    C[fond & (prof <= q1)] = cles.index("peu_profond"); C[fond & (prof > q1) & (prof <= q2)] = cles.index("mi_profond"); C[fond & (prof > q2)] = cles.index("profond")
col = np.c_[pal[C.ravel()], np.full(nx*ny, 255, np.uint8)]
pieces = []
ter = trimesh.Trimesh(V, F, vertex_colors=col, process=False); pieces.append(ter)
# socle : murs et dessous, couleur du socle
s = np.r_[pal[d["socle"]], 255].astype(np.uint8)
bord = np.r_[idx[0, :], idx[1:, -1], idx[-1, -2::-1], idx[-2:0:-1, 0]]
top = V[bord]; bot = top.copy(); bot[:, 2] = 0
n = len(bord); vv = np.r_[top, bot]; ff = []
for k in range(n):
    k2 = (k+1) % n; ff += [[k, n+k, k2], [k2, n+k, n+k2]]
cen = len(vv); vv = np.r_[vv, [[0, 0, 0]]]; ff += [[n+k, cen, n+(k+1) % n] for k in range(n)]
mur = trimesh.Trimesh(vv, np.array(ff), process=False); mur.visual.vertex_colors = np.tile(s, (len(vv), 1)); mur.fix_normals(); pieces.append(mur)
# arbres
ar = d.get("arbres") or {}
if ar.get("n"):
    g = {k: b64(ar[k], "<f4") for k in "xyzrh"}; ac = b64(ar["c"], np.uint8); ap = b64(ar["p"], np.uint8)
    cone = trimesh.creation.cone(radius=1.0, height=1.0, sections=7)
    boule = trimesh.creation.icosphere(subdivisions=1, radius=1.0)
    vs, fs, cs, off = [], [], [], 0
    for i in range(int(ar["n"])):
        r, h = g["r"][i], g["h"][i]
        if ap[i] == 1:
            m = cone.vertices*[r, r, h] + [g["x"][i], g["y"][i], g["z"][i]-0.2]; f = cone.faces
        else:
            m = boule.vertices*[r, r, h/2] + [g["x"][i], g["y"][i], g["z"][i]+h/2-0.2]; f = boule.faces
        vs.append(m); fs.append(f+off); cs.append(np.tile(np.r_[pal[ac[i]], 255], (len(m), 1))); off += len(m)
    tr = trimesh.Trimesh(np.vstack(vs), np.vstack(fs), process=False); tr.visual.vertex_colors = np.vstack(cs).astype(np.uint8); pieces.append(tr)
# objets (bâtiments, etc.) et repères : maillages v/f déjà en coordonnées de la maquette
for o in (d.get("objets") or []) + (d.get("mobiles") or []):
    if not o.get("v"): continue
    if "--sans-textes" in sys.argv and (o.get("cle") if isinstance(o.get("cle"), str) else cles[o.get("cle", 0)]) in ("texte", "leg"): continue
    v = b64(o["v"], "<f4").reshape(-1, 3).astype(np.float64); f = b64(o["f"], "<u4").reshape(-1, 3)
    if "x" in o and o.get("x") is not None and abs(v[:, 0]).max() < 30 and abs(o["x"]) > 0:
        rot = np.radians(o.get("rotation") or 0); R = np.array([[np.cos(rot), -np.sin(rot), 0], [np.sin(rot), np.cos(rot), 0], [0, 0, 1]])
        v = v @ R.T + [o["x"], o["y"], o["z"]]
    m = trimesh.Trimesh(v, f, process=False); m.visual.vertex_colors = np.tile(np.r_[pal[o.get("c", 1)], 255], (len(v), 1)).astype(np.uint8); pieces.append(m)
sc = trimesh.Scene()
for i, p in enumerate(pieces): sc.add_geometry(p, node_name=f"vc_{i}", geom_name=f"vc_{i}")
sc.export(out); print(out, sum(len(p.faces) for p in pieces), "triangles,", len(d.get("objets") or []), "objets,", len(d.get("mobiles") or []), "repères")
