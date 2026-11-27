package main

import (
	"encoding/json"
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
