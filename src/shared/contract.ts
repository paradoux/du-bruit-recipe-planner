import { z } from "zod";

export const recipeIds = ["feta-basilic", "lemon-curd"] as const;
export const equipmentIds = ["bowl", "whisk", "zester", "pan"] as const;
const substituteIds = ["large-bowl", "fork", "fine-grater"] as const;
const ownedEquipmentIds = [...equipmentIds, ...substituteIds] as const;
export const panIds = ["patisse-12", "lekue-9"] as const;

export const planInput = z.object({
  recipeId: z.enum(recipeIds).describe("feta-basilic pour les madeleines salées, lemon-curd pour la version sucrée."),
  quantity: z.number().int().min(1).max(120).describe("Nombre de madeleines souhaitées. Utiliser 12 si non précisé."),
  budgetCents: z.union([
    z.number().int().min(0).max(100_000).meta({ title: "Saisir un budget en centimes" }),
    z.null().meta({ title: "Aucun budget indiqué" }),
  ]).default(null).meta({
    title: "Budget du moule",
    description: "Budget uniquement pour le moule en centimes d’euro (20 € = 2000). Null si aucun budget communiqué.",
  }),
  maxBakeMinutes: z.union([
    z.number().int().min(1).max(600).meta({ title: "Saisir une durée en minutes" }),
    z.null().meta({ title: "Aucune limite de cuisson indiquée" }),
  ]).default(null).meta({
    title: "Temps maximal au four",
    description: "Temps maximal de cuisson au four seul, en minutes, si explicitement indiqué. Null si seule l’heure de service ou la durée totale est donnée.",
  }),
  ownedEquipment: z.array(z.enum(ownedEquipmentIds)).max(ownedEquipmentIds.length).default([])
    .describe("Matériel déclaré disponible. bowl = saladier, whisk = fouet, zester = zesteur, pan = moule à madeleines, large-bowl = grand bol, fork = fourchette, fine-grater = râpe fine. Inclure seulement ce que la personne déclare avoir."),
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

const ovenPlan = z.object({
  batches: z.number().int().positive(),
  minMinutes: z.number().int().positive(),
  maxMinutes: z.number().int().positive(),
  lastBatchPieces: z.number().int().positive(),
  timeRemainingMinutes: z.number().int().nullable()
    .describe("Marge en minutes calculée au temps haut de la recette. Une valeur négative indique le dépassement."),
  maxPiecesWithinTime: z.number().int().nonnegative().nullable(),
});

const selectedPan = z.union([z.enum(panIds), z.literal("")]);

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
  oven: ovenPlan,
});

const planFields = {
  request: planInput,
  equipment: z.array(z.object({
    id: z.enum(equipmentIds),
    label: z.string(),
    owned: z.boolean(),
    covered: z.boolean().describe("Le client possède l’ustensile ou un substitut adapté."),
    substitute: z.object({
      id: z.enum(substituteIds),
      label: z.string(),
      tip: z.string(),
      owned: z.boolean(),
    }).nullable(),
    suggestion: z.object({
      name: z.string(),
      priceCents: z.number().int().nonnegative(),
      url: z.url(),
    }).nullable().describe("Option du catalogue si le client a besoin de s’équiper. Prix indicatif distinct du budget moule."),
  })),
  selectedPanId: selectedPan,
  batches: z.number().int().positive().nullable(),
  panCostCents: z.number().int().nonnegative().nullable(),
  oven: ovenPlan.nullable(),
  ownedOven: ovenPlan.nullable(),
  quantityAlternative: z.object({
    quantity: z.number().int().positive(),
    panId: selectedPan.describe("Chaîne vide si la solution utilise le moule déjà possédé."),
  }).nullable(),
};

export const resultSchema = z.object({
  ...planFields,
  recipe: recipe.omit({ imageUrl: true }),
  options: z.array(pan.omit({ imageUrl: true })),
});

export type PlanInput = z.infer<typeof planInput>;
export type RecipePlan = z.infer<typeof resultSchema>;
export type PlannerResult = Omit<RecipePlan, "recipe" | "options"> & {
  recipe: z.infer<typeof recipe>;
  options: z.infer<typeof pan>[];
};
