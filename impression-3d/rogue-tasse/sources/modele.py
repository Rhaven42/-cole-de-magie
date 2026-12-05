"""Rogue chibi tenant la tasse « Meilleur prof du monde » — génération du modèle 3D.

Repère : X = droite/gauche, Y = devant (visage), Z = haut. Unités : millimètres.
Le dessous de la figurine est plat (z = 0). Sortie : un STL par couleur, un STL
assemblé et un 3MF multi-parties.

Usage : python3 modele.py <dossier_de_sortie>
"""
import sys
import numpy as np
import trimesh
from trimesh.creation import icosphere, cylinder, box
from trimesh.transformations import rotation_matrix, translation_matrix

ENGINE = "manifold"


# --------------------------------------------------------------------------- #
# Briques de base
# --------------------------------------------------------------------------- #
def ell(center, radii, sub=4):
    """Ellipsoïde centrée sur `center`, de demi-axes `radii`."""
    m = icosphere(subdivisions=sub, radius=1.0)
    m.apply_scale(radii)
    m.apply_translation(center)
    return m


def tube(p0, p1, r, sections=40):
    """Cylindre arrondi (capsule) entre deux points."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    v = p1 - p0
    length = np.linalg.norm(v)
    cyl = cylinder(radius=r, height=length, sections=sections)
    # aligne l'axe Z du cylindre sur v
    T = trimesh.geometry.align_vectors([0, 0, 1], v / length)
    cyl.apply_transform(T)
    cyl.apply_translation((p0 + p1) / 2)
    parts = [cyl, ell(p0, (r, r, r), 3), ell(p1, (r, r, r), 3)]
    return union(parts)


def union(parts):
    out = parts[0]
    for p in parts[1:]:
        out = trimesh.boolean.union([out, p], engine=ENGINE)
    return out


def diff(a, *bs):
    for b in bs:
        if b is None or len(b.faces) == 0:
            continue
        a = trimesh.boolean.difference([a, b], engine=ENGINE)
    return a


def inter(a, b):
    return trimesh.boolean.intersection([a, b], engine=ENGINE)


def hull_of_rings(rings, sections=96):
    """Enveloppe convexe de cercles horizontaux [(z, rayon, cx, cy), ...]."""
    pts = []
    for z, r, cx, cy in rings:
        for a in np.linspace(0, 2 * np.pi, sections, endpoint=False):
            pts.append((cx + r * np.cos(a), cy + r * np.sin(a), z))
    return trimesh.convex.convex_hull(np.array(pts))


def cyl_y(center, radius, length, sections=48):
    """Cylindre dont l'axe est dirigé selon Y."""
    c = cylinder(radius=radius, height=length, sections=sections)
    c.apply_transform(rotation_matrix(np.pi / 2, [1, 0, 0]))
    c.apply_translation(center)
    return c


def cyl_z(center, radius, height, sections=64):
    c = cylinder(radius=radius, height=height, sections=sections)
    c.apply_translation(center)
    return c


def face_y(x, z, head_c, head_r):
    """Ordonnée de la surface avant de la tête (ellipsoïde) en (x, z)."""
    cx, cy, cz = head_c
    rx, ry, rz = head_r
    t = 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2
    return cy + ry * np.sqrt(max(t, 0.0))


