## SPEC-14 — Point 14 : apport hydrique réglable (400 à 800 ml/h)

### Contexte

Point 14 de [evolution-app.md](evolution-app.md). Aujourd'hui l'apport hydrique est fixe à 600 ml/h. Ce n'est pas une constante : il résulte de `DRINK_SERVING_ML = 150` ml × une prise toutes les `DRINK_INTERVAL_MINUTES = 15` min (`lib/nutrition.ts`). La jauge « Eau » a de son côté un plafond fixe `HYDRATION_CAP_ML_PER_HOUR = 750`.

L'utilisateur doit pouvoir ajuster le débit entre 400 et 800 ml/h avec un curseur, et l'info-bulle du bloc « Plafond à respecter » doit donner des conseils sur la valeur à choisir.

Pas de nouvelle dépendance. Pas de base de données : stockage local uniquement. TDD : chaque test est vu en échec AVANT le code.

---

### Décisions

- Curseur à crans discrets, **pas de 100** : 400 · 500 · 600 · 700 · 800 ml/h. Défaut **600** (comportement actuel inchangé).
- Intervalle entre deux prises **fixe à 15 min**. Volume par prise = `débit / 4` : 100 · 125 · 150 · 175 · 200 ml.
- Le curseur est placé dans `CapsFields`, **sous** les champs « Glucides max » et « Sodium max », construit comme le curseur de dilution de `DrinkFields` (input range, `aria-valuetext`, libellés `aria-hidden` sous le curseur).
- La valeur est **enregistrée** dans `NutritionSettings` (localStorage), comme `drinkDilution`. Un enregistrement sans ce champ, ou avec une valeur invalide, retombe sur 600 sans erreur ni perte des autres champs.
- Le curseur est visible même si la boisson énergétique n'est pas activée (le débit ne sert que si la boisson est activée).
- Le plafond de la jauge « Eau » passe de 750 à **800 ml/h** (= maximum du curseur). La jauge ne passe donc jamais en dépassement avec le seul curseur.

---

### Comportement

**Calcul** (`lib/nutrition.ts`, modifier) :

