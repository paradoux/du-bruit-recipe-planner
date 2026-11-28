import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useOpenExternal, useUser } from "skybridge/web";
import { useCallTool, useToolInfo } from "../helpers.js";
import type { PlanInput, RecipePlan } from "../contract.js";
import "./recipe.css";

type Images = {
  recipeImage?: string;
  panImages?: Record<string, string>;
};

type Oven = NonNullable<RecipePlan["oven"]>;
type PanOption = RecipePlan["options"][number];
type EquipmentItem = RecipePlan["equipment"][number];
type OwnedId = PlanInput["ownedEquipment"][number];

const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const amount = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const MAX_BATCH_ROWS = 6;

const recipes: { id: PlanInput["recipeId"]; label: string; note: string }[] = [
  { id: "feta-basilic", label: "Feta & basilic", note: "Salée" },
  { id: "lemon-curd", label: "Lemon curd", note: "Sucrée" },
];

function euros(cents: number) {
  return money.format(cents / 100);
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function batches(count: number) {
  return plural(count, "fournée", "fournées");
}

function ovenTime(oven: Oven) {
  const { minMinutes, maxMinutes } = oven;
  return minMinutes === maxMinutes ? `${maxMinutes} min` : `${minMinutes}–${maxMinutes} min`;
}

function overTime(oven: Oven) {
  return Math.max(0, -(oven.timeRemainingMinutes ?? 0));
}

export default function RecipeView() {
  const { output, responseMetadata } = useToolInfo<"planifier-recette">();
  const { callTool, data, isPending, isError } = useCallTool("planifier-recette");
  const { theme } = useUser();
  const [revision, setRevision] = useState<{ plan: RecipePlan; images: Images }>();
  const plan = revision?.plan ?? output;
  const images = revision?.images ?? responseMetadata ?? {};

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function update(request: PlanInput) {
    callTool(request, {
      onSuccess(result) {
        if (!result.isError && result.structuredContent) {
          // Some hosts omit metadata on view-initiated calls; keep the last known images.
          const fresh = (result.meta ?? {}) as Images;
          setRevision({
            plan: result.structuredContent as RecipePlan,
            images: {
              recipeImage: fresh.recipeImage ?? (request.recipeId === plan?.request.recipeId ? images.recipeImage : undefined),
              panImages: { ...images.panImages, ...fresh.panImages },
            },
          });
        }
      },
    });
  }

  if (!plan) {
    return (
      <div className="loading" role="status">
        <Shell filled />
        <span>Préparation de votre fiche…</span>
      </div>
    );
  }

  return (
    <RecipeCard
      plan={plan}
      images={images}
      isPending={isPending}
      isError={isError || Boolean(data?.isError)}
      update={update}
    />
  );
}

function RecipeCard({ plan, images, isPending, isError, update }: {
  plan: RecipePlan;
  images: Images;
  isPending: boolean;
  isError: boolean;
  update: (request: PlanInput) => void;
}) {
  const openExternal = useOpenExternal();
  const { request, recipe, equipment, options, ownedOven, quantityAlternative } = plan;
  const ownsPan = request.ownedEquipment.includes("pan");
  const selection = options.find((item) => item.id === plan.selectedPanId);
  const ownedPanTooSlow = ownedOven ? overTime(ownedOven) > 0 : false;
  const alternativePan = options.find((item) => item.id === quantityAlternative?.panId);
  const tools = equipment.filter((item) => item.id !== "pan");
  const missing = tools.filter((item) => !item.covered).length;
  const capacity = selection?.capacity ?? (ownsPan ? request.ownedPanCapacity : undefined);

  function revise(patch: Partial<PlanInput>) {
    update({ ...request, ...patch });
  }

  function setOwned(id: OwnedId, owned: boolean) {
    const ownedEquipment = owned
      ? [...request.ownedEquipment.filter((item) => item !== id), id]
      : request.ownedEquipment.filter((item) => item !== id);
    revise({ ownedEquipment, ...(id === "pan" ? { ownedPanCapacity: undefined, selectedPanId: undefined } : {}) });
  }

  function open(url: string) {
    openExternal(url, { redirectUrl: false });
  }

  return (
    <main className="planner" lang="fr" aria-busy={isPending}>
      <div className="progress" data-active={isPending} aria-hidden="true" />

      <header className="hero">
        <div className="hero-text">
          <p className="brand">
            <span className="brand-name">Du Bruit dans la Cuisine</span>
            <span className="brand-tag">Fiche de préparation</span>
          </p>
          <h1>{recipe.title}</h1>
          <p className="lede">{recipe.description}</p>
          <div className="recipe-switch" role="radiogroup" aria-label="Recette">
            {recipes.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={request.recipeId === item.id}
                disabled={isPending}
                onClick={() => request.recipeId !== item.id && revise({ recipeId: item.id, selectedPanId: undefined })}
              >
                <span>{item.label}</span>
                <small>{item.note}</small>
              </button>
            ))}
          </div>
        </div>
        {images.recipeImage && (
          <figure className="hero-photo">
            <img src={images.recipeImage} alt="" />
          </figure>
        )}
      </header>

      <Settings request={request} disabled={isPending} onSubmit={revise} />

      <div className="feedback" aria-live="polite">
        {isError && <p className="alert" role="alert">La fiche n’a pas pu être recalculée. Vérifiez les valeurs puis réessayez.</p>}
      </div>

      <section className="plan" aria-labelledby="plan-title">
        <div className="section-head">
          <h2 id="plan-title">Votre plan</h2>
          <span className="section-meta">
            {selection ? `Moule ${selection.brand} · ${selection.capacity} empreintes`
              : ownsPan && request.ownedPanCapacity ? `Votre moule · ${request.ownedPanCapacity} empreintes`
              : "Aucun moule retenu"}
          </span>
        </div>

        {plan.oven && (
        <dl className="stats">
          <Stat label="À préparer" value={String(request.quantity)} unit={request.quantity === 1 ? "pièce" : "pièces"} />
          <Stat
            label="Fournées"
            value={plan.oven ? String(plan.oven.batches) : "—"}
            detail={plan.oven && capacity ? batchSplit(request.quantity, capacity, plan.oven) : undefined}
          />
          <Stat
            label="Au four"
            value={plan.oven ? ovenTime(plan.oven) : "—"}
            detail={plan.oven && request.maxBakeMinutes !== null ? <TimeChip oven={plan.oven} limit={request.maxBakeMinutes} /> : undefined}
          />
          <Stat
            label="Dépense moule"
            value={plan.panCostCents === null ? "—" : euros(plan.panCostCents)}
            detail={selection && selection.budgetRemainingCents !== null
              ? <BudgetChip remaining={selection.budgetRemainingCents} />
              : ownsPan ? <span className="chip good">Votre moule</span> : undefined}
          />
        </dl>
        )}

        {plan.oven && capacity ? (
          <BatchDiagram quantity={request.quantity} capacity={capacity} oven={plan.oven} />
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
            <button className="button accent" type="button" disabled={isPending} onClick={() => revise({
              quantity: quantityAlternative.quantity,
              selectedPanId: quantityAlternative.panId || undefined,
            })}>
              Préparer {quantityAlternative.quantity} pièces
            </button>
          </div>
        )}
      </section>

      <section className="pans" aria-labelledby="pan-title">
        <div className="section-head">
          <h2 id="pan-title">Moule à madeleines</h2>
          <label className="switch">
            <input type="checkbox" checked={ownsPan} disabled={isPending}
              onChange={(event) => setOwned("pan", event.target.checked)} />
            <span className="switch-track" aria-hidden="true" />
            <span>J’en ai déjà un</span>
          </label>
        </div>

        {ownsPan && (
          <OwnedPan
            request={request}
            ownedOven={ownedOven}
            tooSlow={ownedPanTooSlow}
            hasSelection={Boolean(selection)}
            disabled={isPending}
            revise={revise}
          />
        )}

        {(!ownsPan || ownedPanTooSlow) && (
          <>
            {ownsPan && <h3 className="subhead">Ou choisir un moule plus grand</h3>}
            <fieldset className="options" disabled={isPending}>
              <legend className="sr-only">Choisissez un moule</legend>
              {options.map((option) => (
                <PanCard
                  key={option.id}
                  option={option}
                  image={images.panImages?.[option.id]}
                  selected={plan.selectedPanId === option.id}
                  limit={request.maxBakeMinutes}
                  scale={Math.max(request.maxBakeMinutes ?? 0, ...options.map((item) => item.oven.maxMinutes))}
                  hasBudget={request.budgetCents !== null}
                  onSelect={() => revise({ selectedPanId: option.id })}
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
            <button className="button primary" type="button" onClick={() => open(selection.url)} disabled={isPending}>
              Voir le moule <span aria-hidden="true">↗</span>
            </button>
          </div>
        )}
      </section>

      <div className="recipe">
        <section className="ingredients" aria-labelledby="ingredients-title">
          <div className="section-head">
            <h2 id="ingredients-title">Ingrédients</h2>
            <span className="section-meta">Pour {plural(request.quantity, "pièce", "pièces")}</span>
          </div>
          <Ingredients items={recipe.ingredients} />
          <button className="text-link" type="button" onClick={() => open(recipe.url)}>
            Voir les étapes de la recette <span aria-hidden="true">↗</span>
          </button>
        </section>

        <section className="tools" aria-labelledby="tools-title">
          <div className="section-head">
            <h2 id="tools-title">Ustensiles</h2>
            <span className={`chip ${missing === 0 ? "good" : "neutral"}`}>
              {missing === 0 ? "Tout est prêt" : `${missing} à prévoir`}
            </span>
          </div>
          <fieldset disabled={isPending}>
            <legend className="hint">Cochez ce que vous avez déjà.</legend>
            <ul className="tool-list">
              {tools.map((item) => (
                <Tool key={item.id} item={item} setOwned={setOwned} open={open} />
              ))}
            </ul>
          </fieldset>
        </section>
      </div>

      <footer className="footnote">
        {plan.oven && plan.oven.batches > 1 && capacity && plan.oven.lastBatchPieces < capacity && (
          <p>La dernière fournée compte {plural(plan.oven.lastBatchPieces, "pièce", "pièces")}.</p>
        )}
        <p>Temps au four estimé pour des fournées successives, four préchauffé. Prévoyez du temps pour la préparation, le démoulage et le refroidissement.</p>
        <p>Prototype d’étude · Prix indicatifs, à vérifier sur le site de l’enseigne.</p>
      </footer>
    </main>
  );
}

function Settings({ request, disabled, onSubmit }: {
  request: PlanInput;
  disabled: boolean;
  onSubmit: (patch: Partial<PlanInput>) => void;
}) {
  const initial = {
    quantity: String(request.quantity),
    budget: request.budgetCents === null ? "" : String(request.budgetCents / 100),
    oven: request.maxBakeMinutes === null ? "" : String(request.maxBakeMinutes),
  };
  const [values, setValues] = useState(initial);
  const resetKey = `${initial.quantity}|${initial.budget}|${initial.oven}`;
  const [lastKey, setLastKey] = useState(resetKey);
  if (lastKey !== resetKey) {
    setLastKey(resetKey);
    setValues(initial);
  }
  const dirty = values.quantity !== initial.quantity || values.budget !== initial.budget || values.oven !== initial.oven;

  function step(delta: number) {
    const current = Number(values.quantity) || 0;
    const next = Math.min(120, Math.max(1, current + delta));
    setValues({ ...values, quantity: String(next) });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const budget = values.budget.trim().replace(",", ".");
    const oven = values.oven.trim();
    onSubmit({
      quantity: Number(values.quantity),
      budgetCents: budget === "" ? null : Math.round(Number(budget) * 100),
      maxBakeMinutes: oven === "" ? null : Number(oven),
      selectedPanId: undefined,
    });
  }

  return (
    <form className="settings" onSubmit={submit}>
      <fieldset disabled={disabled}>
        <legend className="sr-only">Quantité et limites</legend>
        <div className="field">
          <label htmlFor="quantity">Quantité</label>
          <div className="stepper">
            <button type="button" aria-label="Retirer une pièce" onClick={() => step(-1)}>−</button>
            <input id="quantity" name="quantity" type="number" inputMode="numeric" min={1} max={120} step={1} required
              value={values.quantity} onChange={(event) => setValues({ ...values, quantity: event.target.value })} />
            <button type="button" aria-label="Ajouter une pièce" onClick={() => step(1)}>+</button>
          </div>
        </div>
        <div className="field">
          <label htmlFor="budget">Budget moule</label>
          <div className="affix">
            <input id="budget" name="budget" type="number" inputMode="decimal" min={0} max={1_000} step={0.01}
              placeholder="Libre" value={values.budget}
              onChange={(event) => setValues({ ...values, budget: event.target.value })} />
            <span aria-hidden="true">€</span>
          </div>
        </div>
        <div className="field">
          <label htmlFor="oven-limit">Temps au four max.</label>
          <div className="affix">
            <input id="oven-limit" name="oven-limit" type="number" inputMode="numeric" min={1} max={600} step={1}
              placeholder="Libre" value={values.oven}
              onChange={(event) => setValues({ ...values, oven: event.target.value })} />
            <span aria-hidden="true">min</span>
          </div>
        </div>
        <button className={`button ${dirty ? "primary" : "quiet"}`} type="submit" disabled={!dirty}>
          {disabled ? "Calcul…" : "Recalculer"}
        </button>
      </fieldset>
    </form>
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

function batchSplit(quantity: number, capacity: number, oven: Oven) {
  if (oven.batches === 1) return `${quantity} d’un coup`;
  if (oven.lastBatchPieces === capacity) return `${oven.batches} × ${capacity}`;
  return `${oven.batches - 1} × ${capacity} + ${oven.lastBatchPieces}`;
}

function TimeChip({ oven, limit }: { oven: Oven; limit: number }) {
  const over = overTime(oven);
  return over > 0
    ? <span className="chip bad">+{over} min sur {limit} min</span>
    : <span className="chip good">Tient en {limit} min</span>;
}

function BudgetChip({ remaining }: { remaining: number }) {
  return remaining >= 0
    ? <span className="chip good">{euros(remaining)} de marge</span>
    : <span className="chip bad">+{euros(-remaining)} sur le budget</span>;
}

function Shell({ filled }: { filled: boolean }) {
  return (
    <svg className="shell" data-filled={filled} viewBox="0 0 20 16" aria-hidden="true">
      <path className="shell-body" d="M10 15C6.6 15 3.2 13.1 1.8 9.8.7 7.1 1.6 3.6 4.4 2.2c3.2-1.5 8-1.5 11.2 0 2.8 1.4 3.7 4.9 2.6 7.6C16.8 13.1 13.4 15 10 15Z" />
      <path className="shell-ridges" d="M10 13.6 3.4 5M10 13.6 6.4 2.6M10 13.6V2M10 13.6l3.6-11M10 13.6 16.6 5" />
    </svg>
  );
}

function BatchDiagram({ quantity, capacity, oven }: { quantity: number; capacity: number; oven: Oven }) {
  const rows = Math.min(oven.batches, MAX_BATCH_ROWS);
  const hidden = oven.batches - rows;
  const perBatchMax = Math.round(oven.maxMinutes / oven.batches);
  const perBatchMin = Math.round(oven.minMinutes / oven.batches);
  const perBatch = perBatchMin === perBatchMax ? `${perBatchMax} min` : `${perBatchMin}–${perBatchMax} min`;

  return (
    <figure className="batches">
      <figcaption className="sr-only">
        {quantity} pièces en {batches(oven.batches)} dans un moule de {capacity} empreintes.
      </figcaption>
      <ol>
        {Array.from({ length: rows }, (_, index) => {
          const isLast = index === oven.batches - 1;
          const pieces = isLast ? oven.lastBatchPieces : capacity;
          return (
            <li key={index} className="batch">
              <span className="batch-label">
                <strong>Fournée {index + 1}</strong>
                <span>{plural(pieces, "pièce", "pièces")}</span>
              </span>
              <span className="tray">
                {Array.from({ length: capacity }, (_, cavity) => (
                  <Shell key={cavity} filled={cavity < pieces} />
                ))}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="batch-foot">
        {hidden > 0 && <span>+ {batches(hidden)} de plus · </span>}
        <span>Environ {perBatch} par fournée</span>
      </p>
    </figure>
  );
}

function OwnedPan({ request, ownedOven, tooSlow, hasSelection, disabled, revise }: {
  request: PlanInput;
  ownedOven: RecipePlan["ownedOven"];
  tooSlow: boolean;
  hasSelection: boolean;
  disabled: boolean;
  revise: (patch: Partial<PlanInput>) => void;
}) {
  return (
    <div className="owned" data-active={!hasSelection}>
      <form className="owned-form" key={request.ownedPanCapacity ?? 0} onSubmit={(event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("capacity");
        revise({ ownedPanCapacity: value ? Number(value) : undefined, selectedPanId: undefined });
      }}>
        <div className="field">
          <label htmlFor="capacity">Empreintes de votre moule</label>
          <div className="affix">
            <input id="capacity" type="number" name="capacity" inputMode="numeric" min={1} max={48} step={1}
              placeholder="Ex. 8" defaultValue={request.ownedPanCapacity ?? ""} disabled={disabled} required />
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
          <button className="text-link" type="button" disabled={disabled} onClick={() => revise({ selectedPanId: undefined })}>
            Revenir à mon moule
          </button>
        )}
      </div>
    </div>
  );
}

function PanCard({ option, image, selected, limit, scale, hasBudget, onSelect }: {
  option: PanOption;
  image?: string;
  selected: boolean;
  limit: number | null;
  scale: number;
  hasBudget: boolean;
  onSelect: () => void;
}) {
  const over = overTime(option.oven);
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

        <span className="pan-chips">
          {hasBudget && option.budgetRemainingCents !== null && <BudgetChip remaining={option.budgetRemainingCents} />}
          {limit !== null && <TimeChip oven={option.oven} limit={limit} />}
        </span>
      </span>
    </label>
  );
}

function Ingredients({ items }: { items: RecipePlan["recipe"]["ingredients"] }) {
  const sauceSuffix = " (sauce)";
  const base = items.filter((item) => !item.name.endsWith(sauceSuffix));
  const sauce = items.filter((item) => item.name.endsWith(sauceSuffix));

  const list = (rows: typeof items, strip: boolean) => (
    <ul className="ingredient-list">
      {rows.map((item) => (
        <li key={item.name}>
          <span className="qty" data-to-taste={item.amount === undefined}>
            {item.amount === undefined ? "Au goût" : `${amount.format(item.amount)} ${item.unit ?? ""}`.trim()}
          </span>
          <span className="name">{strip ? item.name.slice(0, -sauceSuffix.length) : item.name}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {list(base, false)}
      {sauce.length > 0 && (
        <>
          <h3 className="subhead">Sauce</h3>
          {list(sauce, true)}
        </>
      )}
    </>
  );
}

function Tool({ item, setOwned, open }: {
  item: EquipmentItem;
  setOwned: (id: OwnedId, owned: boolean) => void;
  open: (url: string) => void;
}) {
  const { substitute, suggestion } = item;
  const usingSubstitute = !item.owned && substitute?.owned;

  return (
    <li className="tool" data-covered={item.covered}>
      <label className="check">
        <input type="checkbox" checked={item.owned} onChange={(event) => setOwned(item.id, event.target.checked)} />
        <span className="check-box" aria-hidden="true" />
        <span className="check-label">{item.label}</span>
        {item.owned && <span className="tool-state">À la maison</span>}
        {usingSubstitute && <span className="tool-state">Avec {substitute.label}</span>}
      </label>
      {!item.owned && (substitute || suggestion) && (
        <div className="tool-help">
          {substitute && (
            <label className="check small">
              <input type="checkbox" checked={substitute.owned}
                onChange={(event) => setOwned(substitute.id, event.target.checked)} />
              <span className="check-box" aria-hidden="true" />
              <span className="check-label">J’ai {substitute.label}</span>
            </label>
          )}
          {substitute?.owned && <p className="tip">{substitute.tip}</p>}
          {suggestion && (
            <button className="product-link" type="button" onClick={() => open(suggestion.url)}>
              <span>{suggestion.name}</span>
              <span className="product-price">{euros(suggestion.priceCents)} <span aria-hidden="true">↗</span></span>
            </button>
          )}
        </div>
      )}
    </li>
  );
}
