import { scenarioById, type Effect, type Scenario, type ScenarioEvent } from "./scenarios";

export type Weather = "clear" | "wind" | "storm";
export type Outcome = "playing" | "through" | "stranded" | "broken";

export interface Camp {
  id: string;
  name: string;
  note: string;
  x: number;
  y: number;
}

export interface Stretch {
  from: string;
  to: string;
  days: number;
  food: number;
  strength: number;
  label: string;
}

export interface TrailEvent {
  id: string;
  title: string;
  body: string;
  still: string;
  choices: { id: string; label: string; detail: string }[];
}

export interface WorldState {
  scenarioId: string;
  locationId: string;
  day: number;
  seasonLeft: number;
  food: number;
  strength: number;
  trust: number;
  guided: boolean;
  warned: boolean;
  weather: Weather;
  outcome: Outcome;
  event: TrailEvent | null;
  scenes: Scene[];
}

export interface Scene {
  title: string;
  body: string;
  deltas: { label: string; value: string }[];
  still: string;
}

export interface ActionView {
  id: string;
  label: string;
  detail: string;
  enabled: boolean;
  reason?: string;
  stake?: "safe" | "gamble" | "cost";
}

const SAVE_KEY = "openhistory-v3";

export function scenarioOf(state: { scenarioId?: string }): Scenario {
  return scenarioById(state.scenarioId ?? "south-pass");
}

export function freshState(scenarioId = "south-pass"): WorldState {
  const scenario = scenarioById(scenarioId);
  return {
    scenarioId: scenario.id,
    locationId: scenario.camps[0].id,
    day: 1,
    seasonLeft: scenario.start.seasonLeft,
    food: scenario.start.food,
    strength: scenario.start.strength,
    trust: scenario.start.trust,
    guided: false,
    warned: false,
    weather: "clear",
    outcome: "playing",
    event: null,
    scenes: [scenario.opening],
  };
}

export function loadState(): WorldState | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem("openhistory-south-pass-v2");
    if (!raw) return null;
    const data = JSON.parse(raw) as WorldState;
    if (!data || data.locationId == null || !Array.isArray(data.scenes)) return null;
    data.scenarioId = data.scenarioId ?? "south-pass";
    data.event = data.event ?? null;
    data.warned = Boolean(data.warned);
    return data;
  } catch {
    return null;
  }
}

export function saveState(state: WorldState) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem("openhistory-south-pass-v2");
}

export function campById(id: string, scenarioId = "south-pass") {
  const camps = scenarioById(scenarioId).camps;
  return camps.find((c) => c.id === id) ?? camps[0];
}

function stretchFrom(scenario: Scenario, id: string) {
  return scenario.stretches.find((s) => s.from === id);
}

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function rollWeather(hot: boolean, rng: () => number): Weather {
  const r = rng();
  const storm = hot ? 0.32 : 0.16;
  if (r < storm) return "storm";
  if (r < storm + 0.34) return "wind";
  return "clear";
}

function finish(state: WorldState): WorldState {
  const scenario = scenarioOf(state);
  const last = scenario.camps[scenario.camps.length - 1].id;
  if (state.locationId === last && !state.event) return { ...state, outcome: "through" };
  if (state.food <= 0 || state.strength <= 0) return { ...state, outcome: "broken", event: null };
  if (state.seasonLeft <= 0) return { ...state, outcome: "stranded", event: null };
  return state;
}

function pushScene(state: WorldState, scene: Scene): WorldState {
  return { ...state, scenes: [scene, ...state.scenes].slice(0, 6) };
}

function travelCost(stretch: Stretch, state: WorldState) {
  const guide = state.guided ? 0.7 : 1;
  const warned = state.warned ? 0.8 : 1;
  const wind = state.weather === "wind" ? 4 : 0;
  return {
    food: Math.round(stretch.food * guide * warned),
    strength: Math.round(stretch.strength * guide * warned) + wind,
    days: stretch.days,
  };
}

