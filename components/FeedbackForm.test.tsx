import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import FeedbackForm from "@/components/FeedbackForm";
import { ENGAGEMENT_STORAGE_KEY } from "@/lib/engagementStorage";
import { COMMENT_LABEL } from "@/lib/schemas/contact";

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

/** Les neuf légendes, dans l'ordre d'affichage. */
const LEGENDS = [
  "=> La prise en main de l'application est :",
  "=> Souhaites-tu saisir plusieurs boissons ?",
  "=> Le plafond des glucides est-il pertinent ?",
  "=> La gestion des produits solides (ajout, suppression, ordre) est :",
  "=> Souhaites-tu une timeline incluse dans le profil altimétrique quand une trace GPX est importée (comme sur les dossards de trail, avec les ravitaillements) ?",
  "=> Souhaites-tu une page de conseils pour l'après-effort ?",
  "=> Souhaites-tu voir cet outil sur les stores mobiles ?",
  "=> Sur une application mobile, après l'édition d'un plan, souhaites-tu pouvoir déclencher des alertes de temps (hydratation, alimentation) ?",
  "=> Un scanner pour ajouter tes produits serait-il un plus ?",
] as const;

/** Choix cliqué dans chaque question, avec la valeur attendue à l'envoi. */
const CHOICES = [
  ["=> La prise en main de l'application est :", "Simple, je saisis facilement mes données", "simple"],
  ["=> Souhaites-tu saisir plusieurs boissons ?", "Oui, je change souvent", "often-change"],
  ["=> Le plafond des glucides est-il pertinent ?", "Oui, je peux le gérer manuellement", "manual"],
  ["=> La gestion des produits solides (ajout, suppression, ordre) est :", "Simple et lisible", "clear"],
  ["=> Souhaites-tu une timeline incluse dans le profil altimétrique quand une trace GPX est importée (comme sur les dossards de trail, avec les ravitaillements) ?", "Oui", "yes"],
  ["=> Souhaites-tu une page de conseils pour l'après-effort ?", "Oui, avec des valeurs par défaut", "default-values"],
  ["=> Souhaites-tu voir cet outil sur les stores mobiles ?", "Oui, la même chose", "same"],
  ["=> Sur une application mobile, après l'édition d'un plan, souhaites-tu pouvoir déclencher des alertes de temps (hydratation, alimentation) ?", "Oui, via des POI dans une trace GPX", "gpx-poi"],
  ["=> Un scanner pour ajouter tes produits serait-il un plus ?", "Oui", "yes"],
] as const;

function storedEngagement(): Record<string, unknown> {
  return JSON.parse(
    window.localStorage.getItem(ENGAGEMENT_STORAGE_KEY) ?? "{}",
  ) as Record<string, unknown>;
}

async function answerAll() {
  const u = userEvent.setup();
  for (const [legend, answer] of CHOICES) {
    const group = screen.getByRole("group", { name: legend });
    await u.click(within(group).getByRole("radio", { name: answer }));
  }
  return u;
}

describe("FeedbackForm", () => {
  beforeEach(() => {
    window.localStorage.clear();
    sendContact.mockReset();
  });

  it("affiche les neuf questions, la zone de texte et le bloc email (exemple 5)", () => {
    render(<FeedbackForm />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Ton avis compte" }),
    ).toBeInTheDocument();
    for (const legend of LEGENDS) {
      expect(screen.getByRole("group", { name: legend })).toBeInTheDocument();
    }
    expect(screen.getByLabelText(COMMENT_LABEL)).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Suivre l'application (facultatif)" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Adresse email")).toHaveAttribute(
      "autocomplete",
      "email",
    );
  });

  it("n'affiche plus les trois anciennes questions", () => {
    render(<FeedbackForm />);

    expect(
      screen.queryByRole("group", {
        name: "À quelle fréquence utilises-tu l'application ?",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", {
        name: "Une application mobile serait-elle plus pertinente ?",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", {
        name: "Souhaites-tu sauvegarder tes plans ?",
      }),
    ).not.toBeInTheDocument();
  });

  it("exige une réponse à chaque question (exemple 6)", async () => {
    render(<FeedbackForm />);
    const u = userEvent.setup();

    await u.click(screen.getByRole("button", { name: "Envoyer mon avis" }));

    expect(screen.getAllByText("Choisis une réponse")).toHaveLength(9);
    expect(sendContact).not.toHaveBeenCalled();
  });

  it("envoie les neuf réponses et mémorise le feedback (exemple 7)", async () => {
    sendContact.mockResolvedValue(true);
    render(<FeedbackForm />);
    const u = await answerAll();

    await u.type(screen.getByLabelText(COMMENT_LABEL), "Très utile.");
    await u.click(screen.getByRole("button", { name: "Envoyer mon avis" }));

    expect(
      await screen.findByText("Merci pour ton retour !"),
    ).toBeInTheDocument();
    expect(sendContact).toHaveBeenCalledWith({
      usability: "simple",
      multipleDrinks: "often-change",
      carbCap: "manual",
      solidProducts: "clear",
      gpxTimeline: "yes",
      afterEffort: "default-values",
      mobileStore: "same",
      alerts: "gpx-poi",
      scanner: "yes",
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
    expect(sendContact).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "a@b.fr",
        consent: true,
      }),
    );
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
