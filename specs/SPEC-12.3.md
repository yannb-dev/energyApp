## SPEC-12.3 — Adaptation : retour d'expérience déclenché par un bouton

### Contexte

Point 12.3 de [evolution-app.md](evolution-app.md), suite de [SPEC-12](SPEC-12.md), [SPEC-12.1](SPEC-12.1.md) et [SPEC-12.2](SPEC-12.2.md).

Aujourd'hui, `HomeContent.tsx` compte les clics valides sur « Voir mon plan » et redirige vers `/feedback` au troisième. Une fois le formulaire envoyé (`feedbackDone: true`), l'utilisateur n'est plus jamais sollicité et ne peut plus donner de retour.

On retire ce déclenchement automatique et on ajoute un bouton sur `/nutrition`.

Pas de nouvelle dépendance. TDD : chaque test ajouté ou modifié est vu en échec AVANT le code.

---

### Décisions

- « Voir mon plan » mène **toujours** à `/nutrition`.
- `lib/engagementStorage.ts` et son test sont **supprimés** : le compteur `countViewPlan` et le drapeau `feedbackDone` n'ont plus d'usage.
- La clé `kcalapp:engagement:v1` déjà présente chez un utilisateur est ignorée : ni lecture, ni migration, ni suppression.
- Le bouton s'intitule **« Donner mon avis »**. C'est un lien (`Link`) vers `/feedback`.
- Il est placé **juste au-dessus du bloc « Résultats »**, sous l'info-bulle « Rappel ».
- Il est toujours visible quand le plan est affiché, même après un premier envoi. Il est absent de l'écran « Données introuvables ».
- Le formulaire est **vierge à chaque visite** de `/feedback`, pour permettre plusieurs retours.
- Questions, champ email, consentement, route `/api/contact` et envoi par Resend : inchangés.

---

### Comportement

**Accueil** (`components/HomeContent.tsx`, modifier) :

- Retirer l'import de `@/lib/engagementStorage`.
- Dans `handleShowResults`, remplacer le comptage et la condition par `router.push("/nutrition")`. Les conditions de validation ne changent pas.

**Vue nutrition** (`components/NutritionPlanView.tsx`, modifier) :

- Ajouter le lien « Donner mon avis » entre le bloc « Rappel » et la section « Résultats ».
- Réutiliser le style `LINK` du fichier et les classes d'animation des éléments voisins (`motion-safe:animate-rise`).

**Formulaire** (`components/FeedbackForm.tsx`, modifier) :

- Retirer l'import et l'appel de `markFeedbackDone`.
- Remplacer le commentaire « proposé au sixième plan » par une description sans compteur.
- Recréer le formulaire à chaque navigation, comme dans `NutritionPlanView` :
  ```tsx
  export default function FeedbackForm() {
    const { bfcacheId } = useRouter();
    return <FeedbackContent key={bfcacheId} />;
  }
  ```
  `FeedbackContent` est le composant actuel, renommé.
- Raison : avec `cacheComponents`, Next masque la page quittée au lieu de la démonter. Sans cette clé, une seconde visite risque d'afficher encore « Merci pour ton retour ! » (voir SPEC-12.2, correctif 2).
- Conséquence acceptée : un formulaire commencé puis quitté repart à vide.

---

### Exemples de référence (à couvrir par des tests)

1. HomeContent : trois « Voir mon plan » valides de suite → trois `router.push("/nutrition")`, jamais `/feedback`.
2. HomeContent : « Voir mon plan » invalide → aucune navigation (test existant, sans l'assertion sur le compteur).
3. NutritionPlanView : le lien « Donner mon avis » a pour `href` `/feedback`.
4. NutritionPlanView : ce lien est placé avant le titre « Résultats » et après le bouton « Rappel de l'activité » dans le DOM.
5. NutritionPlanView : données manquantes → pas de lien « Donner mon avis ».
6. FeedbackForm : envoi complet → message « Merci pour ton retour ! » ; rien n'est écrit dans le `localStorage`.
7. FeedbackForm : après un envoi, `bfcacheId` change → formulaire vierge, et un second envoi appelle `sendContact` une deuxième fois.

### Adaptation des tests existants

- `components/HomeContent.test.tsx` : retirer l'import `ENGAGEMENT_STORAGE_KEY`, la fonction `storedEngagement` et la préparation du stockage d'engagement. Remplacer les tests « troisième Voir mon plan » (anciens exemples 6 et 8) par l'exemple 1.
- `components/FeedbackForm.test.tsx` : retirer les assertions sur `feedbackDone` et ajouter un mock de `next/navigation` qui fournit `bfcacheId`.
- `lib/engagementStorage.test.ts` : supprimer.

---

### Partie A — Toi (avant)

Relever l'état de la base avec `npm run test:run` et `npx tsc --noEmit`, pour distinguer les échecs déjà présents de ceux introduits.

### Partie B — Agent (TDD strict, dans cet ordre)

1. `components/NutritionPlanView.tsx` (ajout du bouton)
2. `components/FeedbackForm.tsx`
3. `components/HomeContent.tsx`
4. Suppression de `lib/engagementStorage.ts` et de son test, une fois plus aucun import.

### Fichiers à modifier / supprimer

- `components/NutritionPlanView.tsx` + `.test.tsx` (modifier)
- `components/FeedbackForm.tsx` + `.test.tsx` (modifier)
- `components/HomeContent.tsx` + `.test.tsx` (modifier)
- `lib/engagementStorage.ts` + `.test.ts` (supprimer)

### Contraintes

- TypeScript strict, pas de `any`.
- Pas de nouvelle dépendance.
- Textes affichés en français, code en anglais.
- Les tests ne font aucun appel réseau réel.

### Critères d'acceptation (vérifiables par commande)

- [ ] `npx vitest run components/HomeContent components/FeedbackForm components/NutritionPlanView app/nutrition` passe, exemples 1 à 7 couverts
- [ ] `npm run test:run` : aucun échec nouveau par rapport au relevé de la partie A
- [ ] `npx tsc --noEmit` : aucune erreur nouvelle
- [ ] `npm run lint` passe
- [ ] `grep -rnE "engagementStorage|countViewPlan|incrementViewPlan|feedbackDone|FeedbackDone" app components lib` ne renvoie rien

### Partie C — Toi (après)

- Avec `npm run build && npm run start` : cliquer trois fois sur « Voir mon plan » (en revenant à l'accueil entre chaque) → aucune redirection vers `/feedback`.
- Envoyer deux avis d'affilée via « Donner mon avis » : le formulaire est vierge la seconde fois et les deux emails arrivent.
- Vérifier la place du bouton sur un écran de téléphone.

### Hors périmètre

Nouvelles questions, limitation des envois répétés, modification des SPEC antérieures et de `evolution-app.md`.
