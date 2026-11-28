import { Skybridge } from "skybridge/server";
import { planInput, resultSchema } from "./contract.js";
import { planRecipe } from "./planner.js";

const store = "https://www.dubruitdanslacuisine.fr";

export const app = new Skybridge({
  name: "du-bruit-recipe-planner",
  version: "1.2.0",
  handler: (server) => server.registerTool(
    {
      name: "planifier-recette",
      description: "Prépare une fiche interactive Du Bruit dans la Cuisine pour des madeleines salées (feta et basilic) ou sucrées (lemon curd). Utiliser pour adapter une recette, conseiller des ustensiles ou comparer le budget moule, les fournées et le temps au four. Préserver les contraintes et le matériel déclaré lors d'une nouvelle demande. Si la personne donne la capacité d'un moule qu'elle possède, inclure pan dans ownedEquipment. Le matériel non déclaré reste à vérifier. Privilégier les substituts déjà disponibles et s’appuyer sur les suggestions de la fiche pour les ustensiles à prévoir. Le temps au four est estimé pour des fournées successives dans un four préchauffé. Répondre brièvement en français. Recopier les résultats calculés et convertir les centimes en euros. Aucun achat ni vérification de stock.",
      inputSchema: planInput.shape,
      outputSchema: resultSchema.shape,
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false, idempotentHint: true },
      view: {
        component: "planifier-recette",
        description: "Fiche interactive en français avec quantités, matériel et comparaison de moules.",
        csp: {
          resourceDomains: [store, "https://fonts.googleapis.com", "https://fonts.gstatic.com"],
          redirectDomains: [store],
        },
      },
    },
    (input) => {
      const { recipe, options, ...plan } = planRecipe(input);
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
