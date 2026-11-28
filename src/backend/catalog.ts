import type { PlannerResult } from "../shared/contract.js";

type CatalogEquipment = PlannerResult["equipment"][number];

type EquipmentRule = Pick<CatalogEquipment, "label"> & {
  substitute?: Omit<NonNullable<CatalogEquipment["substitute"]>, "owned">;
  product?: NonNullable<CatalogEquipment["suggestion"]>;
};

type Catalog = {
  recipes: Array<PlannerResult["recipe"] & {
    yield: number;
    bakeMin: number;
    bakeMax: number;
    equipment: CatalogEquipment["id"][];
  }>;
  equipment: Record<CatalogEquipment["id"], EquipmentRule>;
  pans: Array<Omit<PlannerResult["options"][number], "batches" | "withinBudget" | "budgetRemainingCents" | "oven">>;
};

export const catalog: Catalog = {
  recipes: [
    {
      id: "feta-basilic",
      title: "Madeleines feta & basilic",
      description: "Des bouchées salées et moelleuses, à servir à l’apéritif.",
      yield: 12,
      duration: "30 min",
      bakeMin: 12,
      bakeMax: 15,
      url: "https://www.dubruitdanslacuisine.fr/blogs/recettes/madeleines-salees-feta-basilic",
      imageUrl: "https://www.dubruitdanslacuisine.fr/cdn/shop/articles/73b4e8af-776b-450e-8212-49d90231fe77.png?v=1791370285&width=900",
      ingredients: [
        {name: "Œufs", amount: 2},
        {name: "Farine", amount: 100, unit: "g"},
        {name: "Levure chimique", amount: 0.5, unit: "sachet"},
        {name: "Lait", amount: 5, unit: "cl"},
        {name: "Huile d’olive", amount: 5, unit: "cl"},
        {name: "Feta", amount: 100, unit: "g"},
        {name: "Basilic frais", amount: 1, unit: "bouquet(s)"},
        {name: "Sel et poivre"},
        {name: "Yaourt grec (sauce)", amount: 150, unit: "g"},
        {name: "Basilic (sauce)"},
        {name: "Jus de citron (sauce)"}
      ],
      equipment: ["bowl", "whisk", "pan"]
    },
    {
      id: "lemon-curd",
      title: "Madeleines au lemon curd",
      description: "Des madeleines au citron, à servir avec une boule de glace vanille.",
      yield: 12,
      duration: "Env. 1 h",
      bakeMin: 10,
      bakeMax: 12,
      url: "https://www.dubruitdanslacuisine.fr/blogs/recettes/madeleines-lemon-curd",
      imageUrl: "https://www.dubruitdanslacuisine.fr/cdn/shop/articles/ChatGPT_Image_21_juil._2026_10_50_26_663680e1-7a24-4637-a876-5878385a1914.png?v=1784624080&width=900",
      ingredients: [
        {name: "Œufs", amount: 2},
        {name: "Sucre", amount: 100, unit: "g"},
        {name: "Farine", amount: 100, unit: "g"},
        {name: "Beurre fondu", amount: 80, unit: "g"},
        {name: "Poudre d’amande", amount: 20, unit: "g"},
        {name: "Levure chimique", amount: 1, unit: "c. à café"},
        {name: "Zeste de citron", amount: 1},
        {name: "Lemon curd", amount: 6, unit: "c. à café"},
        {name: "Glace vanille"}
      ],
      equipment: ["bowl", "whisk", "zester", "pan"]
    }
  ],
  equipment: {
    bowl: {
      label: "Saladier",
      substitute: {
        id: "large-bowl",
        label: "un grand bol",
        tip: "Prenez un bol stable, assez grand pour mélanger la pâte."
      },
      product: {
        name: "Saladier Gefu Muovo 4,5 L",
        priceCents: 3595,
        url: "https://www.dubruitdanslacuisine.fr/products/saladier-en-inox-de-45-l-avec-couvercle-muovo-gefu"
      }
    },
    whisk: {
      label: "Fouet",
      substitute: {
        id: "fork",
        label: "une fourchette",
        tip: "Battez les œufs à la fourchette. Incorporez les ingrédients petit à petit pour éviter les grumeaux."
      },
      product: {
        name: "Fouet inox OXO 22 cm",
        priceCents: 1295,
        url: "https://www.dubruitdanslacuisine.fr/products/fouet-en-inox-22-cm-oxo"
      }
    },
    zester: {
      label: "Râpe à zeste",
      substitute: {
        id: "fine-grater",
        label: "une râpe fine",
        tip: "Râpez seulement la partie jaune de la peau du citron."
      },
      product: {
        name: "Zesteur Microplane bleu myrtille",
        priceCents: 2495,
        url: "https://www.dubruitdanslacuisine.fr/products/rape-zesteur-en-acier-inoxydable-bleu-myrtille-microplane"
      }
    },
    pan: {
      label: "Moule à madeleines"
    }
  },
  pans: [
    {
      id: "patisse-12",
      brand: "Patisse",
      name: "Moule à madeleines",
      material: "Acier revêtu",
      capacity: 12,
      priceCents: 1995,
      url: "https://www.dubruitdanslacuisine.fr/products/moule-acier-revetu-12-madeleines",
      imageUrl: "https://www.dubruitdanslacuisine.fr/cdn/shop/files/12-moules-a-madeleines-patisse_1.jpg?v=1726011492&width=350"
    },
    {
      id: "lekue-9",
      brand: "Lékué",
      name: "Moule à madeleines",
      material: "Silicone",
      capacity: 9,
      priceCents: 1695,
      url: "https://www.dubruitdanslacuisine.fr/products/moule-en-silicone-antiadhesif-pour-9-madeleines-noir-lekue",
      imageUrl: "https://www.dubruitdanslacuisine.fr/cdn/shop/files/dWk6vMDXl7B-AuyIT73XMSajmEi2RbsoCkAYeUCPrSk.jpg?v=1783077150&width=350"
    }
  ]
};
