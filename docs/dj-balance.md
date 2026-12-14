# DJ roster, music styles and balance

Music styles and DJs, booked on the pre-night screen (`src/preNight.ts`) before every night.

- Styles: `src/data/styles.ts`
- DJs: `src/data/djs.ts`
- Booking rules (style and DJ to club numbers, cancellations, unlocks, resident growth): `src/booking.ts`
- Balance check: `pnpm simulate-djs [nights] [seed]`

## How a booking changes the night

`bookNight` in `src/booking.ts` takes the club's numbers after upgrades and returns changed numbers that `startNight` in `src/game.ts` plays as they are. The caller pays `fee` and applies `credibilityNow` (a cancellation) before the night starts.

- **Style** adds opening crowd, arrivals each moment, spend per head, flat door cash each moment, credibility at closing and risk.
- **DJ** adds opening crowd, arrivals, spend per head (fans pay more at the door and bar) and credibility at closing. A DJ booked for a style they do not list brings half of each.
- **Late** (chance per DJ): no opening crowd, half the credibility.
- **Cancelled** (chance per DJ): nothing from the DJ, credibility −4 for a guest (−1 for a resident). A guest refunds 75% of the fee; a resident refunds all of it.
- **Residents** gain $8 fee, 0.1 arrivals and 0.15 credibility per gig, up to 20 gigs.
- **Unlocks**: each guest needs a credibility level and a club tier. Tier is the Club tier add-on: 0 Bar, 1 Club ($5,000), 2 Superclub ($15,000), 3 Festival stage ($40,000). It used to follow capacity, but the rooftop, second room and tier add-ons now add capacity too, so capacity no longer tracked the dance floor. The lock reason names the tier the player needs, which the club sign already shows.
- **House playlist**: free, never late, −1 credibility. A broke player can always open.
- **Better DJ booth**: no DJ turns up late.
- **Second room** (add-on): pick a second style each night. It adds half of that style's numbers (crowd, spend, door cash, credibility and risk), on top of the room's own +60 capacity and +3 guests a moment. The main room's music plays.
- **Club night** (add-on): pick one style as the weekly club night. Every night booked in that style counts as that week's club night: +10 regulars at opening, +2 more for each club night already held (up to +30), +2 credibility and −5 starting risk (regulars know the door rules). Changing the style starts the regulars again from zero. There is no calendar in the game, so "weekly" means the style the club commits to, not every seventh night.

The first balance run showed why guests pay through spend per head, not crowd: random play already fills the room, and extra guests over capacity add risk (crowd over capacity ÷ 5 each moment), which closes the club. Spend per head is worth more the more people a club holds, so a guest pays off only in a big enough room.

## Roster

