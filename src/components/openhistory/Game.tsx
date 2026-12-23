import { useEffect, useState, type ReactNode } from "react";
import { CloudRain, Compass, Handshake, Tent, Users, Wheat, Wind } from "lucide-react";
import { stillPrompt } from "@/lib/openhistory/prompt";
import { generateStill } from "@/lib/openhistory/still";
import {
  actionsFor,
  campById,
  clearSave,
  freshState,
  loadState,
  outcomeCopy,
  resolve,
  saveState,
  scenarioOf,
  type Weather,
  type WorldState,
} from "@/lib/openhistory/engine";
import { registerScenario, scenarioFromJourney } from "@/lib/openhistory/scenarios";
import { searchCatalog, TEKS, teksById, type Journey } from "@/lib/openhistory/catalog";

function Meter({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: ReactNode;
}) {
  const low = value < 25;
  return (
    <div className="min-w-0 flex-1">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs tracking-wide text-muted uppercase">
        <span className="flex items-center gap-1.5">
          {icon}
          {label}
        </span>
        <span className={low ? "text-primary" : "text-fg"}>{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-border">
        <div
          className={`h-full rounded-full ${low ? "bg-primary" : "bg-fg"}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function Sky({ weather }: { weather: Weather }) {
  if (weather === "storm") {
    return (
      <span className="inline-flex items-center gap-1.5 text-primary">
        <CloudRain className="size-4" aria-hidden /> Storm
      </span>
    );
  }
  if (weather === "wind") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Wind className="size-4" aria-hidden /> Wind
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <Compass className="size-4" aria-hidden /> Clear
    </span>
  );
}

const STILLS: Record<string, string> = {
  bridger: "/scenes/bridger.jpg",
  flats: "/scenes/flats.jpg",
  gifts: "/scenes/gifts.jpg",
  storm: "/scenes/storm.jpg",
  river: "/scenes/river.jpg",
};

function stillSrc(state: WorldState) {
  const scenario = scenarioOf(state);
  const key = state.scenes[0]?.still ?? state.locationId;
  if (key.startsWith("/")) return key;
  if (state.outcome === "through") return STILLS.river;
  if (state.weather === "storm") return STILLS.storm;
  return STILLS[key] ?? scenario.cover;
}

function WeatherVeil({ weather }: { weather: Weather }) {
  if (weather === "storm") {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "repeating-linear-gradient(104deg, transparent 0 10px, rgba(255,255,255,.45) 10px 11px)",
          animation: "oh-rain .55s linear infinite",
        }}
      />
    );
  }
  if (weather === "wind") {
    return <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-amber-200/10 via-transparent to-amber-100/20" />;
  }
  return null;
}

function Trail({ state }: { state: WorldState }) {
  const camps = scenarioOf(state).camps;
  const here = camps.findIndex((c) => c.id === state.locationId);
  return (
    <div className="relative">
      <svg viewBox="0 0 100 86" className="h-36 w-full sm:h-44" role="img" aria-label="The road">
        <path
          d={camps.map((c, i) => `${i === 0 ? "M" : "L"}${c.x} ${c.y}`).join(" ")}
          fill="none"
          stroke="currentColor"
          className="text-border"
          strokeWidth="1.2"
        />
        {camps.map((camp, i) => {
          const done = i <= here;
          const current = i === here;
          return (
            <g key={camp.id}>
              {current && <circle cx={camp.x} cy={camp.y} r="5.4" className="fill-primary/30" />}
              <circle
                cx={camp.x}
                cy={camp.y}
                r={current ? 3.2 : 2.2}
                className={current ? "fill-primary" : done ? "fill-fg" : "fill-surface"}
                stroke="currentColor"
                strokeWidth="0.6"
              />
            </g>
          );
        })}
      </svg>
      <ol className="grid gap-1" style={{ gridTemplateColumns: `repeat(${camps.length}, minmax(0, 1fr))` }}>
        {camps.map((camp, i) => (
          <li
            key={camp.id}
            className={`text-center text-xs leading-tight ${
              i === here ? "font-medium text-primary" : i < here ? "text-fg" : "text-muted"
            }`}
          >
            {camp.name}
          </li>
        ))}
      </ol>
    </div>
  );
}

const SESSION_CAP = 8;

export function Game() {
  const [query, setQuery] = useState("");
  const [teksId, setTeksId] = useState<string | undefined>();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [state, setState] = useState<WorldState>(freshState);
  const [started, setStarted] = useState(false);
  const [canContinue, setCanContinue] = useState(false);
  const [generated, setGenerated] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [left, setLeft] = useState(SESSION_CAP);
  const [aiNote, setAiNote] = useState<string | null>(null);

  useEffect(() => {
    setCanContinue(loadState() != null);
  }, []);

  useEffect(() => {
    if (started) saveState(state);
  }, [state, started]);

  async function draw(next: WorldState, actionId?: string) {
    if (left <= 0) {
      setGenerated(null);
      setAiNote("Session cap reached. Showing the fixed still.");
      return;
    }
    setDrawing(true);
    setAiNote(null);
    try {
      const result = await generateStill({ data: { prompt: stillPrompt(next, actionId) } });
      if (result.ok && typeof result.url === "string") {
        setGenerated(result.url);
        setLeft((n) => n - 1);
      } else {
        setGenerated(null);
        setAiNote(result.error);
      }
    } catch {
      setGenerated(null);
      setAiNote("Still failed. Showing the fixed pack.");
    } finally {
      setDrawing(false);
    }
  }

  function begin(saved: boolean) {
    const picked = journey ?? searchCatalog(query, teksId)[0];
    if (!picked) return;
    const scenario = scenarioFromJourney(picked);
    registerScenario(scenario);
    const next = saved ? loadState() ?? freshState(scenario.id) : freshState(scenario.id);
    if (!saved) clearSave();
    setGenerated(null);
    setAiNote(null);
    setState(next);
    setStarted(true);
  }

  function act(id: string) {
    setGenerated(null);
    setState((current) => resolve(current, id));
  }

  function paint() {
    void draw(state);
  }

  function restart() {
    clearSave();
    setState(freshState(state.scenarioId));
    setStarted(false);
    setCanContinue(false);
    setGenerated(null);
    setAiNote(null);
    setDrawing(false);
  }

  if (!started) {
    const results = searchCatalog(query, teksId).slice(0, 8);
    const picked = journey ?? results[0];
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 py-10">
        <p className="text-xs tracking-[0.18em] text-muted uppercase">OpenHistory</p>
        <h1 className="mt-2 font-display text-4xl leading-tight font-medium text-fg">Find a journey</h1>
        {picked && (
          <figure className="mt-4">
            <img src={picked.cover} alt={picked.title} className="aspect-video w-full rounded-xl object-cover" />
            <figcaption className="mt-3 text-sm text-fg">{picked.constraint}</figcaption>
          </figure>
        )}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Bering, WG.7B, famine, Long March"
          className="mt-4 min-h-11 rounded-lg border border-border bg-surface px-3 text-fg"
        />
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <button type="button" onClick={() => setTeksId(undefined)} className={`shrink-0 rounded-full border px-3 py-1 text-xs ${!teksId ? "border-primary text-primary" : "border-border text-muted"}`}>All</button>
          {TEKS.map((teks) => (
            <button key={teks.id} type="button" onClick={() => setTeksId(teks.id === teksId ? undefined : teks.id)} className={`shrink-0 rounded-full border px-3 py-1 text-xs ${teks.id === teksId ? "border-primary text-primary" : "border-border text-muted"}`}>
              {teks.id}
            </button>
          ))}
        </div>
        {teksId && <p className="mt-2 text-xs text-muted">{teksById(teksId)?.summary}</p>}
        <ul className="mt-4 flex flex-col gap-2">
          {results.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => setJourney(item)} className={`flex w-full items-center gap-3 rounded-lg border px-2 py-2 text-left ${picked?.id === item.id ? "border-primary bg-primary/10" : "border-border bg-surface"}`}>
                <img src={item.cover} alt="" className="aspect-video w-24 shrink-0 rounded-md object-cover" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{item.title}</span>
                  <span className="block text-xs text-muted">{item.when} · {item.region}</span>
                  <span className="mt-1 block text-xs text-muted">{item.teks.join(" · ")}</span>
                </span>
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="text-sm text-muted">Nothing under that. Try a place, a year, or a TEKS code.</li>}
        </ul>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={() => begin(false)} disabled={!picked} className="min-h-11 rounded-lg bg-primary px-5 text-surface disabled:opacity-50">Play this</button>
          {canContinue && (
            <button type="button" onClick={() => begin(true)} className="min-h-11 rounded-lg border border-border bg-surface px-5 text-fg">Continue</button>
          )}
        </div>
      </main>
    );
  }

  const scenario = scenarioOf(state);
  const here = campById(state.locationId, scenario.id);
  const scene = state.scenes[0];
  const ending = outcomeCopy(state);
  const actions = actionsFor(state);
  const still = generated ?? (state.event ? STILLS[state.event.still] ?? stillSrc(state) : stillSrc(state));

  const wash =
    state.weather === "storm" ? "bg-slate-950/55" : state.weather === "wind" ? "bg-stone-900/35" : "bg-stone-950/30";

  const beat = state.event ?? null;
  const beatTitle = ending?.title ?? beat?.title ?? scene?.title;
  const beatBody = ending?.body ?? beat?.body ?? scene?.body;

  return (
    <main className="relative min-h-dvh">
      <style>{"@keyframes oh-rain{from{background-position:0 0}to{background-position:18px 48px}}"}</style>
      <img src={still} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className={`absolute inset-0 ${wash}`} />
      <WeatherVeil weather={state.weather} />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-4 p-4">
        <header className="pt-2 text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.65)]">
          <p className="text-xs tracking-[0.22em] uppercase">OpenHistory · {scenario.when} · Day {state.day}</p>
          <h1 className="font-display text-5xl leading-none font-medium sm:text-6xl">{here.name}</h1>
          <p className="mt-1 max-w-xl text-sm text-white/85">{here.note}</p>
        </header>
        <div className="mt-auto grid gap-4 lg:grid-cols-[1.1fr_22rem] lg:items-end">
        <section className="rounded-xl border border-white/15 bg-surface/85 p-4 backdrop-blur-sm sm:p-5">
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span>Day {state.day}</span>
            <span className={state.seasonLeft <= 4 ? "text-primary" : ""}>
              {state.seasonLeft} {scenario.clock}
            </span>
            <Sky weather={state.weather} />
            {state.guided && <span>Guide with you</span>}
            {state.warned && <span>Trail warned</span>}
          </div>
          <Trail state={state} />
          <div className="mt-4 flex flex-col gap-4 sm:flex-row">
            <Meter label={scenario.words.food} value={state.food} icon={<Wheat className="size-3.5" aria-hidden />} />
            <Meter label={scenario.words.strength} value={state.strength} icon={<Users className="size-3.5" aria-hidden />} />
            <Meter label={scenario.words.trust} value={state.trust} icon={<Handshake className="size-3.5" aria-hidden />} />
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <article className={`rounded-xl border p-4 backdrop-blur-sm sm:p-5 ${beat ? "border-primary/50 bg-surface/95" : "border-white/15 bg-surface/90"}`}>
            <p className="flex items-center gap-1.5 text-xs tracking-wide text-muted uppercase">
              <Tent className="size-3.5" aria-hidden /> {beat ? "A choice on the trail" : "What just happened"}
            </p>
            <h2 className="mt-1 font-display text-2xl font-medium">{beatTitle}</h2>
            <p className="mt-2 text-sm text-fg">{beatBody}</p>
            {scene && scene.deltas.length > 0 && !ending && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {scene.deltas.map((d) => (
                  <li key={d.label} className="rounded-full border border-border px-2.5 py-1 text-xs">
                    {d.label} {d.value}
                  </li>
                ))}
              </ul>
            )}
            {aiNote && <p className="mt-2 text-xs text-muted">{aiNote}</p>}
          </article>

          {ending ? (
            <button type="button" onClick={restart} className="min-h-11 rounded-lg bg-primary px-5 text-surface">
              Cross again
            </button>
          ) : (
            <ul className="flex flex-col gap-2">
              {actions.map((action) => (
                <li key={action.id}>
                  <button
                    type="button"
                    disabled={!action.enabled}
                    onClick={() => act(action.id)}
                    className={`min-h-11 w-full rounded-lg border px-3 py-2 text-left backdrop-blur-sm enabled:hover:border-fg disabled:opacity-50 ${
                      action.stake === "gamble"
                        ? "border-primary/50 bg-primary/10"
                        : "border-white/20 bg-surface/90"
                    }`}
                  >
                    <span className="block text-sm font-medium">{action.label}</span>
                    <span className="block text-xs text-muted">
                      {action.enabled ? action.detail : action.reason}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={paint}
            disabled={drawing || left <= 0}
            className="min-h-11 rounded-lg border border-white/30 bg-fg/80 px-4 text-sm text-surface disabled:opacity-50"
          >
            {drawing ? "Painting this moment…" : `Paint this moment (${left} left)`}
          </button>
          <button type="button" onClick={restart} className="min-h-11 text-xs text-surface/80 underline">
            Abandon this crossing
          </button>
        </section>
        </div>
      </div>
    </main>
  );
}
