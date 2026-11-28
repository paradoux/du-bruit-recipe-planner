import type { PlanInput, RecipePlan } from "../shared/contract.js";

export type OvenPlan = NonNullable<RecipePlan["oven"]>;
export type PanOption = RecipePlan["options"][number];
export type OwnedEquipmentId = PlanInput["ownedEquipment"][number];

export type RecipeImages = {
  recipeImage?: string;
  panImages?: Record<string, string>;
};
