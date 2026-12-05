import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ENGAGEMENT_STORAGE_KEY,
  incrementViewPlan,
  isFeedbackDone,
  markFeedbackDone,
} from "@/lib/engagementStorage";

function store(value: unknown) {
  window.localStorage.setItem(ENGAGEMENT_STORAGE_KEY, JSON.stringify(value));
}

describe("engagementStorage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("utilise une clé dédiée", () => {
    expect(ENGAGEMENT_STORAGE_KEY).toBe("kcalapp:engagement:v1");
  });

  it("part de zéro et incrémente les affichages de plan (exemple 1)", () => {
    expect(incrementViewPlan()).toBe(1);
    expect(incrementViewPlan()).toBe(2);
    expect(
      JSON.parse(window.localStorage.getItem(ENGAGEMENT_STORAGE_KEY) ?? "{}"),
    ).toEqual({
      countViewPlan: 2,
      feedbackDone: false,
    });
  });

  it("applique les valeurs par défaut sur un JSON corrompu (exemple 2)", () => {
    window.localStorage.setItem(ENGAGEMENT_STORAGE_KEY, "{pas du json");

    expect(incrementViewPlan()).toBe(1);
  });

  it("applique les valeurs par défaut quand le schéma échoue (exemple 2)", () => {
    store({ countViewPlan: "x" });

    expect(incrementViewPlan()).toBe(1);
  });

  it("ne lève pas quand localStorage lève à la lecture", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("stockage indisponible");
    });

    expect(() => incrementViewPlan()).not.toThrow();
    expect(incrementViewPlan()).toBe(1);
  });

  it("ne lève pas quand localStorage lève à l'écriture", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota dépassé");
    });

    expect(() => incrementViewPlan()).not.toThrow();
    expect(() => markFeedbackDone()).not.toThrow();
  });

  it("mémorise le feedback envoyé", () => {
    expect(isFeedbackDone()).toBe(false);

    markFeedbackDone();

    expect(isFeedbackDone()).toBe(true);
  });
});
