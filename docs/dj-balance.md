# DJ roster, music and balance

Music and DJs, booked on the pre-night screen (`src/preNight.ts`) before every night.

- Styles: `src/data/styles.ts` (names only: the music is sound only)
- DJs: `src/data/djs.ts`
- Booking rules (DJ to club numbers, cancellations, unlocks, resident growth): `src/booking.ts`
- Balance check: `pnpm simulate-djs [nights] [seed]`

## How a booking changes the night

`bookNight` in `src/booking.ts` takes the club's numbers after upgrades and returns changed numbers that `startNight` in `src/game.ts` plays as they are. The caller pays `fee` and applies `credibilityNow` (a cancellation) before the night starts.

- **Music style** changes nothing but the sound and what the DJ is shown playing. Every night adds what House used to (`NIGHT_MUSIC`: +10 opening crowd, +1 arrival a moment, +$0.10 a head, +1 credibility), so the economy is the same as a House night was. The player taps a style to hear a short loop of it before picking.
- **DJ** adds opening crowd, arrivals, spend per head (fans pay more at the door and bar) and credibility at closing, whatever the style. Their listed styles are flavour and sort them on the booking list.
- **Late** (chance per DJ): no opening crowd, half the credibility, and the night opens on "The DJ is late" moment. That moment never comes up otherwise.
- **Cancelled** (chance per DJ): nothing from the DJ, credibility −4 for a guest (−1 for a resident). A guest refunds 75% of the fee; a resident refunds all of it.
- **Residents** gain $8 fee, 0.1 arrivals and 0.15 credibility per gig, up to 20 gigs.
- **Unlocks**: each guest needs a credibility level and a club tier. Tier is the Club tier add-on: 0 Bar, 1 Club ($5,000), 2 Superclub ($15,000), 3 Festival stage ($40,000). It used to follow capacity, but the rooftop, second room and tier add-ons now add capacity too, so capacity no longer tracked the dance floor. The lock reason names the tier the player needs, which the club sign already shows.
- **House playlist**: free, never late, −1 credibility. A broke player can always open.
- **Better DJ booth**: no DJ turns up late.
- **Second room** (add-on): +60 capacity and +3 guests a moment. The player picks its music each night, for sound only. The main room's music plays.
- **Club night** (add-on): once bought, every night is a club night: +10 regulars at opening, +2 more for each club night already held (up to +30), +2 credibility and −5 starting risk (regulars know the door rules). It used to pay only on nights in one chosen style.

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
Nightclubbing DJ balance: 3000 nights per line, random choices at every moment, seed 20261214.
Profit is after the DJ fee. Score = profit + $100 per credibility point.

Check: no booking, starter club, credibility 10 (the game today)
                                     profit    cred    shut  cancel     score
  No booking                           $894    +8.2     13%      0%    $1,710  

=== Bar (tier 0), no add-ons, credibility 25 (tier 0, capacity 180, bar $0.80 a head) ===

Playlist (no DJ), then each DJ (* = locked at this club):
  DJ                                 profit    cred    shut  cancel     score
   House playlist                    $1,283    +9.7     15%      0%    $2,248  
   Laneway Lou (R)                   $1,282   +10.7     18%      1%    $2,354  
   Hook Turn (R)                     $1,214   +11.5     17%      1%    $2,368  
   Tash Thornbury (R)                $1,276   +10.1     17%      1%    $2,286  
   Four Seasons Kaz (R)              $1,319    +9.1     21%      2%    $2,233  
   Night Tram (R)                    $1,327   +10.0     21%      2%    $2,330  
   MC Smith Street (R)               $1,305   +10.1     20%      2%    $2,311  
   Dimmie Sim (R)                    $1,319   +10.4     18%      1%    $2,363  
   Parma Pete (R)                    $1,274    +9.8     18%      1%    $2,257  
   Brunswick Bea (R)                 $1,171   +12.7     16%      1%    $2,444  
   Cold Change (R)                   $1,313    +9.5     21%      2%    $2,261  
   Ben U-Oh (G)                      $1,234   +11.9     18%      3%    $2,420  
   Five Tet (G)                      $1,207   +12.5     19%      4%    $2,455  
   Floating Pints (G)                $1,290   +10.9     20%      3%    $2,375  
   Jamie yy (G)                      $1,263   +11.6     19%      4%    $2,427  
   Andy Sea (G)                      $1,336   +11.1     20%      3%    $2,443  
   DJ Jazzy Chef (G)                 $1,275   +10.9     21%      3%    $2,366  
  *Kerri Candler (G)                 $1,062   +11.9     22%      3%    $2,250  
  *Honey Mustard (G)                 $1,027   +11.5     25%      3%    $2,181  
  *Laurent Garnish (G)                 $941   +13.1     21%      3%    $2,255  
  *Flat White (G)                    $1,146   +11.7     22%      3%    $2,312  
  *Tricep (G)                        $1,121   +11.4     23%      4%    $2,258  
  *Charlotte de Twitte (G)             $987   +12.7     21%      4%    $2,262  
  *Amelie Lentils (G)                $1,003   +12.0     23%      4%    $2,201  
  *Peggy Gouda (G)                     $628   +12.5     24%      5%    $1,874  
  *Salmon (G)                          $540   +13.1     23%      5%    $1,850  
  *Sven Bath (G)                       $567   +13.7     24%      5%    $1,939  
  *Ricardo Villalobsters (G)           $552   +16.3     19%      6%    $2,184  
  *Armin van Burger (G)                $715   +10.5     29%      4%    $1,763  
  *Carl Socks (G)                       $94   +14.7     24%      4%    $1,568  
  *Fred again again.. (G)                $3   +12.2     27%      5%    $1,220  

