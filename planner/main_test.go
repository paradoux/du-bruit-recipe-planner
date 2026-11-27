package main

import (
	"encoding/json"
	"slices"
	"testing"
)

func TestPlanMadeleines(t *testing.T) {
	var data catalog
	if err := json.Unmarshal(catalogJSON, &data); err != nil {
		t.Fatal(err)
	}

	for _, scenario := range []struct {
		name     string
		budget   int
		owned    []string
		capacity int
		selected string
		wantPan  string
		batches  int
		cost     int
	}{
		{name: "best within budget", budget: 2000, wantPan: "patisse-12", batches: 2, cost: 1995},
		{name: "switch models", budget: 2000, selected: "lekue-9", wantPan: "lekue-9", batches: 3, cost: 1695},
		{name: "exact price fits", budget: 1695, wantPan: "lekue-9", batches: 3, cost: 1695},
		{name: "no model fits", budget: 1000, cost: -1},
		{name: "owned pan", budget: 0, owned: []string{"pan"}, capacity: 8, batches: 3},
		{name: "owned unknown capacity", budget: 0, owned: []string{"pan"}},
	} {
		t.Run(scenario.name, func(t *testing.T) {
			plan, err := makePlan(data, planRequest{
				RecipeID: "feta-basilic", Quantity: 24, BudgetCents: &scenario.budget,
				OwnedEquipment: scenario.owned, OwnedPanCapacity: scenario.capacity, SelectedPanID: scenario.selected,
			})
			if err != nil {
				t.Fatal(err)
			}
			if amount := plan.Recipe.Ingredients[0].Amount; amount != 4 {
				t.Errorf("got %v eggs, want 4", amount)
			}
			for _, option := range plan.Options {
				wantRemaining := scenario.budget - option.PriceCents
				if option.BudgetRemainingCents == nil || *option.BudgetRemainingCents != wantRemaining {
					t.Errorf("expected %d cents remaining for %s", wantRemaining, option.ID)
				}
			}
			if plan.SelectedPanID != scenario.wantPan {
				t.Errorf("got pan %q, want %q", plan.SelectedPanID, scenario.wantPan)
			}
			if scenario.batches == 0 && plan.Batches != nil ||
				scenario.batches > 0 && (plan.Batches == nil || *plan.Batches != scenario.batches) {
				t.Errorf("expected %d batches (zero means unknown)", scenario.batches)
			}
			if scenario.cost < 0 && plan.PanCostCents != nil ||
				scenario.cost >= 0 && (plan.PanCostCents == nil || *plan.PanCostCents != scenario.cost) {
				t.Errorf("expected cost %d cents (-1 means no selection)", scenario.cost)
			}
		})
	}
}

func TestPlanOvenTime(t *testing.T) {
	var data catalog
	if err := json.Unmarshal(catalogJSON, &data); err != nil {
		t.Fatal(err)
	}

	for _, scenario := range []struct {
		name         string
		budget       int
		ovenLimit    int
		capacity     int
		wantPan      string
		wantMinutes  int
		wantQuantity int
		alternative  string
	}{
		{name: "exact time boundary", budget: 2_000, ovenLimit: 30, wantPan: "patisse-12", wantMinutes: 30},
		{name: "choose cheaper pan when both fit", budget: 2_000, ovenLimit: 45, wantPan: "lekue-9", wantMinutes: 45},
		{name: "reduce quantity under both limits", budget: 1_800, ovenLimit: 30, wantQuantity: 18, alternative: "lekue-9"},
		{name: "keep owned pan and reduce quantity", budget: 2_000, ovenLimit: 30, capacity: 8, wantMinutes: 45, wantQuantity: 16},
		{name: "reuse a pan that fits", budget: 2_000, ovenLimit: 30, capacity: 12, wantMinutes: 30},
		{name: "too little time for one batch", budget: 2_000, ovenLimit: 14},
	} {
		t.Run(scenario.name, func(t *testing.T) {
			request := planRequest{
				RecipeID: "feta-basilic", Quantity: 24, BudgetCents: &scenario.budget, MaxBakeMinutes: &scenario.ovenLimit,
				OwnedPanCapacity: scenario.capacity,
			}
			if scenario.capacity > 0 {
				request.OwnedEquipment = []string{"pan"}
			}
			plan, err := makePlan(data, request)
			if err != nil {
				t.Fatal(err)
			}
			if plan.SelectedPanID != scenario.wantPan {
				t.Errorf("got pan %q, want %q", plan.SelectedPanID, scenario.wantPan)
			}
			if plan.Oven == nil {
				if scenario.wantMinutes > 0 {
					t.Errorf("expected %d minutes, got no oven plan", scenario.wantMinutes)
				}
			} else if plan.Oven.MaxMinutes != scenario.wantMinutes ||
				*plan.Oven.TimeRemainingMinutes != scenario.ovenLimit-scenario.wantMinutes {
				t.Errorf("unexpected oven plan %+v", plan.Oven)
			}
			if scenario.wantQuantity == 0 {
				if plan.QuantityAlternative != nil {
					t.Errorf("unexpected alternative %+v", plan.QuantityAlternative)
				}
				return
			}

			want := quantityAlternative{Quantity: scenario.wantQuantity, PanID: scenario.alternative}
			if plan.QuantityAlternative == nil || *plan.QuantityAlternative != want {
				t.Fatalf("got alternative %+v, want %+v", plan.QuantityAlternative, want)
			}
			request.Quantity = plan.QuantityAlternative.Quantity
			request.SelectedPanID = plan.QuantityAlternative.PanID
			resized, err := makePlan(data, request)
			if err != nil {
				t.Fatal(err)
			}
			if resized.Oven == nil || !resized.Oven.fits() || resized.PanCostCents == nil || *resized.PanCostCents > scenario.budget {
				t.Errorf("the resized plan should fit both constraints: %+v", resized)
			}
		})
	}
}

