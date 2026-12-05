"""Rendu logiciel (z-buffer numpy) des pièces colorées -> PNG. Usage: apercu.py dossier_stl sortie.png"""
import sys, numpy as np, trimesh
from PIL import Image

import os
COL = {"noir": (.13,.13,.16), "peau": (.95,.80,.68), "blanc": (.97,.97,.95), "rouge": (.82,.1,.15),
       "gris": (.42,.43,.48), "vert": (.25,.85,.3)}
PREFIX = os.environ.get("PREFIX", "rogue_")
src, out = sys.argv[1], sys.argv[2]
OVER = len(sys.argv) > 3 and sys.argv[3] == "surplombs"   # colore en rouge les faces à plus de 45° de surplomb
meshes = {k: trimesh.load(f"{src}/{PREFIX}{k}.stl") for k in COL if os.path.exists(f"{src}/{PREFIX}{k}.stl")}
allv = np.vstack([m.vertices for m in meshes.values()])
ctr = (allv.min(0) + allv.max(0)) / 2
R = (allv.max(0) - allv.min(0)).max() * 0.56
W = H = 520
SS = 2  # supersampling

def render(el, az):
    a, e = np.radians(az), np.radians(el)
    cam = np.array([np.cos(e)*np.cos(a), np.cos(e)*np.sin(a), np.sin(e)])
    right = np.cross([0, 0, 1], cam); right /= np.linalg.norm(right)
    up = np.cross(cam, right)
    light = cam*0.7 + up*0.5 + right*-0.4; light /= np.linalg.norm(light)
    w, h = W*SS, H*SS
    img = np.full((h, w, 3), 1.0); zb = np.full((h, w), -1e9)
    for k, m in meshes.items():
        zs_world = lambda f, m=m: m.vertices[f][:, 2].min()
        v = m.vertices - ctr
        sx = (v@right/R*0.5+0.5)*w; sy = (1-(v@up/R*0.5+0.5))*h; sz = v@cam
        n = m.face_normals; lam = np.clip(n@light, 0, 1)*0.7 + 0.3
        base = np.array(COL[k])
        for f, l, nn in zip(m.faces, lam, n):
            if nn@cam < -0.02: continue
            xs, ys, zs = sx[f], sy[f], sz[f]
            x0, x1 = int(max(xs.min(), 0)), int(min(xs.max()+1, w-1))
            y0, y1 = int(max(ys.min(), 0)), int(min(ys.max()+1, h-1))
            if x1 < x0 or y1 < y0: continue
            gx, gy = np.meshgrid(np.arange(x0, x1+1)+0.5, np.arange(y0, y1+1)+0.5)
            d = (ys[1]-ys[2])*(xs[0]-xs[2]) + (xs[2]-xs[1])*(ys[0]-ys[2])
            if abs(d) < 1e-9: continue
            l1 = ((ys[1]-ys[2])*(gx-xs[2]) + (xs[2]-xs[1])*(gy-ys[2]))/d
            l2 = ((ys[2]-ys[0])*(gx-xs[2]) + (xs[0]-xs[2])*(gy-ys[2]))/d
            l3 = 1-l1-l2
            inside = (l1 >= -1e-6) & (l2 >= -1e-6) & (l3 >= -1e-6)
            z = l1*zs[0] + l2*zs[1] + l3*zs[2]
            sub = zb[y0:y1+1, x0:x1+1]
            upd = inside & (z > sub)
            sub[upd] = z[upd]
            col = base
            if OVER:
                bad = nn[2] < -0.707 and zs_world(f) > 0.5
                col = np.array([1, 0.1, 0.1]) if bad else np.array([.75, .75, .75])
            img[y0:y1+1, x0:x1+1][upd] = np.clip(col*l, 0, 1)
    im = Image.fromarray((img*255).astype(np.uint8)).resize((W, H), Image.LANCZOS)
    return im

views = [(8, 90), (18, 55), (8, 0), (10, -90)]
sheet = Image.new("RGB", (W*len(views), H), "white")
for i, (el, az) in enumerate(views):
    sheet.paste(render(el, az), (i*W, 0))
sheet.save(out); print("ok", out)
