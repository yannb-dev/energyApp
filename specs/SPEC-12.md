## SPEC-12 — Point 12 : récupération d'email et formulaire d'expérience utilisateur

### Contexte

Point 12 de [evolution-app.md](evolution-app.md), prévu pour la version test sur Vercel (plan Hobby). Deux objectifs :

1. récupérer l'email des utilisateurs qui veulent suivre les évolutions et tester l'app Android ;
2. recueillir un retour d'expérience structuré.

L'app n'a ni base de données ni backend : tout est en localStorage via `lib/storage.ts`. On ajoute **une seule API route**, qui transmet les données par email (Resend) à l'adresse pro. **Rien n'est stocké côté serveur.**

Appel de Resend par `fetch` sur son API REST : **pas de nouvelle dépendance**. TDD : chaque fichier a son test écrit et vu en échec AVANT le code.

### Comportement

**Compteurs** (`lib/engagementStorage.ts`, créer, sur le modèle de `lib/athleteStorage.ts`) :

- Une clé `ENGAGEMENT_STORAGE_KEY = "kcalapp:engagement:v1"`, validée par un schéma zod :
  ```ts
  { countBtnUpdate: number; countViewPlan: number; emailPromptShown: boolean; feedbackDone: boolean }
  ```
  Valeur par défaut : `{ 0, 0, false, false }`. Elle s'applique si la clé est absente, si le JSON est invalide ou si le schéma échoue.
- Fonctions, toutes via `loadItem` / `saveItem`, toutes silencieuses si le stockage est indisponible :
  - `incrementUpdateClicks(): void` ;
  - `incrementViewPlan(): number` : renvoie la nouvelle valeur ;
  - `shouldShowEmailPrompt(): boolean` : `countBtnUpdate >= 1 && !emailPromptShown` ;
  - `markEmailPromptShown(): void` ;
  - `isFeedbackDone(): boolean` / `markFeedbackDone(): void`.
- « Réinitialiser » (profil ou nutrition) **ne touche pas** cette clé.

**Popup email** :

- `NutritionPlanView.tsx` : le `<Link>` « Modifier mes données » reçoit `onClick={incrementUpdateClicks}`. La navigation ne change pas.
- `HomeContent.tsx` : dans un `useEffect` au montage, si `shouldShowEmailPrompt()` est vrai, ouvrir `<EmailPrompt>` et appeler `markEmailPromptShown()` **à l'ouverture**. Elle ne s'affiche donc qu'une fois, même si l'utilisateur recharge sans répondre.
- `components/EmailPrompt.tsx` (créer) : une fenêtre modale.
  - Rendu : portail + voile + panneau, avec les classes de `InfoTooltip.tsx`. On exporte depuis ce fichier `BACKDROP`, `PANEL` et `CLOSE`, sans autre changement.
  - Accessibilité : `role="dialog"`, `aria-modal="true"`, `aria-labelledby` sur le titre.
  - Titre `h2` : « L'application te plaît ? »
  - Texte : « Si tu souhaites suivre les mises à jour, les évolutions et être le premier à tester l'application mobile Android gratuitement, ajoute ton adresse email. »
  - Champ email (label « Adresse email »).
  - Case obligatoire : « J'accepte que mon adresse email soit utilisée uniquement pour m'informer des évolutions de l'application. »
  - Mention : « Ton adresse n'est ni stockée par l'application ni transmise à des tiers. Tu peux te désinscrire à tout moment en répondant à un de nos emails. »
  - Champ piège caché `website` (`aria-hidden`, `tabIndex={-1}`, `autoComplete="off"`).
  - Boutons « M'inscrire » (submit) et « Non merci ». Le bouton ✕ et la touche Échap ferment aussi la fenêtre.
  - Validation : react-hook-form + `zodResolver(subscribeFormSchema)`. Erreurs : « Adresse email invalide », « Coche la case pour continuer ».
  - Après l'envoi :
    - succès : le message « Merci, c'est noté ! » remplace le formulaire, avec un bouton « Fermer » ;
    - échec : « L'envoi a échoué, réessaie plus tard. » (`role="alert"`), et le formulaire reste affiché.

**Redirection feedback** :

- `HomeContent.tsx` `handleShowResults` : **seulement si** toutes les validations passent :
  ```ts
  const count = incrementViewPlan();
  router.push(count === 6 && !isFeedbackDone() ? "/feedback" : "/nutrition");
  ```
