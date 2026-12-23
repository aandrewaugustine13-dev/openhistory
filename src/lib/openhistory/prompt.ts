import { campById, scenarioOf, type WorldState } from "./engine";

export function stillPrompt(state: WorldState, actionId?: string): string {
  const scenario = scenarioOf(state);
  const camp = campById(state.locationId, scenario.id);
  const sky =
    state.weather === "storm"
      ? "A heavy storm sits on the camp, low dark sky, no one on the trail."
      : state.weather === "wind"
        ? "Hard wind pushes dust across open ground."
        : "Clear hard light, long shadows.";
  const guided = state.guided ? " Someone who knows the country is with them." : "";
  const beat = `The ${scenario.words.party} is at ${camp.name}. ${camp.note}.`;
  return `Photorealistic cinematic still. ${scenario.look}. ${beat} ${sky}${guided} No modern elements, no text. Quiet documentary feel.`;
}
