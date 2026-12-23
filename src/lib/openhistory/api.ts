import {
  actionsFor,
  campById,
  freshState,
  outcomeCopy,
  resolve,
  type WorldState,
} from "./engine";

export const API_NAME = "OpenHistory";

export function crossingPayload(state: WorldState) {
  return {
    state,
    camp: campById(state.locationId),
    actions: actionsFor(state),
    outcome: outcomeCopy(state.outcome),
  };
}

export function startCrossing() {
  return crossingPayload(freshState());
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
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...cors },
  });
}

export function preflight() {
  return new Response(null, { status: 204, headers: cors });
}

export function isState(value: unknown): value is WorldState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<WorldState>;
  return (
    typeof state.locationId === "string" &&
    typeof state.day === "number" &&
    typeof state.seasonLeft === "number" &&
    typeof state.food === "number" &&
    typeof state.strength === "number" &&
    typeof state.trust === "number" &&
    typeof state.weather === "string" &&
    typeof state.outcome === "string" &&
    Array.isArray(state.scenes)
  );
}
