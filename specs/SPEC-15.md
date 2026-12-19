## SPEC-15 — Point 15 : animation du logo (phase 1)

### Contexte

Point 15 de [evolution-app.md](evolution-app.md). Produire deux vidéos courtes du logo `public/logo.svg` pour les Reels Instagram et TikTok. Elles sont générées par un script Node ; l'application Next.js n'est pas modifiée.

---

### Consignes pour l'agent

- Répondre en français ; code, noms et identifiants en anglais.
- Ne toucher qu'aux fichiers listés en fin de spec. Ne jamais lire les fichiers `.env`. Ni commit ni push sans accord explicite.
- Consulter `../../consigne/catalogue.md` avant de créer un utilitaire.
- Seule dépendance autorisée : `sharp` en devDependency (`npm install -D sharp@^0.35.5`, déjà présent via Next). Aucune autre.
- `ffmpeg` est un programme système : vérifier avec `ffmpeg -version`. S'il est absent, demander à l'utilisateur de l'installer (`sudo apt install ffmpeg`) et ne pas l'installer soi-même.
- TDD : chaque test est vu en échec AVANT le code.

---

### Décisions

- Script Node (v24), modules `.mjs`, commentés avec JSDoc. Chaîne : SVG calculé à l'instant `t` → PNG (`sharp`) → MP4 (`ffmpeg`).
- **Deux MP4 séparés**, **sans son** (aucune piste audio).
- 1080 × 1920 (9:16), 60 images/s, H.264, `yuv420p`.
- Fond uni `#202028`. Couleurs du logo inchangées : orange `#f5a524`, blanc `#f3f4f8`.
- Logo centré, 900 px de large (≈ 237 px de haut), proportions conservées.
- Animation déterministe : pas de `Math.random()` (vibrations et décalages calculés à partir de l'index de la pièce et de `t`).

---

## Partie A — Préparer le logo

Les étapes A.1 à A.5 se font **à la main dans Inkscape, par l'utilisateur**. L'agent les lui présente, attend sa confirmation, puis vérifie (A.6). Il ne modifie jamais les SVG à la main.

**A.1 — Corriger la faute (fichier source).** Ouvrir `public/logo.svg`. Avec l'outil Texte (T), remplacer « ENDURENCE » par « ENDURANCE ». Vérifier que le texte reste aligné avec le bout de la barre du haut (l'ajuster avec les flèches si besoin). Enregistrer.

**A.2 — Créer la copie de travail.** Fichier → Enregistrer sous → `scripts/logo-animation/logo-parts.svg`. Toutes les étapes suivantes se font sur cette copie ; `public/logo.svg` garde ses textes modifiables.

**A.3 — Vectoriser les textes.** Sélectionner « ENERG », « SPORT » et « ENDURANCE », puis Chemin → Objet en chemin (Maj+Ctrl+C). Chaque mot devient un groupe d'une forme par lettre. Dégrouper chaque mot (Maj+Ctrl+G). La police Zen Dots n'est alors plus nécessaire.

**A.4 — Nommer les 22 pièces.** Pour chacune : la sélectionner, Objet → Propriétés (Maj+Ctrl+O), saisir l'`ID`, cliquer sur « Définir ».

| Pièce | ID actuel | Nouvel ID |
|---|---|---|
| Lettres E N E R G | (créés en A.3) | `energ-1` à `energ-5`, de gauche à droite |
| Éclair (le « Y ») | `path67-9-0-6` | `bolt` |
| Longue barre | `rect84-9-2` | `bar-top` |
| Petite barre | `rect86-6-0` | `bar-bottom` |
| Lettres de SPORT | (créés en A.3) | `sport-1` à `sport-5` |
| Lettres d'ENDURANCE | (créés en A.3) | `endurance-1` à `endurance-9` |

Si une lettre est faite de plusieurs formes séparées, les réunir avec Chemin → Combiner (Ctrl+K). Ne pas utiliser « Union ».

**A.5 — Enregistrer en SVG simple.** Fichier → Enregistrer sous → type « SVG simple », même chemin `scripts/logo-animation/logo-parts.svg`.

**A.6 — Vérification par l'agent** (test `parts.test.ts`, écrit avant de demander les étapes A.1 à A.5) :

- le fichier contient exactement les 22 IDs ci-dessus, chacun sur un `<path>` avec un attribut `d` non vide ;
- aucun élément `<text>` ni `<tspan>` ;
- `viewBox` = `0 0 254.68614 67.075623`.

Puis rendre `logo-parts.svg` en PNG avec `sharp` et le comparer visuellement au logo. Si la vérification échoue, indiquer l'étape à refaire et s'arrêter.

---

## Partie B — Script de rendu

