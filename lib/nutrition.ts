import { parseDecimal } from "@/lib/energy";
import type { Product } from "@/lib/products";

export const CARB_CAP_DEFAULT_G_PER_HOUR = 60;
export const CARB_CAP_MIN = 20;
export const CARB_CAP_MAX = 120;

export const SODIUM_CAP_DEFAULT_MG_PER_HOUR = 600;
export const SODIUM_CAP_MIN = 100;
export const SODIUM_CAP_MAX = 1500;

/** Repères usuels affichés sous les champs de plafond. */
export const CARB_CAP_RECOMMENDED = { min: 30, max: 90 };
export const SODIUM_CAP_RECOMMENDED = { min: 300, max: 1000 };

export const MINUTES_MIN = 1;
export const MINUTES_MAX = 1440;

export const PRODUCT_TYPES = [
  "Barre",
  "Gel",
  "Compote",
  "Pate",
  "Autre",
] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const TEXT_MAX_LENGTH = 50;

export const PRODUCT_KCAL_MIN = 0;
export const PRODUCT_KCAL_MAX = 1000;
export const PRODUCT_SALT_MIN = 0;
export const PRODUCT_SALT_MAX = 5;
export const PRODUCT_WEIGHT_MIN = 1;
export const PRODUCT_WEIGHT_MAX = 500;

export const DRINK_CONCENTRATION_MIN = 1;
export const DRINK_CONCENTRATION_MAX = 150;
export const DRINK_KCAL_MIN = 0;
export const DRINK_KCAL_MAX = 500;
export const DRINK_CARBS_MAX = 100;
export const DRINK_SALT_MIN = 0;
export const DRINK_SALT_MAX = 100;

/** Niveaux de dilution de la boisson, de la plus diluée à la plus concentrée. */
export const DRINK_DILUTION_VALUES = ["0.25", "0.5", "0.75", "1"] as const;
export type DrinkDilution = (typeof DRINK_DILUTION_VALUES)[number];

export const DRINK_DILUTION_LEVELS: readonly {
  value: DrinkDilution;
  label: string;
  coefficient: number;
}[] = [
  { value: "0.25", label: "1/4", coefficient: 0.25 },
  { value: "0.5", label: "1/2", coefficient: 0.5 },
  { value: "0.75", label: "3/4", coefficient: 0.75 },
  { value: "1", label: "Pleine", coefficient: 1 },
];

/** Dosage préconisé par le fabricant : comportement actuel inchangé. */
export const DRINK_DILUTION_DEFAULT: DrinkDilution = "1";

/** Reconnaît une valeur de dilution enregistrée. */
export function isDrinkDilution(value: unknown): value is DrinkDilution {
  return (DRINK_DILUTION_VALUES as readonly unknown[]).includes(value);
}

/** Position du niveau de dilution dans le curseur ; défaut au dosage plein. */
export function drinkDilutionIndex(dilution: DrinkDilution): number {
  const index = DRINK_DILUTION_LEVELS.findIndex(
    (level) => level.value === dilution,
  );
  return index === -1 ? DRINK_DILUTION_LEVELS.length - 1 : index;
}

/** Niveau de dilution correspondant à la position d'un curseur. */
export function drinkDilutionFromIndex(index: number): DrinkDilution {
  const level =
    DRINK_DILUTION_LEVELS[index] ??
    DRINK_DILUTION_LEVELS[DRINK_DILUTION_LEVELS.length - 1];
  return level.value;
}

/** Libellé du niveau de dilution : « 1/4 », « 1/2 », « 3/4 » ou « Pleine ». */
export function drinkDilutionLabel(dilution: DrinkDilution): string {
  return DRINK_DILUTION_LEVELS[drinkDilutionIndex(dilution)].label;
}

/** Concentration réellement appliquée : préconisée × coefficient, sans arrondi. */
export function effectiveConcentration(
  concentration: number,
  dilution: DrinkDilution,
): number {
  const level =
    DRINK_DILUTION_LEVELS[drinkDilutionIndex(dilution)];
  return concentration * level.coefficient;
}

/** 1 g de sel apporte 400 mg de sodium. */
export const SODIUM_MG_PER_GRAM_SALT = 400;

/** Débits d'apport hydrique proposés par le curseur, du plus faible au plus élevé (ml/h). */
export const DRINK_RATE_VALUES = ["400", "500", "600", "700", "800"] as const;
export type DrinkRate = (typeof DRINK_RATE_VALUES)[number];

