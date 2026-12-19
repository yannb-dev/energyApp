# Liste des fonctionnalités à développer par odre de priorité :

1. Ajouter des icônes "?" pour déclencher une info bulle pour informer l'utilisateur du type de calcul ou d'une donnée affiché
2. Définir la durée d'effort en fonction d'une distance et d'une allure ou vitesse (km/h ou min/km)
3. Possibilité d'ajouter d'autre type de barre et de cumuler barre + gel + compote
4. ~~Stocker les données utilisateurs en BDD NEON, enregistrer les produits solides, liquides et boissons.~~ **Abandonné** : stockage local uniquement (décision marketing).
5. Définir une activité en fonction d'une trace GPX, d'une VMA ou d'une PMA
6. Appliquer le plan nutrition de l'activité sur un profil altimétrique et exporter cette vue pour 3 formats différents, "dossard", "top tube vélo", "A4".
7. Appliquer des correction UI/UX pour une meilleur exprérience uitilisateur.
8. Intégration GPX pour activité Ski de randonnée.
9. Créer un feedBack des activités enregistrer afin d'adapter les différents calculs et répartition des produits ingérés.
10. Ajouter une page "After-Activity" qui apport un plan pour la reconstruction des réserves glucidiques, hydriques et des apports en protéines.
11. Appliquer un nettoyage de la code base pour retirer le code mort.
12. Incrémentation d'une récupération d'email et d'un formulaire sur l'expérience utilisateur.
13. Incrémentation de la timeline sur le profil altimétrique, modification direct sur profil des temps de prises par l'utilisateur.
14. Gestion de la quantité d'apport hydrique
15. Modification retour utilisateur

## Détail de chaque nouvelle fonctionnalité

### 1. Ajouter des icônes "?" pour déclencher une info bulle pour informer l'utilisateur du type de calcul ou d'une donnée affiché

Sur les blocs cités ci dessous ajouter un icône rond avec centré un "?". Il ouvre une info-bulle que l'on peux fermer avec un clic sur "x" dans l'angle haut-droit. L'info bulle détail le calcul ou les explique les valeurs de références utilisé pour le calcul.

Bloc :
[

- PLAFOND A RESPECTER ( info sur les valeurs de référence des repère usuel)
- RESULTATS EnergyCalculator.tsx (méthode de calcul pour le métabolisme de base et pour la dépense journalière)
- RESULTATS NutritionPlanView.tsx (Expliquer les facteurs limitants)
  ]

> - Un seul composant réutilisable `InfoTooltip` (bouton « ? » rond, panneau avec « × » en haut à droite), pas trois implémentations.
> - Accessibilité : `aria-expanded`, `aria-describedby`, fermeture avec Échap et au clic extérieur, focus clavier.
> - Les textes vont dans des constantes. Les valeurs de référence existent déjà (`CARB_CAP_RECOMMENDED`, `SODIUM_CAP_RECOMMENDED`, `HYDRATION_CAP_RECOMMENDED`, formules dans `lib/energy.ts`) : les réutiliser pour ne pas dupliquer les chiffres.
> - Aucune dépendance nécessaire. Wording prudent : information générale, pas de conseil médical (cf. point 4).

### 2. Définir la durée d'effort en fonction d'une distance et d'une allure ou vitesse (km/h ou min/km)

Retirer la saisie du "Temps de l'activité" et la remplacer par deux champs. Un champs distance et un champ moyenne de "Vitesse" en km/h ou "Allure" min/km.

> - Durée = distance ÷ vitesse. Le champ `minutes` actuel (bornes `MINUTES_MIN/MAX`) devient une valeur dérivée.
> - Min/km est logique pour la course et le trail, km/h pour le vélo. Proposition : unité par défaut selon le sport (`lib/sports.ts`), avec bascule manuelle.
> - Le sport doit être choisi avant le calcul de durée : vérifier l'ordre des champs.
> - Validations à prévoir : allure `mm:ss`, vitesse nulle, durée > 24 h.
> - Les tests existants sur `minutes` seront à adapter. La durée sera aussi dérivée au point 5 (GPX) : garder une seule fonction de calcul.
> - Un ligne informe l'utilisateur de la durée de l'effort.

### 3. Possibilité d'ajouter d'autre type de barre et de cumuler barre + gel + compote

