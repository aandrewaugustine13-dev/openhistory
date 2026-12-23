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

export interface WorldState {
  locationId: string;
  day: number;
  seasonLeft: number;
  food: number;
  strength: number;
  trust: number;
  guided: boolean;
  weather: Weather;
  outcome: Outcome;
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
}

export const CAMPS: Camp[] = [
  { id: "bridger", name: "Fort Bridger", note: "Trading post on Black's Fork", x: 8, y: 62 },
  { id: "sandy", name: "Little Sandy", note: "Alkali, and almost no water", x: 28, y: 38 },
  { id: "pass", name: "South Pass", note: "The continental divide", x: 50, y: 28 },
  { id: "springs", name: "Pacific Springs", note: "First water west of the divide", x: 72, y: 42 },
  { id: "green", name: "Green River", note: "The ferry, and the way on", x: 92, y: 64 },
];

export const STRETCHES: Stretch[] = [
  { from: "bridger", to: "sandy", days: 2, food: 14, strength: 6, label: "sage and alkali" },
  { from: "sandy", to: "pass", days: 2, food: 18, strength: 12, label: "the climb to the divide" },
  { from: "pass", to: "springs", days: 1, food: 10, strength: 8, label: "down the west slope" },
  { from: "springs", to: "green", days: 2, food: 12, strength: 6, label: "open country to the ferry" },
];

const SAVE_KEY = "openhistory-south-pass-v1";

export function freshState(): WorldState {
  return {
    locationId: "bridger",
    day: 1,
    seasonLeft: 18,
    food: 72,
    strength: 84,
    trust: 30,
    guided: false,
    weather: "clear",
    outcome: "playing",
    scenes: [
      {
        title: "Morning at the post",
        body: "Fort Bridger is behind the wagons and the pass is still open. Food is decent. The Shoshone guides are watching, not helping. Weather, supplies, and their trust are what will decide the next fortnight.",
        deltas: [],
        still: "bridger",
      },
    ],
  };
}

export function loadState(): WorldState | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as WorldState;
    if (!data || data.locationId == null || !Array.isArray(data.scenes)) return null;
    if (!data.scenes[0]?.still) {
      data.scenes = data.scenes.map((scene) => ({ ...scene, still: scene.still ?? "bridger" }));
    }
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
}

function campIndex(id: string) {
  return CAMPS.findIndex((c) => c.id === id);
}

export function campById(id: string) {
  return CAMPS[campIndex(id)] ?? CAMPS[0];
}

function nextStretch(id: string) {
  return STRETCHES.find((s) => s.from === id);
}

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function rollWeather(atDivide: boolean, rng: () => number): Weather {
  const r = rng();
  const storm = atDivide ? 0.28 : 0.14;
  if (r < storm) return "storm";
  if (r < storm + 0.32) return "wind";
  return "clear";
}

function finish(state: WorldState): WorldState {
  if (state.locationId === "green") return { ...state, outcome: "through" };
  if (state.food <= 0 || state.strength <= 0) return { ...state, outcome: "broken" };
  if (state.seasonLeft <= 0) return { ...state, outcome: "stranded" };
  return state;
}

function pushScene(state: WorldState, scene: Scene): WorldState {
  return { ...state, scenes: [scene, ...state.scenes].slice(0, 6) };
}

function travelCost(stretch: Stretch, state: WorldState) {
  const guide = state.guided ? 0.72 : 1;
  const wind = state.weather === "wind" ? 5 : 0;
  return {
    food: Math.round(stretch.food * guide),
    strength: Math.round(stretch.strength * guide) + wind,
    days: stretch.days,
  };
}

export function actionsFor(state: WorldState): ActionView[] {
  const stretch = nextStretch(state.locationId);
  const ended = state.outcome !== "playing";
  const cost = stretch ? travelCost(stretch, state) : null;
  const dest = stretch ? campById(stretch.to) : null;

  const pressReason = (() => {
    if (ended) return "The crossing is already decided.";
    if (!stretch || !cost || !dest) return "You are already at the river.";
    if (state.weather === "storm") return "A storm is on the trail. Moving would scatter the stock.";
    if (state.food < cost.food) return `This stretch needs ${cost.food} food. You have ${state.food}.`;
    if (state.strength < cost.strength) return "The party is too spent to make this stretch.";
    return undefined;
  })();

  const huntReason = (() => {
    if (ended) return "The crossing is already decided.";
    if (state.weather === "storm") return "Nothing to hunt while the storm sits on camp.";
    if (state.food >= 100 && state.strength >= 100) return "Stores and legs are already full.";
    return undefined;
  })();

  const giftReason = (() => {
    if (ended) return "The crossing is already decided.";
    if (state.guided) return "They are already leading. More gifts would not change the bargain.";
    if (state.trust >= 100) return "Trust is as high as it will go.";
    if (state.food < 12) return "You cannot spare flour for a gift.";
    return undefined;
  })();

  const guideReason = (() => {
    if (ended) return "The crossing is already decided.";
    if (state.guided) return "A guide is already with the party.";
    if (state.trust < 48) return `They want more trust first. You have ${state.trust}; they look for 48.`;
    if (state.food < 8) return "The bargain costs food you do not have.";
    return undefined;
  })();

  const waitReason = (() => {
    if (ended) return "The crossing is already decided.";
    if (state.weather !== "storm") return "The sky is open. Waiting only spends the season.";
    return undefined;
  })();

  return [
    {
      id: "press",
      label: dest ? `Press on to ${dest.name}` : "Press on",
      detail: stretch && cost ? `${cost.days} days · ${stretch.label}` : "No trail left",
      enabled: !pressReason,
      reason: pressReason,
    },
    {
      id: "hunt",
      label: "Rest and hunt",
      detail: "A day in camp. Food and legs recover.",
      enabled: !huntReason,
      reason: huntReason,
    },
    {
      id: "gift",
      label: "Offer gifts",
      detail: "Flour and a blanket. Trust rises.",
      enabled: !giftReason,
      reason: giftReason,
    },
    {
      id: "guide",
      label: "Ask the guides to lead",
      detail: "Costs food. Later stretches cost less.",
      enabled: !guideReason,
      reason: guideReason,
    },
    {
      id: "wait",
      label: "Wait the storm out",
      detail: "Stay put. The sky may break.",
      enabled: !waitReason,
      reason: waitReason,
    },
  ];
}

