#!/usr/bin/env python3
"""Maillage exporté de l'outil client Georama (vue 3D) → GLB.
Usage : python3 vers_glb_outil.py modele.bin texture.png sortie.glb
Le .bin : 1024 octets d'en-tête JSON, puis P, N, C (Float32, 3 par sommet, triangles non indexés).
Sommets du dessus : rouge + 2 (ils reçoivent la texture peinte, uv = (x + 0,5 ; 0,5 + z·uK)), les autres gardent leur couleur."""
import json, struct, sys, io
import numpy as np
from PIL import Image

src, tex, dst = sys.argv[1:4]
brut = open(src, "rb").read()
tete = json.loads(brut[:1024].decode().strip())
n = tete["n"]
a = np.frombuffer(brut, dtype="<f4", offset=1024).reshape(3, n, 3)
P, N, C = a[0], a[1], a[2].copy()
dessus = C[:, 0] > 1.5
tri_dessus = dessus.reshape(-1, 3).all(axis=1)          # un triangle est « dessus » si ses 3 sommets le sont
masque = np.repeat(tri_dessus, 3)

def srgb_lin(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype("<f4")

def indexer(*tableaux):
    cle = np.hstack([np.round(t, 5) for t in tableaux])
    _, premier, inverse = np.unique(cle, axis=0, return_index=True, return_inverse=True)
    return [t[premier] for t in tableaux], inverse.astype("<u4").ravel()

# Primitive 1 : dessus texturé
P1, N1 = P[masque], N[masque]
UV1 = np.stack([P1[:, 0] + 0.5, 0.5 + P1[:, 2] * tete["uK"]], axis=1).astype("<f4")
(P1, N1, UV1), I1 = indexer(P1, N1, UV1)
# Primitive 2 : côtés, socle, cadre, arbres, bâtiments (couleur par sommet)
P2, N2, C2 = P[~masque], N[~masque], C[~masque]
C2 = np.where(C2[:, :1] > 1.5, C2 - np.array([2, 0, 0], "<f4"), C2)
(P2, N2, C2), I2 = indexer(P2, N2, C2)
C2 = srgb_lin(C2)

im = Image.open(tex).convert("RGB")
tampon_img = io.BytesIO(); im.save(tampon_img, "JPEG", quality=88); img = tampon_img.getvalue()

morceaux, vues, acces = [], [], []
def ajouter(donnees, cible=None):
    b = donnees.tobytes() if hasattr(donnees, "tobytes") else donnees
    debut = sum(len(m) for m in morceaux)
    morceaux.append(b + b"\0" * ((4 - len(b) % 4) % 4))
    v = {"buffer": 0, "byteOffset": debut, "byteLength": len(b)}
    if cible: v["target"] = cible
    vues.append(v); return len(vues) - 1
def acc(t, typ, comp, cible=34962, bornes=False):
    v = ajouter(np.ascontiguousarray(t), cible)
    d = {"bufferView": v, "componentType": comp, "count": len(t), "type": typ}
    if bornes: d["min"], d["max"] = t.min(axis=0).tolist(), t.max(axis=0).tolist()
    acces.append(d); return len(acces) - 1

prims = []
prims.append({"attributes": {"POSITION": acc(P1, "VEC3", 5126, bornes=True), "NORMAL": acc(N1, "VEC3", 5126), "TEXCOORD_0": acc(UV1, "VEC2", 5126)},
              "indices": acc(I1, "SCALAR", 5125, 34963), "material": 0})
if len(I2):
    prims.append({"attributes": {"POSITION": acc(P2, "VEC3", 5126, bornes=True), "NORMAL": acc(N2, "VEC3", 5126), "COLOR_0": acc(C2, "VEC3", 5126)},
                  "indices": acc(I2, "SCALAR", 5125, 34963), "material": 1})
vue_img = ajouter(img)
gltf = {
    "asset": {"version": "2.0", "generator": "Georama vers_glb_outil.py"},
    "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": "maquette"}],
    "meshes": [{"primitives": prims, "name": "maquette"}],
    "materials": [
        {"name": "dessus", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.85}},
        {"name": "couleurs", "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.85}},
    ],
    "textures": [{"source": 0, "sampler": 0}], "images": [{"bufferView": vue_img, "mimeType": "image/jpeg"}],
    "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
    "buffers": [{"byteLength": sum(len(m) for m in morceaux)}], "bufferViews": vues, "accessors": acces,
}
j = json.dumps(gltf, separators=(",", ":")).encode(); j += b" " * ((4 - len(j) % 4) % 4)
binaire = b"".join(morceaux)
with open(dst, "wb") as f:
    f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(binaire)))
    f.write(struct.pack("<II", len(j), 0x4E4F534A)); f.write(j)
    f.write(struct.pack("<II", len(binaire), 0x004E4942)); f.write(binaire)
print(json.dumps({"triangles": n // 3, "dessus": [len(P1), len(I1) // 3], "couleurs": [len(P2), len(I2) // 3], "octets": 28 + len(j) + len(binaire)}))
