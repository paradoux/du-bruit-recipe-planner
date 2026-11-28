import type { OvenPlan } from "./recipe-plan.js";

const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export function euros(cents: number) {
  return money.format(cents / 100);
}

export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export function batches(count: number) {
  return plural(count, "fournée", "fournées");
}

export function ovenTime(oven: OvenPlan) {
  const { minMinutes, maxMinutes } = oven;
  return minMinutes === maxMinutes ? `${maxMinutes} min` : `${minMinutes}–${maxMinutes} min`;
}

export function overTime(oven: OvenPlan) {
  return Math.max(0, -(oven.timeRemainingMinutes ?? 0));
}
