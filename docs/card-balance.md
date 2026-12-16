# Card game (test): balance

The card game lives in `src/cards/`. Its numbers are in `RULES`, `LOCATIONS` and the card lists in `src/cards/data.ts`; the rules are in `src/cards/engine.ts`. Re-run with `pnpm simulate-cards [runs] [nights] [seed]` (`scripts/simulate-cards.ts`).

## The rules

- **A night** is 4 rounds (Doors, Peak, Late, Close), or 5 with a late licence (Last call). Each round you draw 5 cards and have 3 energy.
- **At the door** 2 night cards turn up each round: punters and trouble. Each has two answers. Some answers cost energy; some are free with a staff card on shift.
- **Takings** each round are crowd times spend a head. Spend starts at $1.50 and rises $0.25 for each point of vibe. Vibe drops 1 a round.
- **Trouble** rises 1 for every 40 guests each round. At 10 the police raid: the night ends, takings are halved, and you get a licence strike.
- **Strikes:** 3 strikes and the police shut the club, which ends the run. A strike wears off after 4 clean nights in a row.
- **Rent** is paid every night. **Wages** are paid every night for each staff card in the deck.
- **Bankrupt** when cash goes below zero after rent and wages. That ends the run too.
- **No transport** means 35% of the crowd leaves at the start of the Late round, to catch the last train.
- **Credibility** is the second score. Some guest DJs and staff need a minimum before they turn up in the shop.
- **The shop** offers 5 cards between nights. Removing a card costs $60, then $30 more each time.

## Results (200 runs a location, up to 20 nights, seed 7)

The player is a simple greedy bot. Each round it plays the card that most helps tonight's takings and answers each night card the same way. Between nights it buys the dearest card it can afford above a reserve of one night's rent and wages plus $150.

| Location | Rent | Night 1–3 takings | Lost by night 3 | Lost by night 10 | Bankrupt | Shut down | Raids a night | Cash at 10 | Cred at 10 | Taps a night |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Bluestone Lane | $420 | $1305 | 1% | 15% | 0% | 26% | 7% | $5271 | 64 | 44 |
| The Rope Works | $150 | $434 | 1% | 18% | 0% | 30% | 8% | $1062 | 56 | 35 |
| The Tin Kettle Hotel | $240 | $720 | 1% | 8% | 0% | 23% | 6% | $2251 | 57 | 35 |
| Esplanade Ballroom | $380 | $1054 | 3% | 24% | 0% | 47% | 11% | $5024 | 67 | 44 |
| Shed 9 | $170 | $717 | 0% | 4% | 0% | 14% | 3% | $4877 | 62 | 43 |

| Class | Lost by night 10 | Lost in the run |
| :--- | ---: | ---: |
| Promoter | 17% | 31% |
| DJ | 19% | 38% |
| Ex-bouncer | 1% | 16% |
| Bartender | 6% | 21% |
| Trust-fund kid | 9% | 21% |
| Underground raver | 19% | 29% |
| Influencer | 23% | 38% |

## What this says

- **The first nights are winnable.** At most 3% of runs end by night 3 at any location.
- **Every loss is a police shutdown; no run goes bankrupt.** Cash builds fast after night 5. Rent rises and wages are the levers if the owner wants money to matter more.
- **A night is about 35 to 44 taps,** about 3 to 4 minutes at a relaxed pace.
- **Esplanade Ballroom is the hardest** (heritage building, an extra police card, three rivals). **Shed 9 is the easiest** (low trouble, cheap rent, but no late transport).
- **The Ex-bouncer is the safest class,** because their crew card takes 3 trouble off.