# --------------------------------------------------------------------------- #
# Construction
# --------------------------------------------------------------------------- #
def tete(HC, HR):
    """Tête de Rogue : (crâne, nez) en peau, et toutes les pièces noires (cheveux + visage)."""
    # ---- Tête, nez --------------------------------------------------------- #
    head = ell(HC, HR, 5)
    nz = HC[2] + 0.5
    nose = trimesh.convex.convex_hull(np.vstack([
        ell((0, 17.5, nz + 1.0), (4.0, 4.0, 4.0), 3).vertices,
        ell((0, 27.5, nz - 5.5), (3.3, 3.3, 3.3), 3).vertices,
    ]))

    # ---- Cheveux (noir) : calotte, rideaux, nuque ---------------- #
    cap = ell((0, -2.0, HC[2] + 2.0), (HR[0] + 2.3, HR[1] + 2.2, HR[2] + 2.0), 5)
    face_window = ell((0, 18.0, HC[2] - 3.0), (16.8, 15.5, 19.0), 5)
    cap = diff(cap, face_window)
    curtains = []
    for s in (-1, 1):
        c = ell((s * 18.2, 2.0, HC[2] - 9.0), (3.9, 8.0, 15.5), 4)
        curtains.append(c)
    nape = ell((0, -10.0, HC[2] - 10.0), (17.5, 9.5, 18.0), 4)
    hair = union([cap] + curtains + [nape])

    # ---- Visage (noir) : yeux, sourcils, bouche ---------------------------- #
    face = []
    for s in (-1, 1):
        x = s * 8.0
        ez = HC[2] + 1.0
        y = face_y(x, ez, HC, HR)
        face.append(ell((x, y - 0.4, ez), (2.7, 2.5, 3.1), 3))          # œil
        brow = box(extents=(10.5, 3.2, 2.4))                           # sourcil froncé
        brow.apply_transform(rotation_matrix(-s * np.radians(23), [0, 1, 0]))
        bz = HC[2] + 7.2
        yb = face_y(s * 8.6, bz, HC, HR)
        brow.apply_translation((s * 8.8, yb - 0.6, bz))
        face.append(brow)
    mz = HC[2] - 9.5                                                    # bouche en moue
    arc = [(-5.6, mz - 1.8), (-2.9, mz - 0.4), (0.0, mz), (2.9, mz - 0.4), (5.6, mz - 1.8)]
    for (x0, z0), (x1, z1) in zip(arc[:-1], arc[1:]):
        p0 = (x0, face_y(x0, z0, HC, HR) - 0.2, z0)
        p1 = (x1, face_y(x1, z1, HC, HR) - 0.2, z1)
        face.append(tube(p0, p1, 1.0, 16))
    black_face = union([hair] + face)

    return head, nose, black_face