=== Club (tier 1), main six at 1 and cheap add-ons, credibility 45 (tier 1, capacity 260, bar $1.25 a head) ===

Playlist (no DJ), then each DJ (* = locked at this club):
  DJ                                 profit    cred    shut  cancel     score
   House playlist                    $3,359   +13.6      7%      0%    $4,721  
   Laneway Lou (R)                   $3,395   +14.5     11%      1%    $4,842  
   Hook Turn (R)                     $3,308   +15.8      8%      1%    $4,891  
   Tash Thornbury (R)                $3,386   +14.1      9%      1%    $4,801  
   Four Seasons Kaz (R)              $3,436   +13.6     12%      2%    $4,793  
   Night Tram (R)                    $3,456   +14.7     12%      2%    $4,921  
   MC Smith Street (R)               $3,426   +14.6     12%      2%    $4,885  
   Dimmie Sim (R)                    $3,430   +13.7     11%      1%    $4,804  
   Parma Pete (R)                    $3,367   +13.9      9%      1%    $4,753  
   Brunswick Bea (R)                 $3,228   +17.1      6%      1%    $4,940  
   Cold Change (R)                   $3,453   +13.5     13%      2%    $4,807  
   Ben U-Oh (G)                      $3,647   +16.3     11%      3%    $5,279  
   Five Tet (G)                      $3,627   +17.2      9%      3%    $5,348  
   Floating Pints (G)                $3,761   +15.6     10%      3%    $5,323  
   Jamie yy (G)                      $3,724   +16.3     10%      4%    $5,349  
   Andy Sea (G)                      $3,801   +15.4     11%      3%    $5,342  
   DJ Jazzy Chef (G)                 $3,689   +15.4     11%      3%    $5,229  
   Kerri Candler (G)                 $3,930   +16.5     13%      3%    $5,579  
   Honey Mustard (G)                 $3,970   +16.3     13%      5%    $5,603  
   Laurent Garnish (G)               $3,762   +17.7     13%      3%    $5,530  
   Flat White (G)                    $4,137   +15.5     13%      3%    $5,690  
   Tricep (G)                        $4,050   +15.6     13%      4%    $5,611  
   Charlotte de Twitte (G)           $3,789   +17.4     13%      4%    $5,528  
   Amelie Lentils (G)                $3,859   +16.7     12%      4%    $5,525  
  *Peggy Gouda (G)                   $4,069   +16.8     13%      6%    $5,747  
  *Salmon (G)                        $3,991   +17.9     14%      5%    $5,778  
  *Sven Bath (G)                     $3,853   +18.8     14%      5%    $5,728  
  *Ricardo Villalobsters (G)         $3,567   +20.8     10%      6%    $5,650  
  *Armin van Burger (G)              $4,336   +15.1     17%      4%    $5,843  
  *Carl Socks (G)                    $3,993   +19.4     14%      3%    $5,929  
  *Fred again again.. (G)            $4,112   +17.7     15%      5%    $5,881  

=== Superclub (tier 2), main six at 2 and most add-ons, credibility 65 (tier 2, capacity 400, bar $1.75 a head) ===

