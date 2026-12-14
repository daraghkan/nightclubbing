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
- **Late** (chance per DJ): no opening crowd, half the credibility, and the night opens on "The DJ is late" moment. That moment never comes up otherwise.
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
  House                         -$127       -$42      -$115      -$565
  Techno                        -$209       best       best       -$71
  Disco                         -$289      -$139      -$111       best
  Drum and bass                  best       -$72      -$304    -$1,289
  Hip hop                        -$51       -$42       -$61      -$774
  Minimal                       -$241      -$155      -$337      -$502
  Trance and hard dance          -$17      -$124      -$217      -$932

=== Guest score minus the best resident's score (* = locked there) ===
                               tier 0     tier 1     tier 2     tier 3
  Ben U-Oh                        $69       $292       $500     $1,185
  Five Tet                        $64       $297       $433       $822
  Floating Pints                 -$25       $269       $551     $1,494
  Jamie yy                        $50       $369       $577     $1,456
  Andy Sea                       $116       $250       $329        $31
  DJ Jazzy Chef                   -$4       $179       $479     $1,349
  Kerri Candler                *-$180       $559     $1,076     $2,442
  Honey Mustard                *-$200       $571     $1,275     $3,330
  Laurent Garnish              *-$222       $489       $957     $2,571
  Flat White                   *-$178       $623     $1,300     $2,943
  Tricep                        *-$57       $590     $1,218     $2,842
  Charlotte de Twitte          *-$340       $527       $971     $2,568
  Amelie Lentils               *-$115       $496     $1,000     $2,746
  Peggy Gouda                  *-$565      *$798     $1,920     $5,392
  Salmon                       *-$542      *$768     $1,680     $4,848
  Sven Bath                    *-$398      *$593     $1,434     $4,199
  Ricardo Villalobsters        *-$547      *$529       $931     $3,208
  Armin van Burger             *-$599      *$702     $1,987     $4,948
  Carl Socks                   *-$904      *$869    *$2,137     $6,541
  Fred again again..         *-$1,061      *$835    *$2,497     $6,985

=== Police shutdowns: playlist / riskiest unlocked DJ for the style ===
                               tier 0     tier 1     tier 2     tier 3
  House                     15% / 21%   7% / 13%    2% / 4%  29% / 47%
  Techno                    18% / 21%   6% / 11%    3% / 5%  28% / 43%
  Disco                     16% / 20%   6% / 13%    3% / 4%  27% / 43%
  Drum and bass             20% / 28%   9% / 16%    4% / 5%  36% / 54%
  Hip hop                   22% / 28%  10% / 17%    4% / 5%  35% / 54%
  Minimal                   13% / 15%    3% / 4%    2% / 3%  17% / 21%
  Trance and hard dance     17% / 24%   8% / 17%    3% / 5%  33% / 50%

=== Second room and club night: Superclub (tier 2), main six at 2 and most add-ons, credibility 65 (playlist) ===
  booking                            profit    cred    shut  cancel     score
  Techno, no extras                  $6,333   +27.2      4%      0%    $9,057  
  Techno, second room empty          $6,611   +27.2      4%      0%    $9,328  
  Techno + House                     $6,933   +27.8      4%      0%    $9,713  
  Techno + Disco                     $7,051   +26.9      3%      0%    $9,745  
  Techno + Drum and bass             $6,844   +27.7      5%      0%    $9,610  
  Techno + Hip hop                   $7,044   +27.2      5%      0%    $9,761  
  Techno + Minimal                   $6,681   +28.8      4%      0%    $9,562  
  Techno + Trance and hard dance     $6,907   +27.3      4%      0%    $9,634  
  Techno club night, 0 held          $6,521   +28.7      3%      0%    $9,390  
  Techno club night, 5 held          $6,732   +29.0      3%      0%    $9,630  
  Techno club night, 10 held         $6,928   +28.7      3%      0%    $9,796  

=== Second room and club night: Festival stage (tier 3), everything, credibility 80 (playlist) ===
  booking                            profit    cred    shut  cancel     score
  Techno, no extras                 $13,290   +14.8     27%      0%   $14,773  
  Techno, second room empty         $13,956   +15.7     21%      0%   $15,525  
  Techno + House                    $14,492   +15.4     24%      0%   $16,029  
  Techno + Disco                    $14,685   +15.6     22%      0%   $16,245  
  Techno + Drum and bass            $14,090   +14.9     26%      0%   $15,583  
  Techno + Hip hop                  $14,440   +15.0     26%      0%   $15,944  
  Techno + Minimal                  $14,340   +15.9     20%      0%   $15,930  
  Techno + Trance and hard dance    $14,273   +15.5     23%      0%   $15,820  
  Techno club night, 0 held         $13,680   +15.2     26%      0%   $15,204  
  Techno club night, 5 held         $13,913   +14.6     30%      0%   $15,370  
  Techno club night, 10 held        $14,167   +14.2     32%      0%   $15,586  

