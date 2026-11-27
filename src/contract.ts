import { z } from "zod";

export const recipeIds = ["feta-basilic", "lemon-curd"] as const;
export const equipmentIds = ["bowl", "whisk", "zester", "pan"] as const;
export const panIds = ["patisse-12", "lekue-9"] as const;

export const planInput = z.object({
  recipeId: z.enum(recipeIds).describe("feta-basilic pour les madeleines salées, lemon-curd pour la version sucrée."),
  quantity: z.number().int().min(1).max(120).describe("Nombre de madeleines souhaitées. Utiliser 12 si non précisé."),
  budgetCents: z.number().int().min(0).max(100_000).nullable().default(null)
    .describe("Budget uniquement pour le moule en centimes d'euro. 20 € = 2000. Null si aucun budget communiqué."),
  ownedEquipment: z.array(z.enum(equipmentIds)).max(4).default([])
    .describe("Matériel que la personne dit déjà posséder. bowl = saladier, whisk = fouet, zester = râpe, pan = moule à madeleines."),
  ownedPanCapacity: z.number().int().min(1).max(48).optional()
    .describe("Nombre d'empreintes du moule déjà possédé, si indiqué."),
  selectedPanId: z.enum(panIds).optional()
    .describe("Modèle explicitement choisi par la personne après comparaison."),
});

const recipe = z.object({
  id: z.enum(recipeIds),
  title: z.string(),
  description: z.string(),
  duration: z.string(),
  url: z.url(),
  imageUrl: z.url(),
  ingredients: z.array(z.object({
    name: z.string(),
    amount: z.number().positive().optional(),
    unit: z.string().optional(),
  })),
});

const pan = z.object({
  id: z.enum(panIds),
  brand: z.string(),
  name: z.string(),
  material: z.string(),
  capacity: z.number().int().positive(),
  priceCents: z.number().int().nonnegative(),
  url: z.url(),
  imageUrl: z.url(),
  batches: z.number().int().positive(),
  withinBudget: z.boolean(),
  budgetRemainingCents: z.number().int().nullable()
    .describe("Budget restant en centimes après achat, négatif si dépassement. Par exemple 5 = 0,05 €."),
});

const planFields = {
  request: planInput,
  equipment: z.array(z.object({
    id: z.enum(equipmentIds),
    label: z.string(),
    owned: z.boolean(),
  })),
  selectedPanId: z.union([z.enum(panIds), z.literal("")]),
  batches: z.number().int().positive().nullable(),
  panCostCents: z.number().int().nonnegative().nullable(),
};

export const plannerResult = z.object({
  ...planFields,
  recipe,
  options: z.array(pan),
});

export const resultSchema = z.object({
  ...planFields,
  recipe: recipe.omit({ imageUrl: true }),
  options: z.array(pan.omit({ imageUrl: true })),
});

export type PlanInput = z.infer<typeof planInput>;
export type RecipePlan = z.infer<typeof resultSchema>;