Playlist (no DJ), then each DJ (* = locked at this club):
  DJ                                 profit    cred    shut  cancel     score
   House playlist                    $6,280   +26.0      3%      0%    $8,882  
   Laneway Lou (R)                   $6,420   +27.8      3%      1%    $9,198  
   Hook Turn (R)                     $6,260   +28.4      3%      1%    $9,102  
   Tash Thornbury (R)                $6,394   +26.9      3%      1%    $9,089  
   Four Seasons Kaz (R)              $6,479   +27.0      3%      3%    $9,181  
   Night Tram (R)                    $6,486   +27.3      4%      2%    $9,220  
   MC Smith Street (R)               $6,475   +27.7      3%      2%    $9,240  
   Dimmie Sim (R)                    $6,441   +27.0      3%      1%    $9,138  
   Parma Pete (R)                    $6,345   +27.1      2%      1%    $9,054  
   Brunswick Bea (R)                 $6,170   +28.9      3%      1%    $9,059  
   Cold Change (R)                   $6,501   +27.1      3%      2%    $9,212  
   Ben U-Oh (G)                      $6,894   +28.7      3%      3%    $9,767  
   Five Tet (G)                      $6,853   +28.9      4%      4%    $9,744  
   Floating Pints (G)                $7,042   +28.1      3%      3%    $9,850  
   Jamie yy (G)                      $7,008   +28.7      3%      4%    $9,883  
   Andy Sea (G)                      $7,069   +28.3      3%      3%    $9,902  
   DJ Jazzy Chef (G)                 $6,976   +27.9      3%      3%    $9,762  
   Kerri Candler (G)                 $7,523   +29.1      4%      3%   $10,437  
   Honey Mustard (G)                 $7,659   +28.8      4%      4%   $10,539  
   Laurent Garnish (G)               $7,337   +29.7      3%      3%   $10,308  
   Flat White (G)                    $7,842   +28.8      3%      5%   $10,726  
   Tricep (G)                        $7,752   +28.6      3%      4%   $10,615  
   Charlotte de Twitte (G)           $7,374   +29.4      4%      4%   $10,317  
   Amelie Lentils (G)                $7,466   +29.0      4%      4%   $10,362  
   Peggy Gouda (G)                   $8,221   +29.6      4%      4%   $11,182  
   Salmon (G)                        $8,057   +29.9      4%      5%   $11,052  
   Sven Bath (G)                     $7,825   +30.5      3%      5%   $10,878  
   Ricardo Villalobsters (G)         $7,268   +31.2      3%      6%   $10,384  
   Armin van Burger (G)              $8,638   +28.0      5%      4%   $11,443  
  *Carl Socks (G)                    $8,455   +30.9      4%      4%   $11,543  
  *Fred again again.. (G)            $8,766   +29.9      4%      5%   $11,757  

=== Festival stage (tier 3), everything, credibility 80 (tier 3, capacity 570, bar $1.95 a head) ===

Playlist (no DJ), then each DJ (* = locked at this club):
  DJ                                 profit    cred    shut  cancel     score
   House playlist                   $13,054   +16.7     18%      0%   $14,726  
   Laneway Lou (R)                  $13,243   +15.8     23%      1%   $14,821  
   Hook Turn (R)                    $13,077   +16.3     20%      1%   $14,706  
   Tash Thornbury (R)               $13,202   +16.4     21%      1%   $14,843  
   Four Seasons Kaz (R)             $13,277   +14.9     28%      2%   $14,766  
   Night Tram (R)                   $13,327   +15.1     26%      2%   $14,841  
   MC Smith Street (R)              $13,321   +15.4     25%      2%   $14,862  
   Dimmie Sim (R)                   $13,274   +15.6     24%      1%   $14,833  
   Parma Pete (R)                   $13,134   +15.9     22%      1%   $14,721  
   Brunswick Bea (R)                $12,936   +16.6     18%      1%   $14,600  
   Cold Change (R)                  $13,312   +15.0     27%      2%   $14,812  
   Ben U-Oh (G)                     $14,578   +15.6     24%      3%   $16,137  
   Five Tet (G)                     $14,554   +15.7     24%      3%   $16,123  
   Floating Pints (G)               $14,861   +15.1     26%      3%   $16,374  
   Jamie yy (G)                     $14,863   +15.7     24%      4%   $16,437  
   Andy Sea (G)                     $14,950   +15.9     23%      3%   $16,536  
   DJ Jazzy Chef (G)                $14,728   +15.4     25%      3%   $16,273  
   Kerri Candler (G)                $16,527   +15.0     28%      3%   $18,023  
   Honey Mustard (G)                $16,877   +15.1     27%      4%   $18,383  
   Laurent Garnish (G)              $16,258   +15.1     27%      3%   $17,764  
   Flat White (G)                   $17,225   +14.8     28%      4%   $18,704  
   Tricep (G)                       $17,014   +15.1     27%      4%   $18,525  
   Charlotte de Twitte (G)          $16,218   +15.0     27%      4%   $17,722  
   Amelie Lentils (G)               $16,449   +14.9     28%      4%   $17,936  
   Peggy Gouda (G)                  $19,102   +14.8     29%      4%   $20,577  
   Salmon (G)                       $18,783   +14.9     28%      5%   $20,268  
   Sven Bath (G)                    $18,137   +14.8     28%      5%   $19,617  
   Ricardo Villalobsters (G)        $16,812   +15.8     23%      6%   $18,395  
   Armin van Burger (G)             $19,838   +14.0     33%      4%   $21,235  
   Carl Socks (G)                   $20,609   +14.4     30%      4%   $22,053  
   Fred again again.. (G)           $21,488   +14.6     29%      5%   $22,950  

