import { z } from "zod";

/** Réponses possibles au formulaire de retour d'expérience. */
export const FREQUENCY_ANSWERS = [
  "first",
  "each-outing",
  "sometimes",
] as const;
export const MOBILE_ANSWERS = ["yes", "no", "no-opinion"] as const;
export const SAVE_PLANS_ANSWERS = ["yes", "no"] as const;

export type FeedbackFrequency = (typeof FREQUENCY_ANSWERS)[number];
export type FeedbackMobile = (typeof MOBILE_ANSWERS)[number];
export type FeedbackSavePlans = (typeof SAVE_PLANS_ANSWERS)[number];

/** Libellés français des réponses, partagés par le formulaire et l'email. */
export const FREQUENCY_LABELS: Record<FeedbackFrequency, string> = {
  first: "C'est la première fois",
  "each-outing": "Avant chaque sortie longue",
  sometimes: "De temps en temps",
};

export const MOBILE_LABELS: Record<FeedbackMobile, string> = {
  yes: "Oui",
  no: "Non",
  "no-opinion": "Sans avis",
};

export const SAVE_PLANS_LABELS: Record<FeedbackSavePlans, string> = {
  yes: "Oui",
  no: "Non",
};

/** Longueur maximale du commentaire libre du feedback. */
export const COMMENT_MAX_LENGTH = 500;

const INVALID_ANSWER = "Choisis une réponse";
const INVALID_EMAIL = "Adresse email invalide";
const CONSENT_REQUIRED = "Coche la case pour continuer";

/**
 * Formulaire de retour d'expérience : trois réponses obligatoires, et une
 * inscription facultative (email + consentement exigé seulement si un email
 * est saisi).
 */
export const feedbackFormSchema = z
  .object({
    frequency: z.enum(FREQUENCY_ANSWERS, { message: INVALID_ANSWER }),
    mobile: z.enum(MOBILE_ANSWERS, { message: INVALID_ANSWER }),
    savePlans: z.enum(SAVE_PLANS_ANSWERS, { message: INVALID_ANSWER }),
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