function spendDay(state: WorldState, days: number, weatherAt: string): WorldState {
  return {
    ...state,
    day: state.day + days,
    seasonLeft: state.seasonLeft - days,
    weather: rollWeather(weatherAt === "pass" || weatherAt === "sandy", Math.random),
  };
}

export function resolve(state: WorldState, actionId: string): WorldState {
  if (state.outcome !== "playing") return state;
  const action = actionsFor(state).find((a) => a.id === actionId);
  if (!action?.enabled) return state;

  if (actionId === "press") {
    const stretch = nextStretch(state.locationId);
    if (!stretch) return state;
    const cost = travelCost(stretch, state);
    const dest = campById(stretch.to);
    const next: WorldState = spendDay(
      {
        ...state,
        locationId: dest.id,
        food: clamp(state.food - cost.food),
        strength: clamp(state.strength - cost.strength),
      },
      cost.days,
      dest.id,
    );
    const guided = state.guided ? " The guide kept you off the worst ground." : "";
    return finish(
      pushScene(next, {
        title: dest.name,
        body: `${cost.days === 1 ? "A day" : `${cost.days} days`} of ${stretch.label}. The party is at ${dest.name}. ${dest.note}.${guided}`,
        deltas: [
          { label: "Food", value: `−${cost.food}` },
          { label: "Strength", value: `−${cost.strength}` },
          { label: "Days", value: `+${cost.days}` },
        ],
        still: dest.id === "green" ? "river" : "flats",
      }),
    );
  }

  if (actionId === "hunt") {
    const foodGain = Math.min(16, 100 - state.food);
    const strengthGain = Math.min(8, 100 - state.strength);
    const next = spendDay(
      {
        ...state,
        food: clamp(state.food + 16),
        strength: clamp(state.strength + 8),
        trust: clamp(state.trust - (state.guided ? 0 : 3)),
      },
      1,
      state.locationId,
    );
    return finish(
      pushScene(next, {
        title: "A day in camp",
        body: `You stay at ${campById(state.locationId).name}. Hunters come back with something. Legs rest. The season does not.`,
        deltas: [
          { label: "Food", value: `+${foodGain}` },
          { label: "Strength", value: `+${strengthGain}` },
          { label: "Days", value: "+1" },
        ],
        still: "bridger",
      }),
    );
  }

  if (actionId === "gift") {
    const trustGain = Math.min(16, 100 - state.trust);
    const next = spendDay(
      {
        ...state,
        food: clamp(state.food - 10),
        trust: clamp(state.trust + 16),
      },
      1,
      state.locationId,
    );
    return finish(
      pushScene(next, {
        title: "Gifts set out",
        body: "You set aside flour and a blanket. The guides take them without ceremony. They will talk again.",
        deltas: [
          { label: "Food", value: "−10" },
          { label: "Trust", value: `+${trustGain}` },
          { label: "Days", value: "+1" },
        ],
        still: "gifts",
      }),
    );
  }

  if (actionId === "guide") {
    const next = spendDay(
      {
        ...state,
        food: clamp(state.food - 8),
        guided: true,
      },
      1,
      state.locationId,
    );
    return finish(
      pushScene(next, {
        title: "A guide joins",
        body: "They agree to lead as far as the river. Later stretches will cost less food and less strength. The bargain is flour, already gone from the stores.",
        deltas: [
          { label: "Food", value: "−8" },
          { label: "Guide", value: "With you" },
          { label: "Days", value: "+1" },
        ],
        still: "bridger",
      }),
    );
  }

  const broke = Math.random() < 0.55;
  const nextWeather: Weather = broke ? (Math.random() < 0.5 ? "clear" : "wind") : "storm";
  const next: WorldState = {
    ...state,
    day: state.day + 1,
    seasonLeft: state.seasonLeft - 1,
    food: clamp(state.food - 5),
    strength: clamp(state.strength - 3),
    weather: nextWeather,
  };
  return finish(
    pushScene(next, {
      title: broke ? "The storm lifts" : "Still storming",
      body: broke
        ? "You keep the stock on the picket and wait. By morning the worst of it has moved off."
        : "The storm sits on camp another day. Food goes into staying put, not into miles.",
      deltas: [
        { label: "Food", value: "−5" },
        { label: "Strength", value: "−3" },
        { label: "Sky", value: nextWeather },
      ],
      still: "storm",
    }),
  );
}

export function outcomeCopy(outcome: Outcome) {
  if (outcome === "through") {
    return {
      title: "Through",
      body: "Green River. The ferry is there. The pass is behind you. The party is thinner than it was at Fort Bridger, and it is still a party.",
    };
  }
  if (outcome === "stranded") {
    return {
      title: "Snow on the pass",
      body: "The season closed before you reached the river. The rules did not bend. Waiting and weather spent the days you needed for miles.",
    };
  }
  if (outcome === "broken") {
    return {
      title: "The party stops",
      body: "Food or strength hit the bottom. There is no further legal move. This is a failed crossing, not a story that continues anyway.",
    };
  }
  return null;
}
