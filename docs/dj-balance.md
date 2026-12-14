# DJ roster, music styles and balance

Data for a later pre-night "choose a style and book a DJ" screen. Nothing here is wired into the game yet.

- Styles: `src/data/styles.ts`
- DJs: `src/data/djs.ts`
- Booking rules (style and DJ to club numbers, cancellations, unlocks, resident growth): `src/booking.ts`
- Balance check: `node --import ./scripts/ts-resolve.ts scripts/simulate-djs.ts [nights] [seed]`

## How a booking changes the night

`bookNight` in `src/booking.ts` takes the club's numbers after upgrades and returns changed numbers that `startNight` in `src/game.ts` plays as they are. The caller pays `fee` and applies `credibilityNow` (a cancellation) before the night starts.

- **Style** adds opening crowd, arrivals each moment, spend per head, flat door cash each moment, credibility at closing and risk.
- **DJ** adds opening crowd, arrivals, spend per head (fans pay more at the door and bar) and credibility at closing. A DJ booked for a style they do not list brings half of each.
- **Late** (chance per DJ): no opening crowd, half the credibility.
- **Cancelled** (chance per DJ): nothing from the DJ, credibility −4 for a guest (−1 for a resident). A guest refunds 75% of the fee; a resident refunds all of it.
- **Residents** gain $8 fee, 0.1 arrivals and 0.15 credibility per gig, up to 20 gigs.
- **Unlocks**: each guest needs a credibility level and a club tier. Tier is set by capacity (the dance floor upgrade): 180 is tier 0, then 210, 240 and 280.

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
| Hip hop | students, locals, tourists | 15 | 2 | 0 | 0 | $50 | 0 | 0 | 10 |
| Minimal | diggers, industry | -10 | -2 | -0.1 | 0.045 | $0 | 4 | 0 | 0 |
| Trance and hard dance | shufflers, ravers, tourists | 10 | 2 | -0.1 | 0 | $50 | -1 | 0 | 0 |

Guest names are affectionate parodies. The pun behind Flat White is Black Coffee. Helena Hauff and DJ Seinfeld puns from the draft were left out to keep 20 guests; Piggy Goo became Peggy Gouda.

## Balance results

3000 nights per line, a random choice at every moment, seed 20261214. Run-to-run noise is about ±$70 (checked with seeds 1 and 2). Score = profit + $100 per credibility point gained.

The four club sizes are the four tiers: tier 0 is the starter club at credibility 25, tier 1 has every upgrade at level 1 and credibility 45, tier 2 every upgrade at level 2 and credibility 65, tier 3 every upgrade at level 3 and credibility 80.

Check against the game today (no booking, starter club, credibility 10): $906 a night, 13% shut down. The todo note says about $900 and 14%.

```text
=== Style score against the best style at each club size (playlist, no DJ) ===
                               tier 0     tier 1     tier 2     tier 3
  House                         -$230      -$153      -$176      -$378
  Techno                        -$275      -$102       best       best
  Disco                         -$312      -$276      -$237      -$250
  Drum and bass                  -$55      -$122      -$192      -$514
  Hip hop                        best       best      -$231      -$387
  Minimal                       -$274      -$179       -$82      -$201
  Trance and hard dance          -$79      -$101      -$245      -$381

=== Guest score minus the best resident's score (* = locked there) ===
                               tier 0     tier 1     tier 2     tier 3
  Ben U-Oh                        $59       $117       $172       $300
  Five Tet                        $97        $90       $260       $165
  Floating Pints                   $7        $44        $27       $286
  Jamie yy                        $40        $56        $67       $225
  Andy Sea                       $139        $91       -$55       -$86
  DJ Jazzy Chef                   $40       -$17       -$37       $192
  Kerri Candler                *-$123       $120       $122       $267
  Honey Mustard                *-$149        $96       $138       $520
  Laurent Garnish              *-$155        $10       $191       $373
  Flat White                    *-$89       $168       $206       $441
  Tricep                       *-$105       $152       $132       $364
  Charlotte de Twitte          *-$311        $79       $183       $391
  Amelie Lentils               *-$114        $16       $175       $488
  Peggy Gouda                  *-$554      *-$14       $170       $739
  Salmon                       *-$564      *-$82       $142       $635
  Sven Bath                    *-$357      *-$21       $164       $522
  Ricardo Villalobsters        *-$443      *-$13       $209       $335
  Armin van Burger             *-$584     *-$105        $76       $620
  Carl Socks                   *-$816     *-$179       *$84       $645
  Fred again again..         *-$1,115     *-$456      *-$72       $619

=== Resident growth (Laneway Lou, house, growing club) ===
  gigs played                        profit    cred    shut  cancel     score
  0 gigs (fee $120)                  $2,147   +13.1     15%      1%    $3,459  
  5 gigs (fee $160)                  $2,148   +13.7     18%      1%    $3,517  
  10 gigs (fee $200)                 $2,113   +14.4     18%      1%    $3,554  
  20 gigs (fee $280)                 $2,061   +14.5     20%      1%    $3,516  

=== Summary ===
Starter club, credibility 25:
  best style alone: Hip hop; most profit: DJ Jazzy Chef (Hip hop); most credibility: Brunswick Bea (Minimal); best score: Andy Sea (Drum and bass)
  unlocked guests that beat the best resident (Night Tram, score $2,356): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef
Growing club, credibility 45:
  best style alone: Hip hop; most profit: DJ Jazzy Chef (Hip hop); most credibility: Charlotte de Twitte (Techno); best score: Flat White (House)
  unlocked guests that beat the best resident (Brunswick Bea, score $3,636): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils
Busy club, credibility 65:
  best style alone: Techno; most profit: Armin van Burger (Trance and hard dance); most credibility: Five Tet (Minimal); best score: Five Tet (Minimal)
  unlocked guests that beat the best resident (Hook Turn, score $4,872): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils, Peggy Gouda, Salmon, Sven Bath, Ricardo Villalobsters, Armin van Burger
Top club, credibility 80:
  best style alone: Techno; most profit: Peggy Gouda (Disco); most credibility: Five Tet (Minimal); best score: Peggy Gouda (Disco)
  unlocked guests that beat the best resident (Hook Turn, score $6,152): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils, Peggy Gouda, Salmon, Sven Bath, Ricardo Villalobsters, Armin van Burger, Carl Socks, Fred again again..

10 residents, 20 guests, 7 styles.
```

