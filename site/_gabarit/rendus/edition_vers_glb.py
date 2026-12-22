#!/usr/bin/env python3
"""Édition de la boutique : apercu3d.json de Georama Production → un seul modèle .glb avec les quatre palettes (22 déc. 2026).
Usage : python3 edition_vers_glb.py apercu3d.json brut.glb slug [--ville] [--pas 3]
--ville : couleurs des villes (sol beige, parcs, bâtiments, rues), comme MUR_VILLE_GAMMES de l'outil client.
La forme ne dépend pas de la palette : chaque pièce (dessus, socle, conifères, feuillus) a une matière par palette, déclarée avec
KHR_materials_variants ; la page choisit avec variant-name (boreal, sapiniere, arctique, terre). Ensuite : gltf-transform meshopt."""
import json, base64, sys, io, struct
import numpy as np
from PIL import Image
src, dst, slug = sys.argv[1:4]
pas = int(sys.argv[sys.argv.index("--pas") + 1]) if "--pas" in sys.argv else 3
d = json.load(open(src)); W, H, cles = d["W"], d["H"], d["cles"]
hx = lambda h: tuple(int(h.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4))
# Couleurs des filaments : V3_PALETTES, COUL_ARBRE et COUL_FEUILLU de l'outil client (mêmes que Production).
VILLE = "--ville" in sys.argv
NOIR, GRIS, VERT, PIN, BEIGE, BRUN, BLANC, PALE, BLEU, BRUME, REFLEX = "#000000", "#7F7E83", "#009639", "#034638", "#DBC8B6", "#4F2C1D", "#FFFFFF", "#8CC8EC", "#0086D6", "#688197", "#001489"
GAMMES = {"boreal":    dict(socle=VERT, sol=VERT, conifere=PIN, feuillu=VERT, eau=PALE, roc=GRIS, chemins=GRIS, batiments=GRIS, beton=GRIS, parc=VERT),
          "sapiniere": dict(socle=PIN, sol=PIN, conifere=VERT, feuillu=PIN, eau=BLEU, roc=GRIS, chemins=GRIS, batiments=GRIS, beton=GRIS, parc=PIN),
          "arctique":  dict(socle=BLANC, sol=BLANC, conifere=GRIS, feuillu=BLANC, eau=BLEU, roc=GRIS, chemins=REFLEX, batiments=GRIS, beton=GRIS, parc=BLANC),
          "terre":     dict(socle=BEIGE, sol=BEIGE, conifere=PIN, feuillu=BRUN, eau=BRUME, roc=BRUN, chemins=BRUN, batiments=BRUN, beton=GRIS, parc=BEIGE)}
for g in GAMMES: GAMMES[g]["pistes"] = BLEU if g == "arctique" else BLANC   # Arctique : à comparer aux photos de Production
if VILLE:
    GAMMES["boreal"].update(sol=BEIGE, chemins=NOIR); GAMMES["sapiniere"].update(sol=BEIGE, conifere=PIN, chemins=NOIR, parc=VERT); GAMMES["terre"].update(parc=BLANC)
FONDS = {"haut_fond": PALE, "peu_profond": BLEU, "mi_profond": BLEU, "profond": REFLEX, "fosse": NOIR}
def palette(g):
    P = np.array([list(c) for c in d["palette"]] + [[0, 0, 0]] * (256 - len(d["palette"])), np.uint8); G = GAMMES[g]
    role = {"terrain": "sol", "foret": "sol", "socle": "socle", "roc": "roc", "chemins": "chemins", "sentiers": "chemins", "pistes": "pistes", "parc": "parc", "batiments": "batiments", "beton": "beton", "arbres": "conifere", "coniferes": "conifere", "feuillus": "feuillu", "eau": "eau", "rivieres": "eau"}
    for i, k in enumerate(cles):
        if k in role: P[i] = hx(G[role[k]])
        elif k in FONDS: P[i] = hx(FONDS[k])
    return P
