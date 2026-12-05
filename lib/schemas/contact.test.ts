import { describe, expect, it } from "vitest";

import {
  contactRequestSchema,
  feedbackFormSchema,
} from "@/lib/schemas/contact";

/** Réponses obligatoires de référence du feedback. */
const ANSWERS = {
  frequency: "sometimes",
  mobile: "no-opinion",
  savePlans: "yes",
} as const;

describe("feedbackFormSchema", () => {
  it("accepte trois réponses et un commentaire vide", () => {
    const result = feedbackFormSchema.safeParse(ANSWERS);

    expect(result.success).toBe(true);
  });

  it("refuse une question sans réponse", () => {
    const result = feedbackFormSchema.safeParse({
      mobile: "yes",
      savePlans: "no",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Choisis une réponse");
    }
  });

  it("refuse une réponse hors des choix prévus", () => {
    const result = feedbackFormSchema.safeParse({
      frequency: "souvent",
      mobile: "yes",
      savePlans: "no",
    });

    expect(result.success).toBe(false);
  });

  it("limite le commentaire à 500 caractères", () => {
    const result = feedbackFormSchema.safeParse({
      ...ANSWERS,
      comment: "a".repeat(501),
    });

    expect(result.success).toBe(false);
  });

  it("refuse une adresse email invalide (exemple 3)", () => {
    const result = feedbackFormSchema.safeParse({
      ...ANSWERS,
      email: "pas-un-email",
      consent: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find(
        (candidate) => candidate.path.join(".") === "email",
      );
      expect(issue?.message).toBe("Adresse email invalide");
    }
  });

  it("exige le consentement quand un email est saisi (exemple 4)", () => {
    const result = feedbackFormSchema.safeParse({
      ...ANSWERS,
      email: "a@b.fr",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find(
        (candidate) => candidate.path.join(".") === "consent",
      );
      expect(issue?.message).toBe("Coche la case pour continuer");
    }
  });

  it("accepte un email vide avec consentement coché (exemple 5)", () => {
    const result = feedbackFormSchema.safeParse({
      ...ANSWERS,
      email: "",
      consent: true,
    });

    expect(result.success).toBe(true);
  });

  it("accepte un email valide avec consentement", () => {
    const result = feedbackFormSchema.safeParse({
      ...ANSWERS,
      email: "a@b.fr",
      consent: true,
    });

    expect(result.success).toBe(true);
  });
});

describe("contactRequestSchema", () => {
  it("accepte un feedback complet", () => {
    const result = contactRequestSchema.safeParse(ANSWERS);

    expect(result.success).toBe(true);
  });

  it("accepte un feedback avec email et consentement", () => {
    const result = contactRequestSchema.safeParse({
      ...ANSWERS,
      email: "a@b.fr",
      consent: true,
    });

    expect(result.success).toBe(true);
  });

  it("refuse une adresse email invalide", () => {
    const result = contactRequestSchema.safeParse({
      ...ANSWERS,
      email: "pas-un-email",
      consent: true,
    });

    expect(result.success).toBe(false);
  });

  it("accepte un honeypot rempli : la route l'ignore", () => {
    const result = contactRequestSchema.safeParse({
      ...ANSWERS,
      website: "x",
    });

    expect(result.success).toBe(true);
  });
});