Création d'une liste évolutive, l'utilisateur peut ajouter d'autres barres ou cumuler des produits solide et/ou une boisson. Réduire le type de produit à 3 "GEL" "BARRE" "PATE FRUIT"

> Parcours utilisateur

- Il ajoute les produits. Il peut modifier et supprimer les produits déjà listé.
- Il selectionne les produits qu'il souhaite inclure dans son calcul. Chaque produit se retrouve avec un label "Produit A" "Produit B" ect.. L'utilisateur peux déplacer les produits pour attribuer les différentes positions via des chevron haut - bas.
- En fonction des produits sélectionnés un dropdown apparait (uniquement si deux produits solides sont sélectionnés ) pour définir l'ordre de priorité des produits et définir une stratégie d'alimentation.
- Le calcul et la répartition se feront à partir de ce choix.
-

> Table pour définir les ordres de priorité en fonction des produits sélectionnés, recalcul à chaque changement de produit ou selection/deselection :

const PRODUIT_SOLIDE_2 = [
{label : "mixte50%", content: "Répartition équitable, ${produitA} puis ${produitB}",produitA: "name", produitB: "name", quantiteProduitA: 50, quantiteProduitB: 50, orderBy: first(produitA) }
{label : "mixte75%", content: "75% de ${produit} et 25% de ${produit}", produitA: "name", produitB: "name", quantiteProduitA: 75, quantiteProduitB: 25, orderBy: first(produitA)}
{label : "variable", content: "Une produit différent une fois sur deux", produitA: "name", produitB: "name", quantiteProduitA: 50, quantiteProduitB: 50, orderBy: alterne(produitA+produitB)}
]

const PRODUIT_SOLIDE_3 = [
{label : "mixte33%", content: "Répartition équitable, ${produitA}, ensuite ${produitB} puis ${produitC}",produitA: "name", produitB: "name", produitC: "name", quantiteProduitA: 33, quantiteProduitB: 33, quantiteProduitC: 33, orderBy: produitA+produitB+produitC }
{label : "mixte75%", content: "50% de ${produitA} et 25% de ${produitB} et 25% de ${produitC}", produitA: "name", produitB: "name", produitC: "name" quantiteProduitA: 50, quantiteProduitB: 25, quantiteProduitC: 25 orderBy: produitA+produitB+produitC}
{label : "variable", content: "Une produit différent une fois sur trois", produitA: "name", produitB: "name", produitC: "name", quantiteProduitA: 33, quantiteProduitB: 33, quantiteProduitC: 33, orderBy: alterne(produitA+produitB+produitC)}
]

> - Le formulaire actuel (`NutritionFormValues`, `lib/nutrition.ts`) gère un seul produit et une boisson optionnelle. Il faut passer à une liste de produits : refactor du modèle et de `lib/nutritionStorage.ts`, avec migration des données déjà stockées.
>   Le calcul sera à isoler dans `lib/` avec des tests.

### 4. ~~Stocker les données utilisateurs en BDD NEON, enregistrer les produits solides, liquides et boissons.~~

> ⛔ **Abandonné** : stockage local uniquement, sur le web comme sur le mobile (voir « Marketing - Plan de développement »). Le contenu ci-dessous est conservé pour mémoire.

Pour un confort utilisateur, enregistrer les données récurentes en base de donnée. Attention au RGPD pour les données de l'utilisateur (age/poids/taille). Limite à prendre en compte en fonction, l'application ne doit pas rentrer dans une case "santé".

Stack BACKEND - BDD PSQL avec OMR PRISMA et NEON. API ROUTE dans les "use client" PRISMA dans les "serverComponent".
Authentification via OAuth Google + JWT dans un cookie.

> 💬 **Commentaire Claude**
>
> - Toute la stack est à ajouter (Prisma, driver Neon, auth Google OAuth + JWT) : plusieurs nouvelles dépendances, à valider une par une.
> - Le stockage actuel est local (`lib/nutritionStorage.ts`) : prévoir une migration localStorage vers la base et garder un mode hors-connexion.
> - RGPD : minimisation (âge, poids, taille optionnels ou en tranches), consentement explicite, droit à l'export et à la suppression, région Neon UE, cookie `httpOnly` + `Secure` + `SameSite`.
> - Positionnement « non santé » : pas de conseil médical, mention dans les CGU.
> - Secrets : documentés dans un `.env.example`, jamais lus par moi.
> - À confirmer : la règle « API Route dans les use client / Prisma dans les Server Components » signifie que Prisma n'est jamais appelé depuis un composant client, et que les mutations passent par des Route Handlers ou Server Actions.
> - À découper : schéma + auth d'abord, produits ensuite, activités ensuite.

