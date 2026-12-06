import { getEnv } from "@/lib/env";
import {
  COMMENT_LABEL,
  contactRequestSchema,
  FEEDBACK_QUESTIONS,
  type ContactRequest,
  type FeedbackOption,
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

/** Libellé de la réponse choisie, ou la valeur brute si elle est inconnue. */
function answerLabel(
  options: readonly FeedbackOption[],
  value: string,
): string {
  const match = options.find((option) => option.value === value);
  return match ? match.label : value;
}

/** Sections du corps : une par question, dans l'ordre du formulaire. */
function feedbackSections(request: ContactRequest): string[] {
  return FEEDBACK_QUESTIONS.map(
    (question) =>
      `${question.legend}\n${answerLabel(question.options, request[question.key])}`,
  );
}

/** Corps de l'email : feedback, avec une inscription facultative. */
function buildEmail(request: ContactRequest, to: string): EmailMessage {
  const sections = [
    "Nouveau retour utilisateur.",
    ...feedbackSections(request),
  ];

  const comment = request.comment?.trim();
  if (comment) {
    sections.push(`${COMMENT_LABEL}\n${comment}`);
  }

  const email = request.email;
  if (email) {
    sections.push(`Adresse email : ${email}\nConsentement : oui`);
    return {
      from: FROM,
      to,
      subject: "Nouveau retour utilisateur + inscription",
      reply_to: email,
      text: sections.join("\n\n"),
    };
  }

  return {
    from: FROM,
    to,
    subject: "Nouveau retour utilisateur",
    text: sections.join("\n\n"),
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
