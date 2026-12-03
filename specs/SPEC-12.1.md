## SPEC-12.1 — Correctif : email intégré au formulaire de feedback

### Contexte

Correctif de [SPEC-12](SPEC-12.md), point 12 de [evolution-app.md](evolution-app.md). La popup email, qui s'ouvre sur l'accueil après un clic sur « Modifier mes données », interrompt la navigation. Pour plus de confort, l'email devient **un champ facultatif du formulaire `/feedback`**. L'utilisateur fait un seul geste et un seul envoi.

Conséquences :

- la popup `EmailPrompt` disparaît, ainsi que le compteur `countBtnUpdate` et le drapeau `emailPromptShown` ;
- la redirection au 6e « Voir mon plan » vers `/feedback` ne change pas ;
- l'API route ne gère plus qu'un type de message : le feedback, avec un email éventuel.

Pas de nouvelle dépendance. TDD : chaque test modifié est vu en échec AVANT le code.

### Comportement

**Stockage** (`lib/engagementStorage.ts`, modifier) :

- Le schéma se réduit à `{ countViewPlan: number; feedbackDone: boolean }`. La clé `kcalapp:engagement:v1` ne change pas. `z.object` ignore les champs en trop : les données déjà enregistrées (avec `countBtnUpdate` / `emailPromptShown`) restent valides, et l'utilisateur garde son compteur.
- Fonctions supprimées : `incrementUpdateClicks`, `shouldShowEmailPrompt`, `markEmailPromptShown`.
- Fonctions conservées sans changement : `incrementViewPlan`, `isFeedbackDone`, `markFeedbackDone`.

**Schémas** (`lib/schemas/contact.ts`, modifier) :

- `subscribeFormSchema` et `SubscribeFormValues` sont supprimés.
- `feedbackFormSchema` reçoit deux champs :
  - `email: z.string().trim().optional()` : une chaîne vide signifie « pas d'inscription » ;
  - `consent: z.boolean().optional()`.
- Règle croisée (`superRefine`), appliquée **seulement si `email` est non vide** :
  - email invalide → erreur sur `email` : « Adresse email invalide » ;
  - `consent !== true` → erreur sur `consent` : « Coche la case pour continuer ».
- Email vide avec case cochée : c'est valide, le consentement est ignoré.
- `contactRequestSchema` n'est plus une union discriminée. Il devient `feedbackFormSchema.extend({ website: z.string().optional() })`, et le champ `kind` disparaît. `ContactRequest` suit ce schéma.

**Formulaire** (`components/FeedbackForm.tsx`, modifier) :

- Après le commentaire, un bloc `fieldset` reprend la légende de SPEC-12 :
  - Légende : « Suivre l'application (facultatif) »
  - Texte : « Si tu souhaites suivre les mises à jour, les évolutions et être le premier à tester l'application mobile Android gratuitement, ajoute ton adresse email. »
  - Champ `type="email"`, label « Adresse email », `autoComplete="email"`.
  - Case : « J'accepte que mon adresse email soit utilisée uniquement pour m'informer des évolutions de l'application. »
  - Mention (corrigée, car Resend est un sous-traitant) : « Ton adresse est transmise par email au développeur de l'application, sans être enregistrée dans une base de données. Tu peux te désinscrire à tout moment en répondant à un de ses emails. »
- `defaultValues` reçoit `email: ""` et `consent: false`.
- Envoi : `sendContact({ frequency, mobile, savePlans, comment, email, consent, website })`.
- Le reste ne change pas : questions, lien « Passer et voir mon plan », messages de succès et d'échec, honeypot.

**Route** (`app/api/contact/route.ts`, modifier) :

- `buildEmail` ne traite plus que le feedback. Si `email` est non vide :
  - `subject: "Nouveau retour utilisateur + inscription"` et `reply_to: email` ;
  - `text` se termine par `""`, `"Adresse email : <email>"`, `"Consentement : oui"`.
- Sans email : sujet et corps comme aujourd'hui, sans `reply_to`.
- Le reste ne change pas : 400, honeypot, 503, 502, texte brut uniquement.

**Client** (`lib/contactClient.ts`) : aucun changement de code. Seul son test est adapté (charge utile sans `kind`).

**Suppressions de la popup** :