def build():
    # ---- Paramètres (proportions chibi : grosse tête, petit corps) ---------- #
    HC = (0.0, 0.0, 62.0)                 # centre de la tête
    HR = (22.0, 21.0, 22.5)               # demi-axes de la tête
    Z_NECK = 38.0                         # haut de la robe

    # ---- Robe : cloche avec ventre rond, dessous plat ---------------------- #
    robe = hull_of_rings([
        (0.0, 26.0, 0, 0),
        (18.0, 21.5, 0, 1.5),
        (Z_NECK, 16.0, 0, 0),
    ])
    belly = ell((0, 6.0, 19.0), (19.5, 19.5, 12.5))
    belly = diff(belly, cyl_z((0, 0, -10), 60, 20))          # rien sous z = 0
    sleeves, hand_pos = [], {}
    for side in (-1, 1):
        shoulder = (side * 14.0, 0.0, Z_NECK - 3.5)
        hand = (side * 6.6, 19.5, 26.5)
        hand_pos[side] = hand
        v = np.array(hand) - np.array(shoulder)
        cuff = np.array(hand) - 6.5 * v / np.linalg.norm(v)    # la manche s'arrête avant la main
        sleeves.append(tube(shoulder, cuff, 5.2))
    black_body = union([robe, belly] + sleeves)

    # ---- Mains (peau), plus grosses pour se voir sous la tasse ------------- #
    hands = union([ell(hand_pos[s], (5.2, 5.2, 4.8), 3) for s in (-1, 1)])

    # ---- Col blanc ---------------------------------------------------------- #
    collar = hull_of_rings([(Z_NECK - 2.0, 15.5, 0, 0), (Z_NECK + 6.0, 12.5, 0, 0)])

    head, nose, black_face = tete(HC, HR)

    # ---- Tasse (plus grande, tenue à deux mains) ---------------------------- #
    MUG_C = (0.0, 17.0, 34.5)
    MUG_R, MUG_H = 8.4, 14.0
    mug_vol = cyl_z(MUG_C, MUG_R, MUG_H)
    top = MUG_C[2] + MUG_H / 2
    recess = cyl_z((MUG_C[0], MUG_C[1], top - 1.5), MUG_R - 1.8, 3.0 + 0.01)
    handle = trimesh.creation.torus(major_radius=4.8, minor_radius=1.7,
                                    major_sections=48, minor_sections=24)
    handle.apply_transform(rotation_matrix(np.pi / 2, [1, 0, 0]))   # anneau dans XZ
    handle.apply_translation((MUG_R + 3.4, MUG_C[1], MUG_C[2] + 0.5))
    mug = diff(union([mug_vol, handle]), recess)
    tea = cyl_z((MUG_C[0], MUG_C[1], top - 2.25), MUG_R - 1.8, 1.5)   # thé noir

    # cœur rouge incrusté sur la face avant de la tasse
    s_ = 4.2
    d_ = s_ / np.sqrt(2)
    hy = MUG_C[1] + MUG_R - 1.0
    hz = MUG_C[2] - 0.4
    diamond = box(extents=(s_, 2.8, s_))
    diamond.apply_transform(rotation_matrix(np.pi / 4, [0, 1, 0]))
    heart_parts = [diamond]
    for sx in (-1, 1):
        heart_parts.append(cyl_y((sx * d_ / 2, 0, d_ / 2), s_ / 2, 2.8))
    heart = union(heart_parts)
    heart.apply_translation((0, hy + 1.4, hz))

    # ---- Assemblage par priorité (aucune pièce ne se chevauche) ------------ #
    black_body = diff(black_body, hands, mug_vol, handle)
    skin = diff(union([head, nose, hands]), black_face, mug_vol)
    skin = diff(skin, black_body)
    black = union([black_body, black_face, tea])
    red = diff(heart, skin, black)
    white = diff(union([collar, mug]), black, skin, red)
    parts = {"noir": black, "peau": skin, "blanc": white, "rouge": red}
    floor = box(extents=(400, 400, 20))
    floor.apply_translation((0, 0, -10))
    for k in parts:
        parts[k] = diff(parts[k], floor)
    return parts


# --------------------------------------------------------------------------- #
# Export
# --------------------------------------------------------------------------- #
COLORS = {  # couleurs d'aperçu / suggestion de filament
    "noir": (28, 28, 32),
    "peau": (240, 205, 175),
    "blanc": (245, 245, 240),
    "rouge": (200, 30, 40),
}


