# Data sources

## Real nightclubs (OpenStreetMap)

`public/data/venues/melbourne.json` lists nightclubs in Greater Melbourne for the "check in at a real club" bonus. It comes from [OpenStreetMap](https://www.openstreetmap.org/) through the Overpass API.

**Attribution:** © OpenStreetMap contributors. See <https://www.openstreetmap.org/copyright>.

**Licence:** the venue file is a database derived from OpenStreetMap, so it is under the [Open Database Licence (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/), not the AGPL that covers the game's code. Anyone may reuse it under the ODbL, and changed versions of the file must also be shared under the ODbL.

**The game must show the attribution.** The line "Venue data © OpenStreetMap contributors" with a link to <https://www.openstreetmap.org/copyright> appears on every check-in screen, which is where venue names show, and in the credits in `README.md`.

**Privacy:** the game loads this file only when the player uses check-in. It keeps only the venue id and time of each check-in, in the browser, never a position.

### What is included

- Every `amenity=nightclub` node, way and relation inside a box around Greater Melbourne (south -38.55, west 144.50, north -37.15, east 145.90). The west edge leaves out Geelong.
- Bars and pubs tagged `nightclub=yes` or `dance:venue=yes`.
- Hand-kept changes in `scripts/venue-overrides.json` (see below).
- Entries with no name are dropped. Ways and relations use their centre point.

35 venues as of 2026-12-14.

### Hand-kept changes

`scripts/venue-overrides.json` was hand-checked on 2026-12-14. The fetch script applies it every run, so a refresh keeps the changes.

- `add`: clubs OpenStreetMap does not tag as clubs, or does not name. Each one points at an OpenStreetMap element: the club itself, a bar or pub it runs in, or the building or address point it sits in. Its position still comes from OpenStreetMap, and the file sets the name players see. These venues carry `"handChecked": true` in the output. If an element disappears from OpenStreetMap, the script stops and names it.
- `remove`: tagged venues that are not clubs (karaoke, jazz and live-music bars), by OpenStreetMap id.
- `leftOut`: venues asked for but not added, with the reason (Love Machine closed after a fire in 2024).

Never copy positions from Google Maps or other map services into this file: their terms do not allow it, and the file must stay ODbL.

Each entry has `id` (`node/123`, `way/123` or `relation/123`), `name`, `lat`, `lon`, and `suburb` and `opening_hours` when tagged. Saved check-ins refer to venues by `id`, so ids must stay stable. `suburb` comes from `addr:suburb`, or `addr:city` when there is no suburb, so it sometimes just says "Melbourne".

### Refreshing the file

```sh
pnpm venues
```

The script sends one query to the public Overpass server. Run it rarely (a few times a year is plenty), not from the game or from CI. It retries a few times when the server is busy. Set `OVERPASS_URL` to use another Overpass server.

To fix a wrong or missing venue, edit it on [openstreetmap.org](https://www.openstreetmap.org/) and run the script again, so the fix helps everyone.
