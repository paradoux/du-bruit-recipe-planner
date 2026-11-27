package main

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"os"
	"slices"
)

//go:embed catalog.json
var catalogJSON []byte

type ingredient struct {
	Name   string  `json:"name"`
	Amount float64 `json:"amount,omitempty"`
	Unit   string  `json:"unit,omitempty"`
}

type recipe struct {
	ID          string       `json:"id"`
	Title       string       `json:"title"`
	Description string       `json:"description"`
	Yield       int          `json:"yield"`
	Duration    string       `json:"duration"`
	URL         string       `json:"url"`
	ImageURL    string       `json:"imageUrl"`
	Ingredients []ingredient `json:"ingredients"`
	Equipment   []string     `json:"equipment"`
}

type pan struct {
	ID         string `json:"id"`
	Brand      string `json:"brand"`
	Name       string `json:"name"`
	Material   string `json:"material"`
	Capacity   int    `json:"capacity"`
	PriceCents int    `json:"priceCents"`
	URL        string `json:"url"`
	ImageURL   string `json:"imageUrl"`
}

type catalog struct {
	Recipes []recipe `json:"recipes"`
	Pans    []pan    `json:"pans"`
}

type planRequest struct {
	RecipeID         string   `json:"recipeId"`
	Quantity         int      `json:"quantity"`
	BudgetCents      *int     `json:"budgetCents"`
	OwnedEquipment   []string `json:"ownedEquipment"`
	OwnedPanCapacity int      `json:"ownedPanCapacity,omitempty"`
	SelectedPanID    string   `json:"selectedPanId,omitempty"`
}

type panOption struct {
	pan
	Batches              int  `json:"batches"`
	WithinBudget         bool `json:"withinBudget"`
	BudgetRemainingCents *int `json:"budgetRemainingCents"`
}

type equipmentItem struct {
	ID    string `json:"id"`
	Label string `json:"label"`
	Owned bool   `json:"owned"`
}

type recipePlan struct {
	Request       planRequest     `json:"request"`
	Recipe        recipe          `json:"recipe"`
	Equipment     []equipmentItem `json:"equipment"`
	Options       []panOption     `json:"options"`
	SelectedPanID string          `json:"selectedPanId"`
	Batches       *int            `json:"batches"`
	PanCostCents  *int            `json:"panCostCents"`
}

var equipmentLabels = map[string]string{
	"bowl": "Saladier", "whisk": "Fouet", "zester": "Râpe à zeste", "pan": "Moule à madeleines",
}

func makePlan(data catalog, request planRequest) (recipePlan, error) {
	recipeIndex := slices.IndexFunc(data.Recipes, func(item recipe) bool {
		return item.ID == request.RecipeID
	})
	if recipeIndex < 0 || request.Quantity < 1 || request.Quantity > 120 {
		return recipePlan{}, fmt.Errorf("recette ou quantité hors périmètre")
	}
	if request.BudgetCents != nil && (*request.BudgetCents < 0 || *request.BudgetCents > 100_000) {
		return recipePlan{}, fmt.Errorf("budget hors périmètre")
	}
	if request.OwnedPanCapacity < 0 || request.OwnedPanCapacity > 48 {
		return recipePlan{}, fmt.Errorf("capacité du moule hors périmètre")
	}
	if request.OwnedEquipment == nil {
		request.OwnedEquipment = []string{}
	}
	ownsPan := slices.Contains(request.OwnedEquipment, "pan")
	if !ownsPan {
		request.OwnedPanCapacity = 0
	}

	selectedRecipe := data.Recipes[recipeIndex]
	selectedRecipe.Ingredients = slices.Clone(selectedRecipe.Ingredients)
	for index := range selectedRecipe.Ingredients {
		selectedRecipe.Ingredients[index].Amount *= float64(request.Quantity) / float64(selectedRecipe.Yield)
	}
	plan := recipePlan{Request: request, Recipe: selectedRecipe}
	for _, id := range selectedRecipe.Equipment {
		plan.Equipment = append(plan.Equipment, equipmentItem{
			ID: id, Label: equipmentLabels[id], Owned: slices.Contains(request.OwnedEquipment, id),
		})
	}
	for _, item := range data.Pans {
		option := panOption{pan: item, Batches: batchCount(request.Quantity, item.Capacity), WithinBudget: true}
		if request.BudgetCents != nil {
			remaining := *request.BudgetCents - item.PriceCents
			option.WithinBudget = remaining >= 0
			option.BudgetRemainingCents = &remaining
		}
		plan.Options = append(plan.Options, option)
	}

	if ownsPan {
		zero := 0
		plan.PanCostCents = &zero
		if request.OwnedPanCapacity > 0 {
			batches := batchCount(request.Quantity, request.OwnedPanCapacity)
			plan.Batches = &batches
		}
		return plan, nil
	}

	var selection *panOption
	for _, option := range plan.Options {
		if option.ID == request.SelectedPanID {
			selection = &option
			break
		}
		if option.WithinBudget && (selection == nil || betterPan(option, *selection)) {
			selection = &option
		}
	}
	if selection != nil {
		plan.SelectedPanID = selection.ID
		plan.Batches = &selection.Batches
		plan.PanCostCents = &selection.PriceCents
	}
	return plan, nil
}

func betterPan(candidate, current panOption) bool {
	if candidate.Batches != current.Batches {
		return candidate.Batches < current.Batches
	}
	return candidate.PriceCents < current.PriceCents
}

func batchCount(quantity, capacity int) int {
	return (quantity + capacity - 1) / capacity
}

func main() {
	if len(os.Args) != 2 {
		fail(fmt.Errorf("un objet JSON est requis"))
	}
	var request planRequest
	if err := json.Unmarshal([]byte(os.Args[1]), &request); err != nil {
		fail(err)
	}
	var data catalog
	if err := json.Unmarshal(catalogJSON, &data); err != nil {
		fail(err)
	}
	plan, err := makePlan(data, request)
	if err != nil {
		fail(err)
	}
	if err := json.NewEncoder(os.Stdout).Encode(plan); err != nil {
		fail(err)
	}
}

func fail(err error) {
	fmt.Fprintln(os.Stderr, err)
	os.Exit(1)
}
