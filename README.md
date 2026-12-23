# OpenHistory

A small historical sandbox. South Pass, 1846.

The scoreboard decides what is legal. Food, strength, trust, weather, and the season open or close each move. The sentence after a move only reports what the rules already changed. The photograph is the stage. **Paint this moment** asks for one new still of the current scoreboard. It never chooses the next beat.

```bash
npm install
npm run dev
```

The app listens on port 8080. Painting a still needs `XAI_API_KEY` in the environment. Copy `.env.example` if you want that button. The crossing itself does not.


## API

The rules are a public HTTP API. The country is a scenario pack. Point a client, a class tool, or the GitHub repo website at `/api`.

Built-in packs: `south-pass` (1846), `bering` (the land bridge), `long-march` (1934–35). Same engine. Different places, clock, and words.

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api` | The map of the API, including the packs. |
| GET | `/api/crossing?scenario=bering` | A new crossing. `scenario` is optional. |
| POST | `/api/crossing` | Take one action. Body is `{ "state", "actionId" }`. Send the `state` you got back. |

`actionId` is one of `press`, `force`, `hunt`, `gift`, `guide`, `wait`, or an event choice the last response offered. Weather and trail events use the server's dice, so the same action can come back different.

```bash
curl http://127.0.0.1:8080/api
curl http://127.0.0.1:8080/api/crossing
```

Once the app is deployed, the link for GitHub is `https://<your-host>/api`.