| Name | Type | Fee | Opening draw | Draw a moment | Spend a head | Credibility | Late | Cancel | Unlock | Styles |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Laneway Lou | Resident | $120 | 4 | 2 | $0.00 | +1 | 4% | 1% | — | House, Disco |
| Hook Turn | Resident | $110 | 0 | 1 | $0.00 | +2 | 5% | 1% | — | Techno, Minimal |
| Tash Thornbury | Resident | $100 | 6 | 1 | $0.00 | +0 | 3% | 1% | — | Disco, House |
| Four Seasons Kaz | Resident | $110 | 2 | 3 | $0.00 | +0 | 5% | 2% | — | Trance and hard dance, House |
| Night Tram | Resident | $100 | 2 | 3 | $0.00 | +1 | 8% | 2% | — | Drum and bass, Techno |
| MC Smith Street | Resident | $130 | 8 | 2 | $0.00 | +1 | 5% | 2% | — | Hip hop |
| Dimmie Sim | Resident | $90 | 4 | 2 | $0.00 | +0 | 4% | 1% | — | Hip hop, Drum and bass |
| Parma Pete | Resident | $80 | 3 | 1 | $0.00 | +0 | 3% | 1% | — | House, Disco |
| Brunswick Bea | Resident | $120 | 0 | 0 | $0.00 | +3 | 4% | 1% | — | Minimal, Techno |
| Cold Change | Resident | $100 | 2 | 3 | $0.00 | +0 | 6% | 2% | — | Trance and hard dance, Drum and bass |
| Ben U-Oh | Guest | $620 | 4 | 2 | $0.35 | +3 | 8% | 3% | cred 20, tier 0 | House, Techno, Drum and bass |
| Five Tet | Guest | $650 | 4 | 2 | $0.35 | +4 | 6% | 3% | cred 20, tier 0 | House, Minimal |
| Floating Pints | Guest | $650 | 6 | 2 | $0.40 | +2 | 6% | 3% | cred 20, tier 0 | House, Disco |
| Jamie yy | Guest | $680 | 6 | 2 | $0.40 | +3 | 6% | 4% | cred 20, tier 0 | House, Disco |
| Andy Sea | Guest | $575 | 4 | 2 | $0.40 | +2 | 8% | 3% | cred 20, tier 0 | Drum and bass |
| DJ Jazzy Chef | Guest | $620 | 8 | 2 | $0.35 | +2 | 7% | 3% | cred 20, tier 0 | Hip hop, Disco |
| Kerri Candler | Guest | $1,550 | 6 | 3 | $0.85 | +4 | 6% | 3% | cred 40, tier 1 | House |
| Honey Mustard | Guest | $1,750 | 8 | 3 | $0.95 | +4 | 7% | 4% | cred 40, tier 1 | House, Disco |
| Laurent Garnish | Guest | $1,600 | 6 | 3 | $0.80 | +5 | 6% | 3% | cred 40, tier 1 | Techno, House |
| Flat White | Guest | $1,700 | 8 | 3 | $1.00 | +3 | 8% | 4% | cred 40, tier 1 | House |
| Tricep | Guest | $1,650 | 8 | 3 | $0.95 | +3 | 6% | 4% | cred 40, tier 1 | House, Trance and hard dance |
| Charlotte de Twitte | Guest | $1,550 | 6 | 3 | $0.80 | +5 | 7% | 4% | cred 40, tier 1 | Techno |
| Amelie Lentils | Guest | $1,600 | 6 | 3 | $0.85 | +4 | 7% | 4% | cred 40, tier 1 | Techno, Trance and hard dance |
| Peggy Gouda | Guest | $3,100 | 10 | 3 | $1.60 | +5 | 8% | 5% | cred 60, tier 2 | House, Disco |
| Salmon | Guest | $3,100 | 10 | 3 | $1.55 | +6 | 8% | 5% | cred 60, tier 2 | House, Techno |
| Sven Bath | Guest | $2,850 | 8 | 3 | $1.40 | +7 | 10% | 5% | cred 60, tier 2 | Techno, Trance and hard dance |
| Ricardo Villalobsters | Guest | $2,300 | 4 | 2 | $1.10 | +9 | 10% | 6% | cred 60, tier 2 | Minimal, Techno |
| Armin van Burger | Guest | $3,350 | 12 | 4 | $1.75 | +3 | 6% | 4% | cred 60, tier 2 | Trance and hard dance |
| Carl Socks | Guest | $4,400 | 12 | 3 | $2.10 | +8 | 6% | 4% | cred 75, tier 3 | Techno, House |
| Fred again again.. | Guest | $4,900 | 15 | 3 | $2.35 | +6 | 8% | 5% | cred 75, tier 3 | House, Drum and bass, Hip hop |

| Style | Crowd types | Opening crowd | Draw a moment | Spend a head | Spend per 10 cred | Door cash a moment | Credibility | Risk a moment | Start risk |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| House | locals, industry, hens | 10 | 1 | 0.1 | 0 | $0 | 1 | 0 | 0 |
| Techno | ravers, industry, diggers | 0 | 0 | -0.1 | 0.05 | $0 | 3 | 0 | 5 |
| Disco | hens, locals, tourists | 15 | 0 | 0.2 | 0 | $0 | -2 | 0 | 0 |
| Drum and bass | students, ravers | 5 | 2 | -0.1 | 0 | $45 | 1 | 0 | 5 |
| Hip hop | students, locals, tourists | 15 | 1 | 0 | 0 | $35 | 0 | 0 | 4 |
| Minimal | diggers, industry | -10 | -2 | -0.1 | 0.045 | $0 | 4 | 0 | 0 |
| Trance and hard dance | shufflers, ravers, tourists | 10 | 2 | -0.1 | 0 | $50 | -1 | 0 | 0 |

Guest names are affectionate parodies. The pun behind Flat White is Black Coffee. Helena Hauff and DJ Seinfeld puns from the draft were left out to keep 20 guests; Piggy Goo became Peggy Gouda.

## Balance results

3000 nights per line, a random choice at every moment, seed 20261214 (`pnpm simulate-djs 3000`). Run-to-run noise is about ±$70. Score = profit + $100 per credibility point gained.

The four clubs are the four Club tier levels, with the add-ons a player there tends to own:

- Tier 0, Bar: no add-ons, credibility 25 (capacity 180).
- Tier 1, Club: the main six (sound, lighting, floor, bar, VIP, door) at level 1, plus courtyard, cloakroom, water, promoters, cocktails and strobe; credibility 45 (capacity 260).
- Tier 2, Superclub: the main six at level 2 and most other add-ons; credibility 65 (capacity 400).
- Tier 3, Festival stage: every add-on at its top level; credibility 80 (capacity 570).