/** Débit par défaut : comportement actuel inchangé (600 ml/h). */
export const DRINK_RATE_DEFAULT: DrinkRate = "600";

/** Reconnaît un débit enregistré. */
export function isDrinkRate(value: unknown): value is DrinkRate {
  return (DRINK_RATE_VALUES as readonly unknown[]).includes(value);
}

/** Volume d'une prise : un quart du débit horaire, l'intervalle restant à 15 min. */
export function drinkServingMl(rate: DrinkRate): number {
  return Number(rate) / 4;
}

/** Une prise de boisson toutes les 15 min ; le volume vient du débit choisi. */
export const DRINK_INTERVAL_MINUTES = 15;

/** Plafond hydrique : constante de l'application, jamais saisie ni stockée. */
export const HYDRATION_CAP_ML_PER_HOUR = 800;
export const HYDRATION_CAP_RECOMMENDED = { min: 400, max: 800 };

/** Échelle de la timeline verticale : 20 px par tranche de 10 min. */
export const TIMELINE_PX_PER_10_MIN = 20;

export const WARNING_DRINK_CONCENTRATION =
  "Réduis la concentration de la boisson.";
export const WARNING_NO_UNIT_FITS = "Une unité dépasserait le plafond.";

export type NutritionFormValues = {
  carbCap: string;
  sodiumCap: string;
  minutes: string;
  productBrand: string;
  productName: string;
  productType: ProductType | "";
  productKcal: string;
  productCarbs: string;
  productSalt: string;
  productWeight: string;
  drinkEnabled: boolean;
  drinkBrand: string;
  drinkName: string;
  drinkConcentration: string;
  drinkKcalPer100: string;
  drinkCarbsPer100: string;
  drinkSaltPer100: string;
  drinkRate: DrinkRate;
};

export type NutritionField = Exclude<keyof NutritionFormValues, "drinkEnabled">;

export type NutritionFieldErrors = Partial<Record<NutritionField, string>>;

export const DEFAULT_NUTRITION_VALUES: NutritionFormValues = {
  carbCap: String(CARB_CAP_DEFAULT_G_PER_HOUR),
  sodiumCap: String(SODIUM_CAP_DEFAULT_MG_PER_HOUR),
  minutes: "",
  productBrand: "",
  productName: "",
  productType: "",
  productKcal: "",
  productCarbs: "",
  productSalt: "",
  productWeight: "",
  drinkEnabled: false,
  drinkBrand: "",
  drinkName: "",
  drinkConcentration: "",
  drinkKcalPer100: "",
  drinkCarbsPer100: "",
  drinkSaltPer100: "",
  drinkRate: DRINK_RATE_DEFAULT,
};

export type DrinkIntake = {
  servings: number;
  volumeMl: number;
  powderG: number;
  carbsG: number;
  kcal: number;
  sodiumMg: number;
};

export type NutritionPlan = {
  units: number;
  limitingFactor: "carbs" | "sodium";
  limits: { unitsByCarbs: number; unitsBySodium: number };
  budgets: { carbsG: number; sodiumMg: number };
  drink: DrinkIntake | null;
  totals: { carbsG: number; sodiumMg: number; kcal: number };
  rates: { carbsGPerHour: number; sodiumMgPerHour: number };
  intervalMinutes: number | null;
  warnings: string[];
};

function rangeMessage(
  label: string,
  min: number,
  max: number,
  unit: string,
): string {
  return `${label} : la valeur doit être entre ${min} et ${max} ${unit}.`;
}

function textError(raw: string, label: string): string | null {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return `${label} est obligatoire.`;
  }
  if (trimmed.length > TEXT_MAX_LENGTH) {
    return `${label} ne doit pas dépasser ${TEXT_MAX_LENGTH} caractères.`;
  }
  return null;
}

function isProductType(value: string): value is ProductType {
  return (PRODUCT_TYPES as readonly string[]).includes(value);
}

