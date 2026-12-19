import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useState, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import NutritionPlanView from "@/components/NutritionPlanView";
import { useUserSettings } from "@/components/providers/UserSettingsProvider";
import {
  ATHLETE_STORAGE_KEY,
  type AthleteSettings,
} from "@/lib/athleteStorage";
import { computeBmr } from "@/lib/energy";
import type { EffortFormValues } from "@/lib/effort";
import { buildTrack, parseGpx } from "@/lib/gpx";
import type { Product } from "@/lib/products";
import { NUTRITION_STORAGE_KEY, type NutritionSettings } from "@/lib/nutritionStorage";
import { PROFILE_STORAGE_KEY, type ProfileSettings } from "@/lib/profileStorage";
import { renderWithProviders } from "@/test/renderWithProviders";

/** Force le débit d'eau pour éprouver le dépassement du plafond hydrique. */
const water = vi.hoisted(() => ({ override: null as number | null }));

/** Identifiant de navigation courant, comme `useRouter().bfcacheId`. */
const navigation = vi.hoisted(() => ({ bfcacheId: "vue-1" }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ bfcacheId: navigation.bfcacheId }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
    onClick,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
    onClick?: () => void;
  }) => (
    <a href={href} className={className} onClick={onClick}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/nutrition", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/nutrition")>();
  return {
    ...actual,
    computeHydrationRate: (
      plan: Parameters<typeof actual.computeHydrationRate>[0],
      minutes: number,
    ) => water.override ?? actual.computeHydrationRate(plan, minutes),
  };
});

/** Effort de référence : 24 km à 12 km/h, soit 120 min. */
const EFFORT_120: EffortFormValues = {
  distanceKm: "24",
  speed: "12",
  speedUnit: "kmh",
};

/** Même allure sur 12 km : 60 min. */
const EFFORT_60: EffortFormValues = {
  distanceKm: "12",
  speed: "12",
  speedUnit: "kmh",
};

/** Profil enregistré de référence. */
const PROFILE: ProfileSettings = {
  sex: "male",
  age: "30",
  weightKg: "70",
  heightCm: "175",
  activityIndex: 1,
};

/** Données athlète de référence, pour le profil altimétrique. */
const ATHLETE: AthleteSettings = {
  vmaKmh: "16",
  pmaWatts: "300",
  hasBike: false,
  bikeKg: "",
  bikePosition: "hoods",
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

const SETTINGS: NutritionSettings = {
  carbCap: "60",
  sodiumCap: "600",
  products: [BARRE, GEL],
  selectedIds: ["barre", "gel"],
  strategyKey: "mixte50",
  drinkEnabled: false,
  drinkBrand: "Overstims",
  drinkName: "Boisson énergétique",
  drinkConcentration: "40",
  drinkKcalPer100: "380",
  drinkCarbsPer100: "75",
  drinkSaltPer100: "3",
  drinkDilution: "1",
  drinkRate: "600",
};

function store(overrides: Partial<NutritionSettings> = {}) {
  window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(PROFILE));
  window.localStorage.setItem(
    NUTRITION_STORAGE_KEY,
    JSON.stringify({ ...SETTINGS, ...overrides }),
  );
}

function renderPlan(effort: EffortFormValues = EFFORT_120) {
  return renderWithProviders(<NutritionPlanView />, {
    activity: { sportId: "course-modere", effort },
  });
}

/**
 * Simule un retour sur /nutrition : nouveau `bfcacheId` et nouveau profil,
 * sans clic (un clic hors du panneau fermerait l'info-bulle à lui seul).
 */
function NavigationHarness({
  triggerRef,
}: {
  triggerRef: { current: (() => void) | null };
}) {
  const { updateProfile } = useUserSettings();
  const [, setTick] = useState(0);

  useEffect(() => {
    triggerRef.current = () => {
      updateProfile({ ...PROFILE, weightKg: "80" });
      navigation.bfcacheId = "vue-2";
      setTick((tick) => tick + 1);
    };
  }, [triggerRef, updateProfile]);

  return <NutritionPlanView />;
}

/** Pas de latitude (degrés) pour 0,1 km. */
const STEP_DEG = (0.1 * 180) / (Math.PI * 6371);

