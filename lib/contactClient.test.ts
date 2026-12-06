import { afterEach, describe, expect, it, vi } from "vitest";

import { sendContact } from "@/lib/contactClient";

const PAYLOAD = {
  usability: "simple",
  multipleDrinks: "no",
  carbCap: "manual",
  solidProducts: "clear",
  gpxTimeline: "yes",
  afterEffort: "from-effort",
  mobileStore: "same",
  alerts: "watch",
  scanner: "yes",
  comment: "",
  email: "",
  consent: false,
  website: "",
} satisfies Parameters<typeof sendContact>[0];

describe("sendContact", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("poste le message en JSON sur /api/contact", async () => {
    const fetchMock = vi.fn<
      (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
    >();
    fetchMock.mockResolvedValue({ ok: true } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(sendContact(PAYLOAD)).resolves.toBe(true);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/contact");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify(PAYLOAD));
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
  });

  it("renvoie false quand la réponse n'est pas ok", async () => {
    const fetchMock = vi.fn(async () => ({ ok: false }) as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(sendContact(PAYLOAD)).resolves.toBe(false);
  });

  it("renvoie false quand le réseau lève", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("réseau");
      }),
    );

    await expect(sendContact(PAYLOAD)).resolves.toBe(false);
  });
});