/** Valide chaque champ ; les champs de la boisson sont ignorés si la case est décochée. */
export function validateNutritionInputs(
  values: NutritionFormValues,
): NutritionFieldErrors {
  const errors: NutritionFieldErrors = {};

  const carbCap = parseDecimal(values.carbCap);
  if (carbCap === null) {
    errors.carbCap = "Les glucides max sont obligatoires.";
  } else if (carbCap < CARB_CAP_MIN || carbCap > CARB_CAP_MAX) {
    errors.carbCap = rangeMessage(
      "Les glucides max",
      CARB_CAP_MIN,
      CARB_CAP_MAX,
      "g/h",
    );
  }

  const sodiumCap = parseDecimal(values.sodiumCap);
  if (sodiumCap === null) {
    errors.sodiumCap = "Le sodium max est obligatoire.";
  } else if (sodiumCap < SODIUM_CAP_MIN || sodiumCap > SODIUM_CAP_MAX) {
    errors.sodiumCap = rangeMessage(
      "Le sodium max",
      SODIUM_CAP_MIN,
      SODIUM_CAP_MAX,
      "mg/h",
    );
  }

  const minutes = parseDecimal(values.minutes);
  if (minutes === null) {
    errors.minutes = "La durée de l'effort est obligatoire.";
  } else if (minutes < MINUTES_MIN || minutes > MINUTES_MAX) {
    errors.minutes = rangeMessage(
      "La durée de l'effort",
      MINUTES_MIN,
      MINUTES_MAX,
      "minutes",
    );
  }

  const productBrandError = textError(values.productBrand, "La marque");
  if (productBrandError) {
    errors.productBrand = productBrandError;
  }

  const productNameError = textError(values.productName, "Le nom du produit");
  if (productNameError) {
    errors.productName = productNameError;
  }

  if (!isProductType(values.productType)) {
    errors.productType = "Choisis un type de produit.";
  }

  const productKcal = parseDecimal(values.productKcal);
  if (productKcal === null) {
    errors.productKcal = "L'énergie de l'unité est obligatoire.";
  } else if (productKcal < PRODUCT_KCAL_MIN || productKcal > PRODUCT_KCAL_MAX) {
    errors.productKcal = rangeMessage(
      "L'énergie de l'unité",
      PRODUCT_KCAL_MIN,
      PRODUCT_KCAL_MAX,
      "kcal",
    );
  }

  const productWeight = parseDecimal(values.productWeight);
  if (productWeight === null) {
    errors.productWeight = "Le poids de l'unité est obligatoire.";
  } else if (
    productWeight < PRODUCT_WEIGHT_MIN ||
    productWeight > PRODUCT_WEIGHT_MAX
  ) {
    errors.productWeight = rangeMessage(
      "Le poids de l'unité",
      PRODUCT_WEIGHT_MIN,
      PRODUCT_WEIGHT_MAX,
      "g",
    );
  }

  const productCarbs = parseDecimal(values.productCarbs);
  if (productCarbs === null) {
    errors.productCarbs = "Les glucides de l'unité sont obligatoires.";
  } else if (
    productCarbs <= 0 ||
    (productWeight !== null && productCarbs > productWeight)
  ) {
    errors.productCarbs =
      "Les glucides de l'unité doivent être supérieurs à 0 et ne pas dépasser le poids de l'unité.";
  }

  const productSalt = parseDecimal(values.productSalt);
  if (productSalt === null) {
    errors.productSalt = "Le sel de l'unité est obligatoire.";
  } else if (productSalt < PRODUCT_SALT_MIN || productSalt > PRODUCT_SALT_MAX) {
    errors.productSalt = rangeMessage(
      "Le sel de l'unité",
      PRODUCT_SALT_MIN,
      PRODUCT_SALT_MAX,
      "g",
    );
  }

  if (values.drinkEnabled) {
    const drinkBrandError = textError(
      values.drinkBrand,
      "La marque de la boisson",
    );
    if (drinkBrandError) {
      errors.drinkBrand = drinkBrandError;
    }

    const drinkNameError = textError(values.drinkName, "Le nom de la boisson");
    if (drinkNameError) {
      errors.drinkName = drinkNameError;
    }

    const concentration = parseDecimal(values.drinkConcentration);
    if (concentration === null) {
      errors.drinkConcentration = "La concentration est obligatoire.";
    } else if (
      concentration < DRINK_CONCENTRATION_MIN ||
      concentration > DRINK_CONCENTRATION_MAX
    ) {
      errors.drinkConcentration = rangeMessage(
        "La concentration",
        DRINK_CONCENTRATION_MIN,
        DRINK_CONCENTRATION_MAX,
        "g/L",
      );
    }

    const drinkKcal = parseDecimal(values.drinkKcalPer100);
    if (drinkKcal === null) {
      errors.drinkKcalPer100 =
        "L'énergie pour 100 g de poudre est obligatoire.";
    } else if (drinkKcal < DRINK_KCAL_MIN || drinkKcal > DRINK_KCAL_MAX) {
      errors.drinkKcalPer100 = rangeMessage(
        "L'énergie pour 100 g de poudre",
        DRINK_KCAL_MIN,
        DRINK_KCAL_MAX,
        "kcal",
      );
    }

    const drinkCarbs = parseDecimal(values.drinkCarbsPer100);
    if (drinkCarbs === null) {
      errors.drinkCarbsPer100 =
        "Les glucides pour 100 g de poudre sont obligatoires.";
    } else if (drinkCarbs <= 0 || drinkCarbs > DRINK_CARBS_MAX) {
      errors.drinkCarbsPer100 =
        "Les glucides pour 100 g de poudre doivent être supérieurs à 0 et au plus 100 g.";
    }

    const drinkSalt = parseDecimal(values.drinkSaltPer100);
    if (drinkSalt === null) {
      errors.drinkSaltPer100 = "Le sel pour 100 g de poudre est obligatoire.";
    } else if (drinkSalt < DRINK_SALT_MIN || drinkSalt > DRINK_SALT_MAX) {
      errors.drinkSaltPer100 = rangeMessage(
        "Le sel pour 100 g de poudre",
        DRINK_SALT_MIN,
        DRINK_SALT_MAX,
        "g",
      );
    }
  }

  return errors;
}

