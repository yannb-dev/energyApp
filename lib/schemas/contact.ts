import { z } from "zod";

/** Une réponse proposée : valeur technique et libellé affiché. */
export type FeedbackOption = {
  readonly value: string;
  readonly label: string;
};

/** Une question à choix unique du feedback. */
export type FeedbackQuestion = {
  readonly key: string;
  readonly legend: string;
  readonly options: readonly FeedbackOption[];
};

/**
 * Les neuf questions du feedback, dans l'ordre d'affichage. Source unique du
 * schéma, du formulaire et de l'email.
 */
export const FEEDBACK_QUESTIONS = [
  {
    key: "usability",
    legend: "=> La prise en main de l'application est :",
    options: [
      { value: "simple", label: "Simple, je saisis facilement mes données" },
      { value: "complex-at-first", label: "Complexe au début" },
      { value: "too-much-data", label: "Incompréhensible, trop de données" },
    ],
  },
  {
    key: "multipleDrinks",
    legend: "=> Souhaites-tu saisir plusieurs boissons ?",
    options: [
      { value: "often-change", label: "Oui, je change souvent" },
      {
        value: "several-in-plan",
        label: "Oui, et je veux inclure plusieurs boissons dans le plan",
      },
      { value: "no", label: "Non" },
    ],
  },
  {
    key: "carbCap",
    legend: "=> Le plafond des glucides est-il pertinent ?",
    options: [
      { value: "manual", label: "Oui, je peux le gérer manuellement" },
      {
        value: "automatic",
        label: "Non, je préfère une valeur automatique en fonction de l'effort",
      },
    ],
  },
  {
    key: "solidProducts",
    legend:
      "=> La gestion des produits solides (ajout, suppression, ordre) est :",
    options: [
      { value: "clear", label: "Simple et lisible" },
      { value: "unclear", label: "Manque de lisibilité" },
      { value: "too-many-buttons", label: "Trop de boutons" },
    ],
  },
  {
    key: "gpxTimeline",
    legend:
      "=> Souhaites-tu une timeline incluse dans le profil altimétrique quand une trace GPX est importée (comme sur les dossards de trail, avec les ravitaillements) ?",
    options: [
      { value: "yes", label: "Oui" },
      { value: "no", label: "Non" },
    ],
  },
  {
    key: "afterEffort",
    legend: "=> Souhaites-tu une page de conseils pour l'après-effort ?",
    options: [
      {
        value: "from-effort",
        label: "Oui, en fonction de mon effort réalisé",
      },
      { value: "default-values", label: "Oui, avec des valeurs par défaut" },
      { value: "no", label: "Non" },
    ],
  },
  {
    key: "mobileStore",
    legend: "=> Souhaites-tu voir cet outil sur les stores mobiles ?",
    options: [
      { value: "same", label: "Oui, la même chose" },
      {
        value: "with-history",
        label:
          "Oui, sur Android/iOS avec une sauvegarde des plans déjà exécutés",
      },
      { value: "no", label: "Non" },
    ],
  },
  {
    key: "alerts",
    legend:
      "=> Sur une application mobile, après l'édition d'un plan, souhaites-tu pouvoir déclencher des alertes de temps (hydratation, alimentation) ?",
    options: [
      {
        value: "watch",
        label:
          "Oui, via des notifications reçues sur ma montre ou mon compteur",
      },
      { value: "gpx-poi", label: "Oui, via des POI dans une trace GPX" },
      {
        value: "sound",
        label: "Oui, via une alerte sonore depuis mon smartphone",
      },
      { value: "no", label: "Non" },
    ],
  },
  {
    key: "scanner",
    legend: "=> Un scanner pour ajouter tes produits serait-il un plus ?",
    options: [
      { value: "yes", label: "Oui" },
      { value: "no", label: "Non" },
    ],
  },
] as const satisfies readonly FeedbackQuestion[];

/** Légende de la dixième question : une zone de texte facultative. */
export const COMMENT_LABEL =
  "Quelle fonctionnalité souhaites-tu voir apparaître sur ce type d'application ? Souhaites-tu laisser un commentaire ?";

type Question = (typeof FEEDBACK_QUESTIONS)[number];

/** Valeurs autorisées d'une question, dérivées de FEEDBACK_QUESTIONS. */
type QuestionValues<Q extends Question> = Q["options"][number]["value"];

/** Un champ à choix unique par question : chaque `z.enum` est strict. */
type AnswersShape = {
  [Q in Question as Q["key"]]: z.ZodEnum<{
    [Value in QuestionValues<Q>]: Value;
  }>;
};

/** Réponses à choix unique, une par question. */
export type FeedbackAnswers = {
  [Q in Question as Q["key"]]: QuestionValues<Q>;
};

/** Longueur maximale du commentaire libre du feedback. */
export const COMMENT_MAX_LENGTH = 500;

const INVALID_ANSWER = "Choisis une réponse";
const INVALID_EMAIL = "Adresse email invalide";
const CONSENT_REQUIRED = "Coche la case pour continuer";

/** Valeurs d'une réponse : seules celles de la question sont acceptées. */
function answerValues(question: FeedbackQuestion): string[] {
  return question.options.map((option) => option.value);
}

/** Un `z.enum` par question, construit à partir de la constante unique. */
const answersShape = Object.fromEntries(
  FEEDBACK_QUESTIONS.map((question: FeedbackQuestion) => [
    question.key,
    z.enum(answerValues(question), { message: INVALID_ANSWER }),
  ]),
) as AnswersShape;

/**
 * Formulaire de retour d'expérience : neuf réponses obligatoires, un
 * commentaire facultatif et une inscription facultative (email + consentement
 * exigé seulement si un email est saisi).
 */
export const feedbackFormSchema = z
  .object({
    ...answersShape,
    comment: z
      .string()
      .trim()
      .max(COMMENT_MAX_LENGTH, {
        message: `Le commentaire est limité à ${COMMENT_MAX_LENGTH} caractères.`,
      })
      .optional(),
    /** Chaîne vide : pas d'inscription. */
    email: z.string().trim().optional(),
    consent: z.boolean().optional(),
    website: z.string().max(0).optional(),
  })
  .superRefine((values, ctx) => {
    if (!values.email) {
      return;
    }

    if (!z.email().safeParse(values.email).success) {
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: INVALID_EMAIL,
      });
    }

    if (values.consent !== true) {
      ctx.addIssue({
        code: "custom",
        path: ["consent"],
        message: CONSENT_REQUIRED,
      });
    }
  });

export type FeedbackFormValues = z.input<typeof feedbackFormSchema>;

/**
 * Corps accepté par `POST /api/contact`. Le honeypot y est volontairement
 * permissif : c'est la route qui l'ignore en silence.
 */
export const contactRequestSchema = feedbackFormSchema.safeExtend({
  website: z.string().optional(),
});

export type ContactRequest = z.infer<typeof contactRequestSchema>;
