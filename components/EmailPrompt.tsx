"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { BACKDROP, CLOSE, PANEL } from "@/components/InfoTooltip";
import { FieldError } from "@/components/forms/FieldError";
import {
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  FIELD,
  FIELD_LABEL,
} from "@/components/forms/styles";
import { sendContact } from "@/lib/contactClient";
import {
  subscribeFormSchema,
  type SubscribeFormValues,
} from "@/lib/schemas/contact";

type EmailPromptProps = {
  /** Ferme la fenêtre sans rien envoyer. */
  onClose: () => void;
};

type SendStatus = "idle" | "sending" | "sent" | "error";

/** Fenêtre d'inscription à la newsletter, affichée une seule fois. */
export default function EmailPrompt({ onClose }: EmailPromptProps) {
  const formId = useId();
  const titleId = `${formId}-titre`;
  const [status, setStatus] = useState<SendStatus>("idle");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SubscribeFormValues>({
    defaultValues: { email: "", website: "" },
    resolver: zodResolver(subscribeFormSchema, undefined, { raw: true }),
  });

  // Échap ferme la fenêtre, comme le bouton ✕ et « Non merci ».
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  async function onSubmit(values: SubscribeFormValues) {
    setStatus("sending");
    const sent = await sendContact({
      kind: "subscribe",
      email: values.email,
      consent: true,
      website: values.website,
    });
    setStatus(sent ? "sent" : "error");
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div aria-hidden="true" className={BACKDROP} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={PANEL}
      >
        <div className="flex items-start justify-between gap-2">
          <h2 id={titleId} className="pt-1 text-base font-semibold text-ink">
            L&apos;application te plaît ?
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className={CLOSE}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        {status === "sent" ? (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-ink">Merci, c&apos;est noté !</p>
            <button type="button" onClick={onClose} className={BUTTON_PRIMARY}>
              Fermer
            </button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(event) => void handleSubmit(onSubmit)(event)}
            className="mt-3 space-y-3"
          >
            <p className="text-sm leading-relaxed text-muted">
              Si tu souhaites suivre les mises à jour, les évolutions et être le
              premier à tester l&apos;application mobile Android gratuitement,
              ajoute ton adresse email.
            </p>

            <div>
              <label htmlFor={`${formId}-email`} className={FIELD_LABEL}>
                Adresse email
              </label>
              <input
                id={`${formId}-email`}
                type="email"
                autoComplete="email"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={
                  errors.email ? `${formId}-email-erreur` : undefined
                }
                className={FIELD}
                {...register("email")}
              />
              <FieldError
                id={`${formId}-email-erreur`}
                message={errors.email?.message}
              />
            </div>

            <div>
              <label
                htmlFor={`${formId}-consent`}
                className="flex items-start gap-2 text-sm text-ink"
              >
                <input
                  id={`${formId}-consent`}
                  type="checkbox"
                  aria-invalid={errors.consent ? true : undefined}
                  aria-describedby={
                    errors.consent ? `${formId}-consent-erreur` : undefined
                  }
                  className="mt-1 h-4 w-4 shrink-0 accent-accent"
                  {...register("consent")}
                />
                <span>
                  J&apos;accepte que mon adresse email soit utilisée uniquement
                  pour m&apos;informer des évolutions de l&apos;application.
                </span>
              </label>
              <FieldError
                id={`${formId}-consent-erreur`}
                message={errors.consent?.message}
              />
            </div>

            <div aria-hidden="true" className="hidden">
              <label htmlFor={`${formId}-website`}>Site web</label>
              <input
                id={`${formId}-website`}
                type="text"
                tabIndex={-1}
                autoComplete="off"
                {...register("website")}
              />
            </div>

            <p className="text-xs leading-relaxed text-muted">
              Ton adresse n&apos;est ni stockée par l&apos;application ni
              transmise à des tiers. Tu peux te désinscrire à tout moment en
              répondant à un de nos emails.
            </p>

            {status === "error" ? (
              <p role="alert" className="text-sm text-danger">
                L&apos;envoi a échoué, réessaie plus tard.
              </p>
            ) : null}

            <div className="flex gap-2">
              <button type="submit" className={BUTTON_PRIMARY}>
                M&apos;inscrire
              </button>
              <button type="button" onClick={onClose} className={BUTTON_SECONDARY}>
                Non merci
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
