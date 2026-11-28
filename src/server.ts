import { Skybridge } from "skybridge/server";
import { registerRecipeTool } from "./backend/recipe-tool.js";

export const app = new Skybridge({
  name: "du-bruit-recipe-planner",
  version: "1.2.0",
  handler: registerRecipeTool,
});

export type AppType = typeof app;
