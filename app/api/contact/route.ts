import { getEnv } from "@/lib/env";
import {
  contactRequestSchema,
  FREQUENCY_LABELS,
  MOBILE_LABELS,
  SAVE_PLANS_LABELS,
  type ContactRequest,
} from "@/lib/schemas/contact";

/** Endpoint REST de Resend : appel direct par `fetch`, sans SDK. */
const RESEND_URL = "https://api.resend.com/emails";
const FROM = "kcalapp <onboarding@resend.dev>";

type EmailMessage = {
  from: string;
  to: string;
  subject: string;
  reply_to?: string;
  /** Corps en texte brut uniquement. */
  text: string;
};

/** Corps de l'email, adapté au type de message. */
function buildEmail(request: ContactRequest, to: string): EmailMessage {
  if (request.kind === "subscribe") {
    return {
      from: FROM,
      to,
      subject: `Nouvel inscrit : ${request.email}`,
      reply_to: request.email,
      text: [
        "Nouvelle inscription pour suivre les évolutions de l'application.",
        "",
        `Adresse email : ${request.email}`,
        "Consentement : oui",
      ].join("\n"),
    };
  }

  const lines = [
    "Nouveau retour utilisateur.",
    "",
    "À quelle fréquence utilises-tu l'application ?",
    FREQUENCY_LABELS[request.frequency],
    "",
    "Une application mobile serait-elle plus pertinente ?",
    MOBILE_LABELS[request.mobile],
    "",
    "Souhaites-tu sauvegarder tes plans ?",
    SAVE_PLANS_LABELS[request.savePlans],
  ];

  const comment = request.comment?.trim();
  if (comment) {
    lines.push("", "Un commentaire ?", comment);
  }

  return {
    from: FROM,
    to,
    subject: "Nouveau retour utilisateur",
    text: lines.join("\n"),
  };
}

/** Reçoit un message de contact et le transmet par email ; rien n'est stocké. */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const parsed = contactRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const contact = parsed.data;

  // Honeypot rempli : on répond comme à un succès, sans rien envoyer.
  if (contact.website) {
    return Response.json({ ok: true });
  }

  const env = getEnv();
  if (env === null) {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }

  try {
    const response = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildEmail(contact, env.CONTACT_TO_EMAIL)),
    });

    if (!response.ok) {
      return Response.json({ error: "send_failed" }, { status: 502 });
    }
  } catch {
    return Response.json({ error: "send_failed" }, { status: 502 });
  }

  return Response.json({ ok: true });
}
