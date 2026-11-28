import { useState, type FormEvent } from "react";
import type { PlanInput } from "../../shared/contract.js";

export function PlanSettings({ request, disabled, onSubmit }: {
  request: PlanInput;
  disabled: boolean;
  onSubmit: (patch: Partial<PlanInput>) => void;
}) {
  const initialValues = {
    quantity: String(request.quantity),
    budget: request.budgetCents === null ? "" : String(request.budgetCents / 100),
    oven: request.maxBakeMinutes === null ? "" : String(request.maxBakeMinutes),
  };
  const [values, setValues] = useState(initialValues);
  const requestKey = `${initialValues.quantity}|${initialValues.budget}|${initialValues.oven}`;
  const [previousRequestKey, setPreviousRequestKey] = useState(requestKey);
  if (previousRequestKey !== requestKey) {
    setPreviousRequestKey(requestKey);
    setValues(initialValues);
  }
  const dirty = values.quantity !== initialValues.quantity || values.budget !== initialValues.budget || values.oven !== initialValues.oven;

  function stepQuantity(delta: number) {
    const current = Number(values.quantity) || 0;
    const next = Math.min(120, Math.max(1, current + delta));
    setValues({ ...values, quantity: String(next) });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
    <form className="settings" onSubmit={handleSubmit}>
      <fieldset disabled={disabled}>
        <legend className="sr-only">Quantité et limites</legend>
        <div className="field">
          <label htmlFor="quantity">Quantité</label>
          <div className="stepper">
            <button type="button" aria-label="Retirer une pièce" onClick={() => stepQuantity(-1)}>−</button>
            <input id="quantity" name="quantity" type="number" inputMode="numeric" min={1} max={120} step={1} required
              value={values.quantity} onChange={(event) => setValues({ ...values, quantity: event.target.value })} />
            <button type="button" aria-label="Ajouter une pièce" onClick={() => stepQuantity(1)}>+</button>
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