What this shows:

- **No style is always best.** Hip hop wins at tiers 0 and 1 (flat door cash matters most to a small club); techno wins at tiers 2 and 3 (its spend grows with credibility). Drum and bass and trance are close seconds at tier 0. Disco makes the most cash at big clubs but costs credibility. Minimal gives the most credibility.
- **No DJ is always best.** The best score goes to Andy Sea, Flat White, Five Tet and Peggy Gouda at the four tiers; the most profit to DJ Jazzy Chef, Armin van Burger and Peggy Gouda.
- **Guests pay only when the club is big enough.** Small, mid and big guests are within $0–210 of the best resident at the tier that unlocks them, and $165–740 better at the top club. Headliners unlock only at the top club, where they are $620–645 better; one tier down they would be −$72 to +$84, and −$180 to −$1,115 below that.
- **Andy Sea is the exception**: a drum and bass specialist, worth about +$140 at the starter club and slightly negative at big ones, because drum and bass is a small-club style.
- **Resident growth is about flat in value**: after 20 gigs Laneway Lou costs $160 more and adds about 1.4 credibility a night, so profit falls about $90 and score stays the same.
- Police shutdown rates with an unlocked DJ in their best style are 11–46% (the game today: 13%). Hip hop nights are the riskiest, up to 46% at tier 2.

## Open questions for the owner

1. **Names and reliability.** Are the 20 guest puns all right? Ricardo Villalobsters has the most credibility and a 10% late chance, Sven Bath also 10%, Fred again again.. a 5% cancel chance. These are game numbers, not claims about anyone, but you may prefer every guest to have the same reliability.
2. **Credibility worth $100 a point.** This decides what "worth it" means in the score. A lower value makes disco and the money guests look better; a higher one favours minimal and techno.
3. **Club tier from capacity.** `clubTier` assumes the dance floor upgrade gives capacities 210, 240 and 280, as `src/data/upgrades.ts` does now. If upgrades change, tiers need another rule (for example total upgrade levels).
4. **Crowd types are tags only.** No rule reads them. They could later link to moments (hens party moment more likely on disco nights).
5. **The `dj-late` moment** cannot be forced from outside `src/game.ts`, so a late DJ is only a smaller night. Wiring could make a late roll trigger that moment.
6. **Summary screen label.** `upgradeCredibility` in `src/game.ts` will include style and DJ credibility once wired, so the summary line that calls it "upgrades" needs new wording.
7. **No `pnpm` script for the balance check**, because `package.json` was off limits. Suggested: `"simulate-djs": "node --import ./scripts/ts-resolve.ts scripts/simulate-djs.ts"`. Type checking the scripts also needs `@types/node` (`scripts/make-icons.ts` has the same gap).
8. **Style risk per moment is 0 for every style** after tuning; risk comes only from start risk. One extra risk a moment raised shutdowns by about 10 points, so risk is the strongest lever and was kept small.