function toTrailEvent(event: ScenarioEvent): TrailEvent {
  return {
    id: event.id,
    title: event.title,
    body: event.body,
    still: event.still,
    choices: event.choices.map(({ id, label, detail }) => ({ id, label, detail })),
  };
}

function rollEvent(arrived: string, state: WorldState): TrailEvent | null {
  const scenario = scenarioOf(state);
  const last = scenario.camps[scenario.camps.length - 1].id;
  const first = scenario.camps[0].id;
  if (arrived === first || arrived === last) return null;
  if (Math.random() > 0.7) return null;
  const here = scenario.events.filter((event) => event.places.includes(arrived));
  if (here.length === 0) return null;
  if (arrived === "pass" && state.strength < 48) {
    const fever = here.find((event) => event.id === "fever");
    if (fever) return toTrailEvent(fever);
  }
  return toTrailEvent(here[Math.floor(Math.random() * here.length)]);
}

export function actionsFor(state: WorldState): ActionView[] {
  const scenario = scenarioOf(state);
  const words = scenario.words;
  if (state.event) {
    return state.event.choices.map((choice) => ({
      id: choice.id,
      label: choice.label,
      detail: choice.detail,
      enabled: state.outcome === "playing",
      stake: "cost" as const,
    }));
  }

  const stretch = stretchFrom(scenario, state.locationId);
  const ended = state.outcome !== "playing";
  const cost = stretch ? travelCost(stretch, state) : null;
  const dest = stretch ? campById(stretch.to, scenario.id) : null;
  const forceDays = cost ? Math.max(1, cost.days - 1) : 0;
  const done = "The crossing is already decided.";

  const pressReason = (() => {
    if (ended) return done;
    if (!stretch || !cost || !dest) return "You are already at the end of the road.";
    if (state.weather === "storm") return "A storm is on the trail. Moving would scatter the column.";
    if (state.food < cost.food) return `This stretch needs ${cost.food} ${words.food.toLowerCase()}. You have ${state.food}.`;
    if (state.strength < cost.strength) return "The column is too spent to make this stretch.";
    return undefined;
  })();

  const forceFood = cost ? cost.food + 2 : 0;
  const forceStrength = cost ? cost.strength + 4 : 0;
  const forceReason = (() => {
    if (ended) return done;
    if (!stretch || !cost) return "You are already at the end of the road.";
    if (state.weather === "storm") return "A storm is on the trail. Forcing it would wreck the column.";
    if (state.food < forceFood) return `Forcing it needs ${forceFood} ${words.food.toLowerCase()}. You have ${state.food}.`;
    if (state.strength < forceStrength) return "No strength left to force a march.";
    return undefined;
  })();

  const huntReason = (() => {
    if (ended) return done;
    if (state.weather === "storm") return "Nothing to find while the storm sits on camp.";
    if (state.food >= 100 && state.strength >= 100) return "Stores and legs are already full.";
    return undefined;
  })();

  const giftReason = (() => {
    if (ended) return done;
    if (state.guided) return "They are already with you. More would not change the bargain.";
    if (state.trust >= 100) return `${words.trust} is as high as it will go.`;
    if (state.food < 12) return `You cannot spare ${words.food.toLowerCase()} for that.`;
    return undefined;
  })();

  const guideReason = (() => {
    if (ended) return done;
    if (state.guided) return "Someone who knows the country is already with you.";
    if (state.trust < 48) return `They want more ${words.trust.toLowerCase()} first. You have ${state.trust}; they look for 48.`;
    if (state.food < 8) return "The bargain costs stores you do not have.";
    return undefined;
  })();

  const waitReason = (() => {
    if (ended) return done;
    if (state.weather !== "storm") return "The sky is open. Waiting only spends the clock.";
    return undefined;
  })();

  return [
    {
      id: "press",
      label: dest ? `Press on to ${dest.name}` : "Press on",
      detail: cost ? `${cost.days} days · −${cost.food} ${words.food.toLowerCase()} · −${cost.strength} ${words.strength.toLowerCase()}` : "No trail left",
      enabled: !pressReason,
      reason: pressReason,
      stake: "safe",
    },
    {
      id: "force",
      label: dest ? `Force the march to ${dest.name}` : "Force the march",
      detail: cost ? `${forceDays} day${forceDays === 1 ? "" : "s"} · −${forceFood} ${words.food.toLowerCase()} · ${words.forceRisk}` : "No trail left",
      enabled: !forceReason,
      reason: forceReason,
      stake: "gamble",
    },
    { id: "hunt", label: words.hunt, detail: words.huntDetail, enabled: !huntReason, reason: huntReason, stake: "gamble" },
    { id: "gift", label: words.gift, detail: `−10 ${words.food.toLowerCase()} · +16 ${words.trust.toLowerCase()} · a day`, enabled: !giftReason, reason: giftReason, stake: "cost" },
    { id: "guide", label: words.guide, detail: `−8 ${words.food.toLowerCase()} · later stretches cost less`, enabled: !guideReason, reason: guideReason, stake: "cost" },
    { id: "wait", label: words.wait, detail: "A day. The sky may break. Stores still go.", enabled: !waitReason, reason: waitReason, stake: "safe" },
  ];
}

