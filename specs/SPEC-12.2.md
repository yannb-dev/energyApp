## SPEC-12.2 — Correctif : nouvelles questions du feedback et résultats non rafraîchis

### Contexte

Point 12.2 de [evolution-app.md](evolution-app.md), suite de [SPEC-12](SPEC-12.md) et [SPEC-12.1](SPEC-12.1.md). Deux corrections indépendantes :

1. les questions du formulaire `/feedback` sont remplacées ;
2. bug : après « Modifier mes données », les résultats (coût de l'effort, métabolisme de base, dépense journalière) gardent leurs anciennes valeurs. Les nouvelles apparaissent après l'ouverture ou la fermeture d'une info-bulle.

Pas de nouvelle dépendance. TDD : chaque test modifié est vu en échec AVANT le code.

---

## Correctif 1 — Questions du formulaire

### Décisions

- Les trois anciennes questions (`frequency`, `mobile`, `savePlans`) sont **supprimées** et remplacées par neuf questions à choix unique, toutes obligatoires.
- La dixième est une zone de texte **facultative** (500 caractères max). Elle remplace « Un commentaire ? » et garde la clé `comment`.
- Le bloc « Suivre l'application (facultatif) », le honeypot, les messages et le lien « Passer et voir mon plan » ne changent pas.
- Les textes affichés sont corrigés (orthographe, accords, trait d'union) par rapport à evolution-app.md.
- La clé `kcalapp:engagement:v1` ne change pas : un utilisateur qui a déjà répondu (`feedbackDone: true`) n'est pas redirigé à nouveau.

### Questions (ordre d'affichage)

| Clé              | Légende                                                                                                                                                      | Valeur → libellé                                                                                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `usability`      | La prise en main de l'application est :                                                                                                                      | `simple` « Simple, je saisis facilement mes données » · `complex-at-first` « Complexe au début » · `too-much-data` « Incompréhensible, trop de données »                                                      |
| `multipleDrinks` | Souhaites-tu saisir plusieurs boissons ?                                                                                                                     | `often-change` « Oui, je change souvent » · `several-in-plan` « Oui, et je veux inclure plusieurs boissons dans le plan » · `no` « Non »                                                                      |
| `carbCap`        | Le plafond des glucides est-il pertinent ?                                                                                                                   | `manual` « Oui, je peux le gérer manuellement » · `automatic` « Non, je préfère une valeur automatique en fonction de l'effort »                                                                              |
| `solidProducts`  | La gestion des produits solides (ajout, suppression, ordre) est :                                                                                            | `clear` « Simple et lisible » · `unclear` « Manque de lisibilité » · `too-many-buttons` « Trop de boutons »                                                                                                   |
| `gpxTimeline`    | Souhaites-tu une timeline incluse dans le profil altimétrique quand une trace GPX est importée (comme sur les dossards de trail, avec les ravitaillements) ? | `yes` « Oui » · `no` « Non »                                                                                                                                                                                  |
| `afterEffort`    | Souhaites-tu une page de conseils pour l'après-effort ?                                                                                                      | `from-effort` « Oui, en fonction de mon effort réalisé » · `default-values` « Oui, avec des valeurs par défaut » · `no` « Non »                                                                               |
| `mobileStore`    | Souhaites-tu voir cet outil sur les stores mobiles ?                                                                                                         | `same` « Oui, la même chose » · `with-history` « Oui, sur Android/iOS avec une sauvegarde des plans déjà exécutés » · `no` « Non »                                                                            |
| `alerts`         | Sur une application mobile, après l'édition d'un plan, souhaites-tu pouvoir déclencher des alertes de temps (hydratation, alimentation) ?                    | `watch` « Oui, via des notifications reçues sur ma montre ou mon compteur » · `gpx-poi` « Oui, via des POI dans une trace GPX » · `sound` « Oui, via une alerte sonore depuis mon smartphone » · `no` « Non » |
| `scanner`        | Un scanner pour ajouter tes produits serait-il un plus ?                                                                                                     | `yes` « Oui » · `no` « Non »                                                                                                                                                                                  |
| `comment`        | Quelle fonctionnalité souhaites-tu voir apparaître sur ce type d'application ? Souhaites-tu laisser un commentaire ?                                         | `textarea`, facultatif                                                                                                                                                                                        |

### Comportement

**Schémas** (`lib/schemas/contact.ts`, modifier) :

- Le tableau ci-dessus est décrit **une seule fois**, dans une constante exportée :
  ```ts
  export const FEEDBACK_QUESTIONS = [
    { key: "usability", legend: "…", options: [{ value: "simple", label: "…" }, …] },
    …
  ] as const;
  ```
  Le schéma, le formulaire et l'email en dérivent. Les types restent stricts (une valeur d'une autre question est refusée).
- Supprimer `FREQUENCY_*`, `MOBILE_*`, `SAVE_PLANS_*` (listes, types et libellés).
- Exporter `COMMENT_LABEL` (légende de la dixième question).
- Réponse manquante ou inconnue : « Choisis une réponse ».
- Règles `comment`, `email`, `consent`, `website` et `contactRequestSchema` : inchangées.

**Formulaire** (`components/FeedbackForm.tsx`, modifier) :

- Les `RadioGroup` sont générés en parcourant `FEEDBACK_QUESTIONS`.
- La zone de texte a pour label `COMMENT_LABEL`.
- Les options longues passent à la ligne, le bouton radio reste aligné sur la première ligne (`items-start`).
- `sendContact` reçoit les neuf clés, puis `comment`, `email`, `consent`, `website`.
- À l'envoi avec des réponses manquantes, le focus va sur la première question en erreur (comportement par défaut de react-hook-form, à vérifier).

**Route** (`app/api/contact/route.ts`, modifier) :

- `buildEmail` parcourt `FEEDBACK_QUESTIONS` : pour chacune, la légende, le libellé de la réponse, une ligne vide.
- Le commentaire, s'il est non vide, est précédé de `COMMENT_LABEL`.
- Sujets, `reply_to`, codes 200 / 400 / 502 / 503 et texte brut : inchangés.

**Client** (`lib/contactClient.ts`) : aucun changement de code. Seul son test est adapté.

---

## Correctif 2 — Résultats non rafraîchis

### Reproduction (à faire avant le code)

1. Profil enregistré et activité valide, « Voir mon plan » : noter les trois valeurs.
2. « Modifier mes données » → « Modifier mes paramètres » → changer le poids → « Valider » → « Voir mon plan ».
3. Constaté : anciennes valeurs, jusqu'à l'ouverture ou la fermeture d'une info-bulle.

### Cause probable (hypothèse, non reproduite par un test)

- `next.config.ts` active `cacheComponents: true`. Next.js ne démonte alors pas les pages quittées : il les masque avec `<Activity>` et conserve leur état et leur DOM (`node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`). `/nutrition` est donc **réaffichée**, pas recréée.
- `components/results/EnergySummary.tsx` ne reçoit aucune prop : son rafraîchissement dépend uniquement des contextes. Avec `reactCompiler: true`, la mise à jour reçue pendant que la page est masquée ne semble pas rendue au retour.

### Correction

`components/NutritionPlanView.tsx` : le contenu de la vue est recréé à chaque navigation vers `/nutrition`, avec la clé recommandée par le guide ci-dessus.

```tsx
export default function NutritionPlanView() {
  const { bfcacheId } = useRouter();
  return <NutritionPlanContent key={bfcacheId} />;
}
```

- `NutritionPlanContent` est le composant actuel, renommé, sans autre changement.
- Les données viennent des contextes (layout racine) et du localStorage : rien n'est perdu. Une info-bulle restée ouverte se referme.
- `cacheComponents` et `reactCompiler` restent activés. Pas de `window.location.reload()`.
- Lire dans la documentation locale `useRouter().bfcacheId` avant de coder.
- **Si la reproduction manuelle persiste après ce correctif** : l'hypothèse est fausse. S'arrêter et me le signaler, sans empiler un second correctif.

---

### Exemples de référence (à couvrir par des tests)

1. Schéma : les neuf réponses, sans commentaire ni email → valide.
2. Schéma : une réponse manquante → « Choisis une réponse » sur sa clé.
3. Schéma : `scanner: "maybe"` → refusé.
4. Schéma : commentaire de 501 caractères → refusé.
5. FeedbackForm : les neuf groupes sont affichés avec leurs légendes, ainsi que la zone de texte et le bloc email. Les trois anciennes questions sont absentes.
6. FeedbackForm : envoi à vide → neuf « Choisis une réponse », `sendContact` n'est pas appelé.
7. FeedbackForm : envoi complet → `sendContact` reçoit les neuf clés, `feedbackDone` passe à `true`.
8. Route : feedback complet → 200 ; le corps contient les neuf légendes et les libellés choisis ; pas de champ `html`.
9. Route : ancienne charge utile (`frequency`, `mobile`, `savePlans`) → 400, `fetch` non appelé.
10. NutritionPlanView : quand `bfcacheId` change (`useRouter` mocké), la vue est recréée (une info-bulle ouverte est refermée) et affiche les valeurs du profil courant.
11. Les exemples email de SPEC-12.1 (1 à 8) restent couverts.

L'exemple 10 vérifie le mécanisme, pas le bug lui-même : la preuve de la correction est la reproduction manuelle (partie C).

### Partie A — Toi (avant)

Remettre la base au vert, ou accepter de partir d'une base rouge. Relevé avant cette SPEC :

- `npx tsc --noEmit` : 5 erreurs (exports introuvables de `react-hook-form` et `vitest/config`). Une installation incomplète est possible : essayer `npm ci`.
- `npm run test:run` : 28 échecs sur 626, dans `GpxActivity`, `HomeContent`, `NutritionPlanner`, `NutritionTimeline`, `gpxPacing` et `pacingSkimo`.
- `components/HomeContent.tsx` redirige vers `/feedback` au **3e** plan, Valeur de test oubliée ou nouveau seuil : à trancher.

### Partie B — Agent (TDD strict, dans cet ordre)

1. `lib/schemas/contact.ts`
2. `app/api/contact/route.ts`
3. `components/FeedbackForm.tsx`
4. `lib/contactClient.test.ts`
5. `components/NutritionPlanView.tsx`

### Fichiers à créer / modifier

- `lib/schemas/contact.ts` + `.test.ts` (modifier)
- `app/api/contact/route.ts` + `route.test.ts` (modifier)
- `components/FeedbackForm.tsx` + `.test.tsx` (modifier)
- `lib/contactClient.test.ts` (modifier : nouvelle charge utile)
- `components/NutritionPlanView.tsx` + `.test.tsx` (modifier)
- `app/nutrition/page.test.tsx` (modifier seulement si le mock de `useRouter` y est nécessaire)

### Contraintes

- TypeScript strict, pas de `any`.
- Pas de nouvelle dépendance.
- Textes affichés en français, code en anglais.
- Emails en texte brut uniquement. Aucune donnée stockée côté serveur ni écrite dans les logs.
- Les tests ne font aucun appel réseau réel.

### Critères d'acceptation (vérifiables par commande)

- [ ] `npx vitest run lib/schemas/contact app/api/contact components/FeedbackForm lib/contactClient components/NutritionPlanView app/nutrition` passe, exemples 1 à 11 couverts
- [ ] `npm run test:run` : aucun échec nouveau par rapport au relevé de la partie A
- [ ] `npx tsc --noEmit` : aucune erreur nouvelle (zéro si la partie A est faite)
- [ ] `npm run lint` passe
- [ ] `grep -rnE "FREQUENCY_|MOBILE_(ANSWERS|LABELS)|SAVE_PLANS_" app components lib` ne renvoie rien

### Partie C — Toi (après)

- Rejouer la reproduction du correctif 2 avec `npm run dev`, puis avec `npm run build && npm run start` : les trois valeurs changent sans toucher à une info-bulle.
- Refaire le parcours une seconde fois (nouveau poids, puis nouvelle distance).
- Envoyer un feedback réel : l'email reçu liste les neuf réponses. Pour rejouer la redirection, supprimer la clé `kcalapp:engagement:v1`.
- Relire le formulaire sur un écran de téléphone.

### Hors périmètre

Choix multiple sur les alertes, nouvelle sollicitation des utilisateurs ayant déjà répondu, développement des fonctionnalités évoquées dans les questions, base de données, correction des échecs de tests existants.
