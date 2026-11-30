import { useFormContext, useWatch } from "react-hook-form";

import { NumberField, TextField } from "@/components/forms/fields";
import { FIELD_LABEL } from "@/components/forms/styles";
import { parseDecimal } from "@/lib/energy";
import {
  DRINK_CARBS_MAX,
  DRINK_CONCENTRATION_MAX,
  DRINK_CONCENTRATION_MIN,
  DRINK_DILUTION_DEFAULT,
  DRINK_DILUTION_LEVELS,
  DRINK_KCAL_MAX,
  DRINK_KCAL_MIN,
  DRINK_SALT_MAX,
  DRINK_SALT_MIN,
  drinkDilutionFromIndex,
  drinkDilutionIndex,
  drinkDilutionLabel,
  effectiveConcentration,
  type DrinkDilution,
} from "@/lib/nutrition";
import type { NutritionSettings } from "@/lib/nutritionStorage";
import type { DrinkValues } from "@/lib/schemas/nutrition";

type DrinkFieldsProps = {
  /** Enregistre chaque frappe, comme avant React Hook Form. */
  patchSettings: (part: Partial<NutritionSettings>) => void;
  /** Dosage réel choisi avec le curseur de dilution. */
  dilution: DrinkDilution;
};

/** Les six champs de la boisson énergétique et le curseur de dilution. */
export function DrinkFields({ patchSettings, dilution }: DrinkFieldsProps) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<DrinkValues>();
  const rawConcentration = useWatch({ control, name: "drinkConcentration" });
  const concentration = parseDecimal(rawConcentration ?? "");
  const applied =
    concentration === null
      ? null
      : effectiveConcentration(concentration, dilution);
  const dilutionLabel = drinkDilutionLabel(dilution);
  const ariaValueText =
    dilution === DRINK_DILUTION_DEFAULT
      ? "Concentration préconisée"
      : `${dilutionLabel} de la concentration préconisée`;

  return (
    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
      <TextField
        id="nutrition-drink-brand"
        label="Marque de la boisson"
        registration={register("drinkBrand", {
          onChange: (event) =>
            patchSettings({ drinkBrand: event.target.value }),
        })}
        error={errors.drinkBrand?.message}
      />
      <TextField
        id="nutrition-drink-name"
        label="Nom de la boisson"
        registration={register("drinkName", {
          onChange: (event) => patchSettings({ drinkName: event.target.value }),
        })}
        error={errors.drinkName?.message}
      />
      <NumberField
        id="nutrition-drink-concentration"
        label="Concentration préconisée (g/L)"
        min={DRINK_CONCENTRATION_MIN}
        max={DRINK_CONCENTRATION_MAX}
        step={1}
        registration={register("drinkConcentration", {
          onChange: (event) =>
            patchSettings({ drinkConcentration: event.target.value }),
        })}
        error={errors.drinkConcentration?.message}
      />
      <NumberField
        id="nutrition-drink-kcal"
        label="Énergie pour 100 g (kcal)"
        min={DRINK_KCAL_MIN}
        max={DRINK_KCAL_MAX}
        step={1}
        registration={register("drinkKcalPer100", {
          onChange: (event) =>
            patchSettings({ drinkKcalPer100: event.target.value }),
        })}
        error={errors.drinkKcalPer100?.message}
      />
      <NumberField
        id="nutrition-drink-carbs"
        label="Glucides pour 100 g (g)"
        min={0}
        max={DRINK_CARBS_MAX}
        step={0.1}
        registration={register("drinkCarbsPer100", {
          onChange: (event) =>
            patchSettings({ drinkCarbsPer100: event.target.value }),
        })}
        error={errors.drinkCarbsPer100?.message}
      />
      <NumberField
        id="nutrition-drink-salt"
        label="Sel pour 100 g (g)"
        min={DRINK_SALT_MIN}
        max={DRINK_SALT_MAX}
        step={0.1}
        registration={register("drinkSaltPer100", {
          onChange: (event) =>
            patchSettings({ drinkSaltPer100: event.target.value }),
        })}
        error={errors.drinkSaltPer100?.message}
      />
      <div className="sm:col-span-2">
        <label htmlFor="nutrition-drink-dilution" className={FIELD_LABEL}>
          Concentration de la boisson
        </label>
        <input
          id="nutrition-drink-dilution"
          type="range"
          min={0}
          max={3}
          step={1}
          value={drinkDilutionIndex(dilution)}
          aria-valuetext={ariaValueText}
          onChange={(event) =>
            patchSettings({
              drinkDilution: drinkDilutionFromIndex(Number(event.target.value)),
            })
          }
          className="h-11 w-full cursor-pointer accent-accent outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
        />
        <div
          aria-hidden="true"
          className="mt-1 flex justify-between text-xs text-muted"
        >
          {DRINK_DILUTION_LEVELS.map((level) => (
            <span key={level.value}>{level.label}</span>
          ))}
        </div>
        <p data-testid="drink-dilution-result" className="mt-1 text-sm text-muted">
          {applied === null
            ? "Concentration appliquée : —"
            : `Concentration appliquée : ${String(applied).replace(".", ",")} g/L`}
        </p>
      </div>
    </div>
  );
}
