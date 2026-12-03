import { describe, expect, it } from "vitest";

import {
  contactRequestSchema,
  feedbackFormSchema,
  subscribeFormSchema,
} from "@/lib/schemas/contact";

describe("subscribeFormSchema", () => {
  it("accepte une adresse valide avec consentement", () => {
    const result = subscribeFormSchema.safeParse({
      email: "a@b.fr",
      consent: true,
    });

    expect(result.success).toBe(true);
  });

  it("refuse une adresse invalide", () => {
    const result = subscribeFormSchema.safeParse({
      email: "pas-un-email",
      consent: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Adresse email invalide");
    }
  });

  it("exige le consentement", () => {
    const result = subscribeFormSchema.safeParse({
      email: "a@b.fr",
      consent: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Coche la case pour continuer",
      );
    }
  });

  it("refuse un honeypot rempli", () => {
    const result = subscribeFormSchema.safeParse({
      email: "a@b.fr",
      consent: true,
      website: "x",
    });

    expect(result.success).toBe(false);
  });
});

describe("feedbackFormSchema", () => {
  it("accepte trois réponses et un commentaire vide", () => {
    const result = feedbackFormSchema.safeParse({
      frequency: "sometimes",
      mobile: "no-opinion",
      savePlans: "yes",
    });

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
      frequency: "first",
      mobile: "yes",
      savePlans: "no",
      comment: "a".repeat(501),
    });

    expect(result.success).toBe(false);
  });
});

describe("contactRequestSchema", () => {
  it("accepte une inscription", () => {
    const result = contactRequestSchema.safeParse({
      kind: "subscribe",
      email: "a@b.fr",
      consent: true,
    });

    expect(result.success).toBe(true);
  });

  it("accepte un feedback", () => {
    const result = contactRequestSchema.safeParse({
      kind: "feedback",
      frequency: "first",
      mobile: "yes",
      savePlans: "yes",
    });

    expect(result.success).toBe(true);
  });

  it("refuse un consentement absent", () => {
    const result = contactRequestSchema.safeParse({
      kind: "subscribe",
      email: "a@b.fr",
      consent: false,
    });

    expect(result.success).toBe(false);
  });

  it("accepte un honeypot rempli : la route l'ignore", () => {
    const result = contactRequestSchema.safeParse({
      kind: "subscribe",
      email: "a@b.fr",
      consent: true,
      website: "x",
    });

    expect(result.success).toBe(true);
  });

  it("refuse un type inconnu", () => {
    const result = contactRequestSchema.safeParse({
      kind: "autre",
      email: "a@b.fr",
      consent: true,
    });

    expect(result.success).toBe(false);
  });
});