=== Resident growth (Laneway Lou, house, growing club) ===
  gigs played                        profit    cred    shut  cancel     score
  0 gigs (fee $120)                  $3,396   +14.5     10%      1%    $4,844  
  5 gigs (fee $160)                  $3,418   +15.0     12%      1%    $4,919  
  10 gigs (fee $200)                 $3,370   +16.2     11%      1%    $4,990  
  20 gigs (fee $280)                 $3,346   +16.2     15%      1%    $4,967  

=== Summary ===
Bar (tier 0), no add-ons, credibility 25:
  best style alone: Drum and bass; most profit: Four Seasons Kaz (Trance and hard dance); most credibility: Brunswick Bea (Minimal); best score: Andy Sea (Drum and bass)
  unlocked guests that beat the best resident (Night Tram, score $2,420): Ben U-Oh, Five Tet, Jamie yy, Andy Sea
Club (tier 1), main six at 1 and cheap add-ons, credibility 45:
  best style alone: Techno; most profit: Flat White (House); most credibility: Charlotte de Twitte (Techno); best score: Flat White (House)
  unlocked guests that beat the best resident (Brunswick Bea, score $5,013): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils
Superclub (tier 2), main six at 2 and most add-ons, credibility 65:
  best style alone: Techno; most profit: Armin van Burger (Trance and hard dance); most credibility: Ricardo Villalobsters (Techno); best score: Armin van Burger (Trance and hard dance)
  unlocked guests that beat the best resident (Night Tram, score $9,378): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils, Peggy Gouda, Salmon, Sven Bath, Ricardo Villalobsters, Armin van Burger
Festival stage (tier 3), everything, credibility 80:
  best style alone: Disco; most profit: Fred again again.. (House); most credibility: Five Tet (Minimal); best score: Fred again again.. (House)
  unlocked guests that beat the best resident (Tash Thornbury, score $14,910): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils, Peggy Gouda, Salmon, Sven Bath, Ricardo Villalobsters, Armin van Burger, Carl Socks, Fred again again..

10 residents, 20 guests, 7 styles.
```

What this shows:

- **No style is always best.** Drum and bass leads the Bar, techno the Club and Superclub, and disco the Festival stage. Trance and hip hop are within about $60 of the lead at the smaller clubs. Minimal gives the most credibility.
- **Hip hop is now in line.** It was the riskiest style at every tier (up to 46% shutdowns with a DJ in the old tier 2 club). Start risk went from 10 to 4, arrivals a moment from 2 to 1 and door cash from $50 to $35. It now matches drum and bass: 22% / 28% at the Bar, 10% / 17% at the Club, 4% / 5% at the Superclub. In the old tier 2 club (the main six at level 2, credibility 65, no other add-ons), hip hop nights went from 31% to 20% shut down with a playlist and from 42–43% to 29–33% with a hip hop DJ (house, techno, disco and trance playlists: 15–18% there).
- **Guests pay once the club grows.** Small guests are within about $120 of the best resident at the Bar, and every unlocked guest beats the best resident at the Club and above, by $180–650 at tier 1 and more at the top. The current add-ons make big clubs far richer than the old six-upgrade scenarios, so guests are now a clearly good buy once unlocked.
- **The second room** adds about $480–750 of score a night at the Superclub ($270–720 cash) and $730–1,410 at the top, so its $7,000 pays back in about 10–25 nights. Any second style helps; disco and hip hop add the most cash.
- **The club night** adds about $350 of score a night when new and $750 after ten club nights. At the Festival stage the extra regulars push the room over capacity, so shutdowns rise from 26% to 32% as it builds.
- **Festival stage nights shut down 18–35% even with a playlist.** That comes from the add-ons (Festival stage risk, the late licence), not from styles or DJs; see the "Tune the add-ons" task.

## Open questions for the owner

1. **Credibility worth $100 a point.** This decides what "worth it" means in the score. A lower value makes disco and the money guests look better; a higher one favours minimal and techno.
2. **Guests may be too good at big clubs.** At the Festival stage every guest beats every resident by $900–7,000 a night. Higher fees for big and headliner guests would keep residents in play longer.
3. **Crowd types are tags only.** No rule reads them. They could later link to moments (hens party moment more likely on disco nights).
4. **Style risk per moment is 0 for every style.** One extra risk a moment raised shutdowns by about 10 points, so risk is the strongest lever and was kept small.
