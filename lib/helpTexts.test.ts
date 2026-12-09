import { describe, expect, it } from "vitest";

import { ACTIVITY_LEVELS } from "@/lib/energy";
import { BMR_HELP, CAPS_HELP, CARB_DURATION_GUIDE, HYDRATION_RATE_HELP, INTENSITY_HELP, LIMITING_FACTOR_HELP, PACING_METHOD_HELP, PMA_HELP, SKIMO_INTENSITY_HELP, SKIMO_METHOD_HELP, STRATEGY_HELP, TDEE_HELP, VMA_HELP } from "@/lib/helpTexts";
import {
  CARB_CAP_RECOMMENDED,
  DRINK_RATE_DEFAULT,
  HYDRATION_CAP_RECOMMENDED,
  SODIUM_CAP_RECOMMENDED,
} from "@/lib/nutrition";

describe("helpTexts", () => {
  it("CAPS_HELP reprend les repères usuels des constantes de nutrition", () => {
    const references = [
      CARB_CAP_RECOMMENDED.min,
      CARB_CAP_RECOMMENDED.max,
      SODIUM_CAP_RECOMMENDED.min,
      SODIUM_CAP_RECOMMENDED.max,
      HYDRATION_CAP_RECOMMENDED.min,
      HYDRATION_CAP_RECOMMENDED.max,
    ];

    for (const reference of references) {
      expect(CAPS_HELP).toContain(String(reference));
    }
  });

  it("CAPS_HELP ne fixe plus le plafond de boisson", () => {
    expect(CAPS_HELP).not.toContain("fixé à");
  });

  it("HYDRATION_RATE_HELP conseille sur le choix du débit", () => {
    expect(HYDRATION_RATE_HELP).toContain("Apport hydrique");
    expect(HYDRATION_RATE_HELP).toContain(
      String(HYDRATION_CAP_RECOMMENDED.min),
    );
    expect(HYDRATION_RATE_HELP).toContain(
      String(HYDRATION_CAP_RECOMMENDED.max),
    );
    expect(HYDRATION_RATE_HELP).toContain(DRINK_RATE_DEFAULT);
    expect(HYDRATION_RATE_HELP).toContain("troubles digestifs");
    expect(HYDRATION_RATE_HELP).toContain(
      "Information générale, pas un conseil médical.",
    );
  });

  it("CAPS_HELP contient les repères attendus", () => {
    for (const value of ["30", "90", "300", "1000", "400", "800"]) {
      expect(CAPS_HELP).toContain(value);
    }
  });

  it("TDEE_HELP liste chaque palier d'activité et son coefficient", () => {
    for (const level of ACTIVITY_LEVELS) {
      expect(TDEE_HELP).toContain(level.label);
      expect(TDEE_HELP).toContain(String(level.coefficient));
    }
  });

  it("BMR_HELP décrit la formule de Mifflin-St Jeor", () => {
    expect(BMR_HELP).toContain("Mifflin-St Jeor");
    expect(BMR_HELP).toContain("poids");
    expect(BMR_HELP).toContain("taille");
    expect(BMR_HELP).toContain("âge");
    expect(BMR_HELP).toContain("161");
  });

  it("LIMITING_FACTOR_HELP explique le calcul en double", () => {
    expect(LIMITING_FACTOR_HELP).toContain("glucides");
    expect(LIMITING_FACTOR_HELP).toContain("sodium");
    expect(LIMITING_FACTOR_HELP).toContain("moins d'unités");
  });

  it("les textes restent une information générale, pas un conseil médical", () => {
    for (const text of [CAPS_HELP, BMR_HELP, TDEE_HELP, LIMITING_FACTOR_HELP]) {
      expect(text).toContain("Information générale, pas un conseil médical.");
    }
  });

  it("LIMITING_FACTOR_HELP décrit la répartition entre plusieurs produits", () => {
    expect(LIMITING_FACTOR_HELP).toContain("part");
    expect(LIMITING_FACTOR_HELP).toContain("produit");
    expect(LIMITING_FACTOR_HELP).toContain("boisson");
  });

  it("STRATEGY_HELP explique les stratégies de répartition", () => {
    expect(STRATEGY_HELP).toContain("stratégie");
    expect(STRATEGY_HELP).toContain("répart");
    expect(STRATEGY_HELP).toContain("produits");
    expect(STRATEGY_HELP).toContain("Information générale, pas un conseil médical.");
  });

  it("VMA_HELP et PMA_HELP sont non vides et restent une information générale", () => {
    for (const text of [VMA_HELP, PMA_HELP]) {
      expect(text.length).toBeGreaterThan(0);
      expect(text).toContain("estimation");
      expect(text).toContain("Information générale, pas un conseil médical.");
    }
  });

  it("INTENSITY_HELP explique le pourcentage de VMA et de PMA", () => {
    expect(INTENSITY_HELP.length).toBeGreaterThan(0);
    expect(INTENSITY_HELP).toContain("VMA");
    expect(INTENSITY_HELP).toContain("PMA");
    expect(INTENSITY_HELP).toContain("pourcentage");
  });

  it("PACING_METHOD_HELP décrit les modèles de pente et de puissance", () => {
    expect(PACING_METHOD_HELP.length).toBeGreaterThan(0);
    expect(PACING_METHOD_HELP).toContain("Minetti");
    expect(PACING_METHOD_HELP).toContain("puissance");
    expect(PACING_METHOD_HELP).toContain("Information générale, pas un conseil médical.");
  });

  it("CARB_DURATION_GUIDE contient quatre repères sans chaîne vide", () => {
    expect(CARB_DURATION_GUIDE).toHaveLength(4);

    for (const entry of CARB_DURATION_GUIDE) {
      expect(entry.duration.trim()).not.toBe("");
      expect(entry.carbs.trim()).not.toBe("");
      expect(entry.source.trim()).not.toBe("");
    }
  });

  it("SKIMO_INTENSITY_HELP et SKIMO_METHOD_HELP sont non vides et prudents (SPEC-09)", () => {
    for (const text of [SKIMO_INTENSITY_HELP, SKIMO_METHOD_HELP]) {
      expect(text.length).toBeGreaterThan(0);
      expect(text).toContain("Information générale, pas un conseil médical.");
    }
    expect(SKIMO_INTENSITY_HELP).toContain("Munter");
    expect(SKIMO_INTENSITY_HELP).toContain("mètres de dénivelé par heure");
    expect(SKIMO_METHOD_HELP).toContain("Munter");
  });
});
