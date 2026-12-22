#!/usr/bin/env python3
"""apercu3d.json de Georama Production → GLB léger pour les pages du site (model-viewer).
Usage : python3 prod_vers_glb_web.py apercu3d.json sortie-brut.glb [--pas 4] [--arbres 3] [--socle #009639] [--couleur eau=#8CC8EC]
Terrain allégé (1 point sur --pas) avec ses couleurs en texture pleine résolution ; socle, arbres (1 sur --arbres,
en pyramides) et repères en couleur par sommet. Ensuite : gltf-transform meshopt."""
import json, base64, sys, io, struct
import numpy as np
from PIL import Image
src, dst = sys.argv[1:3]
opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
pas, ka, socle_hex = int(opt("--pas", 4)), int(opt("--arbres", 3)), opt("--socle", "")
d = json.load(open(src)); pal = np.array(d["palette"], dtype=np.uint8); W, H = d["W"], d["H"]
pal = pal.copy()
for i, arg in enumerate(sys.argv):                    # --couleur eau=#8CC8EC (répétable) : remplace une couleur de la palette
    if arg == "--couleur":
        cle, hx = sys.argv[i + 1].split("="); pal[d["cles"].index(cle)] = [int(hx.lstrip("#")[j:j + 2], 16) for j in (0, 2, 4)]
b64 = lambda s, dt: np.frombuffer(base64.b64decode(s), dtype=dt)
t = d["terrain"]; nx, ny = t["nx"], t["ny"]
Z = b64(t["z"], "<f4").reshape(ny, nx).astype(np.float64); C = b64(t["c"], np.uint8).reshape(ny, nx)
k = 1.2 / max(W, H)                                   # plus grand côté = 1,2 unité, comme les modèles de l'outil
def monde(x, y, z): return np.stack([x * k, z * k, -y * k], axis=-1).astype("<f4")   # mm (x, y, z haut) → glTF (y haut)
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype("<f4")
# terrain allégé
ix = np.unique(np.r_[np.arange(0, nx, pas), nx - 1]); iy = np.unique(np.r_[np.arange(0, ny, pas), ny - 1])
xs = -W / 2 + ix * t["pas_x"]; ys = -H / 2 + iy * t["pas_y"]; Zs = Z[np.ix_(iy, ix)]
X, Y = np.meshgrid(xs, ys); P1 = monde(X.ravel(), Y.ravel(), Zs.ravel())
gy, gx = np.gradient(Zs, ys, xs); n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
N1 = np.stack([n[..., 0].ravel(), n[..., 2].ravel(), -n[..., 1].ravel()], -1).astype("<f4")
U, V = np.meshgrid(ix / (nx - 1), iy / (ny - 1)); UV1 = np.stack([U.ravel(), V.ravel()], -1).astype("<f4")
mx, my = len(ix), len(iy); idx = np.arange(mx * my).reshape(my, mx)
a, b, c, e = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()
DECOUPE = bool((C == 255).any())                     # territoire découpé (MRC, municipalité, lots) : 255 = hors territoire
if DECOUPE:
    Ms = C[np.ix_(iy, ix)] != 255
    garde = (Ms[:-1, :-1] & Ms[:-1, 1:] & Ms[1:, 1:] & Ms[1:, :-1])
    gq = garde.ravel(); I1 = np.r_[np.c_[a, b, c][gq], np.c_[a, c, e][gq]].astype("<u4").ravel()
else:
    I1 = np.r_[np.c_[a, b, c], np.c_[a, c, e]].astype("<u4").ravel()
pal_img = np.vstack([pal, np.zeros((256 - len(pal), 3), np.uint8)]); pal_img[255] = pal[d["socle"]]
tamp = io.BytesIO(); Image.fromarray(pal_img[C]).save(tamp, "PNG", optimize=False); img = tamp.getvalue()
# couleur par sommet : socle, arbres, repères
Ps, Ns, Cs, Is, off = [], [], [], [], 0
def piece(P, N, col, I):
    global off
    Ps.append(P); Ns.append(N); Cs.append(np.broadcast_to(lin(np.asarray(col, "f8") / 255), (len(P), 3)).astype("<f4") if np.ndim(col) == 1 else lin(col / 255.0)); Is.append(I + off); off += len(P)