func TestOvenEstimateUsesRecipeAndRemainder(t *testing.T) {
	var data catalog
	if err := json.Unmarshal(catalogJSON, &data); err != nil {
		t.Fatal(err)
	}
	plan, err := makePlan(data, planRequest{RecipeID: "lemon-curd", Quantity: 13, SelectedPanID: "patisse-12"})
	if err != nil {
		t.Fatal(err)
	}
	if plan.Oven == nil || plan.Oven.MinMinutes != 20 || plan.Oven.MaxMinutes != 24 || plan.Oven.LastBatchPieces != 1 {
		t.Fatalf("unexpected oven plan %+v", plan.Oven)
	}
}

func TestEquipmentSuggestions(t *testing.T) {
	var data catalog
	if err := json.Unmarshal(catalogJSON, &data); err != nil {
		t.Fatal(err)
	}

	for _, scenario := range []struct {
		name            string
		recipe          string
		owned           []string
		wantSuggestions []string
		wantSubstitutes []string
	}{
		{
			name: "show only gear for the selected recipe", recipe: "feta-basilic",
			wantSuggestions: []string{"bowl", "whisk"},
		},
		{
			name: "count reusable items and suggest the missing zester", recipe: "lemon-curd",
			owned: []string{"large-bowl", "fork", "pan"}, wantSuggestions: []string{"zester"},
			wantSubstitutes: []string{"large-bowl", "fork"},
		},
		{
			name: "all items already covered", recipe: "lemon-curd",
			owned: []string{"bowl", "whisk", "fine-grater", "pan"}, wantSubstitutes: []string{"fine-grater"},
		},
	} {
		t.Run(scenario.name, func(t *testing.T) {
			plan, err := makePlan(data, planRequest{
				RecipeID: scenario.recipe, Quantity: 12, OwnedEquipment: scenario.owned,
			})
			if err != nil {
				t.Fatal(err)
			}
			var suggestions, substitutes []string
			for _, item := range plan.Equipment {
				if item.Suggestion != nil {
					suggestions = append(suggestions, item.ID)
					if item.Covered || item.Suggestion.PriceCents <= 0 || item.Suggestion.URL == "" {
						t.Errorf("unexpected suggestion for %s: %+v", item.ID, item)
					}
				}
				if item.Substitute != nil && item.Substitute.Owned {
					substitutes = append(substitutes, item.Substitute.ID)
					if !item.Covered || item.Substitute.Tip == "" {
						t.Errorf("unexpected substitute for %s: %+v", item.ID, item)
					}
				}
			}
			if !slices.Equal(suggestions, scenario.wantSuggestions) || !slices.Equal(substitutes, scenario.wantSubstitutes) {
				t.Errorf("got suggestions %v and substitutes %v", suggestions, substitutes)
			}
		})
	}
}