- `parts.mjs` : lit `logo-parts.svg` et retourne, pour chaque pièce, `{ id, d, fill, transform, bbox, center }`. Conserver le `transform` de la pièce et celui du calque parent. Aucun parseur XML à installer. La boîte englobante est mesurée en rendant la pièce seule avec `sharp` et en lisant les pixels opaques.
- `easing.mjs` : fonctions pures `clamp01`, `progress(t, start, end)`, `easeInOutCubic`, `easeOutBack` (dépassement), `easeInCubic`.
- `visual1.mjs` et `visual2.mjs` : fonction pure `(t, parts) → SVG 1080×1920`. Chaque pièce est enveloppée dans un `<g>` qui porte la translation, la rotation et l'échelle **autour de son centre**, sans modifier son `d`.
- `render.mjs` : pour `i` de 0 à `frames - 1`, `t = i × 1000 / 60`. Écrit les PNG dans un dossier temporaire (`fs.mkdtemp`), appelle `ffmpeg`, puis supprime ce seul dossier. Arrêt avec un message clair si `ffmpeg` échoue.

```
ffmpeg -y -framerate 60 -i frame_%04d.png -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart -an <sortie>.mp4
```

- Constante `HOLD_MS` (défaut **0**) : durée pendant laquelle la dernière image est prolongée en fin de vidéo.
- `package.json` : script `"logo:render": "node scripts/logo-animation/render.mjs"`.
- Sorties : `out/logo-animation/visual-1.mp4` et `out/logo-animation/visual-2.mp4` (`/out/` est déjà ignoré par git).

---

## Partie C — Visuel 1 « Impact » (2000 ms, 120 images)

Percutant : gonfle, vibre, se dissocie, se reforme de façon désynchronisée.

| Temps (ms) | Effet |
|---|---|
| 0 – 400 | Logo complet ; échelle globale 1 → 1,15 (accélération) |
| 400 – 700 | Vibration de chaque pièce, amplitude croissante de 2 à 14 px, phases différentes |
| 700 – 1200 | Éclatement : chaque pièce part à l'opposé du centre du logo, avec rotation |
| 1200 – 1700 | Reformation : départs décalés selon la pièce, arrivée avec `easeOutBack` ; l'éclair arrive en dernier |
| 1700 – 2000 | Logo exact et immobile |

Pendant l'éclatement, chaque pièce reste au moins en partie visible dans le cadre.

---

## Partie D — Visuel 2 « Recharge » (1500 ms, 90 images)

| Temps (ms) | Effet |
|---|---|
| 0 – 250 | Logo « éteint » : toutes les pièces en gris `#3a3a46`, éclair absent |
| 250 – 450 | L'éclair tombe du haut et frappe ; bref flash blanc (opacité max 0,6, une seule fois) et secousse |
| 450 – 1000 | La couleur d'origine remonte de bas en haut, comme une batterie (`clipPath`) |
| 1000 – 1300 | Les barres se retirent puis filent de gauche à droite, comme une piste ; SPORT et ENDURANCE avancent avec un léger décalage lettre par lettre |
| 1300 – 1500 | Logo exact et immobile |

---

### Exemples de référence (à couvrir par des tests)

Les tests commencent par `// @vitest-environment node`.

1. `progress(500, 400, 700)` = 1/3 ; avant le début = 0 ; après la fin = 1.
2. Chaque easing vaut 0 en 0 et 1 en 1 ; `easeOutBack` dépasse 1 avant la fin.
3. Visuel 1 : 120 images ; visuel 2 : 90 images.
4. Visuel 1 à `t = 0` et à `t ≥ 1700` : toutes les pièces sans déplacement ni rotation, échelle 1.
5. Visuel 1 à `t = 950` : toutes les pièces déplacées.
6. Visuel 1 pendant la reformation (`t = 1400`) : au moins deux pièces ont des avancements différents.
7. Visuel 2 à `t = 0` : éclair absent, aucune couleur `#f5a524`.
8. Visuel 2 à `t ≥ 1300` : identique au logo final du visuel 1.
9. Même `t` → même SVG (deux appels).
10. `parts.mjs` retourne 22 pièces avec une boîte englobante non vide.

### Vérification

1. `npx tsc --noEmit` et `npm run test:run` verts.
2. `npm run logo:render` produit les deux fichiers.
3. `ffprobe` : 1080 × 1920, 60 images/s, `h264`, `yuv420p`, durées 2,000 s et 1,500 s, aucune piste audio.
4. Extraire et regarder des images clés (visuel 1 : 0, 500, 950, 1400, 1983 ms ; visuel 2 : 0, 350, 700, 1150, 1483 ms).
5. L'utilisateur regarde les deux vidéos sur son téléphone et valide, avant toute proposition de commit.

**Note sur la publication :** Instagram et TikTok peuvent refuser une vidéo de moins de 3 s (à vérifier au moment de publier). Dans ce cas, l'utilisateur choisit une valeur de `HOLD_MS` ; la conserver à 0 sans demande de sa part.

---

### Fichiers concernés

Créés à la main par l'utilisateur : `scripts/logo-animation/logo-parts.svg`. Modifié à la main par l'utilisateur : `public/logo.svg` (étape A.1).

Code : `scripts/logo-animation/parts.mjs`, `easing.mjs`, `visual1.mjs`, `visual2.mjs`, `render.mjs`, `package.json`, `package-lock.json`.

Tests : `scripts/logo-animation/parts.test.ts`, `easing.test.ts`, `visual1.test.ts`, `visual2.test.ts`.

Aucun autre fichier.
