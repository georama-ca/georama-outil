"""Logo compact de l'en-tête et du pied (17 déc. 2026) : picto plus petit, texte plus gros.
Lit logo-georama-mt.svg et logo-georama-fonce-mt.svg (picto et GEORAMA), refait le slogan plus gros,
et écrit logo-georama-compact.svg et logo-georama-compact-fonce.svg dans site/img.
Version anglaise (v0.93) : même dessin avec « TOPOGRAPHIC MODEL », fichiers -en.svg (pages /en/)."""
import re
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

IMG = Path(__file__).resolve().parent.parent / "img"
POLICE = "/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf"
CAP = 28.0          # hauteur de capitale du slogan (25,55 dans le grand logo)
BASE_SLOGAN = 572.0 # ligne de base du slogan
X0, X1 = 652.0, 1344.0  # même largeur optique que GEORAMA (voir correction du 17 déc.)
ECHELLE_PICTO = 0.64

f = instantiateVariableFont(TTFont(POLICE), {"wght": 600})
gs = f.getGlyphSet(); cmap = f.getBestCmap(); sc = CAP / f["OS/2"].sCapHeight
def dessiner_slogan(texte):
    noms = [cmap[ord(c)] for c in texte]
    def encre(n):
        bp = BoundsPen(gs); gs[n].draw(bp); return bp.bounds
    G = encre(noms[0])[0] * sc; D = encre(noms[-1])[2] * sc
    av = [gs[n].width * sc for n in noms]
    t = ((X1 - X0) - (sum(av[:-1]) - G + D)) / (len(noms) - 1)
    cmds = []; x = X0 - G
    for n, a in zip(noms, av):
        pen = SVGPathPen(gs); gs[n].draw(TransformPen(pen, (sc, 0, 0, -sc, x, BASE_SLOGAN))); cmds.append(pen.getCommands()); x += a + t
    print("interlettre du slogan", texte, round(t, 2))
    return " ".join(c for c in cmds if c)
SLOGANS = {"": ("MAQUETTE TOPOGRAPHIQUE", "Georama, maquette topographique"), "-en": ("TOPOGRAPHIC MODEL", "Georama, topographic model")}

# Bloc de texte : haut de GEORAMA 413,45, bas du slogan (Q) environ BASE_SLOGAN + 6 ; picto centré dessus
haut, bas = 413.45, BASE_SLOGAN + 6
centre_y = (haut + bas) / 2
cx, cy = 427.0, 496.33          # centre du picto d'origine
droite = 641 - 42               # bord droit du picto (trait compris)
demi_l = (266 + 14) / 2 * ECHELLE_PICTO
tx = droite - demi_l - cx * ECHELLE_PICTO
ty = centre_y - cy * ECHELLE_PICTO
gauche = droite - 2 * demi_l
vb = (round(gauche - 4, 1), round(haut - 14, 1), round(1357 - gauche + 4, 1), round(bas - haut + 26, 1))

for (source, sortie, coul), (suffixe, (texte, titre)) in [(f, l) for f in (("logo-georama-mt.svg", "logo-georama-compact.svg", "#93AA5F"),
                             ("logo-georama-fonce-mt.svg", "logo-georama-compact-fonce.svg", "#62733D")) for l in SLOGANS.items()]:
    slogan = dessiner_slogan(texte)
    sortie = sortie.replace(".svg", suffixe + ".svg")
    s = (IMG / source).read_text()
    chemins = re.findall(r"<path [^>]*></path>", s)
    picto, mot = chemins[:3], chemins[3]
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb[0]} {vb[1]} {vb[2]} {vb[3]}" width="{vb[2]}" height="{vb[3]}" role="img" aria-label="{titre}">'
           f'<title>{titre}</title>\n'
           f'<g transform="translate({tx:.2f} {ty:.2f}) scale({ECHELLE_PICTO})">' + "".join(picto) + '</g>\n'
           + mot + f'\n<path d="{slogan}" fill="{coul}"></path>\n</svg>\n')
    (IMG / sortie).write_text(svg)
    print("écrit", sortie, vb)