- `app/feedback/page.tsx` (créer) : même mise en page que `app/nutrition/page.tsx`, rend `<FeedbackForm />`.
- `components/FeedbackForm.tsx` (créer, client) : titre « Ton avis compte », puis trois `fieldset` de boutons radio obligatoires :
  - Q1 « À quelle fréquence utilises-tu l'application ? » : `first` « C'est la première fois » · `each-outing` « Avant chaque sortie longue » · `sometimes` « De temps en temps »
  - Q2 « Une application mobile serait-elle plus pertinente ? » : `yes` « Oui » · `no` « Non » · `no-opinion` « Sans avis »
  - Q3 « Souhaites-tu sauvegarder tes plans ? » : `yes` « Oui » · `no` « Non »
  - Ensuite : un `textarea` optionnel « Un commentaire ? » (500 caractères max) et le champ piège `website`.
  - Boutons : « Envoyer mon avis » (submit), et un lien « Passer et voir mon plan » vers `/nutrition`.
  - Si une question n'a pas de réponse : « Choisis une réponse ».
  - Si l'envoi réussit : `markFeedbackDone()`, message « Merci pour ton retour ! » et lien « Voir mon plan ».
  - Si l'envoi échoue : le même message d'erreur que la popup.

**Schémas** (`lib/schemas/contact.ts`, créer, exporté par `lib/schemas/index.ts`) :

- `subscribeFormSchema` : `{ email: z.email(), consent: z.literal(true), website: z.string().max(0).optional() }`.
- `feedbackFormSchema` : `{ frequency: z.enum([...]), mobile: z.enum([...]), savePlans: z.enum([...]), comment: z.string().trim().max(500).optional(), website: ... }`.
- `contactRequestSchema` : `z.discriminatedUnion("kind", [...])`. Chaque variante est le schéma de formulaire augmenté de `kind: "subscribe" | "feedback"`.
- Le honeypot est **accepté** par le schéma de la route (`website: z.string().optional()`) : c'est la route qui l'ignore en silence, sans révéler le piège au robot.

**Client** (`lib/contactClient.ts`, créer) :

- `sendContact(payload: ContactRequest): Promise<boolean>` : fait un `POST /api/contact` en JSON et renvoie `true` si la réponse est `ok`. Une exception réseau renvoie `false`.

**Variables d'environnement** (`lib/env.ts`, créer, bloc catalogue [B03] réduit) :

```ts
const EnvSchema = z.object({
  RESEND_TOKEN: z.string().min(32),
  CONTACT_TO_EMAIL: z.email(),
});
export function getEnv(): z.infer<typeof EnvSchema> | null; // safeParse, null si incomplet
```

Écart volontaire avec [B03] : la lecture est **paresseuse** (dans une fonction), pas un `parse` au chargement du module. Ainsi l'app et les tests tournent sans clé Resend : seule la route renvoie 503.

**Route** (`app/api/contact/route.ts`, créer) : `export async function POST(request: Request)`.

1. Si le JSON est illisible ou si `contactRequestSchema.safeParse` échoue → `400 { error: "invalid" }`.
2. Si `website` est non vide → `200 { ok: true }`, **sans envoi**.
3. Si `getEnv()` vaut `null` → `503 { error: "unavailable" }`.
4. Sinon, `fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: \`Bearer ${RESEND_TOKEN}\`, "Content-Type": "application/json" }, body })` avec :
   - `from: "kcalapp <onboarding@resend.dev>"` ;
   - `to: CONTACT_TO_EMAIL` ;
   - pour `subscribe` : `subject: "Nouvel inscrit : <email>"`, `reply_to: <email>` ;
   - pour `feedback` : `subject: "Nouveau retour utilisateur"` ;
   - `text` : un corps **en texte brut uniquement**, jamais `html`. Il liste les champs, avec les libellés français des réponses.
5. Si Resend répond non-`ok` ou si le `fetch` lève → `502 { error: "send_failed" }`. Sinon → `200 { ok: true }`.

### Exemples de référence (à couvrir par des tests)