### 5. Définir une activité en fonction d'une trace GPX, d'une VMA ou d'une PMA

L'utilisateur importe une trace GPX, l'application la charge et extrait des données pour définir une durée d'effort en fonction d'une PMA ou d'une VMA et de l'intensité voulu sur cette activité "Endurance Fondamentale" - "Rythme modéré" - "Rythme soutenu" - "Compétition". Prise en compte du poids du cycliste et du vélo et du coefficiant de pénétration dans l'air pour une activité de Cyclisme. Et du style de terrain "Roulant" - "Accidenté" - "Très technique" pour les activités de Trail

Les valeurs relevées permettent de définir un profil altimétrique et les temps de passage par kilomètre.

> - Gros chantier : à découper en sous-specs (parser, modèle physique, UI). C'est le prérequis du point 5.
> - Fichier GPX exploitable dans le dossier /asset.
> - Le parsing GPX se fait sans dépendance avec `DOMParser`. Il faut lisser l'altitude (le bruit GPS gonfle le D+) et gérer les traces sans élévation ou sans timestamps.
> - Cyclisme : modèle de puissance (poids cycliste + vélo, CdA, pente, résistance au roulement) pour passer de la PMA aux temps de passage.
> - Dans le bloc "Paramétrages" de l'utilisateur ajouter une case à cocher "Ajouter un vélo". La case affiche deux champs, "Poids du vélo", "Position aéro"
> - Course/trail : VMA × % d'intensité, avec correction de pente (type Minetti) et facteur terrain Roulant/Accidenté/Très technique. Coefficients à définir.
> - Les 4 niveaux d'intensité doivent être mappés sur des % de PMA/VMA."Endurance fondamentale" = 60% - "Rythme modéré" = 70% - "Rythme soutenu" = 80% - "Compétition" = 85%
> - Une trace GPX révèle des lieux (domicile) : traitement local uniquement tant que le point 6 n'est pas fait.

### 6. Appliquer le plan nutrition de l'activité sur un profil altimétrique et exporter cette vue pour 3 formats différents, "dossard", "top tube vélo", "A4".

En fonction du développement de la fonctionnalité 4. utilisation du profil altimétrique et des valeurs relevés pour appliquer le plan de nutrition défini précédament, afin de fournir un support visuel à l'utilisateur pour qu'il puisse l'exporter sur différents format: "DOSSARD", "TOP TUBE VELO", "A4".

Prise en compte des valeurs altimétriques pour adapter le positionnement des prises solide, décalage de temps si la fin de l'ascension est proche (à définir)

L'export doit permettre à l'utilisateur d'enregistrer une image format .jpeg ou .png

> ⚠️ _Note Claude : pour la règle « à définir » du décalage des prises, je propose une fenêtre de ± X minutes autour d'un sommet. La prise est déplacée vers le sommet ou le début de la descente, sans dépasser le plafond glucides/h._