/** Plan de nutrition complet, ou null si le formulaire contient une erreur. */
export function computeNutritionPlan(
  values: NutritionFormValues,
): NutritionPlan | null {
  if (Object.keys(validateNutritionInputs(values)).length > 0) {
    return null;
  }

  const carbCap = parseDecimal(values.carbCap);
  const sodiumCap = parseDecimal(values.sodiumCap);
  const minutes = parseDecimal(values.minutes);
  const productKcal = parseDecimal(values.productKcal);
  const productCarbs = parseDecimal(values.productCarbs);
  const productSalt = parseDecimal(values.productSalt);

  if (
    carbCap === null ||
    sodiumCap === null ||
    minutes === null ||
    productKcal === null ||
    productCarbs === null ||
    productSalt === null
  ) {
    return null;
  }

  const hours = minutes / 60;

  let drink: DrinkIntake | null = null;
  if (values.drinkEnabled) {
    const concentration = parseDecimal(values.drinkConcentration) ?? 0;
    const drinkKcalPer100 = parseDecimal(values.drinkKcalPer100) ?? 0;
    const drinkCarbsPer100 = parseDecimal(values.drinkCarbsPer100) ?? 0;
    const drinkSaltPer100 = parseDecimal(values.drinkSaltPer100) ?? 0;

    const servings = Math.floor(minutes / DRINK_INTERVAL_MINUTES);
    const volumeMl = servings * drinkServingMl(values.drinkRate);
    const powderG = (volumeMl * concentration) / 1000;

    drink = {
      servings,
      volumeMl,
      powderG,
      carbsG: (powderG * drinkCarbsPer100) / 100,
      kcal: (powderG * drinkKcalPer100) / 100,
      sodiumMg: (powderG * drinkSaltPer100 * SODIUM_MG_PER_GRAM_SALT) / 100,
    };
  }

  const drinkCarbs = drink?.carbsG ?? 0;
  const drinkSodium = drink?.sodiumMg ?? 0;
  const drinkKcal = drink?.kcal ?? 0;

  const carbsBudget = Math.max(0, carbCap * hours - drinkCarbs);
  const sodiumBudget = Math.max(0, sodiumCap * hours - drinkSodium);

  const unitSodium = productSalt * SODIUM_MG_PER_GRAM_SALT;
  const unitsByCarbs = Math.floor(carbsBudget / productCarbs);
  const unitsBySodium =
    unitSodium > 0
      ? Math.floor(sodiumBudget / unitSodium)
      : Number.POSITIVE_INFINITY;

  const units = Math.min(unitsByCarbs, unitsBySodium);
  const limitingFactor: "carbs" | "sodium" =
    unitsByCarbs <= unitsBySodium ? "carbs" : "sodium";

  const warnings: string[] = [];
  if (
    drink &&
    (drink.carbsG / hours > carbCap || drink.sodiumMg / hours > sodiumCap)
  ) {
    warnings.push(WARNING_DRINK_CONCENTRATION);
  }
  if (units === 0 && carbsBudget > 0) {
    warnings.push(WARNING_NO_UNIT_FITS);
  }

  return {
    units,
    limitingFactor,
    limits: { unitsByCarbs, unitsBySodium },
    budgets: { carbsG: carbsBudget, sodiumMg: sodiumBudget },
    drink,
    totals: {
      carbsG: drinkCarbs + units * productCarbs,
      sodiumMg: drinkSodium + units * unitSodium,
      kcal: drinkKcal + units * productKcal,
    },
    rates: {
      carbsGPerHour: (drinkCarbs + units * productCarbs) / hours,
      sodiumMgPerHour: (drinkSodium + units * unitSodium) / hours,
    },
    intervalMinutes: units > 0 ? minutes / units : null,
    warnings,
  };
}

