# Owner classes, stats, crew and levels

The first, simple RPG layer. Every number is in `src/data/classes.ts`; the rules that apply them are in `src/rpg.ts`; the screens are in `src/rpgScreens.ts`.

- Balance check: `pnpm simulate-classes [nights] [seed]`

## How it works

- **Classes.** The player picks an owner class when starting a club. A save from before classes asks once, the next time the player opens for the night. Seven are playable: Promoter, DJ, Ex-bouncer, Bartender, Trust-fund kid, Underground raver and Influencer. Twelve more (sound engineer, drag host, record label boss and others) are in the data as locked and show as "Coming later" on the pick screen.
- **Stats.** Charm, Ear, Nerve, Hustle and Style, from 1 to 10. The class sets the starting stats. Perks and crew add to them.
- **Odds.** 19 of the 21 gamble choices are tagged with a stat (`stat` on the gamble in `src/data/moments.ts`). Each point above 5 adds 4 percentage points to the chance, and each point below takes 4 off, between 5% and 95%. The choice shows the stat and the chance after it: "Nerve 71%". "Hope it holds" and "Take the money" stay pure luck.
- **Stat checks.** Seven moments have an extra choice that needs a stat of 7 (`check` on the choice): VIP at the door (Charm), the DJ is late (Ear), a fight (Nerve), noise complaint (Charm), music critic (Style), rival promo night (Style), last drinks (Hustle). Below 7 the choice shows "Needs Nerve 7" and cannot be picked.
- **Class bonus.** Each class changes the night's club numbers after the add-ons and the booking: one clear strength and one weakness, written on the pick screen.
- **DJ class.** Every DJ booking costs 30% less (the `feeShare` input to `bookNight` in `src/booking.ts`, so the card, the affordability check and the fee paid agree). The owner can also book "Your own set": free, never late, never cancels, plays any style, and draws more the higher their Ear. A DJ crew member gives 12% off and cannot play a set.
- **XP and levels.** A night earns 20 XP, plus 1 for every $100 earned (up to 60), plus 2 for each credibility point gained. A night the police close earns 10. Level 2 needs 100 XP, level 3 300, level 5 1,000, level 10 (the top) 4,500. A good night at the Bar earns about 55 XP, at the Superclub about 135.
- **Perks.** Each level up gives one perk pick from the class's four perks. Once those are taken, a level offers +1 to any stat. Picks owed are worked out from the level, so a closed tab never loses one.
- **Crew.** Slots open at levels 2, 4 and 6. Hiring costs $250 and the player picks the class. A crew member brings 40% of their class's bonus (rounded to whole guests, dollars and points) and +1 to the class's main stat. Letting one go is free.
- **Changing class.** From the Owner and crew screen between nights, for $500 plus $250 a level above 1. Level and XP stay. Perks reset and the picks come back for the new class.

The start screen shows the owner's level, class and XP. The summary screen shows XP gained, a level-up line and a "Pick a perk" button when one is owed.

Development test links (`pnpm dev` only): `?owner=<class id>&xp=<n>&crew=<ids>` sets the owner, `?rpg=pick|owner|perk|crew|change` opens that screen. With `?moment=fight` they show a stat check.

## Balance

