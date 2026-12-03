import { afterEach, describe, expect, it, vi } from "vitest";

import { getEnv } from "@/lib/env";

const TOKEN = "r".repeat(32);

describe("getEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("retourne les variables quand elles sont complètes", () => {
    vi.stubEnv("RESEND_TOKEN", TOKEN);
    vi.stubEnv("CONTACT_TO_EMAIL", "pro@exemple.fr");

    expect(getEnv()).toEqual({
      RESEND_TOKEN: TOKEN,
      CONTACT_TO_EMAIL: "pro@exemple.fr",
    });
  });

  it("retourne null quand une variable manque", () => {
    vi.stubEnv("RESEND_TOKEN", "");
    vi.stubEnv("CONTACT_TO_EMAIL", "pro@exemple.fr");

    expect(getEnv()).toBeNull();
  });

  it("retourne null quand le token est trop court", () => {
    vi.stubEnv("RESEND_TOKEN", "court");
    vi.stubEnv("CONTACT_TO_EMAIL", "pro@exemple.fr");

    expect(getEnv()).toBeNull();
  });

  it("retourne null quand l'adresse est invalide", () => {
    vi.stubEnv("RESEND_TOKEN", TOKEN);
    vi.stubEnv("CONTACT_TO_EMAIL", "pas-un-email");

    expect(getEnv()).toBeNull();
  });
});
