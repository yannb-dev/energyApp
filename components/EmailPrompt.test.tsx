import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import EmailPrompt from "@/components/EmailPrompt";

const sendContact = vi.hoisted(() => vi.fn());

vi.mock("@/lib/contactClient", () => ({
  sendContact,
}));

const CONSENT = /J'accepte que mon adresse email/;

function renderPrompt(onClose = vi.fn()) {
  render(<EmailPrompt onClose={onClose} />);
  return { onClose };
}

describe("EmailPrompt", () => {
  beforeEach(() => {
    sendContact.mockReset();
  });

  it("affiche le titre et les mentions (exemple 9)", () => {
    renderPrompt();

    expect(
      screen.getByRole("dialog", { name: "L'application te plaît ?" }),
    ).toHaveAttribute("aria-modal", "true");
    expect(screen.getByLabelText("Adresse email")).toBeInTheDocument();
    expect(
      screen.getByText(/Ton adresse n'est ni stockée par l'application/),
    ).toBeInTheDocument();
  });

  it("signale une adresse invalide sans appel réseau (exemple 9)", async () => {
    renderPrompt();
    const u = userEvent.setup();

    await u.type(screen.getByLabelText("Adresse email"), "pas-un-email");
    await u.click(screen.getByLabelText(CONSENT));
    await u.click(screen.getByRole("button", { name: "M'inscrire" }));

    expect(screen.getByText("Adresse email invalide")).toBeInTheDocument();
    expect(sendContact).not.toHaveBeenCalled();
  });

  it("exige la case de consentement (exemple 10)", async () => {
    renderPrompt();
    const u = userEvent.setup();

    await u.type(screen.getByLabelText("Adresse email"), "a@b.fr");
    await u.click(screen.getByRole("button", { name: "M'inscrire" }));

    expect(
      screen.getByText("Coche la case pour continuer"),
    ).toBeInTheDocument();
    expect(sendContact).not.toHaveBeenCalled();
  });

  it("envoie l'inscription et remplace le formulaire par un remerciement", async () => {
    sendContact.mockResolvedValue(true);
    renderPrompt();
    const u = userEvent.setup();

    await u.type(screen.getByLabelText("Adresse email"), "a@b.fr");
    await u.click(screen.getByLabelText(CONSENT));
    await u.click(screen.getByRole("button", { name: "M'inscrire" }));

    expect(await screen.findByText("Merci, c'est noté !")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fermer" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Adresse email")).not.toBeInTheDocument();
    expect(sendContact).toHaveBeenCalledWith({
      kind: "subscribe",
      email: "a@b.fr",
      consent: true,
      website: "",
    });
  });

  it("garde le formulaire et affiche une alerte en cas d'échec", async () => {
    sendContact.mockResolvedValue(false);
    renderPrompt();
    const u = userEvent.setup();

    await u.type(screen.getByLabelText("Adresse email"), "a@b.fr");
    await u.click(screen.getByLabelText(CONSENT));
    await u.click(screen.getByRole("button", { name: "M'inscrire" }));

    expect(
      await screen.findByText("L'envoi a échoué, réessaie plus tard."),
    ).toHaveAttribute("role", "alert");
    expect(screen.getByLabelText("Adresse email")).toBeInTheDocument();
  });

  it("ferme avec « Non merci », la croix ou Échap", async () => {
    const { onClose } = renderPrompt();
    const u = userEvent.setup();

    await u.click(screen.getByRole("button", { name: "Non merci" }));
    await u.click(screen.getByRole("button", { name: "Fermer la fenêtre" }));
    await u.keyboard("{Escape}");

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(3);
    });
  });
});
