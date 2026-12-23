import { createFileRoute } from "@tanstack/react-router";
import { actOnCrossing, isState, json, preflight, startCrossing } from "@/lib/openhistory/api";

export const Route = createFileRoute("/api/crossing")({
  server: {
    handlers: {
      OPTIONS: () => preflight(),
      GET: () => json(startCrossing()),
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json({ error: "Body must be JSON: { state, actionId }." }, 400);
        }
        const record = body as { state?: unknown; actionId?: unknown };
        if (!isState(record.state)) {
          return json({ error: "state is missing or not a crossing scoreboard." }, 400);
        }
        if (typeof record.actionId !== "string" || record.actionId.length === 0) {
          return json({ error: "actionId is required." }, 400);
        }
        return json(actOnCrossing(record.state, record.actionId));
      },
    },
  },
});
