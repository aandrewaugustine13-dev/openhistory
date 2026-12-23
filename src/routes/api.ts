import { createFileRoute } from "@tanstack/react-router";
import { json, preflight, scenarioList } from "@/lib/openhistory/api";

export const Route = createFileRoute("/api")({
  server: {
    handlers: {
      OPTIONS: () => preflight(),
      GET: () =>
        json({
          name: "OpenHistory",
          summary: "A rules-first crossing. The scenario changes the country. The rules do not change.",
          scenarios: scenarioList,
          endpoints: [
            { method: "GET", path: "/api", about: "This document." },
            { method: "GET", path: "/api/crossing?scenario=south-pass", about: "Start a crossing. scenario is optional." },
            { method: "POST", path: "/api/crossing", about: "Take one action. Body is { state, actionId }." },
          ],
        }),
    },
  },
});
