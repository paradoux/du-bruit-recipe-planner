import type { ReactNode } from "react";
import type { PlanInput, RecipePlan } from "../../shared/contract.js";
import type { OvenPlan, PanOption } from "../recipe-plan.js";
import { euros, ovenTime } from "../formatting.js";
import { BatchDiagram } from "./BatchDiagram.js";
import { BudgetWarning, TimeChip } from "./PlanWarnings.js";

export function PlanSummary({ plan, selection, ownsPan, capacity, disabled, onRevise }: {
  plan: RecipePlan;
  selection?: PanOption;
  ownsPan: boolean;
  capacity?: number;
  disabled: boolean;
  onRevise: (patch: Partial<PlanInput>) => void;
}) {
  const { request, oven, panCostCents, quantityAlternative, options } = plan;
  const budgetOverrun = -(selection?.budgetRemainingCents ?? 0);
  const alternativePan = options.find((item) => item.id === quantityAlternative?.panId);

  return (
    <section className="plan" aria-labelledby="plan-title">
      <div className="section-head">
        <h2 id="plan-title">Votre plan</h2>
        <span className="section-meta">
          {selection ? `Moule ${selection.brand} · ${selection.capacity} empreintes`
            : ownsPan && request.ownedPanCapacity ? `Votre moule · ${request.ownedPanCapacity} empreintes`
            : "Aucun moule retenu"}
        </span>
      </div>

      {oven && (
        <dl className="stats">
          <Stat label="À préparer" value={String(request.quantity)} unit={request.quantity === 1 ? "pièce" : "pièces"} />
          <Stat
            label="Fournées"
            value={String(oven.batches)}
            detail={capacity ? batchSplit(request.quantity, capacity, oven) : undefined}
          />
          <Stat
            label="Au four"
            value={ovenTime(oven)}
            detail={request.maxBakeMinutes !== null ? <TimeChip oven={oven} limit={request.maxBakeMinutes} /> : undefined}
          />
          <Stat
            label="Dépense moule"
            value={panCostCents === null ? "—" : euros(panCostCents)}
            detail={budgetOverrun > 0
              ? <BudgetWarning overrun={budgetOverrun} />
              : ownsPan && !selection ? <span className="chip good">Votre moule</span> : undefined}
          />
        </dl>
      )}

      {oven && capacity ? (
        <BatchDiagram quantity={request.quantity} capacity={capacity} oven={oven} />
      ) : (
        <p className="plan-empty">
          {ownsPan && !request.ownedPanCapacity
            ? "Indiquez le nombre d’empreintes de votre moule pour calculer les fournées."
            : request.budgetCents === null
              ? "Aucun moule du catalogue ne permet de cuire cette quantité dans le temps prévu."
              : "Aucun moule du catalogue ne respecte à la fois votre budget et votre limite de cuisson."}
        </p>
      )}

      {quantityAlternative && (
        <div className="suggestion">
          <div>
            <strong>Préparer moins pour tenir {request.maxBakeMinutes} min au four</strong>
            <p>
              Jusqu’à {quantityAlternative.quantity} pièces {alternativePan ? `avec le moule ${alternativePan.brand} à ${euros(alternativePan.priceCents)}` : "avec votre moule"}. Les ingrédients sont recalculés.
            </p>
          </div>
          <button className="button accent" type="button" disabled={disabled} onClick={() => onRevise({
            quantity: quantityAlternative.quantity,
            selectedPanId: quantityAlternative.panId || undefined,
          })}>
            Préparer {quantityAlternative.quantity} pièces
          </button>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, unit, detail }: {
  label: string;
  value: string;
  unit?: string;
  detail?: ReactNode;
}) {
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd>
        <span className="stat-value">{value}</span>
        {unit && <span className="stat-unit"> {unit}</span>}
      </dd>
      {detail && <dd className="stat-detail">{detail}</dd>}
    </div>
  );
}

function batchSplit(quantity: number, capacity: number, oven: OvenPlan) {
  if (oven.batches === 1) return `${quantity} d’un coup`;
  if (oven.lastBatchPieces === capacity) return `${oven.batches} × ${capacity}`;
  return `${oven.batches - 1} × ${capacity} + ${oven.lastBatchPieces}`;
}
