import type { OvenPlan } from "../recipe-plan.js";
import { euros, overTime } from "../formatting.js";

export function TimeChip({ oven, limit }: { oven: OvenPlan; limit: number }) {
  const over = overTime(oven);
  return over > 0
    ? <span className="chip bad">+{over} min sur {limit} min</span>
    : <span className="chip good">Tient en {limit} min</span>;
}

export function BudgetWarning({ overrun }: { overrun: number }) {
  return <span className="chip bad">+{euros(overrun)} sur le budget</span>;
}
