import { useEffect, useState, type ReactNode } from "react";
import { CloudRain, Compass, Handshake, Tent, Users, Wheat, Wind } from "lucide-react";
import { stillPrompt } from "@/lib/openhistory/prompt";
import { generateStill } from "@/lib/openhistory/still";
import {
  actionsFor,
  CAMPS,
  campById,
  clearSave,
  freshState,
  loadState,
  outcomeCopy,
  resolve,
  saveState,
  type Weather,
  type WorldState,
} from "@/lib/openhistory/engine";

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
  if (state.outcome === "through") return STILLS.river;
  if (state.weather === "storm") return STILLS.storm;
  return STILLS[state.scenes[0]?.still ?? "bridger"] ?? STILLS.bridger;
}

function Trail({ locationId }: { locationId: string }) {
  const here = CAMPS.findIndex((c) => c.id === locationId);
  return (
    <div className="relative">
      <svg viewBox="0 0 100 86" className="h-36 w-full sm:h-44" role="img" aria-label="Trail from Fort Bridger to Green River">
        <path
          d="M8 62 C 18 50, 22 42, 28 38 S 40 30, 50 28 S 64 36, 72 42 S 84 58, 92 64"
          fill="none"
          stroke="currentColor"
          className="text-border"
          strokeWidth="1.2"
        />
        {CAMPS.map((camp, i) => {
          const done = i <= here;
          const current = i === here;
          return (
            <g key={camp.id}>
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
      <ol className="grid grid-cols-5 gap-1">
        {CAMPS.map((camp, i) => (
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
    const next = saved ? loadState() ?? freshState() : freshState();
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
    setState(freshState());
    setStarted(false);
    setCanContinue(false);
    setGenerated(null);
    setAiNote(null);
    setDrawing(false);
  }

  if (!started) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-5 py-10">
        <p className="text-xs tracking-[0.18em] text-muted uppercase">OpenHistory</p>
        <h1 className="mt-2 font-display text-4xl leading-tight font-medium text-fg sm:text-5xl">
          South Pass, 1846
        </h1>
        <img
          src="/scenes/bridger.jpg"
          alt="Covered wagons at Fort Bridger in the morning light"
          className="mt-5 aspect-video w-full rounded-xl object-cover"
        />
        <p className="mt-4 text-base text-fg">
          A party is west of Fort Bridger. The pass is still open. Food, weather, and whether the
          Shoshone guides trust you decide which moves exist. The words never choose the next beat.
          They only report what the rules already changed.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => begin(false)}
            className="min-h-11 rounded-lg bg-primary px-5 text-surface"
          >
            Begin the crossing
          </button>
          {canContinue && (
            <button
              type="button"
              onClick={() => begin(true)}
              className="min-h-11 rounded-lg border border-border bg-surface px-5 text-fg"
            >
              Continue
            </button>
          )}
        </div>
        <p className="mt-8 text-sm text-muted">Five camps. One scoreboard. Illegal moves stay dark.</p>
      </main>
    );
  }

  const here = campById(state.locationId);
  const scene = state.scenes[0];
  const ending = outcomeCopy(state.outcome);
  const actions = actionsFor(state);
  const still = generated ?? stillSrc(state);

  const wash =
    state.weather === "storm" ? "bg-slate-950/55" : state.weather === "wind" ? "bg-stone-900/35" : "bg-stone-950/30";

  return (
    <main className="relative min-h-dvh">
      <img src={still} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className={`absolute inset-0 ${wash}`} />
      <div className="relative mx-auto grid min-h-dvh w-full max-w-6xl gap-4 p-4 lg:grid-cols-[1.1fr_22rem] lg:items-end">
        <section className="rounded-xl border border-white/15 bg-surface/85 p-4 backdrop-blur-sm sm:p-5">
          <p className="text-xs tracking-[0.18em] text-muted uppercase">OpenHistory · 1846</p>
          <h1 className="font-display text-3xl leading-none font-medium">{here.name}</h1>
          <p className="mt-1 text-sm text-muted">{here.note}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span>Day {state.day}</span>
            <span className={state.seasonLeft <= 4 ? "text-primary" : ""}>
              {state.seasonLeft} days of season
            </span>
            <Sky weather={state.weather} />
            {state.guided && <span>Guide with you</span>}
          </div>
          <Trail locationId={state.locationId} />
          <div className="mt-4 flex flex-col gap-4 sm:flex-row">
            <Meter label="Food" value={state.food} icon={<Wheat className="size-3.5" aria-hidden />} />
            <Meter label="Strength" value={state.strength} icon={<Users className="size-3.5" aria-hidden />} />
            <Meter label="Trust" value={state.trust} icon={<Handshake className="size-3.5" aria-hidden />} />
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <article className="rounded-xl border border-white/15 bg-surface/90 p-4 backdrop-blur-sm sm:p-5">
            <p className="flex items-center gap-1.5 text-xs tracking-wide text-muted uppercase">
              <Tent className="size-3.5" aria-hidden /> What just happened
            </p>
            <h2 className="mt-1 font-display text-2xl font-medium">{ending?.title ?? scene?.title}</h2>
            <p className="mt-2 text-sm text-fg">{ending?.body ?? scene?.body}</p>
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
                    className="min-h-11 w-full rounded-lg border border-white/20 bg-surface/90 px-3 py-2 text-left backdrop-blur-sm enabled:hover:border-fg disabled:opacity-50"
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
    </main>
  );
}
