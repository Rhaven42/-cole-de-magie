# Rogue chibi — « Meilleur prof du monde »

Figurine multicolore pour **Flashforge Adventurer 5X (AD5X + IFS)** : Rogue en version
grosse tête / petit corps, l'air boudeur, qui serre sa tasse (thé noir, cœur rouge).

- **Dimensions** : 52 × 57 × 88,5 mm (plateau 220 × 220 mm : large marge)
- **4 couleurs**, une par emplacement de l'IFS
- **Dessous plat**, aucun support nécessaire sur l'essentiel de la pièce

| Couleur | Emplacement IFS conseillé | Pièces |
|---|---|---|
| Noir | 1 | robe, cheveux, yeux, sourcils, bouche, thé |
| Peau (beige clair) | 2 | visage, nez, mains |
| Blanc | 3 | col, tasse |
| Rouge | 4 | cœur de la tasse |

## Fichiers

- `fichiers/rogue_tasse_4couleurs.3mf` : un seul objet, 4 parties, une par extrudeur.
- `fichiers/rogue_noir.stl`, `rogue_peau.stl`, `rogue_blanc.stl`, `rogue_rouge.stl` : les 4 pièces
  séparées, parfaitement alignées entre elles (solution de secours, voir ci-dessous).
- `fichiers/rogue_assemble.stl` : tout en une seule couleur (pour un test rapide).
- `apercu/` : rendus de la figurine, et carte des surplombs (en rouge).
- `sources/` : le code qui génère le modèle (`modele.py`) et les aperçus (`apercu.py`).

## Mise en route (logiciel gratuit : Orca-Flashforge ou FlashPrint 5)

**Méthode recommandée : les 4 STL**
1. Dans le slicer, importez **les 4 fichiers STL en une seule fois**.
2. Quand il demande de les charger comme *un seul objet à plusieurs parties*, répondez **Oui**.
3. Affectez à chaque partie sa couleur / son emplacement IFS (tableau ci-dessus).
4. Tranchez et lancez.

**Méthode rapide : le 3MF** — ouvrez `rogue_tasse_4couleurs.3mf` : les 4 parties devraient arriver
déjà associées aux extrudeurs 1 à 4. *Je n'ai pas pu tester ce fichier dans votre slicer* ; si les
couleurs ne sont pas reconnues, utilisez les 4 STL.

## Réglages conseillés (à ajuster selon vos bobines)

- Hauteur de couche **0,16 mm**, buse 0,4 mm, 3 parois, remplissage 10–15 %.
- Supports : normalement **inutiles**. Si votre slicer en propose « seulement là où
  c'est nécessaire », ils serviraient sous le menton et au bout des mèches de cheveux
  (voir `apercu/surplombs.png`, les zones rouges sont fines).
- Le corps noir est massif (≈ 107 cm³ de volume plein) : le remplissage fait l'économie.
- Un changement de couleur coûte du filament de purge. Dans le slicer, réduisez le volume
  de purge si votre filament le permet.

## Ce qui a été vérifié, et ce qui ne l'a pas été

Vérifié par calcul : les 4 pièces sont des volumes fermés (étanches), ne se chevauchent pas
(écart 0,0001 cm³ sur 121 cm³), reposent sur z = 0, et tiennent largement sur le plateau.

**Non vérifié** : aucune impression ni aucun test dans un slicer n'ont été faits. Les durées
et quantités de filament dépendent de vos réglages, lisez-les dans le slicer.

## Régénérer / modifier

```bash
pip install trimesh manifold3d scipy networkx pillow
python3 sources/modele.py fichiers          # modèle -> STL + 3MF
python3 sources/apercu.py fichiers apercu/apercu.png
python3 sources/apercu.py fichiers apercu/surplombs.png surplombs
```

Tailles, proportions, nez, tasse, etc. sont des paramètres au début de `build()` dans `modele.py`.