1. Stockage vide → `incrementViewPlan()` renvoie 1, puis 2.
2. JSON corrompu sous la clé → les valeurs par défaut s'appliquent et l'incrément renvoie 1.
3. `localStorage` qui lève → aucune exception, `shouldShowEmailPrompt()` vaut `false`.
4. 1 clic sur « Modifier mes données » puis montage de l'accueil → la popup s'affiche. Au montage suivant, elle ne s'affiche plus.
5. Avant tout clic sur « Modifier mes données », la popup ne s'affiche jamais.
6. 5 « Voir mon plan » valides → `/nutrition`, puis le 6e → `/feedback`.
7. Un « Voir mon plan » invalide n'incrémente pas le compteur.
8. 6e clic avec `feedbackDone: true` → `/nutrition`.
9. Popup : email invalide → « Adresse email invalide », pas d'appel réseau.
10. Popup : case non cochée → « Coche la case pour continuer ».
11. Route : `{ kind: "subscribe", email: "a@b.fr", consent: true }` avec `fetch` mocké `ok` → 200. Resend est appelé avec `reply_to: "a@b.fr"` et sans champ `html`.
12. Route : `consent: false` → 400.
13. Route : `website: "x"` → 200, `fetch` non appelé.
14. Route : variables absentes → 503.
15. Route : Resend répond 500 → 502.
16. FeedbackForm : envoi sans réponse à Q1 → « Choisis une réponse ».
17. FeedbackForm : envoi complet → `feedbackDone` passe à `true`.

### Partie A — Toi (avant)

- Créer le compte Resend **avec ton adresse pro**. Sans domaine vérifié, `onboarding@resend.dev` n'envoie qu'à l'adresse du compte.
- Créer une clé API, puis renseigner `RESEND_TOKEN` et `CONTACT_TO_EMAIL` dans `.env.local` et dans les variables d'environnement Vercel. L'agent ne lit pas `.env`.

### Partie B — Agent (TDD strict, un fichier à la fois, dans cet ordre)

1. `lib/engagementStorage.ts`
2. `lib/schemas/contact.ts` (+ export dans `lib/schemas/index.ts`)
3. `lib/env.ts`
4. `app/api/contact/route.ts`
5. `lib/contactClient.ts`
6. `components/InfoTooltip.tsx` (exports des styles) puis `components/EmailPrompt.tsx`
7. `components/FeedbackForm.tsx` puis `app/feedback/page.tsx`
8. `components/NutritionPlanView.tsx` puis `components/HomeContent.tsx`

### Fichiers à créer / modifier

- `lib/engagementStorage.ts` + `.test.ts` (créer)
- `lib/schemas/contact.ts` + `.test.ts` (créer), `lib/schemas/index.ts` (modifier : export)
- `lib/env.ts` + `.test.ts` (créer)
- `lib/contactClient.ts` + `.test.ts` (créer)
- `app/api/contact/route.ts` + `route.test.ts` (créer)
- `components/EmailPrompt.tsx` + `.test.tsx` (créer)
- `components/FeedbackForm.tsx` + `.test.tsx` (créer)
- `app/feedback/page.tsx` (créer)
- `components/InfoTooltip.tsx` (modifier : `export` des constantes `BACKDROP`, `PANEL`, `CLOSE`)
- `components/NutritionPlanView.tsx` + test (modifier : `onClick` du lien)
- `components/HomeContent.tsx` + test (modifier : popup au montage, redirection au 6e plan)

### Contraintes

- TypeScript strict, pas de `any`.
- Pas de nouvelle dépendance : Resend est appelé par `fetch`.
- Le localStorage n'est accédé que via `lib/storage.ts`.
- `process.env` n'est lu que dans `lib/env.ts`.
- Aucune donnée utilisateur n'est stockée côté serveur, ni écrite dans les logs.
- Les emails envoyés sont en texte brut (`text`), jamais en `html`.
- Les tests de route mockent `fetch` (`vi.stubGlobal`) et les variables d'environnement (`vi.stubEnv`) : aucun appel réseau réel.
- Les textes affichés restent en français, et le code en anglais.

### Critères d'acceptation (vérifiables par commande)

- [ ] `npx tsc --noEmit` passe sans erreur
- [ ] `npm run test:run` passe, exemples 1 à 17 couverts
- [ ] `npm run lint` passe
- [ ] `grep -rn "process.env" app components lib --include=*.ts --include=*.tsx | grep -v test` ne renvoie que `lib/env.ts`

### Partie C — Toi (après)

- `npm run dev` : un clic sur « Modifier mes données » → la popup s'affiche une seule fois. Une inscription réelle arrive bien dans la boîte pro.
- Six « Voir mon plan » valides → `/feedback`. L'envoi arrive bien, puis « Passer » mène bien au plan.
- Pour rejouer le parcours : supprimer la clé `kcalapp:engagement:v1` dans les DevTools.

### Hors périmètre

Base de données, liste de contacts Resend (Audience), rate limiting, domaine d'envoi vérifié, page de mentions légales / politique de confidentialité complète, désinscription automatisée.
