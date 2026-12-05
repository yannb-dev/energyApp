import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import FeedbackForm from "@/components/FeedbackForm";
import { ENGAGEMENT_STORAGE_KEY } from "@/lib/engagementStorage";

const sendContact = vi.hoisted(() => vi.fn());

vi.mock("@/lib/contactClient", () => ({
  sendContact,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const CONSENT = /J'accepte que mon adresse email/;

function storedEngagement(): Record<string, unknown> {
  return JSON.parse(
    window.localStorage.getItem(ENGAGEMENT_STORAGE_KEY) ?? "{}",
  ) as Record<string, unknown>;
}

async function answerAll() {
  const u = userEvent.setup();
  await u.click(screen.getByRole("radio", { name: "De temps en temps" }));
  await u.click(
    within(
      screen.getByRole("group", {
        name: "Une application mobile serait-elle plus pertinente ?",
      }),
    ).getByRole("radio", { name: "Sans avis" }),
  );
  await u.click(
    within(
      screen.getByRole("group", {
        name: "Souhaites-tu sauvegarder tes plans ?",
      }),
    ).getByRole("radio", { name: "Oui" }),
  );
  return u;
}

describe("FeedbackForm", () => {
  beforeEach(() => {
    window.localStorage.clear();
    sendContact.mockReset();
  });

  it("affiche le titre, les trois questions et le bloc email facultatif", () => {
    render(<FeedbackForm />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Ton avis compte" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", {
        name: "À quelle fréquence utilises-tu l'application ?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", {
        name: "Une application mobile serait-elle plus pertinente ?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Souhaites-tu sauvegarder tes plans ?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Suivre l'application (facultatif)" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Adresse email")).toHaveAttribute(
      "autocomplete",
      "email",
    );
  });

  it("exige une réponse à chaque question (exemple 16)", async () => {
    render(<FeedbackForm />);
    const u = userEvent.setup();

    await u.click(screen.getByRole("button", { name: "Envoyer mon avis" }));

    expect(screen.getAllByText("Choisis une réponse")).toHaveLength(3);
    expect(sendContact).not.toHaveBeenCalled();
  });

  it("envoie le feedback et mémorise qu'il est fait (exemple 17)", async () => {
    sendContact.mockResolvedValue(true);
    render(<FeedbackForm />);
    const u = await answerAll();

    await u.type(screen.getByLabelText("Un commentaire ?"), "Très utile.");
    await u.click(screen.getByRole("button", { name: "Envoyer mon avis" }));

    expect(
      await screen.findByText("Merci pour ton retour !"),
    ).toBeInTheDocument();
    expect(sendContact).toHaveBeenCalledWith({
      frequency: "sometimes",
      mobile: "no-opinion",
      savePlans: "yes",
      comment: "Très utile.",
      email: "",
      consent: false,
      website: "",
    });
    expect(storedEngagement().feedbackDone).toBe(true);
    expect(screen.getByRole("link", { name: "Voir mon plan" })).toHaveAttribute(
      "href",
      "/nutrition",
    );
  });

  it("refuse un email sans case cochée et n'envoie rien (exemple 7)", async () => {
    render(<FeedbackForm />);
    const u = await answerAll();

    await u.type(screen.getByLabelText("Adresse email"), "a@b.fr");
    await u.click(screen.getByRole("button", { name: "Envoyer mon avis" }));

    expect(
      screen.getByText("Coche la case pour continuer"),
    ).toBeInTheDocument();
    expect(sendContact).not.toHaveBeenCalled();
  });

  it("envoie l'email et le consentement cochés (exemple 8)", async () => {
    sendContact.mockResolvedValue(true);
    render(<FeedbackForm />);
    const u = await answerAll();

    await u.type(screen.getByLabelText("Adresse email"), "a@b.fr");
    await u.click(screen.getByLabelText(CONSENT));
    await u.click(screen.getByRole("button", { name: "Envoyer mon avis" }));

    expect(
      await screen.findByText("Merci pour ton retour !"),
    ).toBeInTheDocument();
    expect(sendContact).toHaveBeenCalledWith({
      frequency: "sometimes",
      mobile: "no-opinion",
      savePlans: "yes",
      comment: "",
      email: "a@b.fr",
      consent: true,
      website: "",
    });
    expect(storedEngagement().feedbackDone).toBe(true);
  });

  it("affiche l'erreur d'envoi et garde le formulaire", async () => {
    sendContact.mockResolvedValue(false);
    render(<FeedbackForm />);
    const u = await answerAll();

    await u.click(screen.getByRole("button", { name: "Envoyer mon avis" }));

    expect(
      await screen.findByText("L'envoi a échoué, réessaie plus tard."),
    ).toHaveAttribute("role", "alert");
    expect(screen.getByRole("button", { name: "Envoyer mon avis" })).toBeInTheDocument();
    expect(storedEngagement().feedbackDone).toBeUndefined();
  });

  it("propose de passer directement au plan", () => {
    render(<FeedbackForm />);

    expect(
      screen.getByRole("link", { name: "Passer et voir mon plan" }),
    ).toHaveAttribute("href", "/nutrition");
  });
});
