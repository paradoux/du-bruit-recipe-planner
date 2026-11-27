import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { Skybridge } from "skybridge/server";
import { planInput, plannerResult, resultSchema, type PlanInput } from "./contract.js";

const runFile = promisify(execFile);
const store = "https://www.dubruitdanslacuisine.fr";

async function planRecipe(input: PlanInput) {
  const { stdout } = await runFile(resolve("dist/recipe-planner"), [JSON.stringify(input)], {
    timeout: 5_000,
    maxBuffer: 64 * 1024,
  });
  return plannerResult.parse(JSON.parse(stdout));
}

export const app = new Skybridge({
  name: "du-bruit-recipe-planner",
  version: "1.0.0",
  handler: (server) => server.registerTool(
    {
      name: "planifier-recette",
      description: "Prépare une fiche interactive Du Bruit dans la Cuisine pour des madeleines salées (feta et basilic) ou sucrées (lemon curd). Utiliser pour ajuster une recette, comparer des moules, calculer les fournées ou tenir compte du budget en euros et du matériel déjà possédé. Préserver les contraintes connues lors d'une nouvelle demande. Les prix sont indicatifs. Après l’appel, répondre en une phrase en français en renvoyant à la fiche interactive. Si un montant est demandé, recopier le résultat calculé et convertir les centimes en euros sans refaire le calcul. Aucun achat ni vérification de stock.",
      inputSchema: planInput.shape,
      outputSchema: resultSchema.shape,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false, idempotentHint: true },
      view: {
        component: "planifier-recette",
        description: "Fiche interactive en français avec quantités, matériel et comparaison de moules.",
        csp: { resourceDomains: [store], redirectDomains: [store] },
      },
    },
    async (input) => {
      const { recipe, options, ...plan } = await planRecipe(input);
      const { imageUrl: recipeImage, ...recipeContent } = recipe;
      return {
        structuredContent: {
          ...plan,
          recipe: recipeContent,
          options: options.map(({ imageUrl, ...option }) => option),
        },
        content: [{ type: "text", text: "La fiche de préparation est prête." }],
        _meta: {
          recipeImage,
          panImages: Object.fromEntries(options.map((pan) => [pan.id, pan.imageUrl])),
        },
      };
    },
  ),
});

export type AppType = typeof app;
