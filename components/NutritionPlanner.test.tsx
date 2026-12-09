import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import NutritionPlanner from "@/components/NutritionPlanner";
import useNutritionForms from "@/components/forms/useNutritionForms";
import { useActivity } from "@/components/providers/ActivityProvider";
import type { EffortFormValues } from "@/lib/effort";
import type { Product } from "@/lib/products";
import {
  NUTRITION_STORAGE_KEY,
  NUTRITION_STORAGE_KEY_V1,
  type NutritionSettings,
} from "@/lib/nutritionStorage";
import { renderWithProviders } from "@/test/renderWithProviders";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

/** Monte Produits + Boisson comme `HomeContent`, avec la validation des trois formulaires. */
function PlannerHarness() {
  const forms = useNutritionForms();
  const { minutes } = useActivity();
  const router = useRouter();

  async function handleShowResults() {
    const ok = await forms.submitAll();
    if (ok && minutes !== null) {
      router.push("/nutrition");
    }
  }

  return (
    <NutritionPlanner
      forms={forms}
      onShowResults={() => void handleShowResults()}
    />
  );
}

type User = ReturnType<typeof userEvent.setup>;

/** Effort de référence : 10 km à 12 km/h, soit 50 min. */
const EFFORT_50: EffortFormValues = {
  distanceKm: "10",
  speed: "12",
  speedUnit: "kmh",
};

/** Même allure sur 24 km : 120 min. */
const EFFORT_120: EffortFormValues = {
  distanceKm: "24",
  speed: "12",
  speedUnit: "kmh",
};

const BARRE: Product = {
  id: "barre",
  brand: "Overstims",
  name: "Barre endurance",
  type: "Barre",
  kcal: 200,
  carbs: 25,
  salt: 0.25,
  weight: 60,
};

const GEL: Product = {
  id: "gel",
  brand: "Overstims",
  name: "Gel café",
  type: "Gel",
  kcal: 100,
  carbs: 22,
  salt: 0.1,
  weight: 35,
};

const PATE: Product = {
  id: "pate",
  brand: "Baovola",
  name: "Pâte pomme",
  type: "Pate",
  kcal: 90,
  carbs: 18,
  salt: 0,
  weight: 25,
};

const COMPOTE: Product = {
  id: "compote",
  brand: "Materne",
  name: "Compote poire",
  type: "Pate",
  kcal: 80,
  carbs: 16,
  salt: 0,
  weight: 90,
};

const SETTINGS: NutritionSettings = {
  carbCap: "60",
  sodiumCap: "600",
  products: [BARRE, GEL, PATE],
  selectedIds: ["barre", "gel"],
  strategyKey: "mixte50",
  drinkEnabled: false,
  drinkBrand: "",
  drinkName: "",
  drinkConcentration: "",
  drinkKcalPer100: "",
  drinkCarbsPer100: "",
  drinkSaltPer100: "",
  drinkDilution: "1",
  drinkRate: "600",
};

/** Rend le formulaire avec la durée du bloc Activité, ou sans durée du tout. */
function renderPlanner(effort?: EffortFormValues) {
  return renderWithProviders(<PlannerHarness />, {
    activity: effort ? { effort } : undefined,
  });
}

type Draft = {
  name: string;
  type: string;
  brand?: string;
  kcal?: string;
  carbs?: string;
  salt?: string;
  weight?: string;
};

/** Remplit le formulaire produit ouvert. */
async function fillProduct(u: User, draft: Draft) {
  await u.type(screen.getByLabelText("Marque"), draft.brand ?? "Overstims");
  await u.type(screen.getByLabelText("Nom du produit"), draft.name);
  await u.selectOptions(screen.getByLabelText("Type"), draft.type);
  await u.type(screen.getByLabelText("Énergie (kcal)"), draft.kcal ?? "200");
  await u.type(screen.getByLabelText("Glucides (g)"), draft.carbs ?? "25");
  await u.type(screen.getByLabelText("Sel (g)"), draft.salt ?? "0.25");
  await u.type(screen.getByLabelText("Poids (g)"), draft.weight ?? "60");
}

/** Ouvre le formulaire si besoin, le remplit et valide. */
async function addProduct(u: User, draft: Draft) {
  if (!screen.queryByLabelText("Nom du produit")) {
    await u.click(screen.getByRole("button", { name: "Ajouter un produit" }));
  }
  await fillProduct(u, draft);
  await u.click(screen.getByRole("button", { name: "Valider le produit" }));
}

/** Ligne de liste d'un produit. */
function row(name: string): HTMLElement {
  const node = screen.getByText(name).closest("li");
  if (!node) {
    throw new Error(`ligne introuvable pour ${name}`);
  }
  return node as HTMLElement;
}

