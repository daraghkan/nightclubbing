# Data sources

## Real nightclubs (OpenStreetMap)

`public/data/venues/melbourne.json` lists nightclubs in Greater Melbourne for the "check in at a real club" bonus. It comes from [OpenStreetMap](https://www.openstreetmap.org/) through the Overpass API.

**Attribution:** © OpenStreetMap contributors. See <https://www.openstreetmap.org/copyright>.

**Licence:** the venue file is a database derived from OpenStreetMap, so it is under the [Open Database Licence (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/), not the AGPL that covers the game's code. Anyone may reuse it under the ODbL, and changed versions of the file must also be shared under the ODbL.

**The game must show the attribution.** The line "Venue data © OpenStreetMap contributors" with a link to <https://www.openstreetmap.org/copyright> must appear in the game's credits, and wherever the check-in feature shows a venue name.

### What is included

- Every `amenity=nightclub` node, way and relation inside a box around Greater Melbourne (south -38.55, west 144.50, north -37.15, east 145.90). The west edge leaves out Geelong.
- Bars and pubs tagged `nightclub=yes` or `dance:venue=yes`.
- A short allowlist of bars and pubs that are clearly clubs but carry no club tag (`CLUB_LIKE_BARS` in `scripts/fetch-venues.ts`).
- Entries with no name are dropped. Ways and relations use their centre point.

Each entry has `id` (`node/123`, `way/123` or `relation/123`), `name`, `lat`, `lon`, and `suburb` and `opening_hours` when tagged. `suburb` comes from `addr:suburb`, or `addr:city` when there is no suburb, so it sometimes just says "Melbourne".

### Refreshing the file

```sh
pnpm exec node scripts/fetch-venues.ts
```

The script sends one query to the public Overpass server. Run it rarely (a few times a year is plenty), not from the game or from CI. Set `OVERPASS_URL` to use another Overpass server if the main one is busy.

To fix a wrong or missing venue, edit it on [openstreetmap.org](https://www.openstreetmap.org/) and run the script again, so the fix helps everyone.