b64 = lambda s, t: np.frombuffer(base64.b64decode(s), dtype=t)
t = d["terrain"]; nx, ny = t["nx"], t["ny"]
Z = b64(t["z"], "<f4").reshape(ny, nx).astype("f8"); C = b64(t["c"], np.uint8).reshape(ny, nx)
connues = {"terrain", "foret", "feuillus", "coniferes", "arbres", "eau", "rivieres", "socle", "roc", "chemins", "sentiers", "pistes", "parc", "batiments", "beton", *FONDS}
autres = {cles[i] for i in np.unique(C)} - connues
if autres: print("ATTENTION, couleurs gardées de la gamme Boréal :", autres)
def png(g):
    im = Image.fromarray(C, "P"); im.putpalette(palette(g).ravel().tolist()); f = io.BytesIO(); im.save(f, "PNG", optimize=True); return f.getvalue()
k = 1.2 / max(W, H); monde = lambda x, y, z: np.stack([x * k, z * k, -y * k], -1).astype("<f4")
ix = np.unique(np.r_[np.arange(0, nx, pas), nx - 1]); iy = np.unique(np.r_[np.arange(0, ny, pas), ny - 1])
xs = -W / 2 + ix * t["pas_x"]; ys = -H / 2 + iy * t["pas_y"]; Zs = Z[np.ix_(iy, ix)]; X, Y = np.meshgrid(xs, ys)
P1 = monde(X.ravel(), Y.ravel(), Zs.ravel()); gy, gx = np.gradient(Zs, ys, xs)
n = np.stack([-gx, np.ones_like(gx), gy], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); N1 = n.reshape(-1, 3).astype("<f4")
U, V = np.meshgrid((ix + .5) / nx, (iy + .5) / ny); UV = np.stack([U.ravel(), V.ravel()], -1).astype("<f4")
q = np.arange(len(P1)).reshape(len(iy), len(ix)); a, b, c, e = q[:-1, :-1].ravel(), q[:-1, 1:].ravel(), q[1:, 1:].ravel(), q[1:, :-1].ravel()
I1 = np.r_[np.c_[a, b, c], np.c_[a, c, e]].astype("<u4").ravel()
# socle : quatre murs et le dessous
Ps, Ns, Is, off = [], [], [], 0
def piece(P, N, I):
    global off
    Ps.append(P); Ns.append(np.broadcast_to(np.array(N, "<f4"), P.shape)); Is.append(np.asarray(I).ravel() + off); off += len(P)
for bx, by, bz, nn in ((xs, ys[0] + 0 * xs, Zs[0], (0, 0, 1)), (xs[-1] + 0 * ys, ys, Zs[:, -1], (1, 0, 0)), (xs[::-1], ys[-1] + 0 * xs, Zs[-1, ::-1], (0, 0, -1)), (xs[0] + 0 * ys, ys[::-1], Zs[::-1, 0], (-1, 0, 0))):
    m = len(bx); j = np.arange(m - 1); piece(np.r_[monde(bx, by, 0 * bx), monde(bx, by, bz)], nn, np.r_[np.c_[j, j + 1, j + 1 + m], np.c_[j, j + 1 + m, j + m]])
piece(monde(xs[[0, -1, -1, 0]], ys[[0, 0, -1, -1]], np.zeros(4)), (0, -1, 0), [[0, 2, 1], [0, 3, 2]])
socle = (np.vstack(Ps), np.vstack(Ns), np.concatenate(Is))
# arbres : cônes à 5 côtés
ar = d.get("arbres") or {}; ac = b64(ar["c"], np.uint8) if ar.get("n") else np.zeros(0, np.uint8); g = {s: b64(ar[s], "<f4") for s in "xyzrh"} if len(ac) else {}
def arbres(sel):
    na = int(sel.sum())
    if not na: return None
    x, y, z, r, h = (g[s][sel] for s in "xyzrh"); u = np.arange(5) * 2 * np.pi / 5
    base = np.stack([x[:, None] + r[:, None] * np.cos(u), y[:, None] + r[:, None] * np.sin(u), np.repeat(z[:, None] - .2, 5, 1)], -1)
    v = np.concatenate([np.stack([x, y, z + h], -1)[:, None], base], 1).reshape(-1, 3)
    nl = np.r_[[[0, 1, 0]], np.stack([np.cos(u), 0 * u + .45, -np.sin(u)], -1)]; nl /= np.linalg.norm(nl, axis=1, keepdims=True)
    f = np.array([[0, i + 1, (i + 1) % 5 + 1] for i in range(5)]).ravel()
    return monde(v[:, 0], v[:, 1], v[:, 2]), np.tile(nl, (na, 1)).astype("<f4"), (np.arange(na)[:, None] * 6 + f).ravel()
