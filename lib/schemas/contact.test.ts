import { describe, expect, it } from "vitest";

import {
  COMMENT_MAX_LENGTH,
  contactRequestSchema,
  feedbackFormSchema,
} from "@/lib/schemas/contact";

/** Réponses obligatoires de référence : une par question. */
const ANSWERS = {
  usability: "simple",
  multipleDrinks: "no",
  carbCap: "manual",
  solidProducts: "clear",
  gpxTimeline: "yes",
  afterEffort: "from-effort",
  mobileStore: "same",
  alerts: "watch",
  scanner: "yes",
} as const;

describe("feedbackFormSchema", () => {
  it("accepte les neuf réponses, sans commentaire ni email (exemple 1)", () => {
    const result = feedbackFormSchema.safeParse(ANSWERS);

    expect(result.success).toBe(true);
  });

  it("refuse une question sans réponse (exemple 2)", () => {
    const partial = Object.fromEntries(
      Object.entries(ANSWERS).filter(([key]) => key !== "scanner"),
    );
    const result = feedbackFormSchema.safeParse(partial);

    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find(
        (candidate) => candidate.path.join(".") === "scanner",
      );
      expect(issue?.message).toBe("Choisis une réponse");
    }
  });

  it("refuse une valeur hors des choix prévus (exemple 3)", () => {
    const result = feedbackFormSchema.safeParse({
      ...ANSWERS,
      scanner: "maybe",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path.join(".")).toBe("scanner");
      expect(result.error.issues[0]?.message).toBe("Choisis une réponse");
    }
  });

  it("refuse la valeur d'une autre question", () => {
    const result = feedbackFormSchema.safeParse({
      ...ANSWERS,
      usability: "watch",
    });

    expect(result.success).toBe(false);
  });

  it("limite le commentaire à 500 caractères (exemple 4)", () => {
    const result = feedbackFormSchema.safeParse({
      ...ANSWERS,
      comment: "a".repeat(COMMENT_MAX_LENGTH + 1),
    });

    expect(result.success).toBe(false);
  });

  it("refuse une adresse email invalide", () => {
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

  it("exige le consentement quand un email est saisi", () => {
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

  it("accepte un email vide avec consentement coché", () => {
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

  it("refuse l'ancienne charge utile du formulaire", () => {
    const result = contactRequestSchema.safeParse({
      frequency: "sometimes",
      mobile: "no-opinion",
      savePlans: "yes",
    });

    expect(result.success).toBe(false);
  });
});
