# Ranked backend

This Node.js backend uses only Node built-ins and JSON REST polling. It does not serve or modify the game frontend. At startup it reads character filenames and static `rating`/`value` fields from the sibling `../assets/data/characters` directory; it never imports client code or writes to the assets.

## Run and deploy

Use Node.js 20 or newer:

```sh
npm start
npm test
```

### Public home-server deployment

The web, Windows, macOS, and Android clients are configured to use `https://ranked.astroxnyx.com`. The Electron desktop builds use the shared web assets; rebuild desktop packages and the Android APK after changing their API configuration. The web client should be served from your existing HTTPS game website.

Create a DNS `A` record for `ranked.astroxnyx.com` pointing to your home network's public IPv4 address. Reserve `192.168.0.52` for the Linux server in your router. Forward inbound TCP ports 80 and 443 to that server for HTTPS certificate issuance and traffic; do not forward port 8787. If your ISP uses CGNAT or blocks inbound ports, use a public tunnel or VPS instead of port forwarding.

Install Caddy on the Linux server and configure this site:

```caddyfile
ranked.astroxnyx.com {
    reverse_proxy 127.0.0.1:8787
}
```

Caddy obtains and renews the HTTPS certificate automatically when the hostname resolves to your public IP and ports 80/443 reach the server. From `fusionWeb/ranked-server`, run the API bound to loopback:

```sh
HOST=127.0.0.1 PORT=8787 ALLOWED_ORIGINS='https://astroxnyx.com,https://appassets.androidplatform.net,null' npm start
```

If the game website uses a different origin, include that exact origin in `ALLOWED_ORIGINS`. Keep the API behind Caddy; do not expose plain HTTP port 8787 to the internet. Verify it with `curl https://ranked.astroxnyx.com/api/health`, which should return `{"status":"ok"}`.

The server persists player data in `ranked-data.json`; keep that file on durable storage and allow the process to write its directory. Queue and active matches are in memory and disappear safely on restart. The API applies a 64 KiB JSON body limit and a per-IP request limit of 120 requests per minute.

## Authentication and API

`POST /api/session` accepts `{name,level,type,deck}`. `type` is one of `fire`, `water`, `nature`, `electric`, `dark`, or `light`. The first call may omit `Authorization`; the response includes `{player:{name,level,type,rating,wins,losses,seasonWins,rank},token}`. `seasonWins` resets weekly; `wins` and `losses` remain lifetime totals. Keep the random bearer `token` and send it as `Authorization: Bearer <token>` on subsequent calls. A caller may instead supply its own random URL-safe token of 32–128 characters on the initial call. Only its SHA-256 hash is persisted. Reposting with an existing token updates the name, level, type, and deck; ratings cannot be supplied or changed by clients. `DELETE /api/session` with the bearer token removes that ranked profile, its standings and pending rewards; an active match is forfeited. Deleting an unknown profile is harmless and returns `{deleted:false}`.

Decks contain 1–15 entries shaped `{id,name,level,experience,enhancement,starRanks?}`. IDs must be unique UUIDs, names must match a character filename, card levels cannot exceed that character's `rating * 10`, and experience/enhancement/star-rank values are bounded and type-checked against the character's rating and base rank.

- `GET /api/health` → `{status:"ok"}`
- `POST /api/queue` accepts optional `{level,deck}` (validated as the current queue snapshot); `GET /api/queue` polls and `DELETE /api/queue` leaves. Responses are `{status:"waiting"|"matched"|"idle",match?}`. Match metadata is `{id,seat,seed,isBot,opponent:{name,level,type,rating,deck}}`; seats are `0` or `1`, and the shared seed is an unsigned safe integer.
- `GET /api/leaderboard` → `{weekId,seasonNumber,endsAt,rows,onlinePlayers,pendingRewards}`; `seasonNumber` starts at 0 and increments each Monday at 00:00 UTC, and each row includes `seasonWins`, which resets weekly. `onlinePlayers` is a public list containing player name, level, type, and rating for clients active within the last 90 seconds; authenticated API activity refreshes presence. It is public; a bearer token makes `pendingRewards` specific to that player. `POST /api/rewards/claim` claims queued reward bundles.
- `GET /api/matches/:id` (optionally `?round=N`) returns `{status:"active"|"complete",round,opponent,opponentDeployment,targetChoices,result?}`. Once both round deployments are posted, the requesting seat receives the opponent's deployment as `{round,cardId,name,level,experience,enhancement,starRanks,slot}`; a pass has null card fields. Polling returns null until the opponent has submitted. Target choices are retained for the match and appear as `{round,actionId,slot,actorSeat}` entries so either client can poll them.
- `POST /api/matches/:id/deploy` accepts `{round,cardId,slot}`. Rounds start at 1 and are capped at 100; `cardId` and `slot` are both null for a pass, otherwise the ID must be in the submitted deck and `slot` is 0–4. A player can submit only once per round and cannot reuse a played card ID; slot indices may be reused on later rounds. It responds `{status:"waiting"}`.
- `POST /api/matches/:id/target` accepts `{round,actionId,slot}` where `actionId` is `${round}:${actorSeat}:${attackerLaneIndex}` and `slot` is 0–4. The authenticated seat must match `actorSeat`; action IDs are unique per match and at most 1,000 target events are kept.
- `POST /api/matches/:id/result` accepts `{outcome:"victory"|"defeat"|"draw"|"quit"}`. Reports are interpreted from the reporting player's perspective: one `victory` and the other `defeat` agree on a winner seat; two draws agree. Conflicting reports do not change ratings and can be corrected by resubmitting. A quit immediately forfeits. On resolution the response and subsequent match GET include `{status:"complete",complete:true,winner,players:[{seat,name,rating,ratingChange,profile}]}`; draw winner is `null`.

Matchmaking prefers the eligible opponent with the closest rating, then the closest level. It initially requires levels within 1 and ratings within 100; both tolerances widen over time, capped at 10 levels and 2,000 rating points. When fewer than 4 players are queued, each missing player relaxes the limits by 1 level and 100 rating points, also subject to those caps. If no eligible human match is found after 30 seconds, the player is matched with a bot at the same player level, using the player's deck. Bot matches count as a full win/loss and season win, but award half the normal rating change and half the weekly match score. Ratings start at 1,000 and use an Elo-style K=24 change only after both clients' perspective reports agree. Combat is resolved by clients; this outcome agreement is not authoritative combat verification or full anti-cheat. Weekly standings use match points (3 for a win, 1 per player for a draw), then rating and wins as tiebreakers. At Monday 00:00 UTC, the previous top 25 players receive pending bundles. `RANK_REWARDS` and `getRewardForRank(rank)` export deterministic amounts: rank 1 is 10,000 coins/100 gems, decreasing by 300 coins/3 gems per rank through rank 25.