3,000 nights per line, a random choice at every moment (only the choices the owner's stats allow), seed 20261214. The four clubs are the same as `docs/dj-balance.md`. Each class takes the best of: the playlist, a cheap resident (Laneway Lou), the club's guest if unlocked (Five Tet, Kerri Candler, Peggy Gouda, Carl Socks) and, for the DJ, their own set. All nights play house. Score = profit + $100 per credibility point gained.

```text
=== Level 1, no perks, no crew: score against the best class at each club ===
                            tier 0      tier 1      tier 2      tier 3
  Promoter                   -$128        -$58        best       -$250
  DJ                         -$312       -$168        -$12        best
  Ex-bouncer                 -$209       -$260       -$753       -$421
  Bartender                  -$269       -$138       -$273       -$167
  Trust-fund kid              best        best       -$224       -$462
  Underground raver           -$86       -$148       -$720     -$1,097
  Influencer                  -$70         -$4       -$281     -$1,000
  Best class by tier: Trust-fund kid, Trust-fund kid, Promoter, DJ
=== Level 5, all four class perks, two crew of the same class: score against the best class at each club ===
                            tier 0      tier 1      tier 2      tier 3
  Promoter                   -$461       -$309       -$102       -$904
  DJ                         -$637       -$167        best       -$202
  Ex-bouncer                 -$476       -$641     -$1,618     -$1,763
  Bartender                  -$245        -$19       -$257        best
  Trust-fund kid              best        best       -$379       -$968
  Underground raver          -$278       -$361     -$1,423     -$2,425
  Influencer                 -$174       -$123       -$816     -$1,844
  Best class by tier: Trust-fund kid, Trust-fund kid, DJ, Bartender
```

What this shows:

- **No class is always best.** At level 1 the trust-fund kid leads the Bar and the Club, the promoter the Superclub and the DJ the Festival stage. At level 5 with two crew of the same class, the trust-fund kid leads the two small clubs, the DJ the Superclub and the bartender the Festival stage.
- **Most classes are close.** At level 1, every class is within about $310 of the lead at the Bar and within $260 at the Club.
- **The ex-bouncer trades money for safety.** It has the fewest shutdowns everywhere: 6% at the Bar against 15–27% for the others, and 12% at the Festival stage against 24–38%. It scores lowest at the Superclub, where few nights close anyway.
- **The raver and influencer fall behind at big clubs.** Credibility is near 100 there, so their credibility bonus stops counting.
- **Random choices understate stats.** Stats only change the odds on gambles, about a third of the choices, and random play does not seek out stat checks. A real player who leans on their best stat gets more from it.
- **Stacking one class's crew pushes risk up for the crowd classes.** A level 5 promoter with two promoter crew shuts down 43% of Bar nights, from the extra crowd going over capacity.

Full output, both profiles and every club:

<details>
<summary>pnpm simulate-classes 3000</summary>

```text
Nightclubbing class balance: 3000 nights per line, random choices, seed 20261214, house music.
Each class takes its best booking. Score = profit + $100 per credibility point.

##### Level 1, no perks, no crew #####

=== Bar (tier 0) ===
  class                  profit    cred   shut    xp     score  booking
  No class               $1,213   +12.5    18%    54    $2,458  Five Tet
  Promoter               $1,585   +11.1    24%    52    $2,691  Five Tet
  DJ                     $1,160   +13.5    20%    54    $2,507  Five Tet
  Ex-bouncer             $1,157   +14.5     6%    59    $2,610  Five Tet
  Bartender              $1,419   +11.3    19%    53    $2,550  Five Tet
  Trust-fund kid         $1,620   +12.0    21%    55    $2,819  Five Tet
  Underground raver      $1,113   +16.2    15%    61    $2,733  Five Tet
  Influencer             $1,312   +14.4    27%    55    $2,749  Five Tet

=== Club (tier 1) ===
  class                  profit    cred   shut    xp     score  booking
  No class               $3,901   +16.2    13%    85    $5,518  Kerri Candler
  Promoter               $4,364   +15.2    17%    86    $5,883  Kerri Candler
  DJ                     $4,122   +16.5    15%    87    $5,772  Kerri Candler
  Ex-bouncer             $3,845   +18.4     3%    93    $5,680  Kerri Candler
  Bartender              $4,275   +15.3    12%    88    $5,802  Kerri Candler
  Trust-fund kid         $4,339   +16.0    14%    88    $5,941  Kerri Candler
  Underground raver      $3,771   +20.2     9%    93    $5,792  Kerri Candler
  Influencer             $4,052   +18.9    19%    89    $5,937  Kerri Candler

=== Superclub (tier 2) ===
  class                  profit    cred   shut    xp     score  booking
  No class               $8,216   +29.7     3%   137   $11,187  Peggy Gouda
  Promoter               $8,891   +29.1     4%   135   $11,801  Peggy Gouda
  DJ                     $8,830   +29.6     3%   137   $11,789  Peggy Gouda
  Ex-bouncer             $8,040   +30.1     1%   139   $11,048  Peggy Gouda
  Bartender              $8,650   +28.8     3%   135   $11,528  Peggy Gouda
  Trust-fund kid         $8,654   +29.2     4%   136   $11,577  Peggy Gouda
  Underground raver      $7,930   +31.5     2%   141   $11,081  Peggy Gouda
  Influencer             $8,468   +30.5     6%   137   $11,520  Peggy Gouda

=== Festival stage (tier 3) ===
  class                  profit    cred   shut    xp     score  booking
  No class              $20,555   +14.6    30%    87   $22,020  Carl Socks
  Promoter              $21,383   +14.0    32%    84   $22,784  Carl Socks
  DJ                    $21,586   +14.5    31%    86   $23,034  Carl Socks
  Ex-bouncer            $20,842   +17.7    12%   107   $22,613  Carl Socks
  Bartender             $21,415   +14.5    30%    88   $22,867  Carl Socks
  Trust-fund kid        $21,119   +14.5    32%    85   $22,572  Carl Socks
  Underground raver     $20,387   +15.5    24%    94   $21,937  Carl Socks
  Influencer            $20,666   +13.7    38%    79   $22,034  Carl Socks

=== Level 1, no perks, no crew: score against the best class at each club ===
                            tier 0      tier 1      tier 2      tier 3
  Promoter                   -$128        -$58        best       -$250
  DJ                         -$312       -$168        -$12        best
  Ex-bouncer                 -$209       -$260       -$753       -$421
  Bartender                  -$269       -$138       -$273       -$167
  Trust-fund kid              best        best       -$224       -$462
  Underground raver           -$86       -$148       -$720     -$1,097
  Influencer                  -$70         -$4       -$281     -$1,000
  Best class by tier: Trust-fund kid, Trust-fund kid, Promoter, DJ

##### Level 5, all four class perks, two crew of the same class #####

=== Bar (tier 0) ===
  class                  profit    cred   shut    xp     score  booking
  No class               $1,201   +12.6    19%    53    $2,459  Five Tet
  Promoter               $2,086    +8.7    43%    45    $2,958  Five Tet
  DJ                     $1,403   +13.8    21%    56    $2,782  Five Tet
  Ex-bouncer             $1,323   +16.2     3%    65    $2,944  Five Tet
  Bartender              $1,961   +12.1    21%    58    $3,175  Five Tet
  Trust-fund kid         $2,268   +11.5    20%    59    $3,419  Five Tet
  Underground raver      $1,173   +19.7    15%    67    $3,141  Five Tet
  Influencer             $1,556   +16.9    28%    61    $3,245  Five Tet

=== Club (tier 1) ===
  class                  profit    cred   shut    xp     score  booking
  No class               $3,914   +16.7    13%    87    $5,582  Kerri Candler
  Promoter               $4,948   +13.7    25%    83    $6,320  Kerri Candler
  DJ                     $4,641   +18.2    14%    95    $6,461  Kerri Candler
  Ex-bouncer             $3,994   +19.9     2%    99    $5,987  Kerri Candler
  Bartender              $5,019   +15.9    15%    94    $6,609  Kerri Candler
  Trust-fund kid         $5,067   +15.6    14%    93    $6,628  Kerri Candler
  Underground raver      $3,855   +24.1     8%   102    $6,267  Kerri Candler
  Influencer             $4,337   +21.7    19%    96    $6,505  Kerri Candler

=== Superclub (tier 2) ===
  class                  profit    cred   shut    xp     score  booking
  No class               $8,230   +29.7     3%   137   $11,204  Peggy Gouda
  Promoter               $9,991   +27.3    10%   128   $12,726  Peggy Gouda
  DJ                     $9,804   +30.2     4%   138   $12,827  Peggy Gouda
  Ex-bouncer             $8,107   +31.0     1%   141   $11,209  Peggy Gouda
  Bartender              $9,631   +29.4     4%   136   $12,570  Peggy Gouda
  Trust-fund kid         $9,559   +28.9     3%   136   $12,448  Peggy Gouda
  Underground raver      $8,130   +32.7     2%   144   $11,404  Peggy Gouda
  Influencer             $8,829   +31.8     6%   140   $12,011  Peggy Gouda

=== Festival stage (tier 3) ===
  class                  profit    cred   shut    xp     score  booking
  No class              $20,547   +14.7    30%    87   $22,020  Carl Socks
  Promoter              $22,265   +12.6    41%    74   $23,522  Carl Socks
  DJ                    $22,795   +14.3    33%    84   $24,224  Carl Socks
  Ex-bouncer            $20,886   +17.8    12%   107   $22,663  Carl Socks
  Bartender             $22,989   +14.4    31%    86   $24,426  Carl Socks
  Trust-fund kid        $22,060   +14.0    35%    82   $23,458  Carl Socks
  Underground raver     $20,480   +15.2    27%    90   $22,001  Carl Socks
  Influencer            $21,175   +14.1    36%    81   $22,582  Carl Socks

=== Level 5, all four class perks, two crew of the same class: score against the best class at each club ===
                            tier 0      tier 1      tier 2      tier 3
  Promoter                   -$461       -$309       -$102       -$904
  DJ                         -$637       -$167        best       -$202
  Ex-bouncer                 -$476       -$641     -$1,618     -$1,763
  Bartender                  -$245        -$19       -$257        best
  Trust-fund kid              best        best       -$379       -$968
  Underground raver          -$278       -$361     -$1,423     -$2,425
  Influencer                 -$174       -$123       -$816     -$1,844
  Best class by tier: Trust-fund kid, Trust-fund kid, DJ, Bartender
```

</details>