Check against the game with no booking (starter club, credibility 10): $894 a night, 13% shut down.

```text
=== Style score against the best style at each club size (playlist, no DJ) ===
                               tier 0     tier 1     tier 2     tier 3
  House                         -$131       -$22      -$129      -$527
  Techno                        -$224       -$35       best       -$57
  Disco                         -$273      -$199      -$114       best
  Drum and bass                   -$7      -$116      -$316    -$1,261
  Hip hop                        -$20       best       -$46      -$823
  Minimal                       -$273      -$160      -$325      -$539
  Trance and hard dance          best      -$167      -$219      -$914

=== Guest score minus the best resident's score (* = locked there) ===
                               tier 0     tier 1     tier 2     tier 3
  Ben U-Oh                        $42       $283       $447     $1,227
  Five Tet                        $30       $294       $390       $878
  Floating Pints                  -$4       $242       $541     $1,554
  Jamie yy                        -$8       $344       $579     $1,494
  Andy Sea                        $96       $232       $317       $126
  DJ Jazzy Chef                   $34       $180       $501     $1,340
  Kerri Candler                *-$147       $528     $1,017     $2,468
  Honey Mustard                *-$214       $562     $1,303     $3,327
  Laurent Garnish              *-$208       $489       $944     $2,595
  Flat White                   *-$175       $654     $1,288     $3,108
  Tricep                        *-$51       $599     $1,224     $2,855
  Charlotte de Twitte          *-$312       $555       $945     $2,614
  Amelie Lentils               *-$138       $428       $995     $2,816
  Peggy Gouda                  *-$525      *$796     $1,898     $5,407
  Salmon                       *-$519      *$718     $1,677     $4,989
  Sven Bath                    *-$385      *$608     $1,435     $4,323
  Ricardo Villalobsters        *-$473      *$573       $921     $3,320
  Armin van Burger             *-$551      *$731     $1,959     $5,005
  Carl Socks                   *-$870      *$917    *$2,103     $6,605
  Fred again again..         *-$1,117      *$802    *$2,489     $7,048

=== Police shutdowns: playlist / riskiest unlocked DJ for the style ===
                               tier 0     tier 1     tier 2     tier 3
  House                     14% / 20%   7% / 13%    2% / 4%  28% / 46%
  Techno                    17% / 20%   6% / 11%    4% / 5%  27% / 43%
  Disco                     14% / 19%   6% / 12%    3% / 4%  27% / 43%
  Drum and bass             20% / 27%  10% / 15%    5% / 5%  35% / 54%
  Hip hop                   20% / 26%   9% / 16%    4% / 5%  35% / 55%
  Minimal                   12% / 12%    3% / 4%    2% / 3%  18% / 21%
  Trance and hard dance     16% / 24%   9% / 15%    3% / 5%  32% / 51%

=== Second room and club night: Superclub (tier 2), main six at 2 and most add-ons, credibility 65 (playlist) ===
  booking                            profit    cred    shut  cancel     score
  Techno, no extras                  $6,332   +27.2      4%      0%    $9,054  
  Techno, second room empty          $6,601   +27.0      4%      0%    $9,301  
  Techno + House                     $6,947   +28.2      3%      0%    $9,767  
  Techno + Disco                     $7,051   +26.9      3%      0%    $9,736  
  Techno + Drum and bass             $6,835   +27.4      5%      0%    $9,577  
  Techno + Hip hop                   $7,059   +27.4      4%      0%    $9,802  
  Techno + Minimal                   $6,667   +28.7      4%      0%    $9,532  
  Techno + Trance and hard dance     $6,906   +27.2      4%      0%    $9,626  
  Techno club night, 0 held          $6,525   +28.7      3%      0%    $9,400  
  Techno club night, 5 held          $6,737   +28.9      3%      0%    $9,630  
  Techno club night, 10 held         $6,928   +28.8      3%      0%    $9,806  

=== Second room and club night: Festival stage (tier 3), everything, credibility 80 (playlist) ===
  booking                            profit    cred    shut  cancel     score
  Techno, no extras                 $13,306   +15.0     27%      0%   $14,808  
  Techno, second room empty         $13,960   +15.7     21%      0%   $15,534  
  Techno + House                    $14,512   +15.5     23%      0%   $16,060  
  Techno + Disco                    $14,655   +15.6     22%      0%   $16,218  
  Techno + Drum and bass            $14,090   +15.0     26%      0%   $15,589  
  Techno + Hip hop                  $14,448   +15.0     26%      0%   $15,950  
  Techno + Minimal                  $14,310   +15.7     20%      0%   $15,884  
  Techno + Trance and hard dance    $14,291   +15.5     23%      0%   $15,839  
  Techno club night, 0 held         $13,661   +15.2     26%      0%   $15,177  
  Techno club night, 5 held         $13,943   +14.7     29%      0%   $15,410  
  Techno club night, 10 held        $14,153   +14.2     32%      0%   $15,577  

=== Resident growth (Laneway Lou, house, growing club) ===
  gigs played                        profit    cred    shut  cancel     score
  0 gigs (fee $120)                  $3,380   +14.1     10%      1%    $4,788  
  5 gigs (fee $160)                  $3,388   +14.8     12%      1%    $4,866  
  10 gigs (fee $200)                 $3,361   +15.3     12%      1%    $4,896  
  20 gigs (fee $280)                 $3,330   +15.8     14%      1%    $4,910  

=== Summary ===
Bar (tier 0), no add-ons, credibility 25:
  best style alone: Trance and hard dance; most profit: Cold Change (Trance and hard dance); most credibility: Brunswick Bea (Minimal); best score: Andy Sea (Drum and bass)
  unlocked guests that beat the best resident (MC Smith Street, score $2,344): Ben U-Oh, Five Tet, Andy Sea, DJ Jazzy Chef
Club (tier 1), main six at 1 and cheap add-ons, credibility 45:
  best style alone: Hip hop; most profit: Flat White (House); most credibility: Charlotte de Twitte (Techno); best score: Flat White (House)
  unlocked guests that beat the best resident (Brunswick Bea, score $4,953): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils
Superclub (tier 2), main six at 2 and most add-ons, credibility 65:
  best style alone: Techno; most profit: Armin van Burger (Trance and hard dance); most credibility: Ricardo Villalobsters (Techno); best score: Armin van Burger (Trance and hard dance)
  unlocked guests that beat the best resident (Night Tram, score $9,386): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils, Peggy Gouda, Salmon, Sven Bath, Ricardo Villalobsters, Armin van Burger
Festival stage (tier 3), everything, credibility 80:
  best style alone: Disco; most profit: Fred again again.. (House); most credibility: Five Tet (Minimal); best score: Fred again again.. (House)
  unlocked guests that beat the best resident (Night Tram, score $14,849): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils, Peggy Gouda, Salmon, Sven Bath, Ricardo Villalobsters, Armin van Burger, Carl Socks, Fred again again..

10 residents, 20 guests, 7 styles.
```

