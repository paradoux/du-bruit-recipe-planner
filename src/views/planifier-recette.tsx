import { useState, type FormEvent } from "react";
import { useOpenExternal } from "skybridge/web";
import { useCallTool, useToolInfo } from "../helpers.js";
import type { PlanInput, RecipePlan } from "../contract.js";
import "./recipe.css";

type Images = {
  recipeImage?: string;
  panImages?: Record<string, string>;
};

const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const amount = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

function euros(cents: number) {
  return money.format(cents / 100);
}

function batches(count: number) {
  return count === 1 ? "1 fournée" : `${count} fournées`;
}

function ovenTime(oven: NonNullable<RecipePlan["oven"]>) {
  const { minMinutes, maxMinutes } = oven;
  return minMinutes === maxMinutes ? `${maxMinutes} min` : `${minMinutes}–${maxMinutes} min`;
}

export default function RecipeView() {
  const { output, responseMetadata } = useToolInfo<"planifier-recette">();
  const { callTool, data, isPending, isError } = useCallTool("planifier-recette");
  const [revision, setRevision] = useState<{ plan: RecipePlan; images: Images }>();
  const plan = revision?.plan ?? output;
  const images = revision?.images ?? responseMetadata ?? {};

  function update(request: PlanInput) {
    callTool(request, {
      onSuccess(result) {
        if (!result.isError && result.structuredContent) {
          setRevision({ plan: result.structuredContent as RecipePlan, images: (result.meta ?? {}) as Images });
        }
      },
    });
  }

  if (!plan) {
    return <div className="status" role="status">Préparation de votre fiche…</div>;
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
  const missing = equipment.filter((item) => !(item.covered ?? item.owned)).length;
  const selection = options.find((item) => item.id === plan.selectedPanId);
  const ownedPanTooSlow = (ownedOven?.timeRemainingMinutes ?? 0) < 0;
  const catalogFitsBudget = options.some((item) => item.withinBudget);
  const catalogFitsBoth = options.some((item) => item.withinBudget && (item.oven.timeRemainingMinutes ?? 0) >= 0);
  const alternativePan = options.find((item) => item.id === quantityAlternative?.panId);

  function revise(patch: Partial<PlanInput>) {
    update({ ...request, ...patch });
  }

  function toggleEquipment(id: PlanInput["ownedEquipment"][number], checked: boolean) {
    const ownedEquipment = checked
      ? [...new Set([...request.ownedEquipment, id])]
      : request.ownedEquipment.filter((item) => item !== id);
    revise({ ownedEquipment, ...(id === "pan" ? { ownedPanCapacity: undefined, selectedPanId: undefined } : {}) });
  }

  function changeConstraints(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const budget = String(values.get("budget") ?? "").trim();
    const ovenLimit = String(values.get("oven-limit") ?? "").trim();
    revise({
      quantity: Number(values.get("quantity")),
      budgetCents: budget === "" ? null : Math.round(Number(budget) * 100),
      maxBakeMinutes: ovenLimit === "" ? null : Number(ovenLimit),
      selectedPanId: undefined,
    });
  }

  function open(url: string) {
    openExternal(url, { redirectUrl: false });
  }

  return (
    <main className="planner" lang="fr">
      <header className="masthead">
        <span className="wordmark">Du Bruit dans la Cuisine</span>
        <span className="masthead-label">Conseil cuisine</span>
      </header>

      <section className="hero" aria-labelledby="recipe-title">
        <div className="hero-copy">
          <p className="eyebrow">Votre fiche de préparation</p>
          <h1 id="recipe-title">{recipe.title}</h1>
          <p className="recipe-description">{recipe.description}</p>
          <div className="hero-facts">
            <span>{request.quantity} {request.quantity === 1 ? "pièce" : "pièces"}</span>
            {plan.oven ? (
              <><span>{batches(plan.oven.batches)}</span><span>{ovenTime(plan.oven)} au four</span></>
            ) : <span>{recipe.duration} pour la recette de base</span>}
          </div>
        </div>
        {images.recipeImage && <img className="hero-image" src={images.recipeImage} alt="" />}
      </section>

      <div className="body" aria-busy={isPending}>
        <fieldset className="controls" disabled={isPending}>
          <legend className="sr-only">Paramètres de la recette</legend>
          <div className="control-grid">
            <div className="field">
              <label htmlFor="recipe-choice">Recette</label>
              <select id="recipe-choice" value={request.recipeId}
                onChange={(event) => revise({ recipeId: event.target.value as PlanInput["recipeId"], selectedPanId: undefined })}>
                <option value="feta-basilic">Feta & basilic</option>
                <option value="lemon-curd">Lemon curd</option>
              </select>
            </div>
            <form key={`${request.quantity}-${request.budgetCents}-${request.maxBakeMinutes}`} onSubmit={changeConstraints}>
              <label className="field">
                <span>Quantité</span>
                <input name="quantity" type="number" min={1} max={120} step={1}
                  defaultValue={request.quantity} required />
              </label>
              <label className="field">
                <span>Budget moule (€)</span>
                <input name="budget" type="number" min={0} max={1_000} step={0.01}
                  defaultValue={request.budgetCents === null ? "" : request.budgetCents / 100} placeholder="Libre" />
              </label>
              <label className="field">
                <span>Max. au four (min)</span>
                <input name="oven-limit" type="number" min={1} max={600} step={1}
                  defaultValue={request.maxBakeMinutes ?? ""} placeholder="Libre" />
              </label>
              <button className="button update" type="submit">Actualiser</button>
            </form>
          </div>
        </fieldset>

        <div className="feedback" aria-live="polite">
          {isPending && <p>Actualisation de la fiche…</p>}
          {isError && <p role="alert">La fiche n’a pas pu être actualisée. Réessayez.</p>}
        </div>

        <div className="planning">
          <section className="ingredients" aria-labelledby="ingredients-title">
            <h2 id="ingredients-title">Ingrédients</h2>
            <ul>
              {recipe.ingredients.map((item) => (
                <li key={item.name}>
                  <span>{item.name}</span>
                  <strong>{item.amount === undefined ? "Au goût" : `${amount.format(item.amount)} ${item.unit ?? ""}`.trim()}</strong>
                </li>
              ))}
            </ul>
            <button className="text-link" onClick={() => open(recipe.url)}>Voir les étapes de la recette ↗</button>
          </section>
          <section className="equipment" aria-labelledby="equipment-title">
            <div className="section-heading">
              <h2 id="equipment-title">Votre matériel</h2>
              <span>{missing === 0 ? "Matériel complet" : `${missing} à vérifier`}</span>
            </div>
            <fieldset disabled={isPending}>
              <legend>Cochez ce que vous avez déjà.</legend>
              {equipment.map(({ id, label, owned, substitute, suggestion }) => (
                <div className="equipment-item" key={id}>
                  <label className="check-line">
                    <input type="checkbox" checked={owned}
                      onChange={(event) => toggleEquipment(id, event.target.checked)} />
                    <span>{label}</span>
                    {owned ? <small>Déjà à la maison</small> : substitute?.owned && <small>Substitut disponible</small>}
                  </label>
                  {!owned && substitute && (
                    <div className="equipment-detail">
                      <label className="substitute-line">
                        <input type="checkbox" checked={substitute.owned}
                          onChange={(event) => toggleEquipment(substitute.id, event.target.checked)} />
                        <span>J’ai {substitute.label}</span>
                      </label>
                      {substitute.owned && <p>{substitute.tip}</p>}
                    </div>
                  )}
                  {suggestion && (
                    <div className="equipment-product">
                      <button className="text-link" type="button" onClick={() => open(suggestion.url)}>
                        {suggestion.name} ↗
                      </button>
                      <span>{euros(suggestion.priceCents)}</span>
                    </div>
                  )}
                </div>
              ))}
              {ownsPan && (
                <form className="capacity" key={request.ownedPanCapacity ?? 0} onSubmit={(event) => {
                  event.preventDefault();
                  const value = new FormData(event.currentTarget).get("capacity");
                  revise({ ownedPanCapacity: value ? Number(value) : undefined, selectedPanId: undefined });
                }}>
                  <label className="field">
                    <span>Empreintes de votre moule</span>
                    <input type="number" name="capacity" min={1} max={48} step={1}
                      placeholder="Ex. 8" defaultValue={request.ownedPanCapacity ?? ""} />
                  </label>
                  <button className="button" type="submit">Calculer</button>
                </form>
              )}
            </fieldset>
          </section>
        </div>

        <section className="pan-section" aria-labelledby="pan-title">
          <div className="section-heading">
            <h2 id="pan-title">{ownsPan ? "Votre moule" : "Comparer les moules"}</h2>
            <span>
              {request.budgetCents !== null && <>Budget {euros(request.budgetCents)}</>}
              {request.budgetCents !== null && request.maxBakeMinutes !== null && " · "}
              {request.maxBakeMinutes !== null && <>{request.maxBakeMinutes} min max. au four</>}
            </span>
          </div>
          {ownsPan && (
            <div className="note owned-plan">
              {ownedOven ? (
                <>
                  <p>{batches(ownedOven.batches)} avec votre moule de {request.ownedPanCapacity} empreintes · {ovenTime(ownedOven)} au four.</p>
                  {ownedPanTooSlow && <p>Comptez jusqu’à {-(ownedOven.timeRemainingMinutes ?? 0)} min de plus que votre limite.</p>}
                </>
              ) : <p>Indiquez le nombre d’empreintes de votre moule pour calculer les fournées.</p>}
              <p>Dépense avec votre moule <strong>{euros(0)}</strong></p>
              {selection && (
                <button className="text-link" disabled={isPending} onClick={() => revise({ selectedPanId: undefined })}>
                  Revenir à mon moule
                </button>
              )}
            </div>
          )}
          {quantityAlternative && (
            <div className="note quantity-alternative">
              <div>
                <strong>Préparer moins pour tenir le délai</strong>
                <p>Jusqu’à {quantityAlternative.quantity} pièces {alternativePan ? `avec le moule ${alternativePan.brand}` : "avec votre moule"} en {request.maxBakeMinutes} min au four.</p>
              </div>
              <button className="button" type="button" disabled={isPending} onClick={() => revise({
                quantity: quantityAlternative.quantity,
                selectedPanId: quantityAlternative.panId || undefined,
              })}>
                Préparer {quantityAlternative.quantity} pièces
              </button>
            </div>
          )}
          {(!ownsPan || ownedPanTooSlow) && (
            <>
              {ownsPan && <h3>Comparer les moules</h3>}
              {!catalogFitsBudget ? (
                <p className="note" role="status">Les deux moules proposés dépassent votre budget.</p>
              ) : !catalogFitsBoth && (
                <p className="note" role="status">
                  {request.budgetCents === null
                    ? "Aucun moule du catalogue ne permet de cuire cette quantité dans le temps prévu."
                    : "Aucun moule du catalogue ne respecte à la fois votre budget et votre limite de cuisson."}
                </p>
              )}
              <fieldset className="options" disabled={isPending}>
                <legend className="sr-only">Choisissez un moule</legend>
                {options.map((option) => (
                  <label className="option" key={option.id} data-selected={plan.selectedPanId === option.id}>
                    <input type="radio" name="pan" checked={plan.selectedPanId === option.id}
                      onChange={() => revise({ selectedPanId: option.id })} />
                    {images.panImages?.[option.id] && <img src={images.panImages[option.id]} alt="" />}
                    <span className="option-detail">
                      <span className="option-brand">{option.brand}</span>
                      <strong>{option.capacity} empreintes</strong>
                      <span>{option.material} · {batches(option.batches)} · {ovenTime(option.oven)} au four</span>
                      {!option.withinBudget && (
                        <span className="over-budget">Hors budget de {euros(-(option.budgetRemainingCents ?? 0))}</span>
                      )}
                      {(option.oven.timeRemainingMinutes ?? 0) < 0 && (
                        <span className="over-budget">Jusqu’à {-(option.oven.timeRemainingMinutes ?? 0)} min au-delà de la limite</span>
                      )}
                    </span>
                    <strong className="price">{euros(option.priceCents)}</strong>
                  </label>
                ))}
              </fieldset>
            </>
          )}

          {selection && (
            <div className="handoff">
              <div>
                <span className="handoff-label">Moule sélectionné</span>
                <strong>{selection.brand} · {batches(selection.batches)}</strong>
                {selection.budgetRemainingCents !== null && (
                  <span className="budget-difference">
                    {selection.budgetRemainingCents >= 0
                      ? `${euros(selection.budgetRemainingCents)} de marge`
                      : `${euros(-selection.budgetRemainingCents)} au-dessus du budget`}
                  </span>
                )}
              </div>
              <button className="button primary" onClick={() => open(selection.url)} disabled={isPending}>
                Voir le moule ↗
              </button>
            </div>
          )}
          {plan.oven && plan.oven.batches > 1 &&
            plan.oven.lastBatchPieces < (selection?.capacity ?? request.ownedPanCapacity ?? 0) && (
              <p className="oven-assumption">Prévoir {plan.oven.lastBatchPieces} {plan.oven.lastBatchPieces === 1 ? "pièce" : "pièces"} pour la dernière fournée.</p>
            )}
          <p className="oven-assumption">Temps au four estimé pour des fournées successives, four préchauffé. Prévoir du temps pour la préparation, le démoulage et le refroidissement.</p>
        </section>

        <footer>Prototype d’étude · Prix indicatifs, à vérifier sur le site de l’enseigne.</footer>
      </div>
    </main>
  );
}
