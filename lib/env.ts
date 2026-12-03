import { z } from "zod";

/**
 * Variables d'environnement de l'envoi d'email. Lecture paresseuse : l'app et
 * les tests tournent sans clé Resend, seule la route répond alors 503.
 */
const EnvSchema = z.object({
  RESEND_TOKEN: z.string().min(32),
  CONTACT_TO_EMAIL: z.email(),
});

export type Env = z.infer<typeof EnvSchema>;

/** Variables d'environnement complètes, ou null si l'une manque ou est invalide. */
export function getEnv(): Env | null {
  const result = EnvSchema.safeParse({
    RESEND_TOKEN: process.env.RESEND_TOKEN,
    CONTACT_TO_EMAIL: process.env.CONTACT_TO_EMAIL,
  });

  return result.success ? result.data : null;
}
