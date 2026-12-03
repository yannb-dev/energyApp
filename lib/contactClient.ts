import type { ContactRequest } from "@/lib/schemas/contact";

/** Envoie un message de contact ; true si l'API a accepté, false sinon. */
export async function sendContact(payload: ContactRequest): Promise<boolean> {
  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    return response.ok;
  } catch {
    return false;
  }
}
