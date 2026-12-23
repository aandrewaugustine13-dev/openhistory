import { createFileRoute } from "@tanstack/react-router";
import { json, preflight } from "@/lib/openhistory/api";

export const Route = createFileRoute("/api")({
  server: {
    handlers: {
      OPTIONS: () => preflight(),
      GET: () =>
        json({
          name: "OpenHistory",
          region: "South Pass, 1846",
          summary:
            "A rules-first crossing. Send a scoreboard, get back the legal moves and the next scoreboard. The words never choose the beat.",
          endpoints: [
            { method: "GET", path: "/api", about: "This document." },
            { method: "GET", path: "/api/crossing", about: "Start a new crossing." },
            {
              method: "POST",
              path: "/api/crossing",
              about: "Take one action. Body is { state, actionId }. Send the state you got back.",
            },
          ],
          actionIds: ["press", "force", "hunt", "gift", "guide", "wait"],
          note: "Weather and trail events use the server's dice. The same action can come back different.",
        }),
    },
  },
});
