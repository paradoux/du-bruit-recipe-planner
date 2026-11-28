# Du Bruit dans la Cuisine | Recipe planner

An MCP App proof of concept for shoppers who want to adapt a recipe and decide which bakeware they need. The French-language widget compares tins by price and oven time, including the tin the shopper already owns. When the requested quantity is too large for the available oven time, it can suggest a smaller plan that respects the budget.

- [Customer scope of work](SPEC.md)
- [Alpic Playground](https://du-bruit-recipe-plan-9e77d48a.alpic.live/try)
- [Hosted MCP endpoint](https://du-bruit-recipe-plan-9e77d48a.alpic.live/mcp)
- [Customer demo video](https://github.com/paradoux/du-bruit-recipe-planner/releases/tag/v1.1.0)

In the Playground, select **Que me manque-t-il pour pâtisser ?** to try the equipment checklist, or **24 madeleines en 30 min au four** for the time and budget walkthrough.

## Run locally

Prerequisites are Node.js 24, npm, and Go 1.25 or later. Run the commands from the repository root.

If you use nvm, run `nvm use` to select Node.js 24 from `.nvmrc`. If nvm reports that the version is missing, run `nvm install`, then `nvm use`. With any Node.js installer, confirm that `node -v` shows `v24.x` before installing dependencies.

```sh
npm ci
npm run dev
```

Open [Skybridge DevTools](http://localhost:3000/) and select **planifier-recette**. The Streamable HTTP MCP endpoint is [http://localhost:3000/mcp](http://localhost:3000/mcp). Local development requires zero environment variables or catalog credentials.

For a reproducible test, invoke the tool with:

```json
{
  "recipeId": "feta-basilic",
  "quantity": 24,
  "budgetCents": 2000,
  "ownedEquipment": ["bowl", "whisk"]
}
```

The initial plan selects the 12-cavity Patisse tin for two batches. Select the Lékué tin for three batches, then mark the tin as already owned and enter eight cavities to calculate three batches with a €0 tin cost.

For equipment suggestions, try the lemon curd recipe with `"ownedEquipment": ["large-bowl", "fork", "pan"]`. The app counts the bowl and fork as substitutes and suggests a zester. Checking **J’ai une râpe fine** clears that suggestion. Utensil prices are indicative and separate from the tin budget.

For a tighter scenario, add `"maxBakeMinutes": 30` and set `budgetCents` to `1800`. The Patisse fits the oven time at €19.95. The Lékué fits the budget at €16.95 and takes up to 45 minutes for 24 pieces. **Préparer 18 pièces** keeps both limits and rescales the ingredients. With a previously owned eight-cavity tin, the equivalent option is 16 pieces at €0.

Oven estimates use the recipe’s baking range for successive batches in a preheated oven. Allow separate time for preparation, handling and cooling.

## Check and build

```sh
npm run check
npm run build
npm start
```

Use a separate terminal or stop the dev server before starting the production build. Changes to the Go source require restarting the dev command or running `npm run build:go` again.

## How it works

- `planner/` contains the Go planner and embedded catalog snapshot. The planner scales ingredients, checks budget and oven time, and calculates the largest smaller batch plan that fits.
- `src/server.ts` exposes the Go planner as a read-only Skybridge tool. The React view calls that same tool after each change.
- Each request runs a short-lived native Go binary with a five-second deadline. On Alpic, the build script installs a pinned, checksum-verified Go toolchain if needed. Go is needed for builds only.

Recipes, product images, and reference prices come from the retailer's public pages. The sweet recipe is normalized to an estimated yield of 12 madeleines for the demo. The prototype holds no customer data and links directly to the retailer for product details.

## Frontend structure

`src/views/planifier-recette.tsx` is the Skybridge view entry point. `src/features/recipe-planner/` holds the recipe card, its styles, and the hook that recalculates the plan.