/** Une prise de la timeline : boisson (gorgée) ou solide (unité du produit). */
export type TimelineEvent = {
  minute: number;
  kind: "drink" | "solid";
  carbsG: number;
  sodiumMg: number;
  /** Produit concerné par une prise solide ; absent pour une gorgée. */
  productId?: string;
};

/** Point de la courbe cumulée, en glucides et en sodium. */
export type TimelinePoint = {
  minute: number;
  carbsG: number;
  sodiumMg: number;
};

/** Extrémité d'une droite de plafond. */
export type TimelineCapPoint = {
  minute: number;
  value: number;
};

/** Droite de plafond : du départ (0) à la fin de l'effort. */
export type TimelineCapLine = {
  from: TimelineCapPoint;
  to: TimelineCapPoint;
};

export type NutritionTimeline = {
  minutes: number;
  events: TimelineEvent[];
  series: TimelinePoint[];
  capLines: { carbsG: TimelineCapLine; sodiumMg: TimelineCapLine };
};

/** Part du plafond consommée : ratio = valeur / plafond. */
export function computeCapUsage(
  value: number,
  cap: number,
): { ratio: number; exceeded: boolean } {
  return { ratio: value / cap, exceeded: value > cap };
}

/** Données du graphe : prises échelonnées, cumuls et droites de plafond. */
export function buildNutritionTimeline(
  values: NutritionFormValues,
  plan: NutritionPlan,
): NutritionTimeline {
  const minutes = parseDecimal(values.minutes) ?? 0;
  const carbCap = parseDecimal(values.carbCap) ?? 0;
  const sodiumCap = parseDecimal(values.sodiumCap) ?? 0;
  const productCarbs = parseDecimal(values.productCarbs) ?? 0;
  const productSalt = parseDecimal(values.productSalt) ?? 0;

  const events: TimelineEvent[] = [];

  // Boisson : une prise toutes les 15 min, k = 1…servings.
  if (plan.drink && plan.drink.servings > 0) {
    const carbsPerServing = plan.drink.carbsG / plan.drink.servings;
    const sodiumPerServing = plan.drink.sodiumMg / plan.drink.servings;
    for (let index = 1; index <= plan.drink.servings; index += 1) {
      events.push({
        minute: DRINK_INTERVAL_MINUTES * index,
        kind: "drink",
        carbsG: carbsPerServing,
        sodiumMg: sodiumPerServing,
      });
    }
  }

  // Solide : prises réparties au milieu de chaque intervalle (minutes × (i + 0,5) / units).
  for (let index = 0; index < plan.units; index += 1) {
    events.push({
      minute: (minutes * (index + 0.5)) / plan.units,
      kind: "solid",
      carbsG: productCarbs,
      sodiumMg: productSalt * SODIUM_MG_PER_GRAM_SALT,
    });
  }

  events.sort((first, second) => first.minute - second.minute);

  const series: TimelinePoint[] = [{ minute: 0, carbsG: 0, sodiumMg: 0 }];
  let carbsG = 0;
  let sodiumMg = 0;
  for (const event of events) {
    carbsG += event.carbsG;
    sodiumMg += event.sodiumMg;
    series.push({ minute: event.minute, carbsG, sodiumMg });
  }
  if (series[series.length - 1].minute < minutes) {
    series.push({ minute: minutes, carbsG, sodiumMg });
  }

  const hours = minutes / 60;

  return {
    minutes,
    events,
    series,
    capLines: {
      carbsG: {
        from: { minute: 0, value: 0 },
        to: { minute: minutes, value: carbCap * hours },
      },
      sodiumMg: {
        from: { minute: 0, value: 0 },
        to: { minute: minutes, value: sodiumCap * hours },
      },
    },
  };
}

