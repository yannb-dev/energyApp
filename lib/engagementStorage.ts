import { z } from "zod";

import { loadItem, saveItem } from "@/lib/storage";

/** Clé des compteurs d'engagement, indépendante du profil et de la nutrition. */
export const ENGAGEMENT_STORAGE_KEY = "kcalapp:engagement:v1";

const engagementSchema = z.object({
  countBtnUpdate: z.number().int().nonnegative(),
  countViewPlan: z.number().int().nonnegative(),
  emailPromptShown: z.boolean(),
  feedbackDone: z.boolean(),
});

export type EngagementState = z.infer<typeof engagementSchema>;

const DEFAULT_ENGAGEMENT: EngagementState = {
  countBtnUpdate: 0,
  countViewPlan: 0,
  emailPromptShown: false,
  feedbackDone: false,
};

/**
 * État d'engagement enregistré, ou valeurs par défaut si la clé est absente,
 * si le JSON est invalide ou si le schéma échoue.
 */
function loadEngagement(): EngagementState {
  return (
    loadItem(ENGAGEMENT_STORAGE_KEY, engagementSchema) ?? DEFAULT_ENGAGEMENT
  );
}

function saveEngagement(state: EngagementState): void {
  saveItem(ENGAGEMENT_STORAGE_KEY, state);
}

/** Compte un clic sur « Modifier mes données ». */
export function incrementUpdateClicks(): void {
  const state = loadEngagement();
  saveEngagement({ ...state, countBtnUpdate: state.countBtnUpdate + 1 });
}

/** Compte un affichage valide du plan et renvoie le nouveau total. */
export function incrementViewPlan(): number {
  const state = loadEngagement();
  const countViewPlan = state.countViewPlan + 1;
  saveEngagement({ ...state, countViewPlan });
  return countViewPlan;
}

/** true si l'utilisateur a cliqué une fois sur « Modifier mes données » sans avoir vu la popup. */
export function shouldShowEmailPrompt(): boolean {
  const state = loadEngagement();
  return state.countBtnUpdate >= 1 && !state.emailPromptShown;
}

/** Note que la popup email a été ouverte : elle ne s'affichera plus. */
export function markEmailPromptShown(): void {
  const state = loadEngagement();
  saveEngagement({ ...state, emailPromptShown: true });
}

/** true si le formulaire de feedback a déjà été envoyé. */
export function isFeedbackDone(): boolean {
  return loadEngagement().feedbackDone;
}

/** Note que le feedback a été envoyé : la redirection ne se reproduira plus. */
export function markFeedbackDone(): void {
  const state = loadEngagement();
  saveEngagement({ ...state, feedbackDone: true });
}
