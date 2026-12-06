// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/contact/route";

const TOKEN = "r".repeat(32);
const TO_EMAIL = "pro@exemple.fr";

/** Réponses obligatoires de référence : une par question. */
const ANSWERS = {
  usability: "simple",
  multipleDrinks: "often-change",
  carbCap: "automatic",
  solidProducts: "unclear",
  gpxTimeline: "no",
  afterEffort: "default-values",
  mobileStore: "with-history",
  alerts: "gpx-poi",
  scanner: "no",
};

/** Couples légende / libellé attendus dans le corps de l'email (exemple 8). */
const EXPECTED_ANSWERS: readonly (readonly [string, string])[] = [
  [
    "=> La prise en main de l'application est :",
    "Simple, je saisis facilement mes données",
  ],
  ["=> Souhaites-tu saisir plusieurs boissons ?", "Oui, je change souvent"],
  [
    "=> Le plafond des glucides est-il pertinent ?",
    "Non, je préfère une valeur automatique en fonction de l'effort",
  ],
  [
    "=> La gestion des produits solides (ajout, suppression, ordre) est :",
    "Manque de lisibilité",
  ],
  [
    "=> Souhaites-tu une timeline incluse dans le profil altimétrique quand une trace GPX est importée (comme sur les dossards de trail, avec les ravitaillements) ?",
    "Non",
  ],
  [
    "=> Souhaites-tu une page de conseils pour l'après-effort ?",
    "Oui, avec des valeurs par défaut",
  ],
  [
    "=> Souhaites-tu voir cet outil sur les stores mobiles ?",
    "Oui, sur Android/iOS avec une sauvegarde des plans déjà exécutés",
  ],
  [
    "=> Sur une application mobile, après l'édition d'un plan, souhaites-tu pouvoir déclencher des alertes de temps (hydratation, alimentation) ?",
    "Oui, via des POI dans une trace GPX",
  ],
  ["=>Un scanner pour ajouter tes produits serait-il un plus ?", "Non"],
];

function contactRequest(body: unknown): Request {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function resendResponse(ok: boolean, status = ok ? 200 : 500): Response {
  return new Response(JSON.stringify({}), { status });
}

/** Corps JSON envoyé à Resend par le dernier appel `fetch`. */
function sentBody(
  fetchMock: ReturnType<typeof vi.fn>,
): Record<string, unknown> {
  const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
  return JSON.parse(String(init?.body)) as Record<string, unknown>;
}

describe("POST /api/contact", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async () => resendResponse(true));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("RESEND_TOKEN", TOKEN);
    vi.stubEnv("CONTACT_TO_EMAIL", TO_EMAIL);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("envoie un feedback sans email (exemple 1)", async () => {
    const response = await POST(
      contactRequest({ ...ANSWERS, comment: "Très pratique." }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.resend.com/emails");

    const body = sentBody(fetchMock);
    expect(body.subject).toBe("Nouveau retour utilisateur");
    expect(body.reply_to).toBeUndefined();
    expect(body.to).toBe(TO_EMAIL);
    expect(body.from).toBe("kcalapp <onboarding@resend.dev>");
    expect(body.text).toContain("Très pratique.");
    expect(body.text).not.toContain("Adresse email");
    expect(body).not.toHaveProperty("html");
  });

  it("liste les neuf légendes et les neuf libellés choisis (exemple 8)", async () => {
    const response = await POST(contactRequest(ANSWERS));

    expect(response.status).toBe(200);

    const body = sentBody(fetchMock);
    const text = String(body.text);
    for (const [legend, label] of EXPECTED_ANSWERS) {
      expect(text).toContain(legend);
      expect(text).toContain(label);
    }
    expect(text).toContain(
      "=> La prise en main de l'application est :\nSimple, je saisis facilement mes données\n\n",
    );
    expect(body).not.toHaveProperty("html");
  });

  it("précède le commentaire de sa légende", async () => {
    await POST(contactRequest({ ...ANSWERS, comment: "Plus de recettes." }));

    const text = String(sentBody(fetchMock).text);
    expect(text).toContain(
      "=> Quelle fonctionnalité souhaites-tu voir apparaître sur ce type d'application ? Souhaites-tu laisser un commentaire ?\nPlus de recettes.",
    );
  });

  it("ajoute l'adresse email et le consentement (exemple 2)", async () => {
    const response = await POST(
      contactRequest({ ...ANSWERS, email: "a@b.fr", consent: true }),
    );

    expect(response.status).toBe(200);

    const body = sentBody(fetchMock);
    expect(body.subject).toContain("+ inscription");
    expect(body.reply_to).toBe("a@b.fr");
    expect(body.text).toContain("Adresse email : a@b.fr");
    expect(body.text).toContain("Consentement : oui");
    expect(body).not.toHaveProperty("html");
  });

  it("refuse l'ancienne charge utile frequency/mobile/savePlans (exemple 9)", async () => {
    const response = await POST(
      contactRequest({
        frequency: "sometimes",
        mobile: "no-opinion",
        savePlans: "yes",
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "invalid" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuse une adresse email invalide (exemple 6)", async () => {
    const response = await POST(
      contactRequest({ ...ANSWERS, email: "pas-un-email", consent: true }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "invalid" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuse un consentement absent quand un email est saisi", async () => {
    const response = await POST(
      contactRequest({ ...ANSWERS, email: "a@b.fr", consent: false }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "invalid" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuse un JSON illisible", async () => {
    const response = await POST(
      new Request("http://localhost/api/contact", {
        method: "POST",
        body: "{pas du json",
      }),
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignore en silence un honeypot rempli (exemple 13)", async () => {
    const response = await POST(contactRequest({ ...ANSWERS, website: "x" }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("répond 503 sans variables d'environnement (exemple 14)", async () => {
    vi.stubEnv("RESEND_TOKEN", "");
    vi.stubEnv("CONTACT_TO_EMAIL", "");

    const response = await POST(contactRequest(ANSWERS));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ error: "unavailable" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("répond 502 quand Resend échoue (exemple 15)", async () => {
    fetchMock.mockResolvedValueOnce(resendResponse(false, 500));

    const response = await POST(contactRequest(ANSWERS));

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({ error: "send_failed" });
  });

  it("répond 502 quand le réseau lève", async () => {
    fetchMock.mockRejectedValueOnce(new Error("réseau"));

    const response = await POST(contactRequest(ANSWERS));

    expect(response.status).toBe(502);
  });
});