/** Débit de boisson en ml/h ; 0 sans boisson ou sans durée. */
export function computeHydrationRate(
  plan: { drink: DrinkIntake | null },
  minutes: number,
): number {
  if (!plan.drink || minutes <= 0) {
    return 0;
  }
  return plan.drink.volumeMl / (minutes / 60);
}

/** Position verticale d'une minute sur l'axe de la timeline, en pixels. */
export function timelineOffsetPx(minute: number): number {
  return (minute / 10) * TIMELINE_PX_PER_10_MIN;
}

/** Boisson du calcul multi-produits, en valeurs numériques. */
export type DrinkInput = {
  concentration: number;
  kcalPer100: number;
  carbsPer100: number;
  saltPer100: number;
  /** Débit d'apport hydrique choisi, qui fixe le volume de chaque prise. */
  rate: DrinkRate;
};

/** Entrée du calcul multi-produits : plafonds, durée, produit(s) retenu(s) et parts. */
export type MultiProductInput = {
  carbCap: number;
  sodiumCap: number;
  minutes: number;
  products: Product[];
  /** Part de chaque produit, dans l'ordre A, B, C (somme = 100). */
  shares: number[];
  drink: DrinkInput | null;
};

export type MultiProductItem = {
  productId: string;
  units: number;
  limitingFactor: "carbs" | "sodium";
};

export type MultiProductPlan = {
  items: MultiProductItem[];
  /** Facteur du produit qui donne le moins d'unités par rapport à sa part. */
  limitingFactor: "carbs" | "sodium";
  drink: DrinkIntake | null;
  totals: { carbsG: number; sodiumMg: number; kcal: number };
  rates: { carbsGPerHour: number; sodiumMgPerHour: number };
  warnings: string[];
};

/** Boisson calculée à partir de la durée : une prise toutes les 15 min. */
function buildDrinkIntake(
  minutes: number,
  input: DrinkInput | null,
): DrinkIntake | null {
  if (!input) {
    return null;
  }

  const servings = Math.floor(minutes / DRINK_INTERVAL_MINUTES);
  const volumeMl = servings * drinkServingMl(input.rate);
  const powderG = (volumeMl * input.concentration) / 1000;

  return {
    servings,
    volumeMl,
    powderG,
    carbsG: (powderG * input.carbsPer100) / 100,
    kcal: (powderG * input.kcalPer100) / 100,
    sodiumMg: (powderG * input.saltPer100 * SODIUM_MG_PER_GRAM_SALT) / 100,
  };
}

/** Plan de nutrition de plusieurs produits : budgets répartis selon les parts. */
export function computeMultiProductPlan(
  input: MultiProductInput,
): MultiProductPlan {
  const hours = input.minutes / 60;
  const drink = buildDrinkIntake(input.minutes, input.drink);

  const drinkCarbs = drink?.carbsG ?? 0;
  const drinkSodium = drink?.sodiumMg ?? 0;
  const drinkKcal = drink?.kcal ?? 0;

  const carbsBudget = Math.max(0, input.carbCap * hours - drinkCarbs);
  const sodiumBudget = Math.max(0, input.sodiumCap * hours - drinkSodium);

  const items: MultiProductItem[] = input.products.map((product, index) => {
    const share = input.shares[index] ?? 0;
    const productCarbsBudget = (carbsBudget * share) / 100;
    const productSodiumBudget = (sodiumBudget * share) / 100;

    const unitSodium = product.salt * SODIUM_MG_PER_GRAM_SALT;
    const unitsByCarbs =
      product.carbs > 0 ? Math.floor(productCarbsBudget / product.carbs) : 0;
    const unitsBySodium =
      unitSodium > 0
        ? Math.floor(productSodiumBudget / unitSodium)
        : Number.POSITIVE_INFINITY;

    return {
      productId: product.id,
      units: Math.min(unitsByCarbs, unitsBySodium),
      limitingFactor: unitsByCarbs <= unitsBySodium ? "carbs" : "sodium",
    };
  });

  let carbsG = drinkCarbs;
  let sodiumMg = drinkSodium;
  let kcal = drinkKcal;
  for (const item of items) {
    const product = input.products.find(
      (candidate) => candidate.id === item.productId,
    );
    if (!product) {
      continue;
    }
    carbsG += item.units * product.carbs;
    sodiumMg += item.units * product.salt * SODIUM_MG_PER_GRAM_SALT;
    kcal += item.units * product.kcal;
  }

  let limitingFactor: "carbs" | "sodium" = "carbs";
  if (items.length > 0) {
    const rest = items.reduce(
      (least, item) => (item.units < least.units ? item : least),
      items[0],
    );
    limitingFactor = rest.limitingFactor;
  }

  const totalUnits = items.reduce((sum, item) => sum + item.units, 0);
  const warnings: string[] = [];
  if (
    drink &&
    (drink.carbsG / hours > input.carbCap ||
      drink.sodiumMg / hours > input.sodiumCap)
  ) {
    warnings.push(WARNING_DRINK_CONCENTRATION);
  }
  if (items.length > 0 && totalUnits === 0) {
    warnings.push(WARNING_NO_UNIT_FITS);
  }

  return {
    items,
    limitingFactor,
    drink,
    totals: { carbsG, sodiumMg, kcal },
    rates: {
      carbsGPerHour: hours > 0 ? carbsG / hours : 0,
      sodiumMgPerHour: hours > 0 ? sodiumMg / hours : 0,
    },
    warnings,
  };
}