function spendDay(state: WorldState, days: number, weatherAt: string): WorldState {
  const hot = scenarioOf(state).weatherHot.includes(weatherAt);
  return { ...state, day: state.day + days, seasonLeft: state.seasonLeft - days, weather: rollWeather(hot, Math.random) };
}

function arrive(state: WorldState, destId: string): WorldState {
  return { ...state, warned: false, event: rollEvent(destId, state) };
}

function deltasFrom(effect: Effect, words: Scenario["words"]) {
  const out: { label: string; value: string }[] = [];
  if (effect.food) out.push({ label: words.food, value: effect.food > 0 ? `+${effect.food}` : `${effect.food}` });
  if (effect.strength) out.push({ label: words.strength, value: effect.strength > 0 ? `+${effect.strength}` : `${effect.strength}` });
  if (effect.trust) out.push({ label: words.trust, value: effect.trust > 0 ? `+${effect.trust}` : `${effect.trust}` });
  if (effect.days) out.push({ label: "Days", value: `+${effect.days}` });
  if (effect.warned) out.push({ label: "Trail", value: "Warned" });
  if (effect.guided) out.push({ label: "Guide", value: "With you" });
  return out;
}

function applyEffect(state: WorldState, effect: Effect): WorldState {
  const words = scenarioOf(state).words;
  let next: WorldState = {
    ...state,
    event: null,
    food: clamp(state.food + (effect.food ?? 0)),
    strength: clamp(state.strength + (effect.strength ?? 0)),
    trust: clamp(state.trust + (effect.trust ?? 0)),
    guided: effect.guided ? true : state.guided,
    warned: effect.warned ? true : state.warned,
  };
  if (effect.days) next = spendDay(next, effect.days, next.locationId);
  return finish(pushScene(next, { title: effect.title, body: effect.body, deltas: deltasFrom(effect, words), still: effect.still }));
}

