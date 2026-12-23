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

export const CAMPS: Camp[] = [
  { id: "bridger", name: "Fort Bridger", note: "Trading post on Black's Fork", x: 8, y: 62 },
  { id: "sandy", name: "Little Sandy", note: "Alkali, and almost no water", x: 28, y: 38 },
  { id: "pass", name: "South Pass", note: "The continental divide", x: 50, y: 28 },
  { id: "springs", name: "Pacific Springs", note: "First water west of the divide", x: 72, y: 42 },
  { id: "green", name: "Green River", note: "The ferry, and the way on", x: 92, y: 64 },
];

export const STRETCHES: Stretch[] = [
  { from: "bridger", to: "sandy", days: 2, food: 16, strength: 8, label: "sage and alkali" },
  { from: "sandy", to: "pass", days: 2, food: 22, strength: 14, label: "the climb to the divide" },
  { from: "pass", to: "springs", days: 1, food: 12, strength: 10, label: "down the west slope" },
  { from: "springs", to: "green", days: 2, food: 14, strength: 8, label: "open country to the ferry" },
];

const SAVE_KEY = "openhistory-south-pass-v2";

export function freshState(): WorldState {
  return {
    locationId: "bridger",
    day: 1,
    seasonLeft: 12,
    food: 68,
    strength: 80,
    trust: 28,
    guided: false,
    warned: false,
    weather: "clear",
    outcome: "playing",
    event: null,
    scenes: [
      {
        title: "Morning at the post",
        body: "Fort Bridger is behind the wagons and the pass is still open. Twelve days of season. The stores will not cover a careful crossing unless you hunt, trade, or gamble a march. The guides are watching.",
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
    data.event = data.event ?? null;
    data.warned = Boolean(data.warned);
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
  const storm = atDivide ? 0.32 : 0.16;
  if (r < storm) return "storm";
  if (r < storm + 0.34) return "wind";
  return "clear";
}

function finish(state: WorldState): WorldState {
  if (state.locationId === "green" && !state.event) return { ...state, outcome: "through" };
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

const EVENTS: Record<string, TrailEvent> = {
  alkali: {
    id: "alkali",
    title: "Alkali water",
    body: "The only water at Little Sandy is white with alkali. Drink it and keep the day, or spend a day finding a seep.",
    still: "flats",
    choices: [
      { id: "alkali-drink", label: "Drink it", detail: "Keep the day. Strength takes the hit." },
      { id: "alkali-detour", label: "Find clean water", detail: "A day. The legs come back." },
    ],
  },
  axle: {
    id: "axle",
    title: "A cracked axle",
    body: "The off wagon's axle is split. Repair it and lose a day, or throw cargo and roll on lighter.",
    still: "flats",
    choices: [
      { id: "axle-repair", label: "Repair it", detail: "Strength and a day." },
      { id: "axle-lighten", label: "Lighten the load", detail: "Food goes over the side. You keep moving." },
    ],
  },
  company: {
    id: "company",
    title: "Another party",
    body: "A smaller train is camped ahead. They will trade news of the next stretch for flour.",
    still: "gifts",
    choices: [
      { id: "company-trade", label: "Trade for the warning", detail: "Flour now. The next stretch costs less." },
      { id: "company-pass", label: "Keep the flour", detail: "No bargain. No warning." },
    ],
  },
  fever: {
    id: "fever",
    title: "Fever in camp",
    body: "Two of the party are down. Stay and they may walk tomorrow. Push and you carry them.",
    still: "storm",
    choices: [
      { id: "fever-stay", label: "Stay the day", detail: "Strength returns. The season does not." },
      { id: "fever-push", label: "Carry them on", detail: "No day lost. Strength falls further." },
    ],
  },
};

function rollEvent(arrived: string, state: WorldState): TrailEvent | null {
  if (arrived === "green" || arrived === "bridger") return null;
  if (Math.random() > 0.7) return null;
  if (arrived === "sandy") return EVENTS.alkali;
  if (arrived === "pass" && state.strength < 48) return EVENTS.fever;
  if (arrived === "pass") return Math.random() < 0.55 ? EVENTS.company : EVENTS.axle;
  return Math.random() < 0.5 ? EVENTS.axle : EVENTS.company;
}

export function actionsFor(state: WorldState): ActionView[] {
  if (state.event) {
    return state.event.choices.map((choice) => ({
      id: choice.id,
      label: choice.label,
      detail: choice.detail,
      enabled: state.outcome === "playing",
      stake: "cost" as const,
    }));
  }

  const stretch = nextStretch(state.locationId);
  const ended = state.outcome !== "playing";
  const cost = stretch ? travelCost(stretch, state) : null;
  const dest = stretch ? campById(stretch.to) : null;
  const forceDays = cost ? Math.max(1, cost.days - 1) : 0;

  const pressReason = (() => {
    if (ended) return "The crossing is already decided.";
    if (!stretch || !cost || !dest) return "You are already at the river.";
    if (state.weather === "storm") return "A storm is on the trail. Moving would scatter the stock.";
    if (state.food < cost.food) return `This stretch needs ${cost.food} food. You have ${state.food}.`;
    if (state.strength < cost.strength) return "The party is too spent to make this stretch.";
    return undefined;
  })();

  const forceFood = cost ? cost.food + 2 : 0;
  const forceStrength = cost ? cost.strength + 4 : 0;
  const forceReason = (() => {
    if (pressReason && pressReason !== "You are already at the river.") {
      if (state.weather === "storm") return pressReason;
      if (!stretch) return pressReason;
    }
    if (ended) return "The crossing is already decided.";
    if (!stretch || !cost) return "You are already at the river.";
    if (state.weather === "storm") return "A storm is on the trail. Forcing it would wreck the train.";
    if (state.food < forceFood) return `Forcing it needs ${forceFood} food. You have ${state.food}.`;
    if (state.strength < forceStrength) return "No strength left to force a march.";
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
      detail: cost ? `${cost.days} days · −${cost.food} food · −${cost.strength} strength` : "No trail left",
      enabled: !pressReason,
      reason: pressReason,
      stake: "safe",
    },
    {
      id: "force",
      label: dest ? `Force the march to ${dest.name}` : "Force the march",
      detail: cost
        ? `${forceDays} day${forceDays === 1 ? "" : "s"} · −${forceFood} food · a wagon may not make it`
        : "No trail left",
      enabled: !forceReason,
      reason: forceReason,
      stake: "gamble",
    },
    {
      id: "hunt",
      label: "Rest and hunt",
      detail: "A day. The flats may be bare.",
      enabled: !huntReason,
      reason: huntReason,
      stake: "gamble",
    },
    {
      id: "gift",
      label: "Offer gifts",
      detail: "−10 food · +16 trust · a day",
      enabled: !giftReason,
      reason: giftReason,
      stake: "cost",
    },
    {
      id: "guide",
      label: "Ask the guides to lead",
      detail: "−8 food · later stretches cost less",
      enabled: !guideReason,
      reason: guideReason,
      stake: "cost",
    },
    {
      id: "wait",
      label: "Wait the storm out",
      detail: "A day. The sky may break. Food still goes.",
      enabled: !waitReason,
      reason: waitReason,
      stake: "safe",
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

function arrive(state: WorldState, destId: string): WorldState {
  const event = rollEvent(destId, state);
  return { ...state, warned: false, event };
}

export function resolve(state: WorldState, actionId: string): WorldState {
  if (state.outcome !== "playing") return state;
  const action = actionsFor(state).find((a) => a.id === actionId);
  if (!action?.enabled) return state;

  if (state.event) return finish(resolveEvent(state, actionId));

  if (actionId === "press" || actionId === "force") {
    const stretch = nextStretch(state.locationId);
    if (!stretch) return state;
    const cost = travelCost(stretch, state);
    const dest = campById(stretch.to);
    const forcing = actionId === "force";
    const days = forcing ? Math.max(1, cost.days - 1) : cost.days;
    const mishap = forcing && Math.random() < 0.42;
    const food = cost.food + (forcing ? 2 : 0) + (mishap ? 8 : 0);
    const strength = cost.strength + (forcing ? 4 : 0) + (mishap ? 12 : 0);
    const next = arrive(
      spendDay(
        {
          ...state,
          locationId: dest.id,
          food: clamp(state.food - food),
          strength: clamp(state.strength - strength),
        },
        days,
        dest.id,
      ),
      dest.id,
    );
    const guided = state.guided ? " The guide kept you off the worst ground." : "";
    const warning = state.warned ? " The warning paid: the stretch was kinder." : "";
    const wreck = mishap ? " A wagon bogged. You cut it loose and lost the day you thought you had saved." : "";
    return finish(
      pushScene(next, {
        title: dest.name,
        body: `${days === 1 ? "A day" : `${days} days`} of ${stretch.label}. The party is at ${dest.name}. ${dest.note}.${guided}${warning}${wreck}`,
        deltas: [
          { label: "Food", value: `−${food}` },
          { label: "Strength", value: `−${strength}` },
          { label: "Days", value: `+${days}` },
        ],
        still: dest.id === "green" ? "river" : dest.id === "sandy" ? "flats" : "bridger",
      }),
    );
  }

  if (actionId === "hunt") {
    const empty = Math.random() < 0.32;
    const foodGain = empty ? 0 : Math.min(14, 100 - state.food);
    const strengthGain = Math.min(empty ? 4 : 6, 100 - state.strength);
    const next = spendDay(
      {
        ...state,
        food: clamp(state.food + (empty ? 0 : 14)),
        strength: clamp(state.strength + (empty ? 4 : 6)),
        trust: clamp(state.trust - (state.guided ? 0 : 3)),
      },
      1,
      state.locationId,
    );
    return finish(
      pushScene(next, {
        title: empty ? "Nothing on the flats" : "A day in camp",
        body: empty
          ? `You stay at ${campById(state.locationId).name}. The hunters come back with empty hands. The day is gone.`
          : `You stay at ${campById(state.locationId).name}. Hunters come back with something. Legs rest. The season does not.`,
        deltas: [
          { label: "Food", value: empty ? "+0" : `+${foodGain}` },
          { label: "Strength", value: `+${strengthGain}` },
          { label: "Days", value: "+1" },
        ],
        still: empty ? "flats" : "bridger",
      }),
    );
  }

  if (actionId === "gift") {
    const trustGain = Math.min(16, 100 - state.trust);
    const next = spendDay(
      { ...state, food: clamp(state.food - 10), trust: clamp(state.trust + 16) },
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
      { ...state, food: clamp(state.food - 8), guided: true },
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

  const broke = Math.random() < 0.5;
  const nextWeather: Weather = broke ? (Math.random() < 0.5 ? "clear" : "wind") : "storm";
  const next: WorldState = {
    ...state,
    day: state.day + 1,
    seasonLeft: state.seasonLeft - 1,
    food: clamp(state.food - 6),
    strength: clamp(state.strength - 4),
    weather: nextWeather,
  };
  return finish(
    pushScene(next, {
      title: broke ? "The storm lifts" : "Still storming",
      body: broke
        ? "You keep the stock on the picket and wait. By morning the worst of it has moved off."
        : "The storm sits on camp another day. Food goes into staying put, not into miles.",
      deltas: [
        { label: "Food", value: "−6" },
        { label: "Strength", value: "−4" },
        { label: "Sky", value: nextWeather },
      ],
      still: "storm",
    }),
  );
}

function resolveEvent(state: WorldState, id: string): WorldState {
  const here = campById(state.locationId).name;
  const clear = { ...state, event: null };
  if (id === "alkali-drink") {
    return pushScene(
      { ...clear, strength: clamp(state.strength - 14) },
      {
        title: "Alkali",
        body: `You drink at ${here}. The water is bitter. By evening two of the party are down.`,
        deltas: [{ label: "Strength", value: "−14" }],
        still: "flats",
      },
    );
  }
  if (id === "alkali-detour") {
    const next = spendDay({ ...clear, food: clamp(state.food - 4), strength: clamp(state.strength + 8) }, 1, state.locationId);
    return pushScene(next, {
      title: "A seep",
      body: "You spend the day and find a seep off the trail. The water is clean. The season is shorter.",
      deltas: [
        { label: "Strength", value: "+8" },
        { label: "Food", value: "−4" },
        { label: "Days", value: "+1" },
      ],
      still: "flats",
    });
  }
  if (id === "axle-repair") {
    const next = spendDay({ ...clear, strength: clamp(state.strength - 8) }, 1, state.locationId);
    return pushScene(next, {
      title: "The axle holds",
      body: "You splice the axle and lose the day. The wagon rolls. The party is spent.",
      deltas: [
        { label: "Strength", value: "−8" },
        { label: "Days", value: "+1" },
      ],
      still: "flats",
    });
  }
  if (id === "axle-lighten") {
    return pushScene(
      { ...clear, food: clamp(state.food - 14) },
      {
        title: "Cargo over the side",
        body: "Flour and a trunk go into the sage. The cracked wagon rolls. The stores are thinner.",
        deltas: [{ label: "Food", value: "−14" }],
        still: "flats",
      },
    );
  }
  if (id === "company-trade") {
    return pushScene(
      { ...clear, food: clamp(state.food - 8), warned: true },
      {
        title: "News of the trail",
        body: "Flour changes hands. They tell you where the next stretch bogs, and where it doesn't. The next march will cost less.",
        deltas: [
          { label: "Food", value: "−8" },
          { label: "Trail", value: "Warned" },
        ],
        still: "gifts",
      },
    );
  }
  if (id === "company-pass") {
    return pushScene(clear, {
      title: "No bargain",
      body: "You keep the flour. They keep what they know. The next stretch is whatever it is.",
      deltas: [],
      still: "bridger",
    });
  }
  if (id === "fever-stay") {
    const next = spendDay({ ...clear, strength: clamp(state.strength + 12) }, 1, state.locationId);
    return pushScene(next, {
      title: "A day for the sick",
      body: "You stay. By morning they can walk. The season is a day shorter.",
      deltas: [
        { label: "Strength", value: "+12" },
        { label: "Days", value: "+1" },
      ],
      still: "storm",
    });
  }
  return pushScene(
    { ...clear, strength: clamp(state.strength - 10) },
    {
      title: "Carried",
      body: "You move them in a wagon and keep the day. The party pays for it in legs.",
      deltas: [{ label: "Strength", value: "−10" }],
      still: "storm",
    },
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
      body: "The season closed before you reached the river. The days you spent hunting, waiting, and bargaining were the days the miles needed.",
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
