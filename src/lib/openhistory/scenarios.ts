import type { Camp, Scene, Stretch } from "./engine";
import type { Journey } from "./catalog";

export interface Effect {
  food?: number;
  strength?: number;
  trust?: number;
  days?: number;
  guided?: boolean;
  warned?: boolean;
  title: string;
  body: string;
  still: string;
}

export interface ScenarioEvent {
  id: string;
  title: string;
  body: string;
  still: string;
  places: string[];
  choices: { id: string; label: string; detail: string; effect: Effect }[];
}

export interface Scenario {
  id: string;
  title: string;
  when: string;
  blurb: string;
  cover: string;
  look: string;
  clock: string;
  words: {
    food: string;
    strength: string;
    trust: string;
    hunt: string;
    huntDetail: string;
    gift: string;
    guide: string;
    forceRisk: string;
    mishap: string;
    wait: string;
    party: string;
  };
  start: { food: number; strength: number; trust: number; seasonLeft: number };
  camps: Camp[];
  stretches: Stretch[];
  weatherHot: string[];
  events: ScenarioEvent[];
  opening: Scene;
  outcomes: {
    through: { title: string; body: string };
    stranded: { title: string; body: string };
    broken: { title: string; body: string };
  };
}

export const SCENARIOS: Scenario[] = [
  {
    id: "south-pass",
    title: "South Pass",
    when: "1846",
    blurb: "A wagon party has twelve days of season. The stores will not cover a careful crossing.",
    cover: "/scenes/bridger.jpg",
    look: "1846 American West, South Pass country, covered wagons and oxen",
    clock: "days of season",
    words: {
      food: "Food",
      strength: "Strength",
      trust: "Trust",
      hunt: "Rest and hunt",
      huntDetail: "A day. The flats may be bare.",
      gift: "Offer gifts",
      guide: "Ask the guides to lead",
      forceRisk: "a wagon may not make it",
      mishap: "A wagon bogged. You cut it loose and lost the day you thought you had saved.",
      wait: "Wait the storm out",
      party: "party",
    },
    start: { food: 68, strength: 80, trust: 28, seasonLeft: 12 },
    camps: [
      { id: "bridger", name: "Fort Bridger", note: "Trading post on Black's Fork", x: 8, y: 62 },
      { id: "sandy", name: "Little Sandy", note: "Alkali, and almost no water", x: 28, y: 38 },
      { id: "pass", name: "South Pass", note: "The continental divide", x: 50, y: 28 },
      { id: "springs", name: "Pacific Springs", note: "First water west of the divide", x: 72, y: 42 },
      { id: "green", name: "Green River", note: "The ferry, and the way on", x: 92, y: 64 },
    ],
    stretches: [
      { from: "bridger", to: "sandy", days: 2, food: 16, strength: 8, label: "sage and alkali" },
      { from: "sandy", to: "pass", days: 2, food: 22, strength: 14, label: "the climb to the divide" },
      { from: "pass", to: "springs", days: 1, food: 12, strength: 10, label: "down the west slope" },
      { from: "springs", to: "green", days: 2, food: 14, strength: 8, label: "open country to the ferry" },
    ],
    weatherHot: ["sandy", "pass"],
    events: [
      {
        id: "alkali",
        title: "Alkali water",
        body: "The only water here is white with alkali. Drink it and keep the day, or spend a day finding a seep.",
        still: "flats",
        places: ["sandy"],
        choices: [
          { id: "alkali-drink", label: "Drink it", detail: "Keep the day. Strength takes the hit.", effect: { strength: -14, title: "Alkali", body: "You drink. The water is bitter. By evening two of the party are down.", still: "flats" } },
          { id: "alkali-detour", label: "Find clean water", detail: "A day. The legs come back.", effect: { days: 1, food: -4, strength: 8, title: "A seep", body: "You spend the day and find a seep off the trail. The water is clean. The season is shorter.", still: "flats" } },
        ],
      },
      {
        id: "axle",
        title: "A cracked axle",
        body: "The off wagon's axle is split. Repair it and lose a day, or throw cargo and roll on lighter.",
        still: "flats",
        places: ["pass", "springs"],
        choices: [
          { id: "axle-repair", label: "Repair it", detail: "Strength and a day.", effect: { days: 1, strength: -8, title: "The axle holds", body: "You splice the axle and lose the day. The wagon rolls. The party is spent.", still: "flats" } },
          { id: "axle-lighten", label: "Lighten the load", detail: "Food goes over the side.", effect: { food: -14, title: "Cargo over the side", body: "Flour and a trunk go into the sage. The cracked wagon rolls. The stores are thinner.", still: "flats" } },
        ],
      },
      {
        id: "company",
        title: "Another party",
        body: "A smaller train is camped ahead. They will trade news of the next stretch for flour.",
        still: "gifts",
        places: ["pass", "springs"],
        choices: [
          { id: "company-trade", label: "Trade for the warning", detail: "Flour now. The next stretch costs less.", effect: { food: -8, warned: true, title: "News of the trail", body: "Flour changes hands. They tell you where the next stretch bogs. The next march will cost less.", still: "gifts" } },
          { id: "company-pass", label: "Keep the flour", detail: "No bargain. No warning.", effect: { title: "No bargain", body: "You keep the flour. They keep what they know.", still: "bridger" } },
        ],
      },
      {
        id: "fever",
        title: "Fever in camp",
        body: "Two of the party are down. Stay and they may walk tomorrow. Push and you carry them.",
        still: "storm",
        places: ["pass"],
        choices: [
          { id: "fever-stay", label: "Stay the day", detail: "Strength returns. The season does not.", effect: { days: 1, strength: 12, title: "A day for the sick", body: "You stay. By morning they can walk. The season is a day shorter.", still: "storm" } },
          { id: "fever-push", label: "Carry them on", detail: "No day lost. Strength falls further.", effect: { strength: -10, title: "Carried", body: "You move them in a wagon and keep the day. The party pays for it in legs.", still: "storm" } },
        ],
      },
    ],
    opening: {
      title: "Morning at the post",
      body: "Fort Bridger is behind the wagons and the pass is still open. Twelve days of season. The stores will not cover a careful crossing unless you hunt, trade, or gamble a march.",
      deltas: [],
      still: "bridger",
    },
    outcomes: {
      through: { title: "Through", body: "Green River. The ferry is there. The pass is behind you. The party is thinner than it was at Fort Bridger, and it is still a party." },
      stranded: { title: "Snow on the pass", body: "The season closed before you reached the river. The days you spent hunting, waiting, and bargaining were the days the miles needed." },
      broken: { title: "The party stops", body: "Food or strength hit the bottom. There is no further legal move. This is a failed crossing, not a story that continues anyway." },
    },
  },
  {
    id: "bering",
    title: "The land bridge",
    when: "c. 15,000 years ago",
    blurb: "A band on the steppe of Beringia. The ice window is short. Meat, legs, and kinship are the whole scoreboard.",
    cover: "/scenes/flats.jpg",
    look: "Late Pleistocene Beringia, open steppe, a small band of hunters in hide clothing, mammoth country, no modern elements",
    clock: "days of open ground",
    words: {
      food: "Meat",
      strength: "Legs",
      trust: "Kinship",
      hunt: "Hunt the steppe",
      huntDetail: "A day. The herds may have moved on.",
      gift: "Share a kill",
      guide: "Follow those who know the ice",
      forceRisk: "someone may not make the next camp",
      mishap: "The ice gave under a runner. You lost the day you thought you had saved, and more of the meat.",
      wait: "Wait the whiteout out",
      party: "band",
    },
    start: { food: 54, strength: 76, trust: 40, seasonLeft: 14 },
    camps: [
      { id: "coast", name: "The old coast", note: "Last timber before the steppe", x: 8, y: 64 },
      { id: "steppe", name: "Beringia", note: "Dry grass, herds, and a long sky", x: 28, y: 40 },
      { id: "wall", name: "The ice wall", note: "Where the glaciers close the way", x: 50, y: 26 },
      { id: "corridor", name: "The corridor", note: "A seam of open ground between the ice", x: 72, y: 44 },
      { id: "south", name: "The open south", note: "Land that does not freeze shut", x: 92, y: 66 },
    ],
    stretches: [
      { from: "coast", to: "steppe", days: 2, food: 14, strength: 8, label: "open steppe" },
      { from: "steppe", to: "wall", days: 2, food: 18, strength: 16, label: "toward the ice" },
      { from: "wall", to: "corridor", days: 2, food: 16, strength: 18, label: "the seam between the glaciers" },
      { from: "corridor", to: "south", days: 2, food: 12, strength: 10, label: "down out of the ice" },
    ],
    weatherHot: ["wall", "corridor"],
    events: [
      {
        id: "crevasse",
        title: "A seam in the ice",
        body: "The way ahead is split. Go around and lose a day, or cross on a snow bridge and risk the legs.",
        still: "flats",
        places: ["wall", "corridor"],
        choices: [
          { id: "ice-around", label: "Go around", detail: "A day. The band stays whole.", effect: { days: 1, food: -6, title: "The long way", body: "You walk the edge of the seam. The day is gone. Everyone is still on their feet.", still: "flats" } },
          { id: "ice-cross", label: "Cross the bridge", detail: "Keep the day. Legs may not.", effect: { strength: -16, title: "The bridge holds, barely", body: "The snow bridge groans and holds. Two of the band are shaken. You keep the day.", still: "storm" } },
        ],
      },
      {
        id: "herd",
        title: "The herds have moved",
        body: "Sign is old. Follow it and spend a day, or push on hungry.",
        still: "flats",
        places: ["steppe"],
        choices: [
          { id: "herd-follow", label: "Follow the sign", detail: "A day. Meat if the trail is true.", effect: { days: 1, food: 10, title: "A late kill", body: "The sign was a day old and still true. You eat. The window is shorter.", still: "bridger" } },
          { id: "herd-push", label: "Push on", detail: "Keep the day. The bags stay light.", effect: { food: -6, title: "Empty bags", body: "You leave the sign and walk. Tonight the bags are lighter than they should be.", still: "flats" } },
        ],
      },
      {
        id: "band",
        title: "Another band",
        body: "People who have already tried the ice. They will trade what they saw for meat.",
        still: "gifts",
        places: ["steppe", "wall"],
        choices: [
          { id: "band-trade", label: "Trade for the way", detail: "Meat now. The next stretch costs less.", effect: { food: -8, warned: true, title: "They have seen it", body: "Meat changes hands. They tell you where the ice is rotten. The next stretch will be kinder.", still: "gifts" } },
          { id: "band-pass", label: "Keep the meat", detail: "No bargain. No warning.", effect: { title: "You walk past", body: "You keep what you have. They keep what they know.", still: "bridger" } },
        ],
      },
    ],
    opening: {
      title: "The last timber",
      body: "Behind you is forest. Ahead is steppe, then ice. Fourteen days before the corridor closes. The bags will not cover a careful crossing.",
      deltas: [],
      still: "flats",
    },
    outcomes: {
      through: { title: "South of the ice", body: "The glaciers are behind the band. The ground stays open. You are fewer than you were on the old coast, and you are still a band." },
      stranded: { title: "The corridor closes", body: "The ice shut before you were through it. The days you spent hunting and waiting were the days the seam needed." },
      broken: { title: "The band stops", body: "Meat or legs hit the bottom. There is no further legal move." },
    },
  },
  {
    id: "long-march",
    title: "The Long March",
    when: "1934–35",
    blurb: "A column with a short clock and thin grain. Discipline, forage, and the next river.",
    cover: "/scenes/storm.jpg",
    look: "1934 China, a Red Army column on a mountain road, straw hats, rifles, river mist, documentary",
    clock: "days before the ring closes",
    words: {
      food: "Grain",
      strength: "Strength",
      trust: "Discipline",
      hunt: "Forage",
      huntDetail: "A day. The villages may be empty.",
      gift: "Leave grain with a village",
      guide: "Take a local who knows the fords",
      forceRisk: "stragglers may not keep up",
      mishap: "The night march broke the rear. You lost the day you thought you had saved, and grain with it.",
      wait: "Hold for the weather",
      party: "column",
    },
    start: { food: 48, strength: 70, trust: 55, seasonLeft: 16 },
    camps: [
      { id: "jiangxi", name: "Jiangxi", note: "The ring is already closing", x: 8, y: 60 },
      { id: "xiang", name: "Xiang River", note: "The first crossing, under fire", x: 28, y: 42 },
      { id: "zunyi", name: "Zunyi", note: "A pause, and an argument about the road", x: 50, y: 28 },
      { id: "luding", name: "Luding", note: "The bridge, and the gorge", x: 72, y: 40 },
      { id: "yanan", name: "The northwest", note: "Open country, and an end to the ring", x: 92, y: 64 },
    ],
    stretches: [
      { from: "jiangxi", to: "xiang", days: 2, food: 12, strength: 14, label: "west, with the ring behind" },
      { from: "xiang", to: "zunyi", days: 3, food: 16, strength: 16, label: "into the mountains" },
      { from: "zunyi", to: "luding", days: 2, food: 14, strength: 18, label: "toward the gorge" },
      { from: "luding", to: "yanan", days: 3, food: 16, strength: 14, label: "the long grass to the northwest" },
    ],
    weatherHot: ["xiang", "luding"],
    events: [
      {
        id: "river",
        title: "The crossing is watched",
        body: "The far bank is held. Cross now and take the losses, or look for a ford and spend a day.",
        still: "river",
        places: ["xiang", "luding"],
        choices: [
          { id: "river-now", label: "Cross now", detail: "Keep the day. Strength falls.", effect: { strength: -16, title: "Across", body: "You cross under fire. The column is on the far bank. It is thinner.", still: "river" } },
          { id: "river-ford", label: "Find a ford", detail: "A day. Fewer losses.", effect: { days: 1, strength: -6, title: "A ford upstream", body: "A local shows a shallow place. You lose the day and keep more of the column.", still: "river" } },
        ],
      },
      {
        id: "split",
        title: "The column argues",
        body: "Two roads. One is shorter and exposed. One is longer and quiet. Discipline decides whether you stay one column.",
        still: "gifts",
        places: ["zunyi"],
        choices: [
          { id: "split-hold", label: "Hold the column together", detail: "A day of argument. Discipline rises.", effect: { days: 1, trust: 12, title: "One column", body: "You stop and settle it. The column moves as one. The clock does not care.", still: "gifts" } },
          { id: "split-push", label: "Take the short road", detail: "Keep the day. Discipline frays.", effect: { trust: -14, title: "Two speeds", body: "You take the short road. The rear falls behind. You are still moving, and less of a column.", still: "storm" } },
        ],
      },
      {
        id: "village",
        title: "A village on the road",
        body: "They have grain and they have seen the other army. Share, and they may tell you the next bend.",
        still: "gifts",
        places: ["xiang", "zunyi", "luding"],
        choices: [
          { id: "village-share", label: "Share grain", detail: "Grain now. The next stretch costs less.", effect: { food: -8, warned: true, title: "They tell you the bend", body: "Grain changes hands. They tell you where the road is watched. The next march will cost less.", still: "gifts" } },
          { id: "village-pass", label: "Take nothing, give nothing", detail: "No bargain. No warning.", effect: { title: "You pass through", body: "You leave the village as you found it. You also leave what they knew.", still: "bridger" } },
        ],
      },
    ],
    opening: {
      title: "The ring is closing",
      body: "Jiangxi will not hold. Sixteen days before the pursuit closes the next river. The grain will not cover a careful march.",
      deltas: [],
      still: "storm",
    },
    outcomes: {
      through: { title: "Out of the ring", body: "The northwest. The pursuit is behind you. The column is thinner than it was in Jiangxi, and it is still a column." },
      stranded: { title: "The ring closes", body: "The days ran out before the northwest. The time you spent foraging and arguing was the time the road needed." },
      broken: { title: "The column stops", body: "Grain or strength hit the bottom. There is no further legal move." },
    },
  },
];

