## SPEC-07.6 — UI/UX : dilution de la boisson et repères de glucides selon la durée

### Contexte

Implémente la partie **Amélioration** du point 7 de `specs/evolution-app.md`. Deux améliorations indépendantes sur la page 1 :

1. **Dilution de la boisson** : le champ « Concentration » saisi par l'utilisateur est la valeur **préconisée** par le fabricant. Beaucoup de sportifs diluent leur boisson. Un curseur « Concentration de la boisson » (1/4, 1/2, 3/4, Pleine) permet de choisir le dosage réel ; le calcul global utilise la concentration préconisée × le coefficient choisi.
2. **Repères de glucides selon la durée** : l'infobulle du bloc « Plafond à respecter » affiche en plus un tableau des apports usuels par tranche de durée d'effort.

Aucune base de données, aucun réseau, aucune nouvelle dépendance. TDD : chaque fichier a son test écrit et vu en échec AVANT le code.

### Comportement

#### A. Curseur « Concentration de la boisson »

**Données** (`lib/nutrition.ts`, ajouts uniquement) :

- `DRINK_DILUTION_LEVELS` : liste ordonnée, **de la plus diluée à la plus concentrée** :

  | Index | `value`  | Libellé | Coefficient |
  | ----- | -------- | ------- | ----------- |
  | 0     | `"0.25"` | 1/4     | × 0,25      |
  | 1     | `"0.5"`  | 1/2     | × 0,5       |
  | 2     | `"0.75"` | 3/4     | × 0,75      |
  | 3     | `"1"`    | Pleine  | × 1         |

- `DRINK_DILUTION_DEFAULT = "1"` (dosage préconisé : comportement actuel inchangé).
- `type DrinkDilution = "0.25" | "0.5" | "0.75" | "1"`.
- `effectiveConcentration(concentration: number, dilution: DrinkDilution): number` : `concentration × coefficient`, sans arrondi.

**Stockage** (`lib/nutritionStorage.ts`) :

- Nouveau champ `drinkDilution: DrinkDilution` dans `NutritionSettings`, `EMPTY_NUTRITION_SETTINGS.drinkDilution = "1"`.
- Schéma v2 : `drinkDilution` **optionnel**, valeur absente ou inconnue → `"1"`. Pas de changement de clé ni de version : un état v2 déjà enregistré (sans le champ) reste valide et se charge avec `"1"`. Migration v1 → v2 : `"1"`.

**Validation** (`lib/schemas/nutrition.ts`) : `drinkSchema` accepte `drinkDilution` (énumération des 4 valeurs). Aucun message d'erreur : le curseur ne peut pas produire de valeur invalide.

**Formulaire** (`components/forms/DrinkFields.tsx`) :