=== Resident growth (Laneway Lou, house, growing club) ===
  gigs played                        profit    cred    shut  cancel     score
  0 gigs (fee $120)                  $3,385   +14.5     10%      1%    $4,833  
  5 gigs (fee $160)                  $3,412   +15.1     13%      1%    $4,921  
  10 gigs (fee $200)                 $3,375   +15.9     13%      1%    $4,964  
  20 gigs (fee $280)                 $3,338   +16.3     14%      1%    $4,971  

=== Guest score minus the best resident's score (* = locked there) ===
                               tier 0     tier 1     tier 2     tier 3
  Ben U-Oh                       -$24       $339       $527     $1,275
  Five Tet                        $11       $408       $504     $1,261
  Floating Pints                 -$69       $384       $610     $1,512
  Jamie yy                       -$17       $409       $642     $1,575
  Andy Sea                        -$1       $403       $661     $1,674
  DJ Jazzy Chef                  -$78       $290       $522     $1,411
  Kerri Candler                *-$195       $639     $1,196     $3,161
  Honey Mustard                *-$263       $663     $1,298     $3,521
  Laurent Garnish              *-$189       $590     $1,068     $2,902
  Flat White                   *-$132       $750     $1,486     $3,842
  Tricep                       *-$187       $672     $1,375     $3,663
  Charlotte de Twitte          *-$183       $588     $1,077     $2,861
  Amelie Lentils               *-$243       $585     $1,122     $3,074
  Peggy Gouda                  *-$570      *$807     $1,941     $5,715
  Salmon                       *-$595      *$838     $1,811     $5,406
  Sven Bath                    *-$506      *$788     $1,637     $4,755
  Ricardo Villalobsters        *-$261      *$710     $1,144     $3,533
  Armin van Burger             *-$681      *$903     $2,202     $6,373
  Carl Socks                   *-$877      *$989    *$2,302     $7,191
  Fred again again..         *-$1,224      *$941    *$2,517     $8,088

=== Police shutdowns: playlist / riskiest unlocked DJ ===
                               tier 0     tier 1     tier 2     tier 3
                            15% / 21%   7% / 13%    3% / 5%  18% / 33%

=== Second room and club night: Superclub (tier 2), main six at 2 and most add-ons, credibility 65 (playlist) ===
  booking                            profit    cred    shut  cancel     score
  No extras                          $6,285   +26.6      2%      0%    $8,949  
  Second room                        $6,549   +26.5      2%      0%    $9,195  
  Club night, 0 held                 $6,466   +27.8      1%      0%    $9,251  
  Club night, 5 held                 $6,666   +28.1      2%      0%    $9,475  
  Club night, 10 held                $6,855   +27.8      2%      0%    $9,630  

=== Second room and club night: Festival stage (tier 3), everything, credibility 80 (playlist) ===
  booking                            profit    cred    shut  cancel     score
  No extras                         $13,050   +16.8     17%      0%   $14,731  
  Second room                       $13,663   +18.1      9%      0%   $15,477  
  Club night, 0 held                $13,284   +16.3     20%      0%   $14,917  
  Club night, 5 held                $13,474   +16.0     22%      0%   $15,074  
  Club night, 10 held               $13,628   +14.9     28%      0%   $15,120  

=== Door policies (house, playlist) ===

