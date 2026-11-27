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
	BakeMin     int          `json:"bakeMin"`
	BakeMax     int          `json:"bakeMax"`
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
	Recipes   []recipe                 `json:"recipes"`
	Pans      []pan                    `json:"pans"`
	Equipment map[string]equipmentRule `json:"equipment"`
}

type planRequest struct {
	RecipeID         string   `json:"recipeId"`
	Quantity         int      `json:"quantity"`
	BudgetCents      *int     `json:"budgetCents"`
	MaxBakeMinutes   *int     `json:"maxBakeMinutes"`
	OwnedEquipment   []string `json:"ownedEquipment"`
	OwnedPanCapacity int      `json:"ownedPanCapacity,omitempty"`
	SelectedPanID    string   `json:"selectedPanId,omitempty"`
}

type panOption struct {
	pan
	Batches              int      `json:"batches"`
	WithinBudget         bool     `json:"withinBudget"`
	BudgetRemainingCents *int     `json:"budgetRemainingCents"`
	Oven                 ovenPlan `json:"oven"`
}

type ovenPlan struct {
	Batches              int  `json:"batches"`
	MinMinutes           int  `json:"minMinutes"`
	MaxMinutes           int  `json:"maxMinutes"`
	LastBatchPieces      int  `json:"lastBatchPieces"`
	TimeRemainingMinutes *int `json:"timeRemainingMinutes"`
	MaxPiecesWithinTime  *int `json:"maxPiecesWithinTime"`
}

func (oven ovenPlan) fits() bool {
	return oven.TimeRemainingMinutes == nil || *oven.TimeRemainingMinutes >= 0
}

type quantityAlternative struct {
	Quantity int    `json:"quantity"`
	PanID    string `json:"panId"`
}

type equipmentSubstitute struct {
	ID    string `json:"id"`
	Label string `json:"label"`
	Tip   string `json:"tip"`
}

type equipmentProduct struct {
	Name       string `json:"name"`
	PriceCents int    `json:"priceCents"`
	URL        string `json:"url"`
}

type equipmentRule struct {
	Label      string               `json:"label"`
	Substitute *equipmentSubstitute `json:"substitute"`
	Product    *equipmentProduct    `json:"product"`
}

type substituteStatus struct {
	equipmentSubstitute
	Owned bool `json:"owned"`
}

type equipmentItem struct {
	ID         string            `json:"id"`
	Label      string            `json:"label"`
	Owned      bool              `json:"owned"`
	Covered    bool              `json:"covered"`
	Substitute *substituteStatus `json:"substitute"`
	Suggestion *equipmentProduct `json:"suggestion"`
}

