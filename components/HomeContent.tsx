"use client";

/**
 * Orchestration de la page 1 (SPEC-08.5) : un seul bouton « Voir mes résultats »
 * valide Paramètres, Activité et Nutrition, puis navigue vers `/nutrition`.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FormProvider, useWatch } from "react-hook-form";

import EmailPrompt from "@/components/EmailPrompt";
import EnergyCalculator from "@/components/EnergyCalculator";
import InfoTooltip from "@/components/InfoTooltip";
import NutritionPlanner from "@/components/NutritionPlanner";
import { CapsFields } from "@/components/forms/CapsFields";
import { CARD_TITLE } from "@/components/forms/styles";
import useNutritionForms from "@/components/forms/useNutritionForms";
import useSettingsForm from "@/components/forms/useSettingsForm";
import { useActivity } from "@/components/providers/ActivityProvider";
import { useUserSettings } from "@/components/providers/UserSettingsProvider";
import { validateInputs } from "@/lib/energy";
import { validateEffort } from "@/lib/effort";
import {
  incrementViewPlan,
  isFeedbackDone,
  markEmailPromptShown,
  shouldShowEmailPrompt,
} from "@/lib/engagementStorage";
import { CAPS_HELP, CARB_DURATION_GUIDE } from "@/lib/helpTexts";
import { findSport, supportsGpx } from "@/lib/sports";

export default function HomeContent() {
  const { status } = useUserSettings();

  // Les composants initialisent leur état local depuis le contexte : on attend l'hydratation.
  if (status === "loading") {
    return null;
  }

  return <HomeForm />;
}

function HomeForm() {
  const router = useRouter();
  const { activity, minutes } = useActivity();
  const settingsForm = useSettingsForm();
  const forms = useNutritionForms();
  /** Passe à true au premier « Voir mes résultats » : les champs vides s'annoncent. */
  const [attempted, setAttempted] = useState(false);
  /** Popup email : ouverte une seule fois, après un clic sur « Modifier mes données ». */
  const [emailPromptOpen, setEmailPromptOpen] = useState(shouldShowEmailPrompt);

  // Marquée à l'ouverture : elle ne réapparaîtra pas, même après rechargement.
  useEffect(() => {
    if (emailPromptOpen) {
      markEmailPromptShown();
    }
  }, [emailPromptOpen]);

  const profileValues = useWatch({
    control: settingsForm.form.control,
    name: "profile",
  });

  const sport = findSport(activity.sportId);
  const gpxMode =
    activity.inputMode === "gpx" &&
    sport !== undefined &&
    supportsGpx(sport);

  const sex =
    profileValues.sex === "male" || profileValues.sex === "female"
      ? profileValues.sex
      : "";
  const inputErrors = validateInputs({
    sex,
    age: profileValues.age,
    weightKg: profileValues.weightKg,
    heightCm: profileValues.heightCm,
    sportId: activity.sportId,
    minutes: "",
  });
  const effortErrors = validateEffort(activity.effort);
  const activityOk = gpxMode
    ? minutes !== null
    : Object.keys(inputErrors).length === 0 &&
      Object.keys(effortErrors).length === 0;

  /** Les trois validations s'exécutent toujours : toutes les erreurs restent visibles. */
  async function handleShowResults() {
    const settingsOk = await settingsForm.validateProfile();
    setAttempted(true);
    const nutritionOk = await forms.submitAll();

    if (settingsOk && activityOk && nutritionOk && minutes !== null) {
      const count = incrementViewPlan();
      router.push(count === 6 && !isFeedbackDone() ? "/feedback" : "/nutrition");
    }
  }

  const caps = (
    <div className="mt-4">
      <div className="flex items-start justify-between gap-2">
        <h3 id="titre-plafond" className={CARD_TITLE}>
          Plafond à respecter
        </h3>
        <InfoTooltip
          id="help-caps"
          label="Aide : plafond à respecter"
          title="Plafond à respecter"
        >
          {CAPS_HELP}
          <table className="mt-3 w-full table-fixed border-collapse text-left text-xs">
            <caption className="mb-1 text-left text-sm font-semibold text-ink">
              Repères de glucides selon la durée
            </caption>
            <thead>
              <tr>
                <th scope="col" className="pb-1 pr-2 font-semibold text-ink">
                  Durée
                </th>
                <th scope="col" className="pb-1 pr-2 font-semibold text-ink">
                  Glucides
                </th>
                <th scope="col" className="pb-1 font-semibold text-ink">
                  Source
                </th>
              </tr>
            </thead>
            <tbody>
              {CARB_DURATION_GUIDE.map((entry) => (
                <tr key={entry.duration}>
                  <td className="break-words py-1 pr-2 align-top">
                    {entry.duration}
                  </td>
                  <td className="break-words py-1 pr-2 align-top">
                    {entry.carbs}
                  </td>
                  <td className="break-words py-1 align-top">{entry.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </InfoTooltip>
      </div>
      <FormProvider {...forms.capsForm}>
        <CapsFields patchSettings={forms.patchSettings} />
      </FormProvider>
    </div>
  );

  return (
    <>
      <EnergyCalculator
        settings={settingsForm}
        showEmptyErrors={attempted}
        onReset={() => setAttempted(false)}
        caps={caps}
      />
      <NutritionPlanner
        forms={forms}
        onShowResults={() => void handleShowResults()}
      />
      {emailPromptOpen ? (
        <EmailPrompt onClose={() => setEmailPromptOpen(false)} />
      ) : null}
    </>
  );
}
