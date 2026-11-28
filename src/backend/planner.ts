import { catalog } from "./catalog.js";
import type { PlanInput, PlannerResult } from "../shared/contract.js";

type CatalogRecipe = typeof catalog.recipes[number];
type PanOption = PlannerResult["options"][number];
type OvenPlan = NonNullable<PlannerResult["oven"]>;

export function planRecipe(input: PlanInput): PlannerResult {
  const ownsPan = input.ownedEquipment.includes("pan");
  const { ownedPanCapacity, ...requestWithoutCapacity } = input;
  const request = ownsPan ? input : requestWithoutCapacity;
  const source = catalog.recipes.find(({ id }) => id === request.recipeId);
  if (!source) {
    throw new Error(`Recette inconnue dans le catalogue : ${request.recipeId}`);
  }

  const { yield: recipeYield, bakeMin, bakeMax, equipment: requiredEquipment, ...recipe } = source;
  const scale = request.quantity / recipeYield;
  const ingredients = recipe.ingredients.map(({ amount, ...ingredient }) =>
    amount === undefined ? ingredient : { ...ingredient, amount: amount * scale },
  );
  const equipment = planEquipment(requiredEquipment, request.ownedEquipment);
  const options = catalog.pans.map((pan): PanOption => {
    const oven = estimateOven(request, pan.capacity, bakeMin, bakeMax);
    const remaining = request.budgetCents === null ? null : request.budgetCents - pan.priceCents;
    return {
      ...pan,
      oven,
      batches: oven.batches,
      withinBudget: remaining === null || remaining >= 0,
      budgetRemainingCents: remaining,
    };
  });
  const ownedOven = ownsPan && ownedPanCapacity !== undefined
    ? estimateOven(request, ownedPanCapacity, bakeMin, bakeMax)
    : null;
  const plan: PlannerResult = {
    request,
    recipe: { ...recipe, ingredients },
    equipment,
    options,
    selectedPanId: "",
    oven: ownedOven,
    ownedOven,
    batches: ownedOven?.batches ?? null,
    panCostCents: ownsPan ? 0 : null,
    quantityAlternative: null,
  };
  if (ownsPan && (ownedOven === null || fitsOvenTime(ownedOven))) {
    return plan;
  }

  const { recommendation, smallerPlan } = choosePan(options, request.maxBakeMinutes !== null);
  const explicitSelection = options.find(({ id }) => id === request.selectedPanId);
  const selection = explicitSelection ?? (ownsPan ? undefined : recommendation);
  const ownPanQuantity = ownedOven?.maxPiecesWithinTime ?? 0;
  if (ownPanQuantity > 0) {
    plan.quantityAlternative = { quantity: ownPanQuantity, panId: "" };
  } else if (!recommendation && smallerPlan) {
    plan.quantityAlternative = smallerPlan;
  }
  if (selection) {
    plan.selectedPanId = selection.id;
    plan.batches = selection.batches;
    plan.panCostCents = selection.priceCents;
    plan.oven = selection.oven;
  }
  return plan;
}

function planEquipment(
  ids: CatalogRecipe["equipment"],
  ownedEquipment: PlanInput["ownedEquipment"],
): PlannerResult["equipment"] {
  return ids.map((id) => {
    const rule = catalog.equipment[id];
    const owned = ownedEquipment.includes(id);
    const substitute = rule.substitute
      ? { ...rule.substitute, owned: ownedEquipment.includes(rule.substitute.id) }
      : null;
    const covered = owned || substitute?.owned === true;
    return {
      id,
      label: rule.label,
      owned,
      covered,
      substitute,
      suggestion: covered ? null : (rule.product ?? null),
    };
  });
}

function estimateOven(request: PlanInput, capacity: number, bakeMin: number, bakeMax: number): OvenPlan {
  const { quantity, maxBakeMinutes } = request;
  const batches = Math.ceil(quantity / capacity);
  const maxMinutes = bakeMax * batches;
  return {
    batches,
    minMinutes: bakeMin * batches,
    maxMinutes,
    lastBatchPieces: quantity - (batches - 1) * capacity,
    timeRemainingMinutes: maxBakeMinutes === null ? null : maxBakeMinutes - maxMinutes,
    maxPiecesWithinTime: maxBakeMinutes === null ? null : Math.floor(maxBakeMinutes / bakeMax) * capacity,
  };
}

function fitsOvenTime(oven: OvenPlan) {
  return oven.timeRemainingMinutes === null || oven.timeRemainingMinutes >= 0;
}

function choosePan(options: PanOption[], preferLowerPrice: boolean) {
  let recommendation: PanOption | undefined;
  let smallerPan: PanOption | undefined;
  let smallerQuantity = 0;
  for (const option of options) {
    if (!option.withinBudget) {
      continue;
    }
    if (fitsOvenTime(option.oven)) {
      if (!recommendation || compareRecommendations(option, recommendation, preferLowerPrice) < 0) {
        recommendation = option;
      }
      continue;
    }
    const quantity = option.oven.maxPiecesWithinTime ?? 0;
    if (quantity > smallerQuantity || (quantity === smallerQuantity && smallerPan && option.priceCents < smallerPan.priceCents)) {
      smallerPan = option;
      smallerQuantity = quantity;
    }
  }
  return {
    recommendation,
    smallerPlan: smallerPan ? { quantity: smallerQuantity, panId: smallerPan.id } : undefined,
  };
}

function compareRecommendations(candidate: PanOption, current: PanOption, preferLowerPrice: boolean) {
  const priceDifference = candidate.priceCents - current.priceCents;
  const batchDifference = candidate.batches - current.batches;
  return preferLowerPrice ? priceDifference || batchDifference : batchDifference || priceDifference;
}
