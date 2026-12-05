"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { FieldError } from "@/components/forms/FieldError";
import {
  BUTTON_PRIMARY,
  CARD,
  FIELD,
  FIELD_LABEL,
} from "@/components/forms/styles";
import { sendContact } from "@/lib/contactClient";
import { markFeedbackDone } from "@/lib/engagementStorage";
import {
  COMMENT_MAX_LENGTH,
  feedbackFormSchema,
  FREQUENCY_ANSWERS,
  FREQUENCY_LABELS,
  MOBILE_ANSWERS,
  MOBILE_LABELS,
  SAVE_PLANS_ANSWERS,
  SAVE_PLANS_LABELS,
  type FeedbackFormValues,
} from "@/lib/schemas/contact";

type SendStatus = "idle" | "sending" | "sent" | "error";

const LINK =
  "flex h-11 items-center justify-center rounded-xl border border-line px-4 text-sm font-semibold text-ink transition duration-200 hover:border-accent hover:text-accent-strong focus-visible:ring-2 focus-visible:ring-accent-strong";

type RadioOption = { value: string; label: string };

type RadioGroupProps = {
  id: string;
  legend: string;
  options: RadioOption[];
  registration: UseFormRegisterReturn;
  error?: string;
};

/** Une question à choix unique, obligatoire. */
function RadioGroup({
  id,
  legend,
  options,
  registration,
  error,
}: RadioGroupProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-ink">{legend}</legend>
      <div className="space-y-2">
        {options.map((option) => (
          <label
            key={option.value}
            htmlFor={`${id}-${option.value}`}
            className="flex items-center gap-2 text-sm text-ink"
          >
            <input
              id={`${id}-${option.value}`}
              type="radio"
              value={option.value}
              className="h-4 w-4 shrink-0 accent-accent"
              {...registration}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <FieldError id={`${id}-erreur`} message={error} />
    </fieldset>
  );
}

/** Retour d'expérience en trois questions, proposé au sixième plan. */
export default function FeedbackForm() {
  const formId = useId();
  const [status, setStatus] = useState<SendStatus>("idle");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FeedbackFormValues>({
    defaultValues: { comment: "", email: "", consent: false, website: "" },
    resolver: zodResolver(feedbackFormSchema, undefined, { raw: true }),
  });

  async function onSubmit(values: FeedbackFormValues) {
    setStatus("sending");
    const sent = await sendContact({
      frequency: values.frequency,
      mobile: values.mobile,
      savePlans: values.savePlans,
      comment: values.comment,
      email: values.email,
      consent: values.consent,
      website: values.website,
    });

    if (sent) {
      markFeedbackDone();
      setStatus("sent");
      return;
    }

    setStatus("error");
  }

  if (status === "sent") {
    return (
      <section className={CARD} aria-labelledby={`${formId}-merci`}>
        <h1
          id={`${formId}-merci`}
          className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          Merci pour ton retour !
        </h1>
        <Link href="/nutrition" className={`mt-4 ${LINK}`}>
          Voir mon plan
        </Link>
      </section>
    );
  }

  return (
    <section className={CARD} aria-labelledby={`${formId}-titre`}>
      <h1
        id={`${formId}-titre`}
        className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
      >
        Ton avis compte
      </h1>

      <form
        noValidate
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        className="mt-4 space-y-5"
      >
        <RadioGroup
          id={`${formId}-frequency`}
          legend="À quelle fréquence utilises-tu l'application ?"
          options={FREQUENCY_ANSWERS.map((value) => ({
            value,
            label: FREQUENCY_LABELS[value],
          }))}
          registration={register("frequency")}
          error={errors.frequency?.message}
        />

        <RadioGroup
          id={`${formId}-mobile`}
          legend="Une application mobile serait-elle plus pertinente ?"
          options={MOBILE_ANSWERS.map((value) => ({
            value,
            label: MOBILE_LABELS[value],
          }))}
          registration={register("mobile")}
          error={errors.mobile?.message}
        />

        <RadioGroup
          id={`${formId}-save-plans`}
          legend="Souhaites-tu sauvegarder tes plans ?"
          options={SAVE_PLANS_ANSWERS.map((value) => ({
            value,
            label: SAVE_PLANS_LABELS[value],
          }))}
          registration={register("savePlans")}
          error={errors.savePlans?.message}
        />

        <div>
          <label htmlFor={`${formId}-comment`} className={FIELD_LABEL}>
            Un commentaire ?
          </label>
          <textarea
            id={`${formId}-comment`}
            maxLength={COMMENT_MAX_LENGTH}
            rows={4}
            className={`${FIELD} h-auto py-2`}
            {...register("comment")}
          />
          <FieldError
            id={`${formId}-comment-erreur`}
            message={errors.comment?.message}
          />
        </div>

        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-semibold text-ink">
            Suivre l&apos;application (facultatif)
          </legend>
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

          <p className="text-xs leading-relaxed text-muted">
            Ton adresse est transmise par email au développeur de
            l&apos;application, sans être enregistrée dans une base de données.
            Tu peux te désinscrire à tout moment en répondant à un de ses
            emails.
          </p>
        </fieldset>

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

        {status === "error" ? (
          <p role="alert" className="text-sm text-danger">
            L&apos;envoi a échoué, réessaie plus tard.
          </p>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="submit" className={BUTTON_PRIMARY}>
            Envoyer mon avis
          </button>
          <Link href="/nutrition" className={LINK}>
            Passer et voir mon plan
          </Link>
        </div>
      </form>
    </section>
  );
}
