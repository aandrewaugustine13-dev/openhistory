import { campById, type WorldState } from "./engine";

export function stillPrompt(state: WorldState, actionId?: string): string {
  const camp = campById(state.locationId);
  const sky =
    state.weather === "storm"
      ? "A heavy storm sits on the camp, low dark sky, stock on the picket, no one on the trail."
      : state.weather === "wind"
        ? "Hard wind pushes dust across the sage."
        : "Clear hard light, long shadows, dry grass.";
  const guided = state.guided ? " A Shoshone guide is with the party." : "";
  const beat = (() => {
    if (state.outcome === "through") {
      return "A tired covered-wagon party reaches the ferry on the Green River. Arrival, not celebration.";
    }
    if (actionId === "gift") {
      return "Emigrants set out flour and a wool blanket. Shoshone guides take them without ceremony.";
    }
    if (actionId === "press") {
      return `Covered wagons and oxen arrive at ${camp.name}. ${camp.note}.`;
    }
    if (actionId === "hunt") {
      return `The party rests at ${camp.name}. Hunters return to the wagons with a small kill.`;
    }
    if (actionId === "guide") {
      return "A Shoshone guide joins the wagon party beside the picketed stock.";
    }
    if (actionId === "wait") {
      return "The party waits beside braced wagons while the weather holds them.";
    }
    return `Morning camp at ${camp.name}. ${camp.note}. Wagons and oxen in the yard.`;
  })();
  return `Photorealistic cinematic still, 1846 American West, South Pass country. ${beat} ${sky}${guided} No modern elements, no text. Quiet documentary feel.`;
}