export function resolve(state: WorldState, actionId: string): WorldState {
  if (state.outcome !== "playing") return state;
  const action = actionsFor(state).find((a) => a.id === actionId);
  if (!action?.enabled) return state;
  const scenario = scenarioOf(state);
  const words = scenario.words;

  if (state.event) {
    const source = scenario.events.find((event) => event.id === state.event?.id);
    const choice = source?.choices.find((item) => item.id === actionId);
    if (!choice) return state;
    return applyEffect(state, choice.effect);
  }

  if (actionId === "press" || actionId === "force") {
    const stretch = stretchFrom(scenario, state.locationId);
    if (!stretch) return state;
    const cost = travelCost(stretch, state);
    const dest = campById(stretch.to, scenario.id);
    const forcing = actionId === "force";
    const days = forcing ? Math.max(1, cost.days - 1) : cost.days;
    const mishap = forcing && Math.random() < 0.42;
    const food = cost.food + (forcing ? 2 : 0) + (mishap ? 8 : 0);
    const strength = cost.strength + (forcing ? 4 : 0) + (mishap ? 12 : 0);
    const next = arrive(
      spendDay({ ...state, locationId: dest.id, food: clamp(state.food - food), strength: clamp(state.strength - strength) }, days, dest.id),
      dest.id,
    );
    const guided = state.guided ? " Someone who knew the country kept you off the worst ground." : "";
    const warning = state.warned ? " The warning paid: the stretch was kinder." : "";
    const wreck = mishap ? ` ${words.mishap}` : "";
    return finish(pushScene(next, {
      title: dest.name,
      body: `${days === 1 ? "A day" : `${days} days`} of ${stretch.label}. The ${words.party} is at ${dest.name}. ${dest.note}.${guided}${warning}${wreck}`,
      deltas: [
        { label: words.food, value: `−${food}` },
        { label: words.strength, value: `−${strength}` },
        { label: "Days", value: `+${days}` },
      ],
      still: dest.id,
    }));
  }

  if (actionId === "hunt") {
    const empty = Math.random() < 0.32;
    const here = campById(state.locationId, scenario.id).name;
    const next = spendDay({ ...state, food: clamp(state.food + (empty ? 0 : 14)), strength: clamp(state.strength + (empty ? 4 : 6)), trust: clamp(state.trust - (state.guided ? 0 : 3)) }, 1, state.locationId);
    return finish(pushScene(next, {
      title: empty ? "Nothing found" : "A day in camp",
      body: empty ? `You stay at ${here}. They come back with empty hands. The day is gone.` : `You stay at ${here}. Something comes back. Legs rest. The clock does not.`,
      deltas: [
        { label: words.food, value: empty ? "+0" : "+14" },
        { label: words.strength, value: empty ? "+4" : "+6" },
        { label: "Days", value: "+1" },
      ],
      still: empty ? "flats" : state.locationId,
    }));
  }

  if (actionId === "gift") {
    const next = spendDay({ ...state, food: clamp(state.food - 10), trust: clamp(state.trust + 16) }, 1, state.locationId);
    return finish(pushScene(next, {
      title: words.gift,
      body: `You set something aside. They take it without ceremony. They will talk again.`,
      deltas: [
        { label: words.food, value: "−10" },
        { label: words.trust, value: "+16" },
        { label: "Days", value: "+1" },
      ],
      still: "gifts",
    }));
  }

  if (actionId === "guide") {
    const next = spendDay({ ...state, food: clamp(state.food - 8), guided: true }, 1, state.locationId);
    return finish(pushScene(next, {
      title: "Someone joins",
      body: "They agree to lead. Later stretches will cost less. The bargain is already gone from the stores.",
      deltas: [
        { label: words.food, value: "−8" },
        { label: "Guide", value: "With you" },
        { label: "Days", value: "+1" },
      ],
      still: state.locationId,
    }));
  }

  const broke = Math.random() < 0.5;
  const nextWeather: Weather = broke ? (Math.random() < 0.5 ? "clear" : "wind") : "storm";
  const next: WorldState = { ...state, day: state.day + 1, seasonLeft: state.seasonLeft - 1, food: clamp(state.food - 6), strength: clamp(state.strength - 4), weather: nextWeather };
  return finish(pushScene(next, {
    title: broke ? "The weather lifts" : "Still holding",
    body: broke ? "You wait. By morning the worst of it has moved off." : "The weather sits on camp another day. Stores go into staying put, not into miles.",
    deltas: [
      { label: words.food, value: "−6" },
      { label: words.strength, value: "−4" },
      { label: "Sky", value: nextWeather },
    ],
    still: "storm",
  }));
}

export function outcomeCopy(state: WorldState) {
  if (state.outcome === "playing") return null;
  return scenarioOf(state).outcomes[state.outcome];
}
