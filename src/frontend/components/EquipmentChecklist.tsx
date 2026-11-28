import type { RecipePlan } from "../../shared/contract.js";
import type { OwnedEquipmentId } from "../recipe-plan.js";
import { euros } from "../formatting.js";

type EquipmentItem = RecipePlan["equipment"][number];

export function EquipmentChecklist({ equipment, disabled, onOwnershipChange, onOpen }: {
  equipment: EquipmentItem[];
  disabled: boolean;
  onOwnershipChange: (id: OwnedEquipmentId, owned: boolean) => void;
  onOpen: (url: string) => void;
}) {
  const tools = equipment.filter((item) => item.id !== "pan");
  const missing = tools.filter((item) => !item.covered).length;

  return (
    <section className="tools" aria-labelledby="tools-title">
      <div className="section-head">
        <h2 id="tools-title">Ustensiles</h2>
        <span className={`chip ${missing === 0 ? "good" : "neutral"}`}>
          {missing === 0 ? "Tout est prêt" : `${missing} à prévoir`}
        </span>
      </div>
      <fieldset disabled={disabled}>
        <legend className="hint">Cochez ce que vous avez déjà.</legend>
        <ul className="tool-list">
          {tools.map((item) => (
            <EquipmentRow key={item.id} item={item} onOwnershipChange={onOwnershipChange} onOpen={onOpen} />
          ))}
        </ul>
      </fieldset>
    </section>
  );
}

function EquipmentRow({ item, onOwnershipChange, onOpen }: {
  item: EquipmentItem;
  onOwnershipChange: (id: OwnedEquipmentId, owned: boolean) => void;
  onOpen: (url: string) => void;
}) {
  const { substitute, suggestion } = item;
  const usingSubstitute = !item.owned && substitute?.owned;

  return (
    <li className="tool" data-covered={item.covered}>
      <label className="check">
        <input type="checkbox" checked={item.owned} onChange={(event) => onOwnershipChange(item.id, event.target.checked)} />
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
                onChange={(event) => onOwnershipChange(substitute.id, event.target.checked)} />
              <span className="check-box" aria-hidden="true" />
              <span className="check-label">J’ai {substitute.label}</span>
            </label>
          )}
          {substitute?.owned && <p className="tip">{substitute.tip}</p>}
          {suggestion && (
            <button className="product-link" type="button" onClick={() => onOpen(suggestion.url)}>
              <span>{suggestion.name}</span>
              <span className="product-price">{euros(suggestion.priceCents)} <span aria-hidden="true">↗</span></span>
            </button>
          )}
        </div>
      )}
    </li>
  );
}