- Le champ existant devient « Concentration préconisée (g/L) » (libellé exact, corrige l'accord de la modification locale en cours « Concentration (g/L) préconisé »).
- **Après les six champs, avant le bouton « Valider la boisson »**, ajouter un curseur :
  - `<input type="range" min="0" max="3" step="1">` avec `<label>` « Concentration de la boisson », `id="nutrition-drink-dilution"`, pleine largeur (`sm:col-span-2`) ;
  - la position correspond à l'index de `DRINK_DILUTION_LEVELS` ; défaut position 3 (« Pleine ») ;
  - 4 repères visibles sous le curseur, alignés sur les crans : « 1/4 », « 1/2 », « 3/4 », « Pleine » (texte ≥ 12 px) ;
  - `aria-valuetext` lisible, ex. « 1/2 de la concentration préconisée » ;
  - sous le curseur, une ligne `data-testid="drink-dilution-result"` : « Concentration appliquée : 20 g/L » (calculée par `effectiveConcentration`, formatée à la française, sans zéros inutiles). Si la concentration préconisée est vide ou invalide : « Concentration appliquée : — » ;
  - chaque changement est enregistré via `patchSettings({ drinkDilution })`, comme les autres champs ;
  - cible tactile ≥ 44 px de haut, focus visible, couleur via `accent-accent`.
- L'enregistrement de `drinkDilution` (valeur `DrinkDilution`) se fait depuis l'index du curseur ; aucune conversion dans le JSX hors d'un helper de `lib/`.

**Résumé de la boisson** (`components/NutritionPlanner.tsx`, bloc replié `drink-summary-details`) :

- Avec dilution « Pleine » : texte actuel inchangé (`… · 40 g/L`).
- Sinon : `… · 40 g/L × 1/2 = 20 g/L`.

**Calcul et page 2** (`components/NutritionPlanView.tsx`) :

- La `DrinkInput` passée à `computeMultiProductPlan` utilise `concentration: effectiveConcentration(préconisée, settings.drinkDilution)`. `computeMultiProductPlan` et `buildDrinkIntake` sont **inchangés** : poudre, glucides, kcal et sodium de la boisson suivent mécaniquement la dilution, le budget des produits solides augmente d'autant.
- Rappel « Boisson » : « Dosage 40 g/L » si « Pleine », sinon « Dosage 20 g/L (1/2 de 40 g/L) ».
- L'avertissement `WARNING_DRINK_CONCENTRATION` se base sur la concentration appliquée (déjà le cas via `computeMultiProductPlan`).

**Réinitialisation** : là où les champs boisson sont vidés (`useNutritionForms.ts`), `drinkDilution` revient à `"1"`.

#### B. Infobulle « Plafond à respecter »

**Données** (`lib/helpTexts.ts`, ajouts uniquement) :

- `CARB_DURATION_GUIDE` : tableau en lecture seule de 4 lignes `{ duration, carbs, source }` :

  | Durée de l'effort | Glucides              | Source                             |
  | ----------------- | --------------------- | ---------------------------------- |
  | Moins de 45 min   | Rien n'est nécessaire | Les réserves suffisent             |
  | 45 min à 1 h 15   | Jusqu'à 30 g/h        | Une source simple suffit           |
  | 1 h 15 à 2 h 30   | 30 à 45 g/h           | Glucose seul ou mix                |
  | Au-delà de 2 h 30 | 45 à 90 g/h           | Mix glucose + fructose obligatoire |

- `CAPS_HELP` reste inchangé.

**Affichage** (`components/HomeContent.tsx`, infobulle `help-caps`) :

- Sous le texte `CAPS_HELP`, un `<table>` avec `<caption>` « Repères de glucides selon la durée », en-têtes `scope="col"` « Durée », « Glucides », « Source », une ligne par entrée de `CARB_DURATION_GUIDE`.
- Lisible dans le panneau (`max-w-sm`) à 320 px : texte `text-xs`/`text-sm`, aucun défilement horizontal (au besoin, retour à la ligne dans les cellules).
- Aucune valeur écrite dans le JSX : tout vient de `CARB_DURATION_GUIDE`.

« obligatoire » est prescriptif alors que le reste de l'app reste indicatif (`DISCLAIMER`). Je propose « recommandé ».

### Exemples de référence (à couvrir par des tests)

1. `effectiveConcentration(40, "1")` → `40` ; `(40, "0.75")` → `30` ; `(40, "0.5")` → `20` ; `(40, "0.25")` → `10`.
2. `DRINK_DILUTION_LEVELS` contient 4 niveaux, dans l'ordre 1/4, 1/2, 3/4, Pleine ; `DRINK_DILUTION_DEFAULT` vaut `"1"`.
3. Stockage : un état v2 enregistré sans `drinkDilution` se charge avec `"1"` ; une valeur `"0.6"` se charge avec `"1"` ; `"0.5"` est conservé ; migration v1 → `"1"`.
4. Formulaire : libellé « Concentration préconisée (g/L) » ; curseur « Concentration de la boisson » placé après le champ « Sel pour 100 g (g) » et avant « Valider la boisson » ; position par défaut 3.
5. Formulaire : concentration 40, curseur sur la position 1 → `drink-dilution-result` affiche « Concentration appliquée : 20 g/L » et `patchSettings` reçoit `{ drinkDilution: "0.5" }`.
6. Formulaire : concentration vide → « Concentration appliquée : — ».
7. Résumé replié : 40 g/L et « 1/2 » → « 40 g/L × 1/2 = 20 g/L » ; « Pleine » → texte actuel inchangé.
8. Page 2, 60 min, boisson 40 g/L, 60 g glucides / 100 g : dilution « Pleine » → glucides de la boisson identiques au test existant ; dilution « 1/2 » → glucides de la boisson divisés par 2 et budget des produits solides augmenté d'autant (même produit, mêmes plafonds).
9. Page 2 : concentration 150 g/L qui déclenche `WARNING_DRINK_CONCENTRATION` en « Pleine » → avertissement absent en « 1/4 » si la concentration appliquée repasse sous les plafonds.
10. Infobulle « Plafond à respecter » ouverte → `<table>` avec caption « Repères de glucides selon la durée », 4 lignes, première ligne « Moins de 45 min », dernière « Au-delà de 2 h 30 » ; le texte `CAPS_HELP` est toujours présent.
11. `CARB_DURATION_GUIDE` : 4 entrées, aucune chaîne vide.
12. Les tests existants SPEC-02 à SPEC-09 restent verts ; seules les requêtes `getByLabelText("Concentration (g/L)")` de `NutritionPlanner.test.tsx` sont mises à jour avec le nouveau libellé.

### Partie A — Toi (avant)

- Décider du libellé « obligatoire » / « recommandé » (note ci-dessus).
- La modification locale de `DrinkFields.tsx` (libellé « Concentration (g/L) préconisé ») casse aujourd'hui les tests de `NutritionPlanner.test.tsx` : la laisser à l'agent, qui la remplace par le libellé de cette SPEC.
- Vérifier que `npm run test:run` est vert sur le reste (hors ce libellé).

### Partie B — Agent (TDD strict, un fichier à la fois, dans cet ordre)

1. `lib/nutrition.test.ts` (exemples 1, 2) → `lib/nutrition.ts` (ajouts uniquement).
2. `lib/nutritionStorage.test.ts` (exemple 3) → `lib/nutritionStorage.ts`.
3. `lib/schemas/nutrition.test.ts` (`drinkDilution` accepté, valeur inconnue refusée) → `lib/schemas/nutrition.ts`.
4. `lib/helpTexts.test.ts` (exemple 11) → `lib/helpTexts.ts` (ajouts uniquement).
5. `components/NutritionPlanner.test.tsx` (exemples 4 à 7, mise à jour du libellé, exemple 12) → `components/forms/DrinkFields.tsx`, `components/forms/useNutritionForms.ts`, `components/NutritionPlanner.tsx`.
6. `components/NutritionPlanView.test.tsx` (exemples 8, 9) → `components/NutritionPlanView.tsx`.
7. `components/HomeContent.test.tsx` (exemple 10) → `components/HomeContent.tsx`.

Si `components/providers/UserSettingsProvider.test.tsx` ou une fixture de test casse uniquement à cause du nouveau champ `drinkDilution` dans `NutritionSettings`, ajouter le champ à la fixture (et rien d'autre) et le signaler.

### Fichiers à créer / modifier

- specs/SPEC-07.6.md (créé)
- lib/nutrition.ts + lib/nutrition.test.ts (ajouts uniquement)
- lib/nutritionStorage.ts + lib/nutritionStorage.test.ts
- lib/schemas/nutrition.ts + lib/schemas/nutrition.test.ts
- lib/helpTexts.ts + lib/helpTexts.test.ts (ajouts uniquement)
- components/forms/DrinkFields.tsx
- components/forms/useNutritionForms.ts
- components/NutritionPlanner.tsx + components/NutritionPlanner.test.tsx
- components/NutritionPlanView.tsx + components/NutritionPlanView.test.tsx
- components/HomeContent.tsx + components/HomeContent.test.tsx
- components/providers/UserSettingsProvider.test.tsx (fixture uniquement, si nécessaire)

`computeMultiProductPlan`, `buildDrinkIntake`, `computeNutritionPlan`, `components/InfoTooltip.tsx`, `lib/storage.ts`, `app/**`, `package.json` : inchangés. Si un test existant hors liste casse, s'arrêter et le signaler.

### Contraintes

Voir [SPEC-07](SPEC-07.md) (contraintes communes). En plus :

- Aucune formule dans le JSX : la concentration appliquée vient de `effectiveConcentration`.
- Le coefficient s'applique **une seule fois**, au moment de construire la `DrinkInput` ; la valeur saisie `drinkConcentration` reste la concentration préconisée, jamais réécrite.
- Accès au `localStorage` uniquement via `lib/nutritionStorage.ts`.
- Chaque champ garde son `<label>` ; « Concentration de la boisson » et « Concentration préconisée (g/L) » doivent rester uniques pour `getByLabelText`.
- Couleurs uniquement via les tokens du thème ; mobile-first (320 px), cibles tactiles ≥ 44 px, focus visible, animations `motion-safe:`.
- Wording : estimation indicative, pas de conseil médical.

### Critères d'acceptation (vérifiables par commande)

- [ ] `npm run test:run`, `npm run typecheck` et `npm run lint` passent
- [ ] Tests des exemples 1 à 12
- [ ] `grep -rn "localStorage" components app` ne retourne rien
- [ ] `grep -rn "fetch" app components lib` ne retourne rien
- [ ] `grep -nE "#[0-9a-fA-F]{3,8}|gray-|bg-black|bg-white|text-black|text-white" components app` ne retourne rien
- [ ] `git diff --stat` : seuls les fichiers listés sont modifiés, `package.json` inchangé

### Partie C — Toi (après)

`npm run dev` : saisir une boisson à 40 g/L, déplacer le curseur sur chaque cran (valeur appliquée affichée), valider, recharger la page (dilution conservée), puis « Voir mes résultats » et comparer les glucides de la boisson et le nombre de produits solides entre « Pleine » et « 1/2 ». Ouvrir l'infobulle « Plafond à respecter » à 320 / 390 px (tableau lisible, sans défilement horizontal). Vérifier le curseur au clavier (flèches) et au lecteur d'écran (`aria-valuetext`). Commit uniquement après `npx tsc --noEmit` et les tests, avec ton accord.

### Hors périmètre

Proposer automatiquement une dilution selon la durée ou la température, adapter le plafond de glucides à partir du tableau des repères (le tableau reste informatif), modifier la fréquence ou le volume des prises de boisson (`DRINK_SERVING_ML`, `DRINK_INTERVAL_MINUTES`), réorganisation des pages 1 et 2 décrite au point 7 (autre SPEC).