> 💬 **Commentaire Claude**
>
> - Dépend du point 4 (profil et temps de passage). Réutiliser `NutritionTimeline` autant que possible.
> - Export PNG/JPEG sans dépendance : rendu SVG vers `<canvas>` puis `toBlob`. À éviter : html2canvas, qui demanderait ton accord.
> - Les 3 formats ont des dimensions et une lisibilité très différentes (dossard et top tube : très petit, gros texte, peu d'infos). Dimensions cibles à définir (ex. top tube ≈ 20×3 cm).
> - Ajouter des tests de non-régression sur les plafonds après décalage des prises.

### 7. Appliquer des correction UI/UX pour une meilleur exprérience uitilisateur.

> - Création d'un log pour l'app via Inkscape

- [x] Ajouter les différents logos dans /public
- [x] Ajouter les png dans NutritionIcon
- [x] Simplifier le fichier NutritionIcon.tsx (duplication)
- [x] Getions des tailles directement depuis le composant qu'il l'utilise. Ajouter une props dynamique en className

> - Retirer le button "Calculer" dans le bloc "Activité", ne pas retirer "Reset"

**Page 1** Paramétrage du sportif" fenêtre replié si données présente en local-storage puis deux blocs : "Activité" (si trace GPX retirer le profil altimétrique + tour 1km) et "Alimentation" _Aucun bloc "Résultats" dans ce bloc_ Intégration du bloc "Plafonds à respecter" à déplacer à la fin du bloc "Activité".
**Page 2** Utilisation d'un infotool pour le "Rappel" de l'activité et des produit utilisés pour l'activité. Puis un bloc "Résultats avec 3 sous-blocs "DEJ + Dépense activité" + "Récap produits"+ "Profil altimétrique" + "Timeline"

**Amélioration**

> - Sur la page 1 lors de la saisie de la boisson le champs "Concentration (g/l)" est la valeur préconisé du produit. En fin de formulaire,avant la validation ,ajouter un curseur "concentration de la boisson" avec les repères 1/4 1/2 3/4 full. Objectif laisser le choix à l'utilisateur de la concentration de sa boisson. Intégré un calcul *1 / *0.75 / *0.5 / *0.25 pour prendre en compte la dilution du produit dans le calcul global.
> - Information complémentaire dans l'infotools "Plafond à respecter" Moins de 45 min Rien n'est nécessaire Les réserves suffisent. 45 min à 1 h 15 Jusqu'à 30 g/h Une source simple suffit. 1 h 15 à 2 h 30 30 à 45 g/h Glucose seul ou mix. Au-delà de 2 h 30 45 à 90 g/h Mix glucose + fructose obligatoire

### 8. Intégration GPX pour activité Ski de randonnée.

> - L'activité ski de randonnée ne prend actuellement pas de trace GPX.
> - Ajouter l'option "Importer une trace GPX" ave sélection de l'intensité _identique au profil trail-vélo_
> - Le calcul de temps d'effort _A définir en échange dans /plan claude_
> - Le tranfère des données vers /nutrition est identique aux autres activités.

### 9. Créer un feedBack des activités enregistrer afin d'adapter les différents calculs et répartition des produits ingérés.

Afin d'améliorer l'expérience utilisateur, l'activité enregistré peut recevoir un feedBack afin d'adapter les formules de calcul.

Question fixe : [

- "J'ai pas eu assez d'energie" => augmentation du taux de gramme de glucide/heure (en respectant les valeurs limites physiologiques, % à définir)
- "J'ai eu des problème gastrique" => baisse du taux de gramme de glucide/heure (en respectant les valeurs limites physiologiques, % à définir)"
- "J'ai pas de problème gastrique mais la boisson est trop concentré" => ratio boisson énergétique - solide à changer
- "L'intensité est élévé je n'arrive pas à manger solide" => ratio boisson énergétique - solide à changer
- "Je suis vite écoeuré par la répétition du même produit" => plus de variation d'aliment solide
  ]

> 💬 **Commentaire Claude**
>
> - Dépend du point 6 : il faut des activités enregistrées pour y rattacher un feedback.
> - Pour les « % à définir », je propose +10 % / −15 % de g/h par feedback, toujours borné par `CARB_CAP_MIN/MAX`, avec au plus un ajustement par séance pour éviter l'effet yo-yo.
> - Les questions 3 et 4 déclenchent la même action (ratio boisson/solide) : préciser le sens (plus de boisson dans les deux cas ?) ou les fusionner.
> - La question 5 suppose plusieurs produits solides (point 1).
> - Problème gastrique : ajouter un message de prudence (consulter un professionnel si récurrent) pour rester hors du champ santé.
> - L'ajustement est propre à l'utilisateur et doit rester réversible.

### 10. Ajouter une page "After-Activity" qui apporte un plan pour la reconstruction des réserves glucidiques, hydriques et des apports en protéines.

### 11. Effectuer un nettoyage pour supprimer le code mort.

### 12. Incrémentation d'une récupération d'email et d'un formulaire sur l'expérience utilisateur.

Ajout d'un item "countViewPlan" dans le localStorage pour analyser la navigation utilisateur

> - Au 6ème click sur le <button>Voir mon plan</button> _countViewPlan_ = ++1 et if (_countViewPlan_ = 6) **redirect vers /feedback pour une série de question afin d'avoir un retour constructif de l'expérience utilisateur**

<p>A quelle fréquence utilises tu l'application ?</p>
<p>Une application mobile serait elle plus pertinante ?</p>
<p>Souhaites tu sauvegarder tes plans ?</p>

Récupération facultative de l'email, intégrée au formulaire de feedback (SPEC-12.1)

> - La popup affichée après un clic sur <button>Modifier mes données</button> est remplacée par un champ email facultatif dans le formulaire `/feedback` : un seul geste et un seul envoi.
> - L'email est transmis par email via une API ROUTER _RESEND_ vers une adresse professionnelle, sans stockage en BDD.

<p>Suivre l'application (facultatif)</p>
<p>Si tu souhaites suivre les mises à jour, les évolutions et être le premier à tester l'application mobile Android gratuitement, ajoute ton adresse email.</p>
<input>Adresse email</input> + case de consentement, exigée seulement si un email est saisi. Possibilité d'envoyer le feedback sans email.

### 12.2 Correction

_Question du formulaire à modifier_

legend="La prise en main de l'application est :"
option="Simple, je saisie facilement mes données" / "Complexe au début" / "Incompréhensible, trop de données"

legend="Souhaites tu saisir plusieurs boissons"
option="Oui, je change souvent" / "Oui, et je veux inclure plusieurs boissons dans le plan" / "Non"

legend="Le plafond des glucides est il pertinant ?"
option="Oui, je peux gérer manuellement" / "Non, je préfère une valeur automatique en fonction de l'effort"

legend="La gestion des produits solides (ajout, suppression, ordre) est :"
option="Simple et lisible" / "Manque de lisibilité" / "Trop de bouton"

legend="Souhaites tu une timeline inclus dans un profil altimétrique quand une trace GPX est importé ? (similaire au profil sur les dossards de trail avec info ravitaillement)"
option="Oui" / "Non"

legend="Souhaites tu avoir une page de conseil pour l'après effort ?"
option="Oui, en fonction de mon effort réalisé" / "Oui, des valeurs par défaut" / "Non"

legend="Souhaites tu voir cet outil sur les store mobile ?"
option="Oui, la même chose" / "Oui, sur Android/IOS avec une sauvegarde des plans déjà éxécutés" / "Non"

legend="Sur une application mobile après édition d'un plan, souhaites tu pouvoir déclencher des alertes de temps (hydratation - alimentation) ?"
option="Oui, via des notifications reçu sur ma montre ou mon compteur" / "Oui, via des POIs dans une trace GPX" / "Oui, via une alerte sonore depuis mon smartphone" / "Non"

legend="Un scanner pour ajouter tes produits serait il un plus ?"
option="Oui" / "Non"

legend="Quelle fonctionnalité souhaites tu voir apparaitre sur ce type d'application ? Souhaites tu laisser un commentaire ?"
textarea=""

_Bug identifé_

Les résultats ne sont pas modifié (coût de l'effort, Métabolisme de base, Dépense journalière) après une modification <button>Modifier mes données</button> il manque un rechargement d'état, la modification apparait avec une manipulation **affichage/masquage d'un infotools**

### 12.3 Adaptation

> - Le questionnaire utilisateur ne doit plus être déclenché via des _count_ cela empêche l'utilisateur d'effectuer plusieurs retours. Le retour expérience et l'ouverture du questionnaire doit pouvoir se réaliser via un bouton visuel en haut de la page /nutrition juste au dessus du bloc **Résultats**

Mission : Retirer les functions de _count_ lié au questionnaire + adapter les tests pour qu'ils soient vert + ajouter un bouton déclencheur sur la page /nutrition

### 13. Incrémentation de la timeline sur le profil altimétrique, modification direct sur profil des temps de prises par l'utilisateur.

### 14. Gestion de la quantité d'apport hydrique

_context_ L'application prend une valeur fixe de 600ml/h d'apport hydrique. Une infotools apporte un conseil et un détail de calcul.

**A modifier** Offrir la possibilité à l'utilisateur d'ajuster la valeur entre 400 et 800ml/h via une barre de selection identique à la selection de concentration de boisson énergétique dans la section "Plafond à respecter sous les saisies des valeurs "glucides" et "sodium".
Adapter le message de l'infotools => ajout d'un <p> contenant des conseil sur la valeur à choisir entre 400 et 800ml/h.

### 14.1 Correction

> - **context** le button "Voir mon plan" refuse le router.push si aucun produit n'est ajouter en localStorage
>   _correction_ autoriser une saisie unique de "Boisson", le "Produit" reste optionelle.

### 15 Animation - Marketing

Développement de l'animation du logo.svg présent dans /public

Animation de qualité profesionnelle. _format .mp4_ à destination des "réel" Instagram et TikTok animation centré. Doit correspondre à un affichage pour smartphone.

Visuel 1 : Les éléments associé gonfle, vibre se dissociés se reforme de façon désynchronisé. L'animation courte de 2000ms est percutante .

Visuel 2 : surprend moi, animation de 1500ms.

Cette partie est la phase 1 elle sera amélioré après validation.

# Marketing - Plan de développement

Application utilisée comme outil pour les sportifs d'endurance.
Objectif = Développer un produit jusqu'à sa commercialisation (_toujours dans un but pédagogique, monter en compétence_), pas d'objectif de résultat, uniquement rembourser les frais de développement : compte Google Play (~25 $, paiement unique) + nom de domaine. Pas de licence Apple au départ (Android seul), pas de VPS (hébergement Vercel).

**Aujourd'hui**

> - Déploiement sur Vercel (plan Hobby, usage **non commercial**) pour une version "test" qui permettra d'avoir des retours utilisateur.
> - Point 12 : lien vers un formulaire de retour sur l'expérience utilisateur, disponible dès la version test.

**A court terme (1 mois)**

> - Diffusion sur des réseaux de connaissance proche pour un premier retour utilisateur. (_point important les méthodes de calcul via trace GPX pour s'approcher le plus possible de la réalité_).
> - Protocole de validation des calculs GPX, en deux volets :
>   - Données objectives : les testeurs fournissent une trace GPX réalisée (avec horodatage). Comparaison durée prévue vs durée réelle, puis ajustement des coefficients (pente type Minetti, facteur terrain, CdA).
>   - Ressenti : questionnaire du point 12.
> - Critères de réussite à définir : nombre de testeurs, écart de durée acceptable (ex. ±10 %).
> - Correction des points bloquants sans modifications importantes de la code-base.

**Côté web (gratuit)**

> - Export d'une trace GPX enrichie de points de passage "Gel" / "Barre" / "Boire" issus du plan de nutrition : le compteur GPS ou la montre alerte nativement, sans téléphone.

**Option de développement (mobile, payant)**

> - Application native Android (Expo / React Native). Sans base de données, enregistrement des valeurs utilisateurs uniquement en local.
> - Points 9, 10 et 13 réservés à l'application mobile. La logique de calcul reste dans `lib/` (TypeScript pur) pour être partagée entre web et mobile.
> - Alertes pendant l'effort : déclenchées par l'utilisateur au départ, toutes les notifications locales sont programmées d'avance (`expo-notifications`), avec un canal et un son distincts par type de prise (liquide / solide). Les notifications sont relayées par une montre connectée appairée. (_Pas de timer JS en arrière-plan : Android le tue._)
> - Scanner de produits par code-barres via l'API ouverte Open Food Facts (gratuite, sans backend). Saisie manuelle si le produit est absent. Pas d'IA cloud (coût par scan incompatible avec un paiement unique).
> - _Idée lointaine, à étudier après commercialisation_ : création d'une trace GPX directement depuis l'application mobile (cartes, itinéraires, coût des fonds de carte).

**Stratégie de commercialisation**

> - Application web fonctionnelle et gratuite, **sans pub ni affiliation** (compatible Vercel Hobby), pour attirer l'utilisateur et lui permettre de tester facilement le produit (_communication à définir_).
> - Fonctionnalités avancées disponibles uniquement via l'application mobile. Pricing = un paiement unique pour accéder à vie au produit (_petit prix à définir_).
> - Partenariats avec des vendeurs uniquement dans l'application mobile : liste préchargée des produits avec lien vers le site d'achat. Le catalogue partenaire est **séparé de la recommandation** (l'algorithme ne favorise jamais un produit partenaire) et l'affiliation est signalée à l'utilisateur.
> - Étape légale avant la mise en vente : statut micro-entreprise, CGV, mentions légales.

> 💬 **Commentaire Claude**
>
> - Points ouverts : prix de l'app, canal de communication, liste des testeurs.
> - Concurrence : des marques de nutrition proposent déjà des calculateurs gratuits. Différenciation à mettre en avant : profil altimétrique, export dossard / top tube, alertes au bon moment de l'effort.
> - Le point 11 (nettoyage du code mort) n'est pas une fonctionnalité mobile : à faire sur la code-base actuelle, avant le portage.