/** Entrée de la timeline multi-produits. */
export type MultiTimelineInput = {
  minutes: number;
  carbCap: number;
  sodiumCap: number;
  /** Produits sélectionnés, dans l'ordre des labels. */
  products: Product[];
  items: MultiProductItem[];
  order: "sequence" | "alternate";
  drink: DrinkIntake | null;
};

/** Ordre de consommation des unités : séquence A puis B… ou alternance A, B, A, B… */
function consumptionOrder(
  items: MultiProductItem[],
  order: MultiTimelineInput["order"],
): string[] {
  if (order === "sequence") {
    return items.flatMap((item) =>
      Array.from({ length: item.units }, () => item.productId),
    );
  }

  const remaining = items.map((item) => item.units);
  const sequence: string[] = [];
  let placed = true;
  while (placed) {
    placed = false;
    for (let index = 0; index < items.length; index += 1) {
      if (remaining[index] > 0) {
        sequence.push(items[index].productId);
        remaining[index] -= 1;
        placed = true;
      }
    }
  }
  return sequence;
}

/** Timeline multi-produits : une prise solide par unité, dans l'ordre choisi. */
export function buildMultiProductTimeline(
  input: MultiTimelineInput,
): NutritionTimeline {
  const events: TimelineEvent[] = [];

  if (input.drink && input.drink.servings > 0) {
    const carbsPerServing = input.drink.carbsG / input.drink.servings;
    const sodiumPerServing = input.drink.sodiumMg / input.drink.servings;
    for (let index = 1; index <= input.drink.servings; index += 1) {
      events.push({
        minute: DRINK_INTERVAL_MINUTES * index,
        kind: "drink",
        carbsG: carbsPerServing,
        sodiumMg: sodiumPerServing,
      });
    }
  }

  const sequence = consumptionOrder(input.items, input.order);
  sequence.forEach((productId, index) => {
    const product = input.products.find(
      (candidate) => candidate.id === productId,
    );
    if (!product) {
      return;
    }
    events.push({
      minute: (input.minutes * (index + 0.5)) / sequence.length,
      kind: "solid",
      carbsG: product.carbs,
      sodiumMg: product.salt * SODIUM_MG_PER_GRAM_SALT,
      productId: product.id,
    });
  });

  events.sort((first, second) => first.minute - second.minute);

  const series: TimelinePoint[] = [{ minute: 0, carbsG: 0, sodiumMg: 0 }];
  let carbsG = 0;
  let sodiumMg = 0;
  for (const event of events) {
    carbsG += event.carbsG;
    sodiumMg += event.sodiumMg;
    series.push({ minute: event.minute, carbsG, sodiumMg });
  }
  if (series[series.length - 1].minute < input.minutes) {
    series.push({ minute: input.minutes, carbsG, sodiumMg });
  }

  const hours = input.minutes / 60;

  return {
    minutes: input.minutes,
    events,
    series,
    capLines: {
      carbsG: {
        from: { minute: 0, value: 0 },
        to: { minute: input.minutes, value: input.carbCap * hours },
      },
      sodiumMg: {
        from: { minute: 0, value: 0 },
        to: { minute: input.minutes, value: input.sodiumCap * hours },
      },
    },
  };
}
