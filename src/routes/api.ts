import { createFileRoute } from "@tanstack/react-router";
import { json, preflight } from "@/lib/openhistory/api";
import { searchCatalog, TEKS } from "@/lib/openhistory/catalog";

export const Route = createFileRoute("/api")({
  server: {
    handlers: {
      OPTIONS: () => preflight(),
      GET: ({ request }) => {
        const url = new URL(request.url);
        const q = url.searchParams.get("q") ?? "";
        const teks = url.searchParams.get("teks") ?? undefined;
        return json({
          name: "OpenHistory",
          summary: "Search TEKS or a journey. A hit is a skeleton you can play.",
          teks: TEKS,
          journeys: searchCatalog(q, teks).map((j) => ({ id: j.id, title: j.title, when: j.when, region: j.region, teks: j.teks, constraint: j.constraint })),
          play: "GET /api/crossing?scenario=<id>",
        });
      },
    },
  },
});