/** Fichier GPX plat de 10 km, 101 points. */
const FLAT_XML = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="test"><trk><trkseg>${Array.from(
  { length: 101 },
  (_, index) =>
    `<trkpt lat="${(45 + index * STEP_DEG).toFixed(9)}" lon="6"><ele>100</ele></trkpt>`,
).join("")}</trkseg></trk></gpx>`;

function flatTrack() {
  const parsed = parseGpx(FLAT_XML);
  if (!parsed.ok) {
    throw new Error(parsed.error);
  }
  return buildTrack(parsed.points);
}

describe("NutritionPlanView", () => {
  beforeEach(() => {
    window.localStorage.clear();
    water.override = null;
    navigation.bfcacheId = "vue-1";
  });

  it("affiche le rappel, une tuile par produit, les totaux et la timeline", async () => {
    store();

    renderPlan();

    expect(await screen.findByTestId("nutrition-results")).toBeInTheDocument();

    const tiles = screen.getAllByTestId("nutrition-product-result");
    expect(tiles).toHaveLength(2);
    expect(tiles[0]).toHaveAttribute("data-product-id", "barre");
    expect(within(tiles[0]).getByTestId("nutrition-units")).toHaveTextContent("2");
    expect(tiles[1]).toHaveAttribute("data-product-id", "gel");
    expect(within(tiles[1]).getByTestId("nutrition-units")).toHaveTextContent("2");

    expect(screen.getByTestId("nutrition-total-carbs")).toHaveTextContent("94,0");
    expect(screen.getByTestId("nutrition-total-sodium")).toHaveTextContent("280");
    expect(screen.getByTestId("nutrition-rate-carbs")).toHaveTextContent("47,0");
    expect(screen.getByTestId("nutrition-rate-sodium")).toHaveTextContent("140");
    expect(screen.getByText("Facteur limitant : glucides")).toBeInTheDocument();
    expect(screen.queryByTestId("nutrition-warning")).not.toBeInTheDocument();

    expect(screen.getByTestId("nutrition-cap-carbs")).toHaveTextContent("Glucides : 47,0 / 60 g/h");
    expect(screen.getByTestId("nutrition-cap-sodium")).toHaveTextContent("Sodium : 140 / 600 mg/h");
    expect(screen.getByTestId("nutrition-cap-water")).toHaveTextContent("Eau : 0 ml/h");
    expect(screen.getByTestId("nutrition-timeline")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Modifier mes données" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("« Modifier mes données » pointe vers l'accueil (exemple 19)", async () => {
    store();

    renderPlan();

    await screen.findByTestId("nutrition-results");
    expect(screen.getByRole("link", { name: "Modifier mes données" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("« Donner mon avis » pointe vers le formulaire (exemple 3)", async () => {
    store();

    renderPlan();

    await screen.findByTestId("nutrition-results");
    expect(screen.getByRole("link", { name: "Donner mon avis" })).toHaveAttribute(
      "href",
      "/feedback",
    );
  });

  it("« Donner mon avis » est placé entre le rappel et les résultats (exemple 4)", async () => {
    store();

    renderPlan();

    const results = await screen.findByRole("heading", { name: "Résultats" });
    const rappel = screen.getByRole("button", {
      name: "Rappel de l'activité",
    });
    const link = screen.getByRole("link", { name: "Donner mon avis" });

    expect(
      rappel.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      link.compareDocumentPosition(results) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("n'affiche pas « Donner mon avis » quand les données manquent (exemple 5)", async () => {
    renderPlan();

    expect(await screen.findByText("Données introuvables")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Donner mon avis" }),
    ).not.toBeInTheDocument();
  });

  it("déduit la boisson du budget et la présente dans une tuile (exemple 6)", async () => {
    store({ drinkEnabled: true });

    renderPlan();

    const tiles = await screen.findAllByTestId("nutrition-product-result");
    expect(within(tiles[0]).getByTestId("nutrition-units")).toHaveTextContent("1");
    expect(within(tiles[1]).getByTestId("nutrition-units")).toHaveTextContent("1");

    const liquid = screen.getByTestId("nutrition-result-liquid");
    expect(liquid).toHaveTextContent("Liquide");
    expect(liquid).toHaveTextContent(/1200 ml/);
    expect(liquid).toHaveTextContent(/48,0 g de poudre/);
    expect(screen.getByTestId("nutrition-total-carbs")).toHaveTextContent("83,0");
    expect(screen.getByTestId("nutrition-total-sodium")).toHaveTextContent("716");
    expect(screen.getByTestId("nutrition-cap-water")).toHaveTextContent("Eau : 600 ml/h");
  });

  it("suit le débit choisi jusqu'au plafond de 800 ml/h (exemple 13)", async () => {
    store({ drinkEnabled: true, drinkRate: "800" });

    renderPlan();

    const gauge = await screen.findByTestId("nutrition-cap-water");
    expect(gauge).toHaveTextContent("Eau : 800 ml/h");
    expect(gauge).not.toHaveClass("text-danger");
  });

  it("calcule uniquement avec la boisson sans solide (exemple 15)", async () => {
    store({ selectedIds: [], products: [], drinkEnabled: true });

    renderPlan();

    expect(await screen.findByTestId("nutrition-result-liquid")).toHaveTextContent("Liquide");

    expect(screen.queryAllByTestId("nutrition-product-result")).toHaveLength(0);
    expect(screen.getByTestId("nutrition-total-carbs")).toHaveTextContent("36,0");
    expect(screen.getByTestId("nutrition-total-sodium")).toHaveTextContent("576");
    expect(screen.queryByTestId("nutrition-warning")).not.toBeInTheDocument();
  });

  it("applique la dilution à la boisson et au budget solide (exemple 8)", async () => {
    store({
      products: [BARRE],
      selectedIds: ["barre"],
      strategyKey: null,
      drinkEnabled: true,
      drinkConcentration: "40",
      drinkCarbsPer100: "60",
      drinkSaltPer100: "0",
      drinkDilution: "0.5",
    });

    renderPlan(EFFORT_60);

    const liquid = await screen.findByTestId("nutrition-result-liquid");
    expect(liquid).toHaveTextContent(/12,0 g de poudre/);

    const tile = screen.getByTestId("nutrition-product-result");
    expect(within(tile).getByTestId("nutrition-units")).toHaveTextContent("2");
    expect(screen.getByTestId("nutrition-total-carbs")).toHaveTextContent(
      "57,2",
    );

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Rappel de l'activité" }));
    const rappel = within(screen.getByRole("dialog", { name: "Rappel" }));
    expect(
      rappel.getByText(/Dosage 20 g\/L \(1\/2 de 40 g\/L\)/),
    ).toBeInTheDocument();
  });

  it("retire l'avertissement de concentration quand la dilution repasse sous les plafonds (exemple 9)", async () => {
    store({
      products: [BARRE],
      selectedIds: ["barre"],
      strategyKey: null,
      drinkEnabled: true,
      drinkConcentration: "150",
      drinkCarbsPer100: "90",
      drinkSaltPer100: "0",
      drinkDilution: "0.25",
    });

    renderPlan(EFFORT_60);

    await screen.findByTestId("nutrition-result-liquid");
    expect(screen.queryByTestId("nutrition-warning")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Réduis la concentration de la boisson."),
    ).not.toBeInTheDocument();
  });

  it("affiche « Aucune boisson » et une jauge d'eau vide sans boisson", async () => {
    store();

    renderPlan();

    const liquid = await screen.findByTestId("nutrition-result-liquid");
    expect(liquid).toHaveTextContent("Aucune boisson");
    expect(screen.getByTestId("nutrition-cap-water")).toHaveTextContent("Eau : 0 ml/h");
    expect(screen.getByTestId("nutrition-cap-water")).not.toHaveClass("text-danger");
  });

  it("passe les plafonds en danger quand ils sont dépassés", async () => {
    store({
      products: [BARRE],
      selectedIds: ["barre"],
      drinkEnabled: true,
      drinkConcentration: "150",
      drinkCarbsPer100: "90",
      drinkSaltPer100: "0",
    });

    renderPlan(EFFORT_60);

    const carbs = await screen.findByTestId("nutrition-cap-carbs");
    expect(carbs).toHaveTextContent("Glucides : 81,0 / 60 g/h");
    expect(carbs).toHaveClass("text-danger");
    expect(
      screen.getByRole("progressbar", { name: "Glucides par heure" }),
    ).toHaveClass("bg-danger");
    expect(screen.getByText("Réduis la concentration de la boisson.")).toBeInTheDocument();
  });

  it("passe la jauge d'eau en danger en cas de dépassement", async () => {
    water.override = 900;
    store({ drinkEnabled: true });

    renderPlan();

    const gauge = await screen.findByTestId("nutrition-cap-water");
    expect(gauge).toHaveTextContent("Eau : 900 ml/h");
    expect(gauge).toHaveClass("text-danger");
  });

  it("affiche « Données introuvables » sans stockage", async () => {
    renderPlan();

    expect(await screen.findByText("Données introuvables")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Revenir au formulaire" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("affiche « Données introuvables » sans activité, même avec une nutrition valide (exemple 14)", async () => {
    store();

    renderWithProviders(<NutritionPlanView />);

    expect(await screen.findByText("Données introuvables")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Revenir au formulaire" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("affiche « Données introuvables » pour une boisson incomplète (exemple 15)", async () => {
    store({ drinkEnabled: true, drinkConcentration: "" });

    renderPlan();

    expect(await screen.findByText("Données introuvables")).toBeInTheDocument();
  });

  it("affiche « Données introuvables » sans profil enregistré (exemple 15)", async () => {
    window.localStorage.setItem(
      NUTRITION_STORAGE_KEY,
      JSON.stringify(SETTINGS),
    );

    renderPlan();

    expect(await screen.findByText("Données introuvables")).toBeInTheDocument();
  });

  it("propose une aide « ? » à côté du facteur limitant", async () => {
    store();

    renderPlan();

    const help = await screen.findByRole("button", { name: "Aide : facteur limitant" });

    expect(help).toHaveAttribute("aria-expanded", "false");
    expect(help).toHaveAttribute("aria-controls", "help-limiting-factor");

    await userEvent.setup().click(help);

    expect(help).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Facteur limitant" })).toHaveTextContent(
      "part",
    );
  });

  it("regroupe les résultats en sous-blocs titrés (exemple 13)", async () => {
    store();

    renderPlan();

    const region = await screen.findByRole("region", { name: "Résultats" });

    expect(
      within(region).getByRole("heading", { level: 3, name: "Dépense énergétique" }),
    ).toBeInTheDocument();
    expect(
      within(region).getByRole("heading", { level: 3, name: "Récap produits" }),
    ).toBeInTheDocument();
    expect(
      within(region).getByRole("heading", { level: 3, name: "Timeline" }),
    ).toBeInTheDocument();
    expect(
      within(region).queryByRole("heading", {
        level: 3,
        name: "Profil altimétrique",
      }),
    ).not.toBeInTheDocument();
  });

  it("ajoute le profil altimétrique avec une trace GPX (exemple 13)", async () => {
    store();
    window.localStorage.setItem(ATHLETE_STORAGE_KEY, JSON.stringify(ATHLETE));

    renderWithProviders(<NutritionPlanView />, {
      activity: {
        sportId: "course-modere",
        inputMode: "gpx",
        track: flatTrack(),
        gpxMinutes: 54,
      },
    });

    const region = await screen.findByRole("region", { name: "Résultats" });
    expect(
      within(region).getByRole("heading", {
        level: 3,
        name: "Profil altimétrique",
      }),
    ).toBeInTheDocument();
  });

  it("ouvre « Rappel de l'activité » avec sport, durée et produits (exemple 14)", async () => {
    store();

    renderPlan();

    const trigger = await screen.findByRole("button", {
      name: "Rappel de l'activité",
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await userEvent.setup().click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const rappel = within(screen.getByRole("dialog", { name: "Rappel" }));
    expect(rappel.getByText("Sport")).toBeInTheDocument();
    expect(rappel.getByText("Course à pied (modéré)")).toBeInTheDocument();
    expect(rappel.getByText("120 min")).toBeInTheDocument();
    expect(rappel.getByText("Barre endurance · Barre")).toBeInTheDocument();
    expect(rappel.getByText("Gel café · Gel")).toBeInTheDocument();
    expect(rappel.getByText("Produit A")).toBeInTheDocument();
    expect(rappel.getByText("Produit B")).toBeInTheDocument();
  });

  it("recrée la vue quand bfcacheId change : info-bulle refermée et valeurs à jour (exemple 10)", async () => {
    store();
    const triggerRef: { current: (() => void) | null } = { current: null };

    renderWithProviders(<NavigationHarness triggerRef={triggerRef} />, {
      activity: { sportId: "course-modere", effort: EFFORT_120 },
    });

    const button = await screen.findByRole("button", {
      name: "Rappel de l'activité",
    });
    expect(screen.getByTestId("bmr")).toHaveTextContent(
      String(
        Math.round(
          computeBmr({ sex: "male", age: 30, weightKg: 70, heightCm: 175 }),
        ),
      ),
    );

    await userEvent.setup().click(button);
    expect(
      screen.getByRole("dialog", { name: "Rappel" }),
    ).toBeInTheDocument();

    await act(async () => {
      triggerRef.current?.();
    });

    expect(
      screen.queryByRole("dialog", { name: "Rappel" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Rappel de l'activité" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("bmr")).toHaveTextContent(
      String(
        Math.round(
          computeBmr({ sex: "male", age: 30, weightKg: 80, heightCm: 175 }),
        ),
      ),
    );
  });
});
