# Rogue chibi torse nu, chaudron devant lui

Gag « pudique » : Rogue en version grosse tête / petit corps, l'air boudeur, torse nu,
qui tient devant lui un chaudron fumant (potion verte qui bouillonne) bien placé.
Le corps est **lisse, sans aucun détail anatomique** ; le chaudron recouvre entièrement le bassin.

- **Dimensions** : 49 × 56 × 85,5 mm (plateau 220 × 220 mm : large marge)
- **4 couleurs**, une par emplacement de l'IFS
- **Dessous plat** : pieds du personnage et trois pieds du chaudron au sol

| Couleur | Emplacement IFS conseillé | Pièces |
|---|---|---|
| Noir | 1 | cheveux, yeux, sourcils, bouche |
| Peau (beige clair) | 2 | tête, nez, corps, bras, mains |
| Gris foncé | 3 | chaudron (panse, rebord, anses, pieds) |
| Vert vif | 4 | potion et bulles |

## Fichiers

- `fichiers/rogue_chaudron_4couleurs.3mf` : un seul objet, 4 parties, une par extrudeur.
- `fichiers/chaudron_noir.stl`, `chaudron_peau.stl`, `chaudron_gris.stl`, `chaudron_vert.stl` :
  les 4 pièces séparées, alignées entre elles (solution de secours).
- `fichiers/chaudron_assemble.stl` : tout en une seule couleur (test rapide).
- `apercu/` : rendus de la figurine, et carte des surplombs (en rouge).
- `sources/modele_chaudron.py` : le code qui génère le modèle. Il réutilise la tête et les outils
  de `../rogue-tasse/sources/modele.py` (gardez les deux dossiers côte à côte).

## Mise en route (Orca-Flashforge ou FlashPrint 5, gratuits)

**Méthode recommandée : les 4 STL**
1. Importez **les 4 STL en une seule fois**.
2. Quand le slicer propose de les charger comme *un seul objet à plusieurs parties*, répondez **Oui**.
3. Affectez une couleur / un emplacement IFS à chaque partie (tableau ci-dessus).

**Méthode rapide : le 3MF.** *Je n'ai pas pu tester ce fichier dans votre slicer* ; si les couleurs
ne sont pas reconnues, utilisez les 4 STL.

## Supports : à prévoir sur cette figurine

Contrairement à la figurine à la tasse, celle-ci a des surplombs qui comptent
(`apercu/surplombs.png`, zones rouges) : **sous le menton** (la tête déborde largement sur le
torse), **sous les bras / les épaules**, **au bout des mèches de cheveux** et **sous la panse du
chaudron, entre ses pieds**. Activez des **supports en arbre (tree)** avec « uniquement depuis
le plateau » désactivé, ou le mode « là où c'est nécessaire ». Les supports sous le menton laissent
des traces : prévoyez un petit ponçage ou un coup de cutter.

## Réglages conseillés

- Couche **0,16 mm**, buse 0,4 mm, 3 parois, remplissage 10–15 %.
- Les bulles vertes sont petites (Ø 3 à 5 mm) : imprimez lentement les premières couches vertes.

## Ce qui a été vérifié, et ce qui ne l'a pas été

Vérifié par calcul : les 4 pièces sont des volumes fermés (étanches), ne se chevauchent pas
(écart ≈ 0,001 cm³ sur 86 cm³), reposent sur z = 0 et tiennent largement sur le plateau.

**Non vérifié** : aucune impression ni aucun test dans un slicer. Durées et quantités de filament
dépendent de vos réglages, lisez-les dans le slicer.

## Régénérer

```bash
pip install trimesh manifold3d scipy networkx pillow
python3 sources/modele_chaudron.py fichiers
PREFIX=chaudron_ python3 ../rogue-tasse/sources/apercu.py fichiers apercu/apercu.png
PREFIX=chaudron_ python3 ../rogue-tasse/sources/apercu.py fichiers apercu/surplombs.png surplombs
```
