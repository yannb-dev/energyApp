// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/contact/route";

const TOKEN = "r".repeat(32);
const TO_EMAIL = "pro@exemple.fr";

/** Réponses obligatoires de référence du feedback. */
const ANSWERS = {
  frequency: "each-outing",
  mobile: "no-opinion",
  savePlans: "yes",
};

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
function sentBody(fetchMock: ReturnType<typeof vi.fn>): Record<string, unknown> {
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
    expect(body.text).toContain("Avant chaque sortie longue");
    expect(body.text).toContain("Sans avis");
    expect(body.text).toContain("Oui");
    expect(body.text).toContain("Très pratique.");
    expect(body.text).not.toContain("Adresse email");
    expect(body).not.toHaveProperty("html");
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
    const response = await POST(
      contactRequest({ ...ANSWERS, website: "x" }),
    );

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