Bar (tier 0), no add-ons, credibility 25
  door                               profit    cred    shut  cancel     score
  Strict door                        $1,013   +11.5      5%      0%    $2,163  
  Normal door                        $1,282    +9.4     15%      0%    $2,225  
  Free entry                         $1,514    +5.6     45%      0%    $2,073  

Club (tier 1), main six at 1 and cheap add-ons, credibility 45
  door                               profit    cred    shut  cancel     score
  Strict door                        $3,013   +15.6      1%      0%    $4,576  
  Normal door                        $3,360   +13.6      6%      0%    $4,716  
  Free entry                         $3,648    +9.4     27%      0%    $4,586  

Superclub (tier 2), main six at 2 and most add-ons, credibility 65
  door                               profit    cred    shut  cancel     score
  Strict door                        $5,819   +27.7      1%      0%    $8,586  
  Normal door                        $6,290   +26.4      3%      0%    $8,931  
  Free entry                         $6,915   +24.3      8%      0%    $9,349  

Festival stage (tier 3), everything, credibility 80
  door                               profit    cred    shut  cancel     score
  Strict door                       $12,477   +19.2      3%      0%   $14,398  
  Normal door                       $13,005   +16.6     18%      0%   $14,664  
  Free entry                        $13,419   +12.5     41%      0%   $14,667  

Club (tier 1), main six at 1 and cheap add-ons, credibility 45, plus a late licence
  door                               profit    cred    shut  cancel     score
  Strict door                        $4,574   +17.0      8%      0%    $6,276  
  Normal door                        $4,651   +10.6     45%      0%    $5,715  
  Free entry                         $4,465    +5.5     74%      0%    $5,010  

=== Summary ===
Bar (tier 0), no add-ons, credibility 25:
  most profit: Andy Sea; most credibility: Brunswick Bea; best score: Five Tet
  unlocked guests that beat the best resident (Brunswick Bea, score $2,444): Five Tet
Club (tier 1), main six at 1 and cheap add-ons, credibility 45:
  most profit: Flat White; most credibility: Laurent Garnish; best score: Flat White
  unlocked guests that beat the best resident (Brunswick Bea, score $4,940): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils
Superclub (tier 2), main six at 2 and most add-ons, credibility 65:
  most profit: Armin van Burger; most credibility: Ricardo Villalobsters; best score: Armin van Burger
  unlocked guests that beat the best resident (MC Smith Street, score $9,240): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils, Peggy Gouda, Salmon, Sven Bath, Ricardo Villalobsters, Armin van Burger
Festival stage (tier 3), everything, credibility 80:
  most profit: Fred again again..; most credibility: Brunswick Bea; best score: Fred again again..
  unlocked guests that beat the best resident (MC Smith Street, score $14,862): Ben U-Oh, Five Tet, Floating Pints, Jamie yy, Andy Sea, DJ Jazzy Chef, Kerri Candler, Honey Mustard, Laurent Garnish, Flat White, Tricep, Charlotte de Twitte, Amelie Lentils, Peggy Gouda, Salmon, Sven Bath, Ricardo Villalobsters, Armin van Burger, Carl Socks, Fred again again..

10 residents, 20 guests.
```

What this shows:

- **Every line plays House**, because the style no longer changes the numbers. The shutdown rates match the old House rows within run-to-run noise (15% / 21% at the Bar, as before), so the economy did not move.
- **DJs always give their full value now.** Before, a DJ booked off their styles brought half. Small guests are about level with the best resident at the Bar, and every unlocked guest beats the best resident at the Club and above.
- **The second room** adds about $250 of score a night at the Superclub and $750 at the top. It no longer adds half a second style's numbers, so it is worth less than before ($480–1,450); its $7,000 now pays back in about 10–30 nights.
- **The club night** adds about $300 of score a night when new and $700 after ten club nights, now on every night. At the Festival stage the extra regulars push the room over capacity, so shutdowns rise from 17% to 28% as it builds.
- **Festival stage shutdowns** are 18% with a playlist and up to 33% with the riskiest DJ, from the add-ons (Festival stage risk and the late licence), not from DJs.

## Open questions for the owner

1. **Credibility worth $100 a point.** This decides what "worth it" means in the score. A lower value makes the money guests look better; a higher one favours the credibility guests.
2. **Guests may be too good at big clubs.** At the Festival stage every guest beats every resident by about $200–7,400 a night. Higher fees for big and headliner guests would keep residents in play longer.
3. **The second room is weaker** now that it adds no style numbers. More capacity or arrivals on the add-on would bring it back to its old worth.