cs = np.array([int(socle_hex.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)]) if socle_hex else pal[d["socle"]]
if DECOUPE:                                           # murs et dessous des cases au bord du territoire
    qy, qx = garde.shape
    for r_ in range(qy):
        for c_ in range(qx):
            if not garde[r_, c_]: continue
            coins = [(r_, c_), (r_, c_ + 1), (r_ + 1, c_ + 1), (r_ + 1, c_)]
            voisins = [(r_ - 1, c_), (r_, c_ + 1), (r_ + 1, c_), (r_, c_ - 1)]
            for k_ in range(4):
                vr, vc = voisins[k_]
                if 0 <= vr < qy and 0 <= vc < qx and garde[vr, vc]: continue
                (r0, c0), (r1, c1) = coins[k_], coins[(k_ + 1) % 4]
                q = monde(np.array([xs[c0], xs[c1], xs[c1], xs[c0]]), np.array([ys[r0], ys[r1], ys[r1], ys[r0]]), np.array([Zs[r0, c0], Zs[r1, c1], 0, 0]))
                nn = np.cross(q[1] - q[0], q[3] - q[0]); nn = nn / (np.linalg.norm(nn) or 1)
                piece(q, np.tile(nn, (4, 1)).astype("<f4"), cs, np.array([0, 2, 1, 0, 3, 2, 0, 1, 2, 0, 2, 3]))
    bas = garde.ravel(); qa, qb, qc, qe = a[bas], b[bas], c[bas], e[bas]
    PB = P1.copy(); PB[:, 1] = 0
    piece(PB, np.tile([0, -1, 0], (len(PB), 1)).astype("<f4"), cs, np.r_[np.c_[qa, qc, qb], np.c_[qa, qe, qc]].ravel())
bx = np.r_[xs, np.full(my - 2, xs[-1]), xs[::-1], np.full(my - 2, xs[0])]; by = np.r_[np.full(mx, ys[0]), ys[1:-1], np.full(mx, ys[-1]), ys[-2:0:-1]]
bz = np.r_[Zs[0, :], Zs[1:-1, -1], Zs[-1, ::-1], Zs[-2:0:-1, 0]]; m = len(bx)
for j in (range(m) if not DECOUPE else []):          # murs : un quadrilatère par segment, normales à plat
    j2 = (j + 1) % m; q = monde(np.array([bx[j], bx[j2], bx[j2], bx[j]]), np.array([by[j], by[j2], by[j2], by[j]]), np.array([bz[j], bz[j2], 0, 0]))
    nn = np.cross(q[1] - q[0], q[3] - q[0]); nn = nn / (np.linalg.norm(nn) or 1)
    piece(q, np.tile(nn, (4, 1)).astype("<f4"), cs, np.array([0, 2, 1, 0, 3, 2]))
q = monde(np.array([xs[0], xs[-1], xs[-1], xs[0]]), np.array([ys[0], ys[0], ys[-1], ys[-1]]), np.zeros(4))
if not DECOUPE: piece(q, np.tile([0, -1, 0], (4, 1)).astype("<f4"), cs, np.array([0, 1, 2, 0, 2, 3]))
ar = d.get("arbres") or {}
if ar.get("n"):
    g = {q: b64(ar[q], "<f4")[::ka] for q in "xyzrh"}; ac = b64(ar["c"], np.uint8)[::ka]; na = len(ac)
    r = g["r"] * (ka ** 0.5) * 0.9; ang = np.array([0, 2.0944, 4.18879])
    base = np.stack([np.stack([g["x"] + r * np.cos(u), g["y"] + r * np.sin(u), g["z"] - 0.2], -1) for u in ang], 1)
    apex = np.stack([g["x"], g["y"], g["z"] + g["h"]], -1)[:, None, :]
    v = np.concatenate([apex, base], 1).reshape(-1, 3); P = monde(v[:, 0], v[:, 1], v[:, 2])
    nl = np.concatenate([np.tile([[0, 0, 1.0]], (na, 1))[:, None, :], np.stack([np.stack([np.cos(u) * np.ones(na), np.sin(u) * np.ones(na), 0.35 * np.ones(na)], -1) for u in ang], 1)], 1).reshape(-1, 3)
    nl /= np.linalg.norm(nl, axis=1, keepdims=True); N = np.stack([nl[:, 0], nl[:, 2], -nl[:, 1]], -1).astype("<f4")
    o4 = (np.arange(na) * 4)[:, None]; I = (o4 + np.array([0, 1, 2, 0, 2, 3, 0, 3, 1])).ravel()
    piece(P, N, np.repeat(pal[ac].astype("f8"), 4, 0), I)
cles = d["cles"]
cle_de = lambda o: o.get("cle") if isinstance(o.get("cle"), str) else cles[o.get("cle", 0)]
leg_bb = None                                         # --sans-legende : retire la plaque de légende et ses textes
if "--sans-legende" in sys.argv:
    for o in d.get("objets") or []:
        if cle_de(o) == "socle" and o.get("v"):
            vv = b64(o["v"], "<f4").reshape(-1, 3); leg_bb = (vv[:, 0].min() - 1, vv[:, 0].max() + 1, vv[:, 1].min() - 1, vv[:, 1].max() + 1)
