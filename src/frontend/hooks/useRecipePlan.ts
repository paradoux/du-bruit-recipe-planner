import { useState } from "react";
import { useCallTool, useToolInfo } from "./skybridge-hooks.js";
import type { PlanInput, RecipePlan } from "../../shared/contract.js";
import type { RecipeImages } from "../recipe-plan.js";

export function useRecipePlan() {
  const { output, responseMetadata } = useToolInfo<"planifier-recette">();
  const { callTool, data, isPending, isError } = useCallTool("planifier-recette");
  const [revision, setRevision] = useState<{ plan: RecipePlan; images: RecipeImages }>();
  const plan = revision?.plan ?? output;
  const images: RecipeImages = revision?.images ?? responseMetadata ?? {};

  function updatePlan(request: PlanInput) {
    callTool(request, {
      onSuccess(result) {
        if (result.isError || !result.structuredContent) return;

        // Some hosts omit metadata on view-initiated calls; keep the last known images.
        const fresh = (result.meta ?? {}) as RecipeImages;
        const previousRecipeImage = request.recipeId === plan?.request.recipeId
          ? images.recipeImage
          : undefined;
        setRevision({
          plan: result.structuredContent,
          images: {
            recipeImage: fresh.recipeImage ?? previousRecipeImage,
            panImages: { ...images.panImages, ...fresh.panImages },
          },
        });
      },
    });
  }

  return {
    plan,
    images,
    isPending,
    isError: isError || Boolean(data?.isError),
    updatePlan,
  };
}