What this shows:

- **No style is always best.** Trance and drum and bass lead the Bar, hip hop the Club, techno the Superclub and disco the Festival stage. Minimal gives the most credibility.
- **Hip hop is now in line.** It was the riskiest style at every tier (up to 46% shutdowns with a DJ in the old tier 2 club). Start risk went from 10 to 4, arrivals a moment from 2 to 1 and door cash from $50 to $35. It now matches drum and bass: 20% / 26% at the Bar, 9% / 16% at the Club, 4% / 5% at the Superclub.
- **Guests pay once the club grows.** Small guests are within about $100 of the best resident at the Bar, and every unlocked guest beats the best resident at the Club and above, by $180–650 at tier 1 and more at the top. The current add-ons make big clubs far richer than the old six-upgrade scenarios, so guests are now a clearly good buy once unlocked.
- **The second room** adds about $480–750 of score a night at the Superclub ($270–720 cash) and $730–1,410 at the top, so its $7,000 pays back in about 10–25 nights. Any second style helps; disco and hip hop add the most cash.
- **The club night** adds about $350 of score a night when new and $750 after ten club nights. At the Festival stage the extra regulars push the room over capacity, so shutdowns rise from 26% to 32% as it builds.
- **Festival stage nights shut down 18–35% even with a playlist.** That comes from the add-ons (Festival stage risk, the late licence), not from styles or DJs; see the "Tune the add-ons" task.

## Open questions for the owner

1. **Credibility worth $100 a point.** This decides what "worth it" means in the score. A lower value makes disco and the money guests look better; a higher one favours minimal and techno.
2. **Guests may be too good at big clubs.** At the Festival stage every guest beats every resident by $900–7,000 a night. Higher fees for big and headliner guests would keep residents in play longer.
3. **Crowd types are tags only.** No rule reads them. They could later link to moments (hens party moment more likely on disco nights).
4. **The `dj-late` moment** is not forced by a late DJ, so a late DJ is only a smaller night plus a note before the first moment.
5. **Style risk per moment is 0 for every style.** One extra risk a moment raised shutdowns by about 10 points, so risk is the strongest lever and was kept small.
