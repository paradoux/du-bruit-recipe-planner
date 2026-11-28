import type { PlanInput, RecipePlan } from "../../shared/contract.js";

const recipes: { id: PlanInput["recipeId"]; label: string; note: string }[] = [
  { id: "feta-basilic", label: "Feta & basilic", note: "Salée" },
  { id: "lemon-curd", label: "Lemon curd", note: "Sucrée" },
];

export function RecipeHero({ recipe, image, disabled, onRecipeChange }: {
  recipe: RecipePlan["recipe"];
  image?: string;
  disabled: boolean;
  onRecipeChange: (id: PlanInput["recipeId"]) => void;
}) {
  return (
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
              aria-checked={recipe.id === item.id}
              disabled={disabled}
              onClick={() => recipe.id !== item.id && onRecipeChange(item.id)}
            >
              <span>{item.label}</span>
              <small>{item.note}</small>
            </button>
          ))}
        </div>
      </div>
      {image && (
        <figure className="hero-photo">
          <img src={image} alt="" />
        </figure>
      )}
    </header>
  );
}