con = arbres(np.isin(ac, [cles.index("coniferes"), cles.index("arbres")])); feu = arbres(ac == cles.index("feuillus"))
M, vues, acces = [], [], []
def ajouter(x, cible=None):
    x = x.tobytes() if hasattr(x, "tobytes") else x; o = sum(map(len, M)); M.append(x + b"\0" * (-len(x) % 4)); v = {"buffer": 0, "byteOffset": o, "byteLength": len(x)}
    if cible: v["target"] = cible
    vues.append(v); return len(vues) - 1
def acc(x, typ, comp, cible=34962, bornes=False):
    v = {"bufferView": ajouter(np.ascontiguousarray(x), cible), "componentType": comp, "count": len(x), "type": typ}
    if bornes: v["min"], v["max"] = x.min(0).tolist(), x.max(0).tolist()
    acces.append(v); return len(acces) - 1
lin = lambda h: [round(float(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4), 5) for x in np.array(hx(h)) / 255] + [1]
mat = lambda nom, h: {"name": nom, "pbrMetallicRoughness": {"baseColorFactor": lin(h), "metallicFactor": 0, "roughnessFactor": .85}}
noms = list(GAMMES); mats, images = [], []
def matieres(nom, cle=None):
    """Une matière par palette ; renvoie l'index de la première (Boréal) et les correspondances des variantes."""
    d0 = len(mats)
    for i, gg in enumerate(noms):
        if cle: mats.append(mat(f"{nom}-{gg}", GAMMES[gg][cle]))
        else:
            images.append({"bufferView": ajouter(png(gg)), "mimeType": "image/png"})
            mats.append({"name": f"{nom}-{gg}", "pbrMetallicRoughness": {"baseColorTexture": {"index": i}, "metallicFactor": 0, "roughnessFactor": .85}})
    return d0, {"KHR_materials_variants": {"mappings": [{"material": d0 + i, "variants": [i]} for i in range(len(noms))]}}
m0, v0 = matieres("dessus")
prims = [{"attributes": {"POSITION": acc(P1, "VEC3", 5126, bornes=True), "NORMAL": acc(N1, "VEC3", 5126), "TEXCOORD_0": acc(UV, "VEC2", 5126)}, "indices": acc(I1, "SCALAR", 5125, 34963), "material": m0, "extensions": v0}]
for nom, cle, p in (("socle", "socle", socle), ("conifere", "conifere", con), ("feuillu", "feuillu", feu)):
    if p is None: continue
    m0, v0 = matieres(nom, cle)
    prims.append({"attributes": {"POSITION": acc(p[0], "VEC3", 5126, bornes=True), "NORMAL": acc(p[1], "VEC3", 5126)}, "indices": acc(p[2].astype("<u4"), "SCALAR", 5125, 34963), "material": m0, "extensions": v0})
# bâtiments, ponts et viaducs (objets de Production), sans normales : l'afficheur les dessine à facettes ; noms de lieux exclus
for o in d.get("objets") or []:
    cle = o["cle"]
    if cle == "texte" or not o.get("v"): continue
    if cle not in GAMMES["boreal"]: print("ATTENTION, objet ignoré :", cle); continue
    v = b64(o["v"], "<f4").reshape(-1, 3); m0, v0 = matieres(cle, cle)
    prims.append({"attributes": {"POSITION": acc(monde(v[:, 0], v[:, 1], v[:, 2]), "VEC3", 5126, bornes=True)}, "indices": acc(b64(o["f"], "<u4"), "SCALAR", 5125, 34963), "material": m0, "extensions": v0})
j = json.dumps({"asset": {"version": "2.0", "generator": "Georama edition_vers_glb.py"}, "extensionsUsed": ["KHR_materials_variants"], "extensions": {"KHR_materials_variants": {"variants": [{"name": x} for x in noms]}}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": slug}], "meshes": [{"primitives": prims}], "materials": mats,
    "textures": [{"source": i, "sampler": 0} for i in range(len(noms))], "images": images, "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
    "buffers": [{"byteLength": sum(map(len, M))}], "bufferViews": vues, "accessors": acces}, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); bn = b"".join(M)
open(dst, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(bn)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(bn), 0x4E4942) + bn)
print("triangles", sum(acces[p["indices"]]["count"] for p in prims) // 3, "octets", 28 + len(j) + len(bn))
