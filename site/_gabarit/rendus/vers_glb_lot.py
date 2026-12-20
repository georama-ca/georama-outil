#!/usr/bin/env python3
"""Lot de maillages quantifiés exportés de l'outil (un seul .bin, en-tête JSON de 4 096 octets) → un GLB par clé.
Usage : python3 vers_glb_lot.py lot.bin dossier_sortie   (puis gltf-transform meshopt sur chaque fichier)"""
import json, sys, subprocess, pathlib, struct
import numpy as np
src, sortie = sys.argv[1], pathlib.Path(sys.argv[2]); sortie.mkdir(exist_ok=True)
brut = open(src, "rb").read(); idx = json.loads(brut[:4096].decode().strip()); base = 4096
ici = pathlib.Path(__file__).resolve().parent
for cle, o in idx.items():
    n = o["n"]
    P = np.frombuffer(brut, "<i2", 3 * n, base + o["p"]).reshape(n, 3).astype("<f4") / 32767 * 0.8
    N = np.frombuffer(brut, "i1", 3 * n, base + o["nn"]).reshape(n, 3).astype("<f4") / 127
    C4 = np.frombuffer(brut, "u1", 4 * n, base + o["c"]).reshape(n, 4)
    C = C4[:, :3].astype("<f4") / 255; C[:, 0] += np.where(C4[:, 3] > 127, 2.0, 0.0)
    tete = json.dumps({"n": n, "uK": o["uK"], "w": o["w"]}).ljust(1024).encode()
    b = sortie / f"{cle}.bin"; b.write_bytes(tete + P.tobytes() + N.astype("<f4").tobytes() + C.astype("<f4").tobytes())
    t = sortie / f"{cle}.png"; t.write_bytes(brut[base + o["png"]: base + o["png"] + o["pngLen"]])
    print(cle, subprocess.run([sys.executable, str(ici / "vers_glb_outil.py"), str(b), str(t), str(sortie / f"{cle}-brut.glb")], capture_output=True, text=True).stdout.strip())
    b.unlink()