- Ajouter, exportés et commentés :
  ```ts
  export const DRINK_RATE_VALUES = ["400", "500", "600", "700", "800"] as const;
  export type DrinkRate = (typeof DRINK_RATE_VALUES)[number];
  export const DRINK_RATE_DEFAULT: DrinkRate = "600";
  export function isDrinkRate(value: unknown): value is DrinkRate;
  export function drinkServingMl(rate: DrinkRate): number; // rate / 4
  ```
  (même forme que `DRINK_DILUTION_VALUES` / `isDrinkDilution` ; l'index du curseur se déduit comme `drinkDilutionIndex`.)
- Supprimer `DRINK_SERVING_ML`. `DRINK_INTERVAL_MINUTES` reste à 15.
- `DrinkInput` reçoit `rate: DrinkRate`. `buildDrinkIntake` : `volumeMl = servings × drinkServingMl(rate)`. La fonction mono-produit (`servings × DRINK_SERVING_ML`, ~l.414) prend le débit de la même façon (champ `drinkRate` de `NutritionFormValues`, défaut 600).
- Poudre, glucides, kcal et sodium de la boisson restent dérivés de `volumeMl` : ils varient proportionnellement au débit.
- `HYDRATION_CAP_ML_PER_HOUR` = 800 ; `HYDRATION_CAP_RECOMMENDED` inchangé (400 à 800).
- `computeHydrationRate` inchangé.

**Stockage** (`lib/nutritionStorage.ts`, modifier) :

- `NutritionSettings.drinkRate: DrinkRate`, valeur par défaut dans `EMPTY_NUTRITION_SETTINGS`.
- Schéma v2 : même technique que `drinkDilution` (`z.unknown().optional().transform(...)`, repli sur `DRINK_RATE_DEFAULT`).
- Migration v1 : `drinkRate: DRINK_RATE_DEFAULT`.
- La clé `kcalapp:nutrition:v2` ne change pas.

**Schémas et formulaires** :

- `lib/schemas/nutrition.ts` : `capsSchema` accepte `drinkRate` (`z.enum(DRINK_RATE_VALUES).optional()`), type `CapsValues` mis à jour.
- `components/forms/useNutritionForms.ts` : `defaultValues` de `capsForm` inclut `drinkRate` ; `handleReset` remet 600.
- `components/forms/CapsFields.tsx` : curseur « Apport hydrique (ml/h) » sous les deux champs, `patchSettings({ drinkRate })` à chaque changement, libellés 400 … 800 sous le curseur, texte de résultat `data-testid="drink-rate-result"` : « Prise : 150 ml toutes les 15 min ». `CapsFields` reçoit la valeur courante en prop (comme `dilution` pour `DrinkFields`).

**Branchement** :

- `components/NutritionPlanView.tsx` et `components/NutritionPlanner.tsx` : passer `settings.drinkRate` au calcul de la boisson (`DrinkInput.rate`, `drinkSchema`/`capsSchema` si nécessaire).
- `components/NutritionTimeline.tsx` : afficher `drinkServingMl(rate)` à la place de `DRINK_SERVING_ML` (le débit vient du plan ou des paramètres, au choix du code existant le plus simple).
- `components/results/ProductRecap.tsx` : aucun changement de logique ; le texte « Repère usuel : 400 à 800 ml/h » reste.

**Info-bulle** (`lib/helpTexts.ts`, modifier) :

- `CAPS_HELP` : la phrase « plafond de boisson fixé à 750 ml/h » est remplacée (le débit est maintenant réglable).
- Ajouter un second paragraphe de conseils, exporté (ex. `HYDRATION_RATE_HELP`), affiché dans un `<p>` distinct sous `CAPS_HELP` dans `components/HomeContent.tsx` et dans l'info-bulle du bloc plafonds de `NutritionPlanner.tsx` si elle y apparaît. Texte proposé (à relire) :

  > Apport hydrique : 400 ml/h pour un effort court, frais ou à faible intensité ; 600 ml/h est une valeur médiane pour la plupart des efforts ; 700 à 800 ml/h pour la chaleur, une forte transpiration ou un effort long. Teste en entraînement : trop boire peut donner des troubles digestifs, et au-delà d'1 L/h le risque d'hyponatrémie augmente. Information générale, pas un conseil médical.

  Les bornes viennent de `DRINK_RATE_*` / `HYDRATION_CAP_RECOMMENDED`, pas de nombres écrits en dur.

---

### Fichiers concernés

Code : `lib/nutrition.ts`, `lib/nutritionStorage.ts`, `lib/schemas/nutrition.ts`, `lib/helpTexts.ts`, `components/forms/CapsFields.tsx`, `components/forms/useNutritionForms.ts`, `components/NutritionPlanView.tsx`, `components/NutritionPlanner.tsx`, `components/NutritionTimeline.tsx`, `components/HomeContent.tsx`.

Tests à adapter ou ajouter : `lib/nutrition.test.ts`, `lib/nutritionStorage.test.ts`, `lib/schemas/nutrition.test.ts`, `lib/helpTexts.test.ts`, `components/NutritionPlanner.test.tsx`, `components/NutritionPlanView.test.tsx`, `components/NutritionTimeline.test.tsx`, `components/HomeContent.test.tsx`, `components/providers/UserSettingsProvider.test.tsx` (fixtures `NutritionSettings`).

Aucun autre fichier.

---

### Exemples de référence (à couvrir par des tests)

1. Défaut : débit 600, 60 min → 4 prises de 150 ml, `volumeMl` = 600 (résultat identique à aujourd'hui).
2. Débit 400, 60 min → 4 prises de 100 ml, 400 ml.
3. Débit 800, 60 min → 4 prises de 200 ml, 800 ml.
4. Débit 700, 90 min → 6 prises de 175 ml, 1 050 ml, soit 700 ml/h.
5. Débit 800 : poudre, glucides et sodium de la boisson valent 4/3 de ceux à 600.
6. `isDrinkRate("550")` et `isDrinkRate(600)` (nombre) → faux ; `isDrinkRate("700")` → vrai.
7. Stockage : enregistrement v2 sans `drinkRate` → relu avec 600, autres champs intacts.
8. Stockage : `drinkRate: "999"` → relu avec 600.
9. Stockage : migration v1 → `drinkRate` = 600.
10. `capsSchema` : `drinkRate: "500"` valide ; `"450"` refusé.
11. CapsFields : le curseur est présent sous les champs glucides et sodium, à 600 par défaut, avec « Prise : 150 ml toutes les 15 min ».
12. CapsFields : déplacer le curseur sur 800 → `patchSettings({ drinkRate: "800" })`, texte « Prise : 200 ml toutes les 15 min », `aria-valuetext` cohérent.
13. NutritionPlanView : débit 800 → jauge « Eau : 800 ml/h » sans dépassement ; les tests existants (« Eau : 600 ml/h », override à 900 → dépassement) restent verts.
14. NutritionTimeline : débit 400 → chaque prise de boisson affiche « 100 ml ».
15. HomeContent : l'info-bulle contient le paragraphe de conseils dans un `<p>` distinct, sans la mention « fixé à 750 ml/h ».
16. Réinitialisation du plan : le curseur revient à 600.

### Vérification

`npx tsc --noEmit` et la suite de tests avant toute proposition de commit. Vérification manuelle : régler le curseur à 400 puis 800, constater le volume par prise dans la timeline, la jauge « Eau » et le récapitulatif ; recharger la page, la valeur est conservée.
