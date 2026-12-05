"""Rogue chibi torse nu, un chaudron devant lui (pudique) — génération du modèle 3D.

Corps volontairement lisse, sans détail anatomique : le chaudron recouvre entièrement
le bassin. Réutilise la tête et les outils de ../../rogue-tasse/sources/modele.py.

Repère : X = droite/gauche, Y = devant (visage), Z = haut. Unités : millimètres.
Usage : python3 modele_chaudron.py <dossier_de_sortie>
"""
import os, sys
import numpy as np
import trimesh

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                "..", "..", "rogue-tasse", "sources"))
import modele as M
from modele import ell, tube, union, diff, cyl_z, box, rotation_matrix


def build():
    HC = (0.0, 0.0, 59.0)                 # centre de la tête
    HR = (22.0, 21.0, 22.5)
    head, nose, black_face = M.tete(HC, HR)

    # ---- Corps nu, lisse (aucun détail) ------------------------------------ #
    chest = ell((0, 0, 28.0), (16.0, 10.5, 10.5))
    pelvis = ell((0, 0, 16.5), (13.0, 9.5, 8.0))
    neck = M.cyl_z((0, 0, 37.5), 6.0, 8.0)
    legs, feet = [], []
    for s in (-1, 1):
        legs.append(M.cyl_z((s * 6.0, 0, 7.0), 5.4, 14.0))
        feet.append(ell((s * 6.0, 3.5, 3.0), (5.9, 8.5, 3.4), 4))
    body = union([chest, pelvis, neck] + legs + feet)

    # ---- Chaudron ----------------------------------------------------------- #
    DZ = -2.5                                      # descend le chaudron : pieds courts
    PC = (0.0, 16.0, 18.0 + DZ)                         # centre de la panse
    belly = ell(PC, (13.2, 13.2, 12.0), 5)
    top_cut = box(extents=(60, 60, 20))                      # coupe le haut de la panse
    top_cut.apply_translation((0, 16, 27.5 + DZ + 10))
    belly = diff(belly, top_cut)
    rim = M.cyl_z((0, 16, 27.2 + DZ), 9.6, 2.4)
    mouth = M.cyl_z((0, 16, 27.2 + DZ + 0.4), 7.2, 3.0)
    pot = diff(union([belly, rim]), mouth)
    pot_legs = []
    for ang in (55, 125, 270):                      # trois pieds, comme un vrai chaudron
        a = np.radians(ang)
        pot_legs.append(M.cyl_z((9.0 * np.cos(a), 16 + 9.0 * np.sin(a), 6.5), 2.9, 13.0, 32))
    handles = []
    for s in (-1, 1):
        h = trimesh.creation.torus(major_radius=3.5, minor_radius=1.4,
                                   major_sections=40, minor_sections=20)
        h.apply_transform(rotation_matrix(np.pi / 2, [0, 1, 0]))     # anneau dans le plan YZ
        h.apply_translation((s * 14.0, 16.0, 21.0 + DZ))
        handles.append(h)
    grey = union([pot] + pot_legs + handles)

    # ---- Potion verte + bulles ---------------------------------------------- #
    potion = M.cyl_z((0, 16, 27.2 + DZ), 7.2, 1.6)
    bubbles = [ell((-2.6, 14.5, 28.4 + DZ), (2.6, 2.6, 2.6), 3),
               ell((3.0, 18.0, 28.2 + DZ), (1.9, 1.9, 1.9), 3),
               ell((0.4, 12.6, 28.0 + DZ), (1.4, 1.4, 1.4), 3)]
    green = union([potion] + bubbles)

    # ---- Bras et mains (peau), les mains tiennent les anses ------------------ #
    arms, hands = [], []
    for s in (-1, 1):
        shoulder = (s * 15.0, 0.0, 32.0)
        hand = (s * 14.8, 16.0, 21.0 + DZ)
        arms.append(tube(shoulder, hand, 4.7))
        hands.append(ell(hand, (4.6, 4.6, 4.8), 3))
    hands = union(hands)
    skin_all = union([body, head, nose] + arms)

    # ---- Priorités : visage noir > mains > chaudron > potion > peau ---------- #
    grey = diff(grey, hands, green)
    skin = union([skin_all, hands])
    skin = diff(skin, black_face, grey, green)
    parts = {"noir": black_face, "peau": skin, "gris": grey, "vert": green}
    floor = box(extents=(400, 400, 20))
    floor.apply_translation((0, 0, -10))
    for k in parts:
        parts[k] = diff(parts[k], floor)
    return parts


def main(out):
    os.makedirs(out, exist_ok=True)
    parts = {k: M.clean(m) for k, m in build().items()}
    for k, m in parts.items():
        m.export(os.path.join(out, f"chaudron_{k}.stl"))
        print(f"{k:6s} faces={len(m.faces):6d} watertight={m.is_watertight} vol={m.volume/1000:.1f} cm3")
    allm = trimesh.util.concatenate(list(parts.values()))
    allm.export(os.path.join(out, "chaudron_assemble.stl"))
    M.write_3mf(parts, os.path.join(out, "rogue_chaudron_4couleurs.3mf"), name="Rogue_chaudron")
    b = allm.bounds
    print("dimensions (mm):", np.round(b[1] - b[0], 1), " z_min =", round(b[0][2], 3))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "fichiers")
