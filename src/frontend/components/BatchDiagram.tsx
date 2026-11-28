import type { OvenPlan } from "../recipe-plan.js";
import { batches, plural } from "../formatting.js";
import { MadeleineShell } from "./MadeleineShell.js";

const MAX_BATCH_ROWS = 6;

export function BatchDiagram({ quantity, capacity, oven }: { quantity: number; capacity: number; oven: OvenPlan }) {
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
                  <MadeleineShell key={cavity} filled={cavity < pieces} />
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
