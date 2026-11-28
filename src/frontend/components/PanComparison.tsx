import type { PlanInput, RecipePlan } from "../../shared/contract.js";
import type { PanOption, RecipeImages } from "../recipe-plan.js";
import { euros, ovenTime, overTime } from "../formatting.js";
import { OwnedPan } from "./OwnedPan.js";
import { BudgetWarning, TimeChip } from "./PlanWarnings.js";

export function PanComparison({
  plan, ownsPan, selection, panImages, disabled, onOwnershipChange, onRevise, onOpen,
}: {
  plan: Pick<RecipePlan, "request" | "options" | "ownedOven">;
  ownsPan: boolean;
  selection?: PanOption;
  panImages?: RecipeImages["panImages"];
  disabled: boolean;
  onOwnershipChange: (owned: boolean) => void;
  onRevise: (patch: Partial<PlanInput>) => void;
  onOpen: (url: string) => void;
}) {
  const { request, options, ownedOven } = plan;
  const ownedPanTooSlow = ownedOven !== null && overTime(ownedOven) > 0;
  const scale = Math.max(request.maxBakeMinutes ?? 0, ...options.map((option) => option.oven.maxMinutes));

  return (
    <section className="pans" aria-labelledby="pan-title">
      <div className="section-head">
        <h2 id="pan-title">Moule à madeleines</h2>
        <label className="switch">
          <input type="checkbox" checked={ownsPan} disabled={disabled}
            onChange={(event) => onOwnershipChange(event.target.checked)} />
          <span className="switch-track" aria-hidden="true" />
          <span>J’en ai déjà un</span>
        </label>
      </div>

      {ownsPan && (
        <OwnedPan
          capacity={request.ownedPanCapacity}
          ownedOven={ownedOven}
          tooSlow={ownedPanTooSlow}
          hasSelection={Boolean(selection)}
          disabled={disabled}
          onRevise={onRevise}
        />
      )}

      {(!ownsPan || ownedPanTooSlow) && (
        <>
          {ownsPan && <h3 className="subhead">Ou choisir un moule plus grand</h3>}
          <fieldset className="options" disabled={disabled}>
            <legend className="sr-only">Choisissez un moule</legend>
            {options.map((option) => (
              <PanCard
                key={option.id}
                option={option}
                image={panImages?.[option.id]}
                selected={selection?.id === option.id}
                limit={request.maxBakeMinutes}
                scale={scale}
                onSelect={() => onRevise({ selectedPanId: option.id })}
              />
            ))}
          </fieldset>
        </>
      )}

      {selection && (
        <div className="handoff">
          <div className="handoff-text">
            <span className="eyebrow">Moule retenu</span>
            <strong>{selection.brand} · {selection.capacity} empreintes · {euros(selection.priceCents)}</strong>
            <span>Prix et disponibilité à jour sur le site.</span>
          </div>
          <button className="button primary" type="button" onClick={() => onOpen(selection.url)} disabled={disabled}>
            Voir le moule <span aria-hidden="true">↗</span>
          </button>
        </div>
      )}
    </section>
  );
}

function PanCard({ option, image, selected, limit, scale, onSelect }: {
  option: PanOption;
  image?: string;
  selected: boolean;
  limit: number | null;
  scale: number;
  onSelect: () => void;
}) {
  const over = overTime(option.oven);
  const budgetOverrun = -(option.budgetRemainingCents ?? 0);
  const percent = (minutes: number) => `${Math.min(100, (minutes / scale) * 100)}%`;

  return (
    <label className="pan" data-selected={selected}>
      <input className="sr-only" type="radio" name="pan" checked={selected} onChange={onSelect} />
      <span className="pan-photo">
        {image && <img src={image} alt="" />}
        {selected && <span className="pan-check">Retenu</span>}
      </span>
      <span className="pan-body">
        <span className="pan-head">
          <span>
            <span className="eyebrow">{option.brand} · {option.material}</span>
            <strong className="pan-name">{option.capacity} empreintes</strong>
          </span>
          <strong className="price">{euros(option.priceCents)}</strong>
        </span>

        <span className="pan-metrics">
          <span><b>{option.batches}</b> {option.batches === 1 ? "fournée" : "fournées"}</span>
          <span><b>{ovenTime(option.oven)}</b> au four</span>
        </span>

        <span className="oven-bar" aria-hidden="true">
          <span className="oven-range" data-over={over > 0}
            style={{ left: percent(option.oven.minMinutes), width: `calc(${percent(option.oven.maxMinutes)} - ${percent(option.oven.minMinutes)})` }} />
          <span className="oven-fill" data-over={over > 0} style={{ width: percent(option.oven.minMinutes) }} />
          {limit !== null && <span className="oven-limit" style={{ left: percent(limit) }} />}
        </span>

        {(budgetOverrun > 0 || limit !== null) && (
          <span className="pan-chips">
            {budgetOverrun > 0 && <BudgetWarning overrun={budgetOverrun} />}
            {limit !== null && <TimeChip oven={option.oven} limit={limit} />}
          </span>
        )}
      </span>
    </label>
  );
}