const registered = new Map<string, Scenario>();

export function registerScenario(scenario: Scenario) {
  registered.set(scenario.id, scenario);
}

export function scenarioById(id: string): Scenario {
  return registered.get(id) ?? SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

function withCover(scenario: Scenario, cover: string): Scenario {
  return { ...scenario, cover, opening: { ...scenario.opening, still: cover } };
}

export function scenarioFromJourney(journey: Journey): Scenario {
  const known = SCENARIOS.find((s) => s.id === journey.scenarioId);
  if (known) return withCover(known, journey.cover);
  const places = journey.places.slice(0, 5);
  while (places.length < 5) places.push({ name: "The next camp", note: "More country" });
  const camps: Camp[] = places.map((place, i) => ({
    id: `p${i}`,
    name: place.name,
    note: place.note,
    x: 8 + i * 21,
    y: i % 2 === 0 ? 62 : 30,
  }));
  const stretches: Stretch[] = camps.slice(0, -1).map((camp, i) => ({
    from: camp.id,
    to: camps[i + 1].id,
    days: 2,
    food: 14,
    strength: 12,
    label: camps[i + 1].note.toLowerCase(),
  }));
  const opening: Scene = {
    title: journey.places[0]?.name ?? journey.title,
    body: `${journey.constraint} ${journey.words.food}, ${journey.words.strength.toLowerCase()}, and ${journey.words.trust.toLowerCase()} are the scoreboard.`,
    deltas: [],
    still: journey.cover,
  };
  return {
    id: journey.id,
    title: journey.title,
    when: journey.when,
    blurb: journey.constraint,
    cover: journey.cover,
    look: `${journey.when}, ${journey.region}, a ${journey.words.party} on the move, documentary`,
    clock: journey.clock,
    words: {
      food: journey.words.food,
      strength: journey.words.strength,
      trust: journey.words.trust,
      hunt: "Forage",
      huntDetail: "A day. The country may be bare.",
      gift: "Offer something",
      guide: "Take someone who knows the country",
      forceRisk: "someone may not make the next camp",
      mishap: "The forced march cost more than it saved.",
      wait: "Wait the weather out",
      party: journey.words.party,
    },
    start: { food: 60, strength: 74, trust: 36, seasonLeft: journey.seasonLeft },
    camps,
    stretches,
    weatherHot: [camps[2].id],
    events: [
      {
        id: "barrier",
        title: "The way is closed",
        body: journey.constraint,
        still: "flats",
        places: [camps[1].id, camps[2].id],
        choices: [
          { id: "barrier-wait", label: "Go around", detail: "A day. The column stays whole.", effect: { days: 1, food: -6, title: "The long way", body: "You go around. The day is gone. Everyone is still moving.", still: "flats" } },
          { id: "barrier-force", label: "Go through", detail: "Keep the day. It costs.", effect: { strength: -14, title: "Through", body: "You force it. The day is kept. The column is thinner.", still: "storm" } },
        ],
      },
      {
        id: "locals",
        title: "People who know the road",
        body: "They have seen what is ahead. They will trade what they know.",
        still: "gifts",
        places: [camps[2].id, camps[3].id],
        choices: [
          { id: "locals-trade", label: "Trade for the warning", detail: "Stores now. The next stretch costs less.", effect: { food: -8, warned: true, title: "They tell you", body: "Something changes hands. They tell you where the next stretch fails.", still: "gifts" } },
          { id: "locals-pass", label: "Keep moving", detail: "No bargain. No warning.", effect: { title: "No bargain", body: "You keep what you have. They keep what they know.", still: "bridger" } },
        ],
      },
    ],
    opening,
    outcomes: {
      through: { title: "Through", body: `${camps[4].name}. The constraint is behind you. The ${journey.words.party} is thinner than it was, and it is still a ${journey.words.party}.` },
      stranded: { title: "The clock ran out", body: `${journey.constraint} The days you spent waiting were the days the road needed.` },
      broken: { title: "It stops", body: `${journey.words.food} or ${journey.words.strength.toLowerCase()} hit the bottom. There is no further legal move.` },
    },
  };
}
