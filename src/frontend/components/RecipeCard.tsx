import type { PlanInput, RecipePlan } from "../../shared/contract.js";
import type { OwnedEquipmentId, RecipeImages } from "../recipe-plan.js";
import { plural } from "../formatting.js";
import { EquipmentChecklist } from "./EquipmentChecklist.js";
import { PanComparison } from "./PanComparison.js";
import { PlanSettings } from "./PlanSettings.js";
import { PlanSummary } from "./PlanSummary.js";
import { RecipeHero } from "./RecipeHero.js";
import { RecipeIngredients } from "./RecipeIngredients.js";

export function RecipeCard({ plan, images, isPending, isError, onUpdate, onOpen }: {
  plan: RecipePlan;
  images: RecipeImages;
  isPending: boolean;
  isError: boolean;
  onUpdate: (request: PlanInput) => void;
  onOpen: (url: string) => void;
}) {
  const { request, recipe, equipment, options, oven } = plan;
  const ownsPan = request.ownedEquipment.includes("pan");
  const selection = options.find((option) => option.id === plan.selectedPanId);
  const capacity = selection?.capacity ?? (ownsPan ? request.ownedPanCapacity : undefined);

  function revise(patch: Partial<PlanInput>) {
    onUpdate({ ...request, ...patch });
  }

  function setOwned(id: OwnedEquipmentId, owned: boolean) {
    const remainingEquipment = request.ownedEquipment.filter((item) => item !== id);
    const ownedEquipment = owned ? [...remainingEquipment, id] : remainingEquipment;
    if (id === "pan") {
      revise({ ownedEquipment, ownedPanCapacity: undefined, selectedPanId: undefined });
      return;
    }
    revise({ ownedEquipment });
  }

  return (
    <main className="planner" lang="fr" aria-busy={isPending}>
      <div className="progress" data-active={isPending} aria-hidden="true" />

      <RecipeHero
        recipe={recipe}
        image={images.recipeImage}
        disabled={isPending}
        onRecipeChange={(recipeId) => revise({ recipeId, selectedPanId: undefined })}
      />

      <PlanSettings request={request} disabled={isPending} onSubmit={revise} />

      <div className="feedback" aria-live="polite">
        {isError && <p className="alert" role="alert">La fiche n’a pas pu être recalculée. Vérifiez les valeurs puis réessayez.</p>}
      </div>

      <PlanSummary
        plan={plan}
        selection={selection}
        ownsPan={ownsPan}
        capacity={capacity}
        disabled={isPending}
        onRevise={revise}
      />

      <PanComparison
        plan={plan}
        ownsPan={ownsPan}
        selection={selection}
        panImages={images.panImages}
        disabled={isPending}
        onOwnershipChange={(owned) => setOwned("pan", owned)}
        onRevise={revise}
        onOpen={onOpen}
      />

      <div className="recipe">
        <RecipeIngredients recipe={recipe} quantity={request.quantity} onOpen={onOpen} />
        <EquipmentChecklist equipment={equipment} disabled={isPending} onOwnershipChange={setOwned} onOpen={onOpen} />
      </div>

      <footer className="footnote">
        {oven && oven.batches > 1 && capacity && oven.lastBatchPieces < capacity && (
          <p>La dernière fournée compte {plural(oven.lastBatchPieces, "pièce", "pièces")}.</p>
        )}
        <p>Temps au four estimé pour des fournées successives, four préchauffé. Prévoyez du temps pour la préparation, le démoulage et le refroidissement.</p>
        <p>Prototype d’étude · Prix indicatifs, à vérifier sur le site de l’enseigne.</p>
      </footer>
    </main>
  );
}
