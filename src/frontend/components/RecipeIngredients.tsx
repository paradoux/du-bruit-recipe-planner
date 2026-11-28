import type { RecipePlan } from "../../shared/contract.js";
import { plural } from "../formatting.js";

const amount = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const sauceSuffix = " (sauce)";

export function RecipeIngredients({ recipe, quantity, onOpen }: {
  recipe: RecipePlan["recipe"];
  quantity: number;
  onOpen: (url: string) => void;
}) {
  return (
    <section className="ingredients" aria-labelledby="ingredients-title">
      <div className="section-head">
        <h2 id="ingredients-title">Ingrédients</h2>
        <span className="section-meta">Pour {plural(quantity, "pièce", "pièces")}</span>
      </div>
      <Ingredients items={recipe.ingredients} />
      <button className="text-link" type="button" onClick={() => onOpen(recipe.url)}>
        Voir les étapes de la recette <span aria-hidden="true">↗</span>
      </button>
    </section>
  );
}

function Ingredients({ items }: { items: RecipePlan["recipe"]["ingredients"] }) {
  const base = items.filter((item) => !item.name.endsWith(sauceSuffix));
  const sauce = items
    .filter((item) => item.name.endsWith(sauceSuffix))
    .map((item) => ({ ...item, name: item.name.slice(0, -sauceSuffix.length) }));

  return (
    <>
      <IngredientList items={base} />
      {sauce.length > 0 && (
        <>
          <h3 className="subhead">Sauce</h3>
          <IngredientList items={sauce} />
        </>
      )}
    </>
  );
}

function IngredientList({ items }: { items: RecipePlan["recipe"]["ingredients"] }) {
  return (
    <ul className="ingredient-list">
      {items.map((item) => (
        <li key={item.name}>
          <span className="qty" data-to-taste={item.amount === undefined}>
            {item.amount === undefined ? "Au goût" : `${amount.format(item.amount)} ${item.unit ?? ""}`.trim()}
          </span>
          <span className="name">{item.name}</span>
        </li>
      ))}
    </ul>
  );
}