type recipePlan struct {
	Request             planRequest          `json:"request"`
	Recipe              recipe               `json:"recipe"`
	Equipment           []equipmentItem      `json:"equipment"`
	Options             []panOption          `json:"options"`
	SelectedPanID       string               `json:"selectedPanId"`
	Batches             *int                 `json:"batches"`
	PanCostCents        *int                 `json:"panCostCents"`
	Oven                *ovenPlan            `json:"oven"`
	OwnedOven           *ovenPlan            `json:"ownedOven"`
	QuantityAlternative *quantityAlternative `json:"quantityAlternative"`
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
	if request.MaxBakeMinutes != nil && (*request.MaxBakeMinutes < 1 || *request.MaxBakeMinutes > 600) {
		return recipePlan{}, fmt.Errorf("temps de cuisson hors périmètre")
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
		rule, ok := data.Equipment[id]
		if !ok {
			return recipePlan{}, fmt.Errorf("matériel inconnu dans le catalogue : %s", id)
		}
		plan.Equipment = append(plan.Equipment, planEquipment(id, rule, request.OwnedEquipment))
	}
	for _, item := range data.Pans {
		batches := batchCount(request.Quantity, item.Capacity)
		option := panOption{
			pan: item, Batches: batches, WithinBudget: true,
			Oven: estimateOven(selectedRecipe, request, item.Capacity, batches),
		}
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
		if request.OwnedPanCapacity == 0 {
			return plan, nil
		}
		batches := batchCount(request.Quantity, request.OwnedPanCapacity)
		ownedOven := estimateOven(selectedRecipe, request, request.OwnedPanCapacity, batches)
		plan.Batches = &batches
		plan.Oven = &ownedOven
		plan.OwnedOven = &ownedOven
		if ownedOven.fits() {
			return plan, nil
		}
		if quantity := *ownedOven.MaxPiecesWithinTime; quantity > 0 {
			plan.QuantityAlternative = &quantityAlternative{Quantity: quantity}
		}
	}

	var selection, recommendation, smallerPlan *panOption
	for index := range plan.Options {
		option := &plan.Options[index]
		if option.ID == request.SelectedPanID {
			selection = option
		}
		if !option.WithinBudget {
			continue
		}
		if option.Oven.fits() {
			if recommendation == nil || betterPan(*option, *recommendation, request.MaxBakeMinutes != nil) {
				recommendation = option
			}
			continue
		}
		capacity := *option.Oven.MaxPiecesWithinTime
		if capacity > 0 && (smallerPlan == nil || capacity > *smallerPlan.Oven.MaxPiecesWithinTime ||
			(capacity == *smallerPlan.Oven.MaxPiecesWithinTime && option.PriceCents < smallerPlan.PriceCents)) {
			smallerPlan = option
		}
	}
	if !ownsPan && selection == nil {
		selection = recommendation
	}
	if plan.QuantityAlternative == nil && recommendation == nil && smallerPlan != nil {
		plan.QuantityAlternative = &quantityAlternative{
			Quantity: *smallerPlan.Oven.MaxPiecesWithinTime, PanID: smallerPlan.ID,
		}
	}
	if selection != nil {
		plan.SelectedPanID = selection.ID
		plan.Batches = &selection.Batches
		plan.PanCostCents = &selection.PriceCents
		plan.Oven = &selection.Oven
	}
	return plan, nil
}

func planEquipment(id string, rule equipmentRule, ownedEquipment []string) equipmentItem {
	owned := slices.Contains(ownedEquipment, id)
	item := equipmentItem{ID: id, Label: rule.Label, Owned: owned, Covered: owned}
	if rule.Substitute != nil {
		substituteOwned := slices.Contains(ownedEquipment, rule.Substitute.ID)
		item.Substitute = &substituteStatus{equipmentSubstitute: *rule.Substitute, Owned: substituteOwned}
		item.Covered = owned || substituteOwned
	}
	if !item.Covered {
		item.Suggestion = rule.Product
	}
	return item
}

func betterPan(candidate, current panOption, preferLowerPrice bool) bool {
	if preferLowerPrice && candidate.PriceCents != current.PriceCents {
		return candidate.PriceCents < current.PriceCents
	}
	if candidate.Batches != current.Batches {
		return candidate.Batches < current.Batches
	}
	return candidate.PriceCents < current.PriceCents
}

func batchCount(quantity, capacity int) int {
	return (quantity + capacity - 1) / capacity
}

func estimateOven(recipe recipe, request planRequest, capacity, batches int) ovenPlan {
	oven := ovenPlan{
		Batches:         batches,
		MinMinutes:      recipe.BakeMin * batches,
		MaxMinutes:      recipe.BakeMax * batches,
		LastBatchPieces: request.Quantity - (batches-1)*capacity,
	}
	if request.MaxBakeMinutes != nil {
		remaining := *request.MaxBakeMinutes - oven.MaxMinutes
		oven.TimeRemainingMinutes = &remaining
		pieces := (*request.MaxBakeMinutes / recipe.BakeMax) * capacity
		oven.MaxPiecesWithinTime = &pieces
	}
	return oven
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