for o in (d.get("objets") or []) + (d.get("mobiles") or []):
    if leg_bb and cle_de(o) in ("socle", "limites", "urbanisation"): continue
    if not o.get("v"): continue
    cle = o.get("cle") if isinstance(o.get("cle"), str) else cles[o.get("cle", 0)]
    if cle in ("leg",) or (cle == "texte" and "--textes" not in sys.argv): continue
    v = b64(o["v"], "<f4").reshape(-1, 3).astype("f8"); f = b64(o["f"], "<u4").reshape(-1, 3)
    if o.get("x") is not None and abs(v[:, 0]).max() < 30 and abs(o["x"]) > 0:
        rot = np.radians(o.get("rotation") or 0); R = np.array([[np.cos(rot), -np.sin(rot), 0], [np.sin(rot), np.cos(rot), 0], [0, 0, 1]]); v = v @ R.T + [o["x"], o["y"], o["z"]]
    if cle == "texte" and "--texte-z" in sys.argv: v = v + [0, 0, float(opt("--texte-z", 0))]
    tri = v[f]
    if leg_bb is not None and cle == "texte":
        cg = tri.mean(axis=1); hors = ~((cg[:, 0] > leg_bb[0]) & (cg[:, 0] < leg_bb[1]) & (cg[:, 1] > leg_bb[2]) & (cg[:, 1] < leg_bb[3])); tri = tri[hors]
    nn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); nn /= (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12)
    P = monde(tri.reshape(-1, 3)[:, 0], tri.reshape(-1, 3)[:, 1], tri.reshape(-1, 3)[:, 2]); nn = np.repeat(nn, 3, 0)
    piece(P, np.stack([nn[:, 0], nn[:, 2], -nn[:, 1]], -1).astype("<f4"), pal[o.get("c", 1)], np.arange(len(P)))
P2, N2, C2, I2 = np.vstack(Ps), np.vstack(Ns), np.vstack(Cs), np.concatenate(Is).astype("<u4")
morceaux, vues, acces = [], [], []
def ajouter(b, cible=None):
    b = b.tobytes() if hasattr(b, "tobytes") else b; debut = sum(len(x) for x in morceaux); morceaux.append(b + b"\0" * ((4 - len(b) % 4) % 4))
    v = {"buffer": 0, "byteOffset": debut, "byteLength": len(b)}
    if cible: v["target"] = cible
    vues.append(v); return len(vues) - 1
def acc(tb, typ, comp, cible=34962, bornes=False):
    dd = {"bufferView": ajouter(np.ascontiguousarray(tb), cible), "componentType": comp, "count": len(tb), "type": typ}
    if bornes: dd["min"], dd["max"] = tb.min(axis=0).tolist(), tb.max(axis=0).tolist()
    acces.append(dd); return len(acces) - 1
prims = [{"attributes": {"POSITION": acc(P1, "VEC3", 5126, bornes=True), "NORMAL": acc(N1, "VEC3", 5126), "TEXCOORD_0": acc(UV1, "VEC2", 5126)}, "indices": acc(I1, "SCALAR", 5125, 34963), "material": 0},
         {"attributes": {"POSITION": acc(P2, "VEC3", 5126, bornes=True), "NORMAL": acc(N2, "VEC3", 5126), "COLOR_0": acc(C2, "VEC3", 5126)}, "indices": acc(I2, "SCALAR", 5125, 34963), "material": 1}]
vi = ajouter(img)
gltf = {"asset": {"version": "2.0", "generator": "Georama prod_vers_glb_web.py"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": "maquette"}],
        "meshes": [{"primitives": prims, "name": "maquette"}],
        "materials": [{"name": "dessus", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.85}}, {"name": "couleurs", "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.85}}],
        "textures": [{"source": 0, "sampler": 0}], "images": [{"bufferView": vi, "mimeType": "image/png"}], "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
        "buffers": [{"byteLength": sum(len(x) for x in morceaux)}], "bufferViews": vues, "accessors": acces}
j = json.dumps(gltf, separators=(",", ":")).encode(); j += b" " * ((4 - len(j) % 4) % 4); binaire = b"".join(morceaux)
with open(dst, "wb") as f:
    f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(binaire))); f.write(struct.pack("<II", len(j), 0x4E4F534A)); f.write(j); f.write(struct.pack("<II", len(binaire), 0x004E4942)); f.write(binaire)
print(json.dumps({"terrain": len(I1) // 3, "reste": len(I2) // 3, "arbres": int(ar.get("n", 0)) // ka, "octets": 28 + len(j) + len(binaire), "zmax": float(Z.max()), "zmin": float(Z.min())}))
