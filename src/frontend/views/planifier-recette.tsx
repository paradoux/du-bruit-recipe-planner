import { useEffect } from "react";
import { useOpenExternal, useUser } from "skybridge/web";
import { MadeleineShell } from "../components/MadeleineShell.js";
import { RecipeCard } from "../components/RecipeCard.js";
import { useRecipePlan } from "../hooks/useRecipePlan.js";
import "../recipe.css";

export default function RecipeView() {
  const { theme } = useUser();
  const openExternal = useOpenExternal();
  const { plan, images, isPending, isError, updatePlan } = useRecipePlan();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  if (!plan) {
    return (
      <div className="loading" role="status">
        <MadeleineShell filled />
        <span>Préparation de votre fiche…</span>
      </div>
    );
  }

  return (
    <RecipeCard
      plan={plan}
      images={images}
      isPending={isPending}
      isError={isError}
      onUpdate={updatePlan}
      onOpen={(url) => openExternal(url, { redirectUrl: false })}
    />
  );
}
