# Rent and wages: balance

Numbers live in `STAFF`, `HIRED_WAGES` and `RENT` in `src/staff.ts`. Re-run with `pnpm simulate-economy [runs] [nights] [seed]` (`scripts/simulate-economy.ts`).

## The rules

- **Bar staff** ($60 a night each) serve 45 guests a moment each. Guests past that spend a quarter of the usual.
- **Security guards** ($80 a night each) watch 70 guests each. Each guard short adds 30% to the risk a choice brings (up to double) and 1 risk a moment (up to 3). One spare guard cuts the risk a choice brings to 80%. "Security throws them out" needs at least one guard.
- **Hired staff** are the staff add-ons. Each works only on nights it is rostered on, and costs wages those nights: door staff $40, $80 or $110 by level, security team $150, promoters $120, mixologist $110, photographer $90, coat check $50. Crew draw $50 a night each.
- **Rent** is paid at closing every 7 nights: $1,000 for the building, plus rooms and tiers (Club +$1,200, Superclub +$3,500, Festival stage +$9,000, late licence +$600 and so on). Every add-on is $12,200 a week.
- **Running short.** Wages, then money owed, then rent come out of the night's cash. Whatever cash cannot cover is owed, with a 10% late fee (at least $50) on unpaid rent. What is owed comes out of the next takings first. A rent day that finds money still owed from before costs 8 credibility. Cash never goes below zero, and there is no game over.
- XP and the best night count wages like the DJ fee, but not rent.

## Results (300 runs of 60 nights, seed 20261214)

The careful player picks the choice with the best expected value, sizes the roster to last night's crowd, books the playlist or a cheap resident, and buys add-ons only above a reserve of one rent and three nights of wages.

| Player | First rent paid | Ever owed | Cash at night 7 | Night 30 | Night 60 |
| :--- | :---: | :---: | ---: | ---: | ---: |
| Careful | 100% | 0% | $3,466 | $8,493 | $185,627 (Festival stage) |
| Random choices, starting roster | 100% | 0% | $1,922 | $3,986 | $6,899 |
| Random choices, spends every dollar | 70% | 60% | $150 | $1,079 | $3,368 |

### The bare start and the starter kit (2026-12-14)

A new game opens bare. The looks-only starter kit (basic lighting $200, light-up dance floor $350, LED wall $400, mirror ball $250, neon sign $150: $1,350 in all) changes no numbers, so the rows above leave it out. Two more careful players buy it before any other add-on:

| Player | First rent paid | Ever owed | Cash at night 7 | Night 30 | Night 60 |
| :--- | :---: | :---: | ---: | ---: | ---: |
| Careful, kit first, above the rent reserve | 100% | 0% | $3,340 | $8,503 | $169,175 (Festival stage) |
| Careful, kit as soon as cash allows, no reserve | 100% | 0% | $3,322 | $8,380 | $168,133 (Festival stage) |

A careful player never owes rent from the bare start, even buying the whole kit with no reserve. The kit costs about a night and a half of takings, and slows the climb a little (night 60 about $35,000 lower than without it, from the later start on the money-making add-ons).

Cash is the median, less anything owed. No run took a credibility hit for late rent: players who overspend fall behind, then catch up within the week.

## Costs at each end (careful choices, 1,000 nights a line)

| Club and roster | Bar staff | Guards | Gross | Wages | Rent a night | Profit | Costs | Shutdowns |
| :--- | :---: | :---: | ---: | ---: | ---: | ---: | :---: | :---: |
| Starting club, new game roster | 2 | 2 | $1,058 | $380 | $143 | $535 | 49% | 3% |
| Starting club, sized to the crowd | 3 | 3 | $1,250 | $520 | $143 | $587 | 53% | 0% |
| Starting club, half of sized | 2 | 1 | $1,057 | $300 | $143 | $614 | 42% | 11% |
| Starting club, double of sized | 8 | 6 | $1,303 | $1,060 | $143 | $100 | 92% | 0% |
| Top club, sized to the crowd | 11 | 8 | $12,766 | $2,030 | $1,743 | $8,993 | 30% | 6% |
| Top club, half of sized | 6 | 5 | $9,625 | $1,490 | $1,743 | $6,392 | 34% | 29% |
| Top club, double of sized | 26 | 18 | $13,515 | $3,730 | $1,743 | $8,042 | 40% | 1% |
| Top club, guest DJ, sized | 13 | 9 | $25,218 | $2,230 | $1,743 | $17,003 | 33% | 5% |

The top club adds two crew to the wages. Costs include the DJ fee.

Reading: at the top club, wages and rent take about 30% of the gross. Half the staff loses about $2,600 a night and shuts down 29% of nights. Double the staff loses about $950 a night. At the starting club, running lean earns slightly more but shuts down one night in nine, and doubling the staff wipes out most of the profit.

"Sized" means the roster a careful player picks for the usual crowd peak: enough bar staff for 90% of the peak, and guards for all of it. A new game starts with 2 bar staff and 2 guards.
