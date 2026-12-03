import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ENGAGEMENT_STORAGE_KEY,
  incrementUpdateClicks,
  incrementViewPlan,
  isFeedbackDone,
  markEmailPromptShown,
  markFeedbackDone,
  shouldShowEmailPrompt,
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
    expect(JSON.parse(window.localStorage.getItem(ENGAGEMENT_STORAGE_KEY) ?? "{}")).toEqual({
      countBtnUpdate: 0,
      countViewPlan: 2,
      emailPromptShown: false,
      feedbackDone: false,
    });
  });

  it("applique les valeurs par défaut sur un JSON corrompu (exemple 2)", () => {
    window.localStorage.setItem(ENGAGEMENT_STORAGE_KEY, "{pas du json");

    expect(incrementViewPlan()).toBe(1);
  });

  it("applique les valeurs par défaut quand le schéma échoue (exemple 2)", () => {
    store({ countBtnUpdate: "x", countViewPlan: 4 });

    expect(incrementViewPlan()).toBe(1);
  });

  it("ne lève pas et n'affiche pas la popup quand localStorage lève (exemple 3)", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("stockage indisponible");
    });

    expect(() => shouldShowEmailPrompt()).not.toThrow();
    expect(shouldShowEmailPrompt()).toBe(false);
  });

  it("n'affiche pas la popup avant tout clic (exemple 5)", () => {
    expect(shouldShowEmailPrompt()).toBe(false);
  });

  it("affiche la popup après un clic tant qu'elle n'a pas été vue", () => {
    incrementUpdateClicks();

    expect(shouldShowEmailPrompt()).toBe(true);
  });

  it("affiche la popup une seule fois", () => {
    incrementUpdateClicks();
    markEmailPromptShown();

    expect(shouldShowEmailPrompt()).toBe(false);
  });

  it("ne lève pas quand localStorage lève à l'écriture", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota dépassé");
    });

    expect(() => incrementUpdateClicks()).not.toThrow();
    expect(() => markFeedbackDone()).not.toThrow();
  });

  it("mémorise le feedback envoyé", () => {
    expect(isFeedbackDone()).toBe(false);

    markFeedbackDone();

    expect(isFeedbackDone()).toBe(true);
  });
});