def write_3mf(parts, path, name="Rogue_tasse"):
    """3MF à un objet / 4 volumes (format lu par OrcaSlicer / Orca-Flashforge).

    Un volume par couleur, avec un extrudeur (1..4) assigné à chacun.
    """
    import zipfile
    from xml.sax.saxutils import escape

    verts, tris, ranges = [], [], []
    offset = 0
    t_start = 0
    for key, m in parts.items():
        verts.append(m.vertices)
        tris.append(m.faces + offset)
        offset += len(m.vertices)
        ranges.append((key, t_start, t_start + len(m.faces) - 1))
        t_start += len(m.faces)
    verts = np.vstack(verts)
    tris = np.vstack(tris)

    # Recentre en XY sur le plateau (la base touche z = 0)
    cx = (verts[:, 0].min() + verts[:, 0].max()) / 2
    cy = (verts[:, 1].min() + verts[:, 1].max()) / 2
    verts = verts - np.array([cx, cy, 0.0])

    v_xml = "\n".join(f'    <vertex x="{x:.4f}" y="{y:.4f}" z="{z:.4f}"/>'
                      for x, y, z in verts)
    t_xml = "\n".join(f'    <triangle v1="{a}" v2="{b}" v3="{c}"/>'
                      for a, b, c in tris)
    model = f"""<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
 <metadata name="Title">{escape(name)}</metadata>
 <resources>
  <object id="1" type="model">
   <mesh>
    <vertices>
{v_xml}
    </vertices>
    <triangles>
{t_xml}
    </triangles>
   </mesh>
  </object>
 </resources>
 <build>
  <item objectid="1" transform="1 0 0 0 1 0 0 0 1 {128:.1f} {128:.1f} 0"/>
 </build>
</model>
"""
    vols = []
    for i, (key, a, b) in enumerate(ranges, start=1):
        vols.append(f"""   <volume firstid="{a}" lastid="{b}">
    <metadata type="volume" key="name" value="{key}"/>
    <metadata type="volume" key="volume_type" value="ModelPart"/>
    <metadata type="volume" key="extruder" value="{i}"/>
    <mesh edges_fixed="0" degenerate_facets="0" facets_removed="0" facets_reversed="0" backwards_edges="0"/>
   </volume>""")
    config = f"""<?xml version="1.0" encoding="UTF-8"?>
<config>
 <object id="1" instances_count="1">
  <metadata type="object" key="name" value="{escape(name)}"/>
{chr(10).join(vols)}
 </object>
</config>
"""
    ctypes = """<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
 <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
 <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>
"""
    rels = """<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
 <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>
"""
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", ctypes)
        z.writestr("_rels/.rels", rels)
        z.writestr("3D/3dmodel.model", model)
        z.writestr("Metadata/Slic3r_PE_model.config", config)


def _snap(m, grid):
    """Recale les sommets sur une grille, fusionne les arêtes minuscules, retire les éclats."""
    v = np.round(m.vertices / grid) * grid
    uniq, inv = np.unique(np.round(v / grid).astype(np.int64), axis=0, return_inverse=True)
    verts = uniq * grid
    faces = inv.reshape(-1)[m.faces]
    ok = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])
    faces = faces[ok]
    key = np.sort(faces, axis=1)                      # supprime les faces en double
    _, first = np.unique(key, axis=0, return_index=True)
    faces = faces[np.sort(first)]
    out = trimesh.Trimesh(verts, faces, process=False)
    out.remove_unreferenced_vertices()
    keep = [b for b in out.split(only_watertight=False) if len(b.faces) > 20]
    out = trimesh.util.concatenate(keep)
    out.merge_vertices()
    return out


def clean(m, grids=(0.005, 0.002, 0.001, 0.003, 0.0075, 0.01)):
    """Prépare une pièce pour l'export STL/3MF.

    Les sommets sont recalés sur une grille de quelques microns : les arêtes minuscules
    (nées des opérations booléennes) fusionnent de façon cohérente, et le fichier relu est
    identique au modèle calculé. On garde la première finesse de grille qui donne une pièce
    réellement fermée (certaines grilles créent une arête partagée par 3 faces).
    """
    for g in grids:
        out = _snap(m, g)
        if out.is_watertight and out.is_volume:
            return out
    print("ATTENTION : aucune grille n'a donné une pièce étanche, pièce laissée telle quelle")
    return _snap(m, grids[0])


def main(out):
    import os
    os.makedirs(out, exist_ok=True)
    parts = {k: clean(m) for k, m in build().items()}
    for k, m in parts.items():
        m.export(os.path.join(out, f"rogue_{k}.stl"))
        print(f"{k:6s} faces={len(m.faces):6d} watertight={m.is_watertight} "
              f"vol={m.volume/1000:.1f} cm3")
    allm = trimesh.util.concatenate(list(parts.values()))
    allm.export(os.path.join(out, "rogue_assemble.stl"))
    write_3mf(parts, os.path.join(out, "rogue_tasse_4couleurs.3mf"))
    b = allm.bounds
    print("dimensions (mm):", np.round(b[1] - b[0], 1), " z_min =", round(b[0][2], 3))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "fichiers")