- `components/EmailPrompt.tsx` et `components/EmailPrompt.test.tsx` : supprimer.
- `components/HomeContent.tsx` : retirer l'import et le rendu de `EmailPrompt`, l'état `emailPromptOpen`, le `useEffect` et les imports `markEmailPromptShown` / `shouldShowEmailPrompt`. `useEffect` est retiré de l'import React s'il ne sert plus. `handleShowResults` ne change pas.
- `components/NutritionPlanView.tsx` : retirer le `onClick={incrementUpdateClicks}` et son import. Le `<Link>` revient à sa forme d'avant SPEC-12.
- `components/InfoTooltip.tsx` : `BACKDROP`, `PANEL` et `CLOSE` redeviennent privés (plus aucun autre fichier ne les importe).

### Exemples de référence (à couvrir par des tests)

1. Feedback complet sans email → 200. Resend est appelé avec le sujet « Nouveau retour utilisateur », sans `reply_to`, et le corps ne contient pas « Adresse email ».
2. Feedback avec `email: "a@b.fr"` et `consent: true` → 200. Le sujet contient « + inscription », `reply_to` vaut `"a@b.fr"` et le corps contient « Adresse email : a@b.fr ».
3. Schéma : `email: "pas-un-email"` → erreur « Adresse email invalide » sur `email`.
4. Schéma : `email: "a@b.fr"` sans `consent` → erreur « Coche la case pour continuer » sur `consent`.
5. Schéma : `email: ""` avec `consent: true` → valide.
6. Route : un corps avec `email` invalide → 400, `fetch` n'est pas appelé.
7. FeedbackForm : email saisi sans case cochée → « Coche la case pour continuer », `sendContact` n'est pas appelé.
8. FeedbackForm : envoi complet avec email et case cochée → `sendContact` reçoit `email` et `consent: true`, et `feedbackDone` passe à `true`.
9. Stockage : `{"countBtnUpdate":3,"countViewPlan":2,"emailPromptShown":true,"feedbackDone":false}` enregistré → `incrementViewPlan()` renvoie 3.
10. Accueil : aucune fenêtre `role="dialog"` ne s'ouvre au montage, quel que soit l'état stocké.
11. Les exemples 1, 2, 3, 6, 7, 8, 13, 14, 15, 16, 17 de SPEC-12 restent verts. Les exemples 4, 5, 9 et 10 sont retirés avec la popup.

### Fichiers à créer / modifier

- `lib/engagementStorage.ts` + `.test.ts` (modifier)
- `lib/schemas/contact.ts` + `.test.ts` (modifier)
- `app/api/contact/route.ts` + `route.test.ts` (modifier)
- `lib/contactClient.test.ts` (modifier : charge utile sans `kind`)
- `components/FeedbackForm.tsx` + `.test.tsx` (modifier)
- `components/HomeContent.tsx` + `.test.tsx` (modifier : retrait de la popup)
- `components/NutritionPlanView.tsx` + `.test.tsx` (modifier : retrait du `onClick`)
- `components/InfoTooltip.tsx` (modifier : constantes de nouveau privées)
- `components/EmailPrompt.tsx`, `components/EmailPrompt.test.tsx` (supprimer)
- `specs/evolution-app.md` (modifier : point 12, remplacer la popup sur « Modifier mes données » par le champ email du formulaire)

### Contraintes

- TypeScript strict, pas de `any`.
- Pas de nouvelle dépendance.
- L'email reste facultatif : il ne bloque jamais l'envoi du feedback quand il est vide.
- Le consentement n'est exigé **que** si un email est saisi.
- Emails en texte brut uniquement. Aucune donnée n'est stockée côté serveur ni écrite dans les logs.

### Critères d'acceptation (vérifiables par commande)

- [ ] `npx tsc --noEmit` passe sans erreur
- [ ] `npm run test:run` passe, exemples 1 à 11 couverts
- [ ] `npm run lint` passe
- [ ] `grep -rn "EmailPrompt\|countBtnUpdate\|emailPromptShown\|subscribeFormSchema\|incrementUpdateClicks" app components lib` ne renvoie rien

### Partie C — Toi (après)

- `npm run dev` : six « Voir mon plan » valides → `/feedback`.
  - Un envoi sans email arrive bien avec le sujet simple.
  - Un envoi avec email arrive bien avec « + inscription ». « Répondre » cible bien l'adresse de l'utilisateur.
- « Modifier mes données » ne déclenche plus aucune fenêtre.

### Hors périmètre

Accès permanent à `/feedback` (lien dans le pied de page ou sur la page du plan), changement du seuil de 6 plans, base de données, liste de contacts Resend.