async function fillDrink(u: User) {
  await u.click(screen.getByLabelText("Ajouter une boisson énergétique"));
  await u.type(screen.getByLabelText("Marque de la boisson"), "Overstims");
  await u.type(
    screen.getByLabelText("Nom de la boisson"),
    "Boisson énergétique",
  );
  await u.type(screen.getByLabelText("Concentration préconisée (g/L)"), "40");
  await u.type(screen.getByLabelText("Énergie pour 100 g (kcal)"), "380");
  await u.type(screen.getByLabelText("Glucides pour 100 g (g)"), "75");
  await u.type(screen.getByLabelText("Sel pour 100 g (g)"), "3");
}

describe("NutritionPlanner", () => {
  beforeEach(() => {
    push.mockClear();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("affiche la liste de produits, la boisson et les actions", () => {
    renderPlanner(EFFORT_50);

    expect(
      screen.getByRole("heading", { level: 2, name: "Produits" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Boisson" }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Marque")).toBeInTheDocument();
    expect(screen.getByLabelText("Nom du produit")).toBeInTheDocument();
    expect(screen.getByLabelText("Type")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Ajouter une boisson énergétique"),
    ).not.toBeChecked();

    expect(
      screen.getByRole("button", { name: "Voir mon plan" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Réinitialiser la nutrition" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Stratégie d'alimentation"),
    ).not.toBeInTheDocument();
  });

  it("ajoute un produit, le sélectionne et replie le formulaire", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await addProduct(u, { name: "Barre endurance", type: "Barre" });

    expect(screen.queryByLabelText("Marque")).not.toBeInTheDocument();
    expect(screen.getByText("Barre endurance")).toBeInTheDocument();
    expect(screen.getByText("Barre", { selector: "span" })).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Sélectionner Barre endurance" }),
    ).toBeChecked();
    expect(
      within(row("Barre endurance")).getByText("Produit A"),
    ).toBeInTheDocument();
  });

  it("garde le formulaire ouvert et affiche les erreurs s'il est incomplet", async () => {
    renderPlanner(EFFORT_120);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Valider le produit" }));

    expect(screen.getByText("La marque est obligatoire.")).toBeInTheDocument();
    expect(screen.getByText("Choisis un type de produit.")).toBeInTheDocument();
    expect(screen.getByLabelText("Marque")).toBeInTheDocument();
  });

  it("rouvre un produit avec « Modifier » et enregistre la modification", async () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify(SETTINGS),
    );

    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await u.click(
      screen.getByRole("button", { name: "Modifier Barre endurance" }),
    );

    expect(screen.getByLabelText("Marque")).toHaveValue("Overstims");
    await u.clear(screen.getByLabelText("Nom du produit"));
    await u.type(screen.getByLabelText("Nom du produit"), "Barre salée");
    await u.click(screen.getByRole("button", { name: "Valider le produit" }));

    expect(screen.getByText("Barre salée")).toBeInTheDocument();
    expect(screen.queryByText("Barre endurance")).not.toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Sélectionner Barre salée" }),
    ).toBeChecked();
  });

  it("sélectionne et désélectionne un produit", async () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify(SETTINGS),
    );

    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    const barre = screen.getByRole("checkbox", {
      name: "Sélectionner Barre endurance",
    });
    expect(barre).toBeChecked();
    expect(
      within(row("Barre endurance")).getByText("Produit A"),
    ).toBeInTheDocument();

    await u.click(barre);

    expect(barre).not.toBeChecked();
    expect(
      within(row("Barre endurance")).queryByText("Produit A"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Stratégie d'alimentation"),
    ).not.toBeInTheDocument();
  });

  it("refuse un quatrième produit sélectionné (exemple 12)", async () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify({
        ...SETTINGS,
        products: [BARRE, GEL, PATE, COMPOTE],
        selectedIds: ["barre", "gel", "pate"],
        strategyKey: "mixte33",
      }),
    );

    renderPlanner(EFFORT_120);

    const compote = screen.getByRole("checkbox", {
      name: "Sélectionner Compote poire",
    });
    expect(compote).toBeDisabled();
    expect(
      screen.getByText("Tu peux sélectionner 3 produits au maximum."),
    ).toBeInTheDocument();
  });

  it("déplace un produit avec les chevrons (exemple 9)", async () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify(SETTINGS),
    );

    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    expect(
      within(row("Barre endurance")).getByText("Produit A"),
    ).toBeInTheDocument();
    expect(within(row("Gel café")).getByText("Produit B")).toBeInTheDocument();

    await u.click(screen.getByRole("button", { name: "Monter Produit B" }));

    expect(within(row("Gel café")).getByText("Produit A")).toBeInTheDocument();
    expect(
      within(row("Barre endurance")).getByText("Produit B"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Monter Produit A" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Descendre Produit B" }),
    ).toBeDisabled();

    await u.click(screen.getByRole("button", { name: "Descendre Produit A" }));

    expect(
      within(row("Barre endurance")).getByText("Produit A"),
    ).toBeInTheDocument();
  });

  it("supprime un produit sélectionné et recalcule la stratégie (exemple 10)", async () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify(SETTINGS),
    );

    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    expect(screen.getByLabelText("Stratégie d'alimentation")).toHaveValue(
      "mixte50",
    );

    await u.click(screen.getByRole("button", { name: "Supprimer Gel café" }));

    expect(screen.queryByText("Gel café")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Stratégie d'alimentation"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Barre endurance")).toBeInTheDocument();
  });

  it("affiche le dropdown de stratégie dès deux solides (exemples 2 à 5)", async () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify(SETTINGS),
    );

    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    const strategy = screen.getByLabelText("Stratégie d'alimentation");
    expect(strategy).toHaveValue("mixte50");
    expect(
      screen.getByText("Répartition équitable, A puis B"),
    ).toBeInTheDocument();

    await u.selectOptions(strategy, "variable");
    expect(
      screen.getByText("Un produit différent une fois sur deux"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Aide : stratégie d'alimentation" }),
    ).toBeInTheDocument();
  });

  it("revient à la première stratégie en passant de 2 à 3 solides (exemple 11)", async () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify(SETTINGS),
    );

    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await u.selectOptions(
      screen.getByLabelText("Stratégie d'alimentation"),
      "variable",
    );

    await u.click(
      screen.getByRole("checkbox", { name: "Sélectionner Pâte pomme" }),
    );

    expect(screen.getByLabelText("Stratégie d'alimentation")).toHaveValue(
      "mixte33",
    );
    expect(
      screen.getByText("Répartition équitable, A, puis B, puis C"),
    ).toBeInTheDocument();
  });

  it("navigue vers le plan quand tout est valide", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await addProduct(u, { name: "Barre endurance", type: "Barre" });

    expect(push).not.toHaveBeenCalled();

    await u.click(screen.getByRole("button", { name: "Voir mon plan" }));

    expect(push).toHaveBeenCalledWith("/nutrition");
  });

  it("n'ajoute plus de paramètre d'URL au plan (exemple 19)", async () => {
    renderPlanner(EFFORT_50);
    const u = userEvent.setup();

    await addProduct(u, { name: "Barre endurance", type: "Barre" });
    await u.click(screen.getByRole("button", { name: "Voir mon plan" }));

    expect(push).toHaveBeenCalledWith("/nutrition");
  });

  it("demande la durée du bloc Activité quand elle manque", async () => {
    renderPlanner();
    const u = userEvent.setup();

    await addProduct(u, { name: "Barre endurance", type: "Barre" });
    await u.click(screen.getByRole("button", { name: "Voir mon plan" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Renseigne la durée dans le bloc Activité.",
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("rouvre le formulaire produit en erreur et ne navigue pas", async () => {
    renderPlanner(EFFORT_120);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Voir mon plan" }));

    expect(screen.getByText("La marque est obligatoire.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("14.1 : navigue avec une boisson valide et aucun produit", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await fillDrink(u);
    await u.click(screen.getByRole("button", { name: "Voir mon plan" }));

    expect(push).toHaveBeenCalledWith("/nutrition");
    expect(
      screen.queryByText("La marque est obligatoire."),
    ).not.toBeInTheDocument();
  });

  it("14.1 : ne navigue pas si la boisson seule est incomplète", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await u.click(screen.getByLabelText("Ajouter une boisson énergétique"));
    await u.click(screen.getByRole("button", { name: "Voir mon plan" }));

    expect(push).not.toHaveBeenCalled();
    expect(
      screen.queryByText("La marque est obligatoire."),
    ).not.toBeInTheDocument();
  });

  it("14.1 : un brouillon produit partiel reste validé même avec une boisson", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await fillDrink(u);
    await u.type(screen.getByLabelText("Nom du produit"), "Barre");
    await u.click(screen.getByRole("button", { name: "Voir mon plan" }));

    expect(push).not.toHaveBeenCalled();
    expect(screen.getByText("La marque est obligatoire.")).toBeInTheDocument();
  });

  it("replie et rouvre la boisson", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    expect(
      screen.queryByLabelText("Concentration préconisée (g/L)"),
    ).not.toBeInTheDocument();

    await fillDrink(u);
    await u.click(screen.getByRole("button", { name: "Valider la boisson" }));

    expect(
      screen.queryByLabelText("Concentration préconisée (g/L)"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("drink-summary-name")).toHaveTextContent(
      "Boisson énergétique",
    );

    await u.click(screen.getByRole("button", { name: "Modifier la boisson" }));

    expect(screen.getByLabelText("Concentration préconisée (g/L)")).toHaveValue(
      40,
    );
  });

  it("place le curseur de dilution après le sel et applique le coefficient (exemples 4 et 5)", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await fillDrink(u);

    const salt = screen.getByLabelText("Sel pour 100 g (g)");
    const dilution = screen.getByLabelText("Concentration de la boisson");
    const validate = screen.getByRole("button", { name: "Valider la boisson" });

    expect(
      salt.compareDocumentPosition(dilution) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      dilution.compareDocumentPosition(validate) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(dilution).toHaveValue("3");
    expect(dilution).toHaveAttribute(
      "aria-valuetext",
      "Concentration préconisée",
    );

    fireEvent.change(dilution, { target: { value: "1" } });

    expect(dilution).toHaveValue("1");
    expect(screen.getByTestId("drink-dilution-result")).toHaveTextContent(
      "Concentration appliquée : 20 g/L",
    );
    const stored = JSON.parse(
      window.localStorage.getItem(NUTRITION_STORAGE_KEY) ?? "{}",
    ) as { drinkDilution?: string };
    expect(stored.drinkDilution).toBe("0.5");
  });

  it("affiche un tiret quand la concentration préconisée est vide (exemple 6)", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await u.click(screen.getByLabelText("Ajouter une boisson énergétique"));

    expect(screen.getByTestId("drink-dilution-result")).toHaveTextContent(
      "Concentration appliquée : —",
    );
  });

  it("résume la dilution appliquée dans la boisson repliée (exemple 7)", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await fillDrink(u);
    fireEvent.change(screen.getByLabelText("Concentration de la boisson"), {
      target: { value: "1" },
    });
    await u.click(screen.getByRole("button", { name: "Valider la boisson" }));

    expect(screen.getByTestId("drink-summary-details")).toHaveTextContent(
      "40 g/L × 1/2 = 20 g/L",
    );
  });

  it("garde le résumé actuel avec la dilution pleine (exemple 7)", async () => {
    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await fillDrink(u);
    await u.click(screen.getByRole("button", { name: "Valider la boisson" }));

    const details = screen.getByTestId("drink-summary-details");
    expect(details).toHaveTextContent("40 g/L");
    expect(details).not.toHaveTextContent("×");
  });

  it("hydrate la liste depuis le stockage v2", () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify(SETTINGS),
    );

    renderPlanner(EFFORT_120);

    expect(screen.queryByLabelText("Marque")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Stratégie d'alimentation")).toHaveValue(
      "mixte50",
    );
  });

  it("migre un ancien produit v1 en « Pate » sélectionnée (exemple 13)", () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY_V1,
      JSON.stringify({
        carbCap: "60",
        sodiumCap: "600",
        productBrand: "Materne",
        productName: "Compote pomme",
        productType: "Compote",
        productKcal: "90",
        productCarbs: "18",
        productSalt: "0",
        productWeight: "90",
        drinkEnabled: false,
        drinkBrand: "",
        drinkName: "",
        drinkConcentration: "",
        drinkKcalPer100: "",
        drinkCarbsPer100: "",
        drinkSaltPer100: "",
      }),
    );

    renderPlanner(EFFORT_120);

    expect(screen.getByText("Compote pomme")).toBeInTheDocument();
    expect(within(row("Compote pomme")).getByText("Pate")).toBeInTheDocument();
    expect(
      within(row("Compote pomme")).getByText("Produit A"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Sélectionner Compote pomme" }),
    ).toBeChecked();
  });

  it("réinitialise les valeurs, la liste et le stockage", async () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify(SETTINGS),
    );

    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    await u.click(
      screen.getByRole("button", { name: "Réinitialiser la nutrition" }),
    );

    expect(window.localStorage.getItem(NUTRITION_STORAGE_KEY)).toBeNull();
    expect(screen.queryByText("Barre endurance")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Marque")).toHaveValue("");
    expect(push).not.toHaveBeenCalled();
  });

  it("fonctionne quand localStorage lève", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("stockage indisponible");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("stockage indisponible");
    });

    renderPlanner(EFFORT_120);
    const u = userEvent.setup();

    expect(screen.getByLabelText("Marque")).toHaveValue("");

    await addProduct(u, { name: "Barre endurance", type: "Barre" });
    await u.click(screen.getByRole("button", { name: "Voir mon plan" }));

    expect(push).toHaveBeenCalledWith("/nutrition");
  });
});
