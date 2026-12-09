import { useFormContext } from "react-hook-form";

import { NumberField } from "@/components/forms/fields";
import { FIELD_LABEL } from "@/components/forms/styles";
import {
  CARB_CAP_MAX,
  CARB_CAP_MIN,
  CARB_CAP_RECOMMENDED,
  DRINK_INTERVAL_MINUTES,
  DRINK_RATE_VALUES,
  drinkServingMl,
  SODIUM_CAP_MAX,
  SODIUM_CAP_MIN,
  SODIUM_CAP_RECOMMENDED,
  type DrinkRate,
} from "@/lib/nutrition";
import type { NutritionSettings } from "@/lib/nutritionStorage";
import type { CapsValues } from "@/lib/schemas/nutrition";

type CapsFieldsProps = {
  /** Enregistre chaque frappe, comme avant React Hook Form. */
  patchSettings: (part: Partial<NutritionSettings>) => void;
  /** Débit d'apport hydrique choisi avec le curseur. */
  drinkRate: DrinkRate;
};

/** Plafonds de glucides et de sodium, curseur hydrique et repères usuels. */
export function CapsFields({ patchSettings, drinkRate }: CapsFieldsProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<CapsValues>();

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <NumberField
          id="nutrition-carb-cap"
          label="Glucides max (g/h)"
          min={CARB_CAP_MIN}
          max={CARB_CAP_MAX}
          step={1}
          registration={register("carbCap", {
            onChange: (event) => patchSettings({ carbCap: event.target.value }),
          })}
          error={errors.carbCap?.message}
        />
        <p className="mt-1 text-xs text-muted">
          Repère usuel : {CARB_CAP_RECOMMENDED.min} à {CARB_CAP_RECOMMENDED.max}{" "}
          g/h
        </p>
      </div>
      <div>
        <NumberField
          id="nutrition-sodium-cap"
          label="Sodium max (mg/h)"
          min={SODIUM_CAP_MIN}
          max={SODIUM_CAP_MAX}
          step={10}
          registration={register("sodiumCap", {
            onChange: (event) =>
              patchSettings({ sodiumCap: event.target.value }),
          })}
          error={errors.sodiumCap?.message}
        />
        <p className="mt-1 text-xs text-muted">
          Repère usuel : {SODIUM_CAP_RECOMMENDED.min} à{" "}
          {SODIUM_CAP_RECOMMENDED.max} mg/h
        </p>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="nutrition-drink-rate" className={FIELD_LABEL}>
          Apport hydrique (ml/h)
        </label>
        <input
          id="nutrition-drink-rate"
          type="range"
          min={0}
          max={DRINK_RATE_VALUES.length - 1}
          step={1}
          value={DRINK_RATE_VALUES.indexOf(drinkRate)}
          aria-valuetext={`${drinkRate} ml/h`}
          onChange={(event) =>
            patchSettings({
              drinkRate: DRINK_RATE_VALUES[Number(event.target.value)],
            })
          }
          className="h-11 w-full cursor-pointer accent-accent outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
        />
        <div
          aria-hidden="true"
          className="mt-1 flex justify-between text-xs text-muted"
        >
          {DRINK_RATE_VALUES.map((value) => (
            <span key={value}>{value}</span>
          ))}
        </div>
        <p data-testid="drink-rate-result" className="mt-1 text-sm text-muted">
          {`Prise : ${drinkServingMl(drinkRate)} ml toutes les ${DRINK_INTERVAL_MINUTES} min`}
        </p>
      </div>
    </div>
  );
}
