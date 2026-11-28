import type { PlanInput, RecipePlan } from "../../shared/contract.js";
import { batches, ovenTime, overTime } from "../formatting.js";

export function OwnedPan({ capacity, ownedOven, tooSlow, hasSelection, disabled, onRevise }: {
  capacity?: number;
  ownedOven: RecipePlan["ownedOven"];
  tooSlow: boolean;
  hasSelection: boolean;
  disabled: boolean;
  onRevise: (patch: Partial<PlanInput>) => void;
}) {
  return (
    <div className="owned" data-active={!hasSelection}>
      <form className="owned-form" key={capacity ?? 0} onSubmit={(event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("capacity");
        onRevise({ ownedPanCapacity: value ? Number(value) : undefined, selectedPanId: undefined });
      }}>
        <div className="field">
          <label htmlFor="capacity">Empreintes de votre moule</label>
          <div className="affix">
            <input id="capacity" type="number" name="capacity" inputMode="numeric" min={1} max={48} step={1}
              placeholder="Ex. 8" defaultValue={capacity ?? ""} disabled={disabled} required />
            <span aria-hidden="true">empreintes</span>
          </div>
        </div>
        <button className="button" type="submit" disabled={disabled}>Calculer</button>
      </form>
      <div className="owned-result">
        {ownedOven ? (
          <>
            <strong>{batches(ownedOven.batches)} · {ovenTime(ownedOven)} au four</strong>
            <span>
              {tooSlow
                ? `Jusqu’à ${overTime(ownedOven)} min de plus que votre limite.`
                : "Aucune dépense de moule : 0 €."}
            </span>
          </>
        ) : <span>Indiquez le nombre d’empreintes pour calculer les fournées.</span>}
        {hasSelection && (
          <button className="text-link" type="button" disabled={disabled} onClick={() => onRevise({ selectedPanId: undefined })}>
            Revenir à mon moule
          </button>
        )}
      </div>
    </div>
  );
}
