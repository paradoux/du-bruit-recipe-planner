import assert from "node:assert/strict";
import { test } from "node:test";
import { planInput, type PlanInput } from "../src/shared/contract.js";
import { planRecipe } from "../src/backend/planner.js";

function makePlan(overrides: Partial<PlanInput> = {}) {
  return planRecipe(planInput.parse({ recipeId: "feta-basilic", quantity: 24, ...overrides }));
}

test("compares catalog pans and preserves an explicit selection", () => {
  const plan = makePlan({ budgetCents: 2000 });
  assert.equal(plan.recipe.ingredients[0]?.amount, 4);
  assert.equal(plan.selectedPanId, "patisse-12");
  assert.equal(plan.batches, 2);
  assert.equal(plan.panCostCents, 1995);
  assert.deepEqual(
    plan.options.map(({ budgetRemainingCents }) => budgetRemainingCents),
    [5, 305],
  );

  const switched = makePlan({ budgetCents: 2000, selectedPanId: "lekue-9" });
  assert.equal(switched.selectedPanId, "lekue-9");
  assert.equal(switched.batches, 3);
  assert.equal(switched.panCostCents, 1695);

  const exactBudget = makePlan({ budgetCents: 1695 });
  assert.equal(exactBudget.selectedPanId, "lekue-9");
  assert.equal(exactBudget.options[1]?.budgetRemainingCents, 0);

  const overBudget = makePlan({ budgetCents: 1000 });
  assert.equal(overBudget.selectedPanId, "");
  assert.equal(overBudget.batches, null);
  assert.equal(overBudget.panCostCents, null);
});

test("reuses an owned pan and ignores capacity supplied without ownership", () => {
  const owned = makePlan({ budgetCents: 0, ownedEquipment: ["pan"], ownedPanCapacity: 8 });
  assert.equal(owned.selectedPanId, "");
  assert.equal(owned.panCostCents, 0);
  assert.equal(owned.batches, 3);

  const unknownCapacity = makePlan({ budgetCents: 0, ownedEquipment: ["pan"] });
  assert.equal(unknownCapacity.selectedPanId, "");
  assert.equal(unknownCapacity.panCostCents, 0);
  assert.equal(unknownCapacity.batches, null);

  const notOwned = makePlan({ ownedPanCapacity: 8 });
  assert.equal(notOwned.request.ownedPanCapacity, undefined);
  assert.equal(notOwned.selectedPanId, "patisse-12");
});

test("uses the maximum bake estimate and favors price when both pans fit the time limit", () => {
  const exactTime = makePlan({ budgetCents: 2000, maxBakeMinutes: 30 });
  assert.equal(exactTime.selectedPanId, "patisse-12");
  assert.equal(exactTime.oven?.maxMinutes, 30);
  assert.equal(exactTime.oven?.timeRemainingMinutes, 0);

  const bothFit = makePlan({ budgetCents: 2000, maxBakeMinutes: 45 });
  assert.equal(bothFit.selectedPanId, "lekue-9");
  assert.equal(bothFit.oven?.maxMinutes, 45);

  const ownedFits = makePlan({ ownedEquipment: ["pan"], ownedPanCapacity: 12, maxBakeMinutes: 30 });
  assert.equal(ownedFits.selectedPanId, "");
  assert.equal(ownedFits.oven?.timeRemainingMinutes, 0);

  const tooShort = makePlan({ budgetCents: 2000, maxBakeMinutes: 14 });
  assert.equal(tooShort.oven, null);
  assert.equal(tooShort.quantityAlternative, null);
});

test("reduces the quantity to satisfy both oven time and budget", () => {
  const catalogRequest = { budgetCents: 1800, maxBakeMinutes: 30 };
  const catalogPlan = makePlan(catalogRequest);
  assert.deepEqual(catalogPlan.quantityAlternative, { quantity: 18, panId: "lekue-9" });
  assert.equal(catalogPlan.oven, null);
  const resizedCatalog = makePlan({ ...catalogRequest, quantity: 18, selectedPanId: "lekue-9" });
  assert.equal(resizedCatalog.oven?.maxMinutes, 30);
  assert.equal(resizedCatalog.panCostCents, 1695);
  assert.equal(resizedCatalog.recipe.ingredients[0]?.amount, 3);

  const ownedRequest = { budgetCents: 2000, maxBakeMinutes: 30, ownedEquipment: ["pan"], ownedPanCapacity: 8 } satisfies Partial<PlanInput>;
  const ownedPlan = makePlan(ownedRequest);
  assert.deepEqual(ownedPlan.quantityAlternative, { quantity: 16, panId: "" });
  assert.equal(ownedPlan.oven?.maxMinutes, 45);
  assert.equal(ownedPlan.oven?.timeRemainingMinutes, -15);
  const resizedOwned = makePlan({ ...ownedRequest, quantity: 16 });
  assert.equal(resizedOwned.oven?.maxMinutes, 30);
  assert.equal(resizedOwned.panCostCents, 0);
});

test("uses the selected recipe's bake time and counts pieces in the last batch", () => {
  const plan = makePlan({ recipeId: "lemon-curd", quantity: 13, selectedPanId: "patisse-12" });
  assert.deepEqual(plan.oven, {
    batches: 2,
    minMinutes: 20,
    maxMinutes: 24,
    lastBatchPieces: 1,
    timeRemainingMinutes: null,
    maxPiecesWithinTime: null,
  });
});

test("suggests equipment only when the recipe needs it and the shopper lacks a substitute", () => {
  const savory = makePlan({ quantity: 12 });
  assert.deepEqual(savory.equipment.filter(({ suggestion }) => suggestion).map(({ id }) => id), ["bowl", "whisk"]);

  const sweet = makePlan({ recipeId: "lemon-curd", quantity: 12, ownedEquipment: ["large-bowl", "fork", "pan"] });
  const suggestions = sweet.equipment.filter(({ suggestion }) => suggestion);
  const substitutes = sweet.equipment.flatMap(({ substitute }) => substitute?.owned ? [substitute.id] : []);
  assert.deepEqual(suggestions.map(({ id }) => id), ["zester"]);
  assert.deepEqual(substitutes, ["large-bowl", "fork"]);
  assert.equal(suggestions[0]?.suggestion?.priceCents, 2495);
  assert.equal(suggestions[0]?.covered, false);

  const covered = makePlan({ recipeId: "lemon-curd", quantity: 12, ownedEquipment: ["bowl", "whisk", "fine-grater", "pan"] });
  assert.ok(covered.equipment.every((item) => item.covered && item.suggestion === null));
  assert.equal(covered.equipment.find(({ id }) => id === "zester")?.substitute?.id, "fine-grater");
});
