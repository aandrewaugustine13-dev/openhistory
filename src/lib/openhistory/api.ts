import { actionsFor, campById, freshState, outcomeCopy, resolve, scenarioOf, type WorldState } from "./engine";
import { SCENARIOS } from "./scenarios";

export function crossingPayload(state: WorldState) {
  const scenario = scenarioOf(state);
  return {
    scenario: { id: scenario.id, title: scenario.title, when: scenario.when },
    state,
    camp: campById(state.locationId, scenario.id),
    actions: actionsFor(state),
    outcome: outcomeCopy(state),
  };
}

export function startCrossing(scenarioId = "south-pass") {
  return crossingPayload(freshState(scenarioId));
}

export function actOnCrossing(state: WorldState, actionId: string) {
  const before = JSON.stringify(state);
  const next = resolve(state, actionId);
  return { ...crossingPayload(next), accepted: JSON.stringify(next) !== before };
}

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "cache-control": "no-store",
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body, null, 2), { status, headers: { "content-type": "application/json; charset=utf-8", ...cors } });
}

export function preflight() {
  return new Response(null, { status: 204, headers: cors });
}

export function isState(value: unknown): value is WorldState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<WorldState>;
  return typeof state.locationId === "string" && typeof state.day === "number" && Array.isArray(state.scenes);
}

export const scenarioList = SCENARIOS.map((s) => ({ id: s.id, title: s.title, when: s.when, blurb: s.blurb }));
