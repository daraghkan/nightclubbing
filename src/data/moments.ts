// Game data: tune numbers and text here. Effects are added to the night's stats.
// cash: dollars. credibility: 0–100, carries between nights. crowd: people inside (0–hardCap).
// risk: 0–100, the night ends early if it reaches 100.

import type { StatId } from './classes';
import type { IconKey } from '../ui/icons';
import type { SmallIconKey } from '../ui/smallIcons';

export type Stat = 'cash' | 'credibility' | 'crowd' | 'risk';

export type Effect = Partial<Record<Stat, number>>;

export type StaffRole = 'bar' | 'security';

export interface Outcome {
  text: string;
  effect: Effect;
  // Bar staff or guards gained or lost for the rest of the night.
  staff?: Partial<Record<StaffRole, number>>;
}

export interface Gamble {
  chance: number;
  // The owner's stat that shifts this chance (src/rpg.ts, odds in src/data/classes.ts). None: pure luck.
  stat?: StatId;
  win: Outcome;
  lose: Outcome;
}

// A choice only the owner and crew can take with this stat or higher. Shown as "Needs Charm 7".
export interface StatCheck {
  stat: StatId;
  min: number;
}

// A choice only open with this many staff of a role on tonight's roster (src/staff.ts).
export interface StaffNeed {
  role: StaffRole;
  min: number;
}

export type Choice = ({ label: string; outcome: Outcome } | { label: string; gamble: Gamble }) & { check?: StatCheck; needs?: StaffNeed; icon?: SmallIconKey };

export interface Requirement {
  minCrowd?: number;
  maxCrowd?: number;
  minCredibility?: number;
}

export type Phase = 'early' | 'mid' | 'late';

export interface Moment {
  id: string;
  icon: IconKey;
  title: string;
  text: string;
  phases: Phase[];
  requires?: Requirement;
  // Only appears once an add-on in src/data/upgrades.ts unlocks it.
  locked?: boolean;
  choices: Choice[];
}

export const TUNING = {
  momentsPerNight: 10,
  // Hours on a 24-hour clock past midnight: 27 is 3 am.
  openingHour: 22,
  closingHour: 27,
  capacity: 180,
  hardCap: 230,
  barSpendPerHead: 0.8,
  startingCash: 500,
  startingCredibility: 10,
  startCrowdBase: 20,
  startCrowdPerCredibility: 0.5,
  startRisk: 15,
  riskCreepPerMoment: 4,
  crowdDriftPerMoment: 12,
  crowdDriftPerCredibility: 0.1,
  riskShutdown: 100,
  shutdownCredibilityPenalty: 10,
} as const;

export const MOMENTS: Moment[] = [
  {
    id: 'vip-door',
    icon: 'vip',
    title: 'VIP at the door',
    text: 'A soap star rolls up with six friends and no booking. The line is watching.',
    phases: ['early', 'mid'],
    choices: [
      {
        label: 'Rope up, straight in',
        icon: 'rope',
        outcome: { text: 'Phones out everywhere. The line loves it.', effect: { credibility: 6, crowd: 7, cash: -60 } },
      },
      {
        label: 'Cover charge like everyone',
        icon: 'ticket',
        gamble: {
          chance: 0.5,
          stat: 'charm',
          win: { text: 'They pay up and post about your "strict door".', effect: { credibility: 8, cash: 140, crowd: 7 } },
          lose: { text: 'They storm off to the place down the street.', effect: { credibility: -4 } },
        },
      },
      {
        label: 'Sorry, full tonight',
        icon: 'hand',
        outcome: { text: 'Exclusive. Or rude. People are split.', effect: { credibility: 2, crowd: -5 } },
      },
      {
        label: 'Sell them a VIP table',
        check: { stat: 'charm', min: 7 },
        outcome: { text: 'They love being recognised. Bottles, photos, a big tab.', effect: { credibility: 6, crowd: 7, cash: 180 } },
      },
    ],
  },
  {
    id: 'rowdy-regulars',
    icon: 'pint',
    title: 'Rowdy regulars',
    text: 'The Thursday crew is three jugs deep and singing louder than the PA.',
    phases: ['early', 'mid', 'late'],
    choices: [
      {
        label: 'Shout them a round',
        outcome: { text: 'Loyalty bought. The singing gets louder.', effect: { cash: -50, credibility: 3, risk: 6 } },
      },
      {
        label: 'Have a quiet word',
        gamble: {
          chance: 0.7,
          stat: 'charm',
          win: { text: 'They settle down and tip the bar staff.', effect: { cash: 40, risk: -4 } },
          lose: { text: 'Offended, they leave and take their mates.', effect: { crowd: -15, credibility: -3 } },
        },
      },
      {
        label: 'Let it ride',
        outcome: { text: 'The vibe is chaotic. Security is sweating.', effect: { risk: 10, crowd: 5 } },
      },
    ],
  },
  {
    id: 'dj-late',
    icon: 'booth',
    title: 'The DJ is late',
    text: 'Your headliner texts: "stuck in traffic, 40 mins". The floor is filling.',
    phases: ['early'],
    choices: [
      {
        label: 'Bartender takes the decks',
        gamble: {
          chance: 0.4,
          stat: 'ear',
          win: { text: 'Turns out Mel was a DJ in another life. Legendary.', effect: { credibility: 10, crowd: 15 } },
          lose: { text: 'Three ABBA songs in a row. People drift out.', effect: { credibility: -6, crowd: -12 } },
        },
      },
      {
        label: 'Run a playlist',
        outcome: { text: 'Safe, a bit flat. Nobody complains, nobody dances.', effect: { crowd: -4, credibility: -2 } },
      },
      {
        label: 'Free entry until they arrive',
        outcome: { text: 'Cheap crowd, but a crowd.', effect: { crowd: 20, cash: -80 } },
      },
      {
        label: 'Take the decks yourself',
        check: { stat: 'ear', min: 7 },
        outcome: { text: 'You read the room perfectly. Nobody wants the headliner now.', effect: { credibility: 8, crowd: 12 } },
      },
    ],
  },
  {
    id: 'no-ice',
    icon: 'ice',
    title: 'Out of ice',
    text: 'The bar just ran out of ice. Warm vodka sodas are coming.',
    phases: ['mid', 'late'],
    choices: [
      {
        label: 'Send a runner to the servo',
        outcome: { text: 'Twenty minutes and $60 later, crisis over.', effect: { cash: -60 } },
      },
      {
        label: 'Push beer and shots',
        outcome: { text: 'Shots fix everything. Mostly.', effect: { cash: 80, risk: 8 } },
      },
      {
        label: '"Room temp is the new trend"',
        gamble: {
          chance: 0.3,
          stat: 'style',
          win: { text: 'Somehow it works. A food blogger calls it bold.', effect: { credibility: 6 } },
          lose: { text: 'Nobody buys it. Tab totals drop.', effect: { cash: -40, credibility: -4 } },
        },
      },
    ],
  },
  {
    id: 'fight',
    icon: 'fight',
    title: 'A fight starts',
    text: 'Shoving near the bar. Someone has their shirt off for no reason.',
    phases: ['mid', 'late'],
    requires: { minCrowd: 40 },
    choices: [
      {
        label: 'Security throws them out',
        needs: { role: 'security', min: 1 },
        outcome: { text: 'Swift and clean. The floor cheers.', effect: { risk: -10, crowd: -4 } },
      },
      {
        label: 'Talk them down yourself',
        gamble: {
          chance: 0.55,
          stat: 'nerve',
          win: { text: 'Hugs all round. You buy them a water each.', effect: { risk: -12, credibility: 4 } },
          lose: { text: 'You catch an elbow. Now it is a brawl.', effect: { risk: 18, crowd: -10, credibility: -5 } },
        },
      },
      {
        label: 'Turn the music up',
        outcome: { text: 'Out of sight, out of mind. For now.', effect: { risk: 14 } },
      },
      {
        label: 'Stare them down',
        check: { stat: 'nerve', min: 7 },
        outcome: { text: 'One look and they both remember they have work tomorrow.', effect: { risk: -14, credibility: 3 } },
      },
    ],
  },
  {
    id: 'influencer',
    icon: 'phone',
    title: 'Influencer wants free entry',
    text: '"I have 80k followers. I\'ll post a story if we get in free, plus drinks."',
    phases: ['early', 'mid'],
    choices: [
      {
        label: 'Deal',
        gamble: {
          chance: 0.6,
          stat: 'style',
          win: { text: 'The story lands. Your line doubles.', effect: { credibility: 9, crowd: 18, cash: -70 } },
          lose: { text: 'The followers are bots. You are out $70.', effect: { cash: -70 } },
        },
      },
      {
        label: 'Free entry, no drinks',
        outcome: { text: 'A grumpy post, but a post.', effect: { credibility: 3, crowd: 6 } },
      },
      {
        label: 'Pay like everyone else',
        outcome: { text: 'The regulars respect it.', effect: { credibility: 2, cash: 20 } },
      },
    ],
  },
  {
    id: 'capacity',
    icon: 'crowd',
    title: 'At capacity',
    text: 'The clicker says you are full. The line goes round the block.',
    phases: ['mid', 'late'],
    requires: { minCrowd: 120 },
    choices: [
      {
        label: 'One in, one out',
        outcome: { text: 'By the book. The line becomes the show.', effect: { credibility: 5, risk: -5 } },
      },
      {
        label: 'Squeeze in another 30',
        outcome: { text: 'Sweaty, packed and very illegal.', effect: { crowd: 30, cash: 150, risk: 20 } },
      },
      {
        label: 'Charge double cover',
        outcome: { text: 'The keen ones pay. The rest go home.', effect: { cash: 120, credibility: -3 } },
      },
    ],
  },
  {
    id: 'noise',
    icon: 'sound',
    title: 'Noise complaint',
    text: 'A neighbour in a dressing gown is at the door with a phone ready to call council.',
    phases: ['mid', 'late'],
    choices: [
      {
        label: 'Turn it down',
        outcome: { text: 'Peace restored. The floor deflates a bit.', effect: { risk: -8, crowd: -8 } },
      },
      {
        label: 'Offer free drinks for life',
        gamble: {
          chance: 0.5,
          stat: 'charm',
          win: { text: 'They take the deal and join the dance floor.', effect: { risk: -10, cash: -30, credibility: 3 } },
          lose: { text: 'Teetotal. Council is called.', effect: { risk: 15 } },
        },
      },
      {
        label: 'Ignore them',
        outcome: { text: 'The bass keeps thumping. So does the risk.', effect: { risk: 16, credibility: 2 } },
      },
      {
        label: 'Talk the neighbour round',
        check: { stat: 'charm', min: 7 },
        outcome: { text: 'Ten minutes on the step. They leave with a free pass and a smile.', effect: { risk: -10, credibility: 2 } },
      },
    ],
  },
  {
    id: 'hens',
    icon: 'heart',
    title: 'Hens party',
    text: 'Twelve women in matching sashes want the dance floor and a shout-out.',
    phases: ['early', 'mid'],
    choices: [
      {
        label: 'Shout-out and a free bottle',
        outcome: { text: 'Screaming, dancing, buying. Great table.', effect: { cash: 90, crowd: 12, risk: 4 } },
      },
      {
        label: 'Let them in, no fuss',
        outcome: { text: 'A solid booking.', effect: { cash: 50, crowd: 12 } },
      },
      {
        label: 'Not tonight',
        outcome: { text: 'They head next door. Their loss. Or yours.', effect: { credibility: 1 } },
      },
    ],
  },
  {
    id: 'blogger',
    icon: 'notepad',
    title: 'Music critic spotted',
    text: 'A writer from the street press is propping up the bar, taking notes.',
    phases: ['mid', 'late'],
    choices: [
      {
        label: 'Comp their tab',
        outcome: { text: 'They smile and write a little faster.', effect: { cash: -40, credibility: 5 } },
      },
      {
        label: 'Ask the DJ to go deep',
        gamble: {
          chance: 0.5,
          stat: 'ear',
          win: { text: '"The best room in town right now."', effect: { credibility: 14, crowd: -6 } },
          lose: { text: 'The floor empties for the deep cuts.', effect: { crowd: -15, credibility: 2 } },
        },
      },
      {
        label: 'Leave them be',
        outcome: { text: 'Whatever they write, they write.', effect: {} },
      },
      {
        label: 'Give them the tour',
        check: { stat: 'style', min: 7 },
        outcome: { text: 'The lighting, the booth, the back bar. They love the details.', effect: { credibility: 10, cash: -20 } },
      },
    ],
  },
  {
    id: 'fire-door',
    icon: 'fire',
    title: 'Fire door propped open',
    text: 'Someone has wedged the fire exit open with a keg to smoke.',
    phases: ['mid', 'late'],
    choices: [
      {
        label: 'Shut it, hire a door person',
        outcome: { text: 'Safe, and $50 poorer.', effect: { risk: -12, cash: -50 } },
      },
      {
        label: 'Close it and move on',
        outcome: { text: 'Fine until it happens again.', effect: { risk: -4 } },
      },
      {
        label: 'Leave it, it is a free smoking area',
        outcome: { text: 'People love it. Inspectors would not.', effect: { risk: 12, crowd: 6 } },
      },
    ],
  },
  {
    id: 'rival-promo',
    icon: 'megaphone',
    title: 'Rival promo night',
    text: 'The club two doors down is doing $5 drinks. Your crowd is checking phones.',
    phases: ['early', 'mid'],
    choices: [
      {
        label: 'Match it: $5 drinks for an hour',
        outcome: { text: 'Everyone stays. Margins cry.', effect: { cash: -60, crowd: 15 } },
      },
      {
        label: 'Throw a dance-off with a prize',
        gamble: {
          chance: 0.6,
          stat: 'style',
          win: { text: 'Absolute scenes. Nobody leaves.', effect: { credibility: 7, crowd: 10, cash: -30 } },
          lose: { text: 'Nobody enters. Awkward.', effect: { credibility: -4, crowd: -8 } },
        },
      },
      {
        label: 'Do nothing',
        outcome: { text: 'A chunk of the room wanders off.', effect: { crowd: -18 } },
      },
      {
        label: 'Turn it into a theme night',
        check: { stat: 'style', min: 7 },
        outcome: { text: 'Costumes appear from nowhere. Their $5 drinks look sad next to this.', effect: { credibility: 6, crowd: 12 } },
      },
    ],
  },
  {
    id: 'birthday',
    icon: 'cake',
    title: 'Birthday booth',
    text: 'A group wants the booth for a 30th. They are waving a credit card.',
    phases: ['early', 'mid', 'late'],
    choices: [
      {
        label: 'Bottle service package',
        outcome: { text: 'Sparklers, a cake, a big tab.', effect: { cash: 160, risk: 3 } },
      },
      {
        label: 'Free booth, they buy drinks',
        outcome: { text: 'Friendly and steady.', effect: { cash: 70, credibility: 2 } },
      },
    ],
  },
  {
    id: 'power-flicker',
    icon: 'bulb',
    title: 'Power flickers',
    text: 'The lights dip. The sound cuts for two seconds. Everyone groans.',
    phases: ['mid', 'late'],
    choices: [
      {
        label: 'Call the electrician now',
        outcome: { text: 'Callout fee is brutal, but it is fixed.', effect: { cash: -120, risk: -6 } },
      },
      {
        label: 'Kill the light show, keep the sound',
        outcome: { text: 'Darker room, same beat.', effect: { credibility: -2, risk: -2 } },
      },
      {
        label: 'Hope it holds',
        gamble: {
          chance: 0.6,
          win: { text: 'It holds. Nobody remembers it.', effect: {} },
          lose: { text: 'Total blackout for five minutes.', effect: { crowd: -20, credibility: -5, risk: 8 } },
        },
      },
    ],
  },
  {
    id: 'underage',
    icon: 'card',
    title: 'Dodgy ID',
    text: 'Your door person flags a group with very new-looking licences.',
    phases: ['early', 'mid'],
    choices: [
      {
        label: 'Turn them away',
        outcome: { text: 'Correct. Slightly smaller crowd.', effect: { crowd: -3, risk: -5 } },
      },
      {
        label: 'Let them in',
        outcome: { text: 'They spend big. Your licence is on the line.', effect: { crowd: 6, cash: 60, risk: 18 } },
      },
    ],
  },
  {
    id: 'surprise-guest',
    icon: 'mic',
    title: 'Surprise guest',
    text: 'A touring producer is in the crowd and offers to play a short set.',
    phases: ['mid', 'late'],
    requires: { minCredibility: 15 },
    choices: [
      {
        label: 'Give them the decks',
        gamble: {
          chance: 0.75,
          stat: 'ear',
          win: { text: 'The room explodes. Clips everywhere.', effect: { credibility: 16, crowd: 20 } },
          lose: { text: 'They play a 20-minute ambient piece.', effect: { credibility: -3, crowd: -12 } },
        },
      },
      {
        label: 'Next time, mate',
        outcome: { text: 'Your DJ appreciates the loyalty.', effect: { credibility: 1 } },
      },
    ],
  },
  {
    id: 'spill',
    icon: 'spill',
    title: 'Spill on the dance floor',
    text: 'A whole tray of cocktails just hit the floor. It is a slip zone.',
    phases: ['mid', 'late'],
    requires: { minCrowd: 30 },
    choices: [
      {
        label: 'Stop the music and mop',
        outcome: { text: 'Thirty seconds of silence. Nobody falls.', effect: { risk: -6, crowd: -4 } },
      },
      {
        label: 'Mop around the dancers',
        gamble: {
          chance: 0.7,
          stat: 'hustle',
          win: { text: 'Smooth work from the glassie.', effect: { risk: -3 } },
          lose: { text: 'Someone goes down hard. Ambulance called.', effect: { risk: 15, credibility: -4 } },
        },
      },
    ],
  },
  {
    id: 'cops-walkthrough',
    icon: 'risk',
    title: 'Police walk-through',
    text: 'Two officers step in for a look around. Your heart rate spikes.',
    phases: ['late'],
    choices: [
      {
        label: 'Show them the incident log',
        outcome: { text: 'Paperwork in order. They nod and leave.', effect: { risk: -15 } },
      },
      {
        label: 'Offer them a soft drink',
        gamble: {
          chance: 0.5,
          stat: 'nerve',
          win: { text: 'Friendly chat about footy. All good.', effect: { risk: -10 } },
          lose: { text: 'They take it the wrong way and look harder.', effect: { risk: 12 } },
        },
      },
    ],
  },
  {
    id: 'last-drinks',
    icon: 'bell',
    title: 'Last drinks call',
    text: 'It is getting late. The bar manager asks if you want to call last drinks early.',
    phases: ['late'],
    choices: [
      {
        label: 'Call it early',
        outcome: { text: 'A calm wind-down. Less cash, less trouble.', effect: { risk: -12, cash: -40, crowd: -20 } },
      },
      {
        label: 'Keep pouring',
        outcome: { text: 'Big final hour at the bar.', effect: { cash: 140, risk: 10 } },
      },
      {
        label: 'Push the top shelf',
        check: { stat: 'hustle', min: 7 },
        outcome: { text: 'Last call for the good stuff. The till rings all the way to close.', effect: { cash: 200, risk: 4 } },
      },
    ],
  },
  {
    id: 'afterparty',
    icon: 'sunrise',
    title: 'Afterparty request',
    text: 'The best dancers of the night ask if you will keep the doors open.',
    phases: ['late'],
    requires: { minCrowd: 60 },
    choices: [
      {
        label: 'Lock-in for the loyal',
        gamble: {
          chance: 0.5,
          stat: 'nerve',
          win: { text: 'The stuff of legend. Word spreads all week.', effect: { credibility: 12, cash: 80 } },
          lose: { text: 'Council inspector walking their dog notices.', effect: { risk: 25 } },
        },
      },
      {
        label: 'Lights on, see you next week',
        outcome: { text: 'Hugs at the door. They will be back.', effect: { credibility: 3 } },
      },
    ],
  },
  {
    id: 'mystery-cash',
    icon: 'briefcase',
    title: 'Generous stranger',
    text: 'A man in a very shiny suit offers $500 to rent the back room "for a meeting".',
    phases: ['mid', 'late'],
    choices: [
      {
        label: 'Take the money',
        gamble: {
          chance: 0.6,
          win: { text: 'Quiet meeting, cash in hand.', effect: { cash: 500, risk: 8 } },
          lose: { text: 'The meeting was not quiet.', effect: { cash: 500, risk: 35, credibility: -6 } },
        },
      },
      {
        label: 'No thanks',
        outcome: { text: 'He shrugs and vanishes into the night.', effect: {} },
      },
    ],
  },

  // ---------- Moments that add-ons unlock or block (see src/data/upgrades.ts) ----------
  {
    id: 'lost-phone',
    icon: 'phone',
    title: 'Lost phone',
    text: 'A guest is in tears at the bar. Their phone was in their jacket, and the jacket is gone.',
    phases: ['mid', 'late'],
    choices: [
      {
        label: 'Lights up, search the room',
        outcome: { text: 'Found under a stool. The floor loses its buzz for a bit.', effect: { crowd: -8, credibility: 2 } },
      },
      {
        label: 'Comp them a cab home',
        outcome: { text: 'Kind, but it costs you, and the review mentions it.', effect: { cash: -60, credibility: -1 } },
      },
      {
        label: 'Check the cameras',
        gamble: {
          chance: 0.5,
          stat: 'hustle',
          win: { text: 'Caught on camera. Jacket returned, phone and all.', effect: { credibility: 4 } },
          lose: { text: 'Nothing on tape. They post about it.', effect: { credibility: -4, risk: 3 } },
        },
      },
    ],
  },
  {
    id: 'rooftop-rain',
    icon: 'rain',
    title: 'Rain on the rooftop',
    text: 'A summer storm rolls in. The rooftop is full and the first drops are falling.',
    phases: ['early', 'mid', 'late'],
    locked: true,
    choices: [
      {
        label: 'Close the rooftop',
        outcome: { text: 'Everyone squeezes inside. It is tight, but dry.', effect: { crowd: -15, risk: 6 } },
      },
      {
        label: 'Put up the tarps',
        outcome: { text: 'The tarps hold. The party keeps going under them.', effect: { cash: -150, credibility: 2 } },
      },
      {
        label: 'Keep it open, call it a rain party',
        gamble: {
          chance: 0.45,
          stat: 'style',
          win: { text: 'Dancing in the rain. The photos go everywhere.', effect: { credibility: 8, crowd: 10 } },
          lose: { text: 'Soaked guests leave, and someone slips on the stairs.', effect: { crowd: -25, risk: 10, credibility: -3 } },
        },
      },
    ],
  },
  {
    id: 'courtyard-noise',
    icon: 'sound',
    title: 'Courtyard too loud',
    text: 'The smoking courtyard is louder than the dance floor, and the flats next door have their windows open.',
    phases: ['mid', 'late'],
    locked: true,
    choices: [
      {
        label: 'Cap the courtyard at twenty',
        outcome: { text: 'Quieter out back. Some people head home.', effect: { crowd: -10, risk: -4 } },
      },
      {
        label: 'Send a staffer out to hush them',
        gamble: {
          chance: 0.65,
          stat: 'nerve',
          win: { text: 'Polite and firm. The courtyard calms down.', effect: { risk: -2 } },
          lose: { text: 'A neighbour calls council anyway.', effect: { risk: 12, credibility: -2 } },
        },
      },
    ],
  },
  {
    id: 'fire-alarm',
    icon: 'fire',
    title: 'Fog sets off the alarm',
    text: 'Too much fog in the booth. The fire panel is beeping and the sirens are next.',
    phases: ['mid', 'late'],
    locked: true,
    choices: [
      {
        label: 'Evacuate and wait for the brigade',
        outcome: { text: 'Everyone out on the street for twenty minutes. Safe, but the night cools.', effect: { crowd: -30, cash: -100, risk: -8 } },
      },
      {
        label: 'Kill the fog and reset the panel',
        gamble: {
          chance: 0.6,
          stat: 'nerve',
          win: { text: 'Reset in time. Hardly anyone noticed.', effect: { risk: 2 } },
          lose: { text: 'The brigade turns up anyway, and they are not happy.', effect: { risk: 22, credibility: -4, crowd: -15 } },
        },
      },
    ],
  },
  {
    id: 'cocktail-special',
    icon: 'cocktail',
    title: 'Cocktail special',
    text: 'The bar wants to run a two-for-one on the new cocktail for the next half hour.',
    phases: ['early', 'mid'],
    locked: true,
    choices: [
      {
        label: 'Run it',
        outcome: { text: 'The bar is three deep. Margins are thin, volume is huge.', effect: { cash: 120, crowd: 8, risk: 4 } },
      },
      {
        label: 'Full price, but sparklers on top',
        gamble: {
          chance: 0.6,
          stat: 'hustle',
          win: { text: 'Everyone wants the one with sparklers.', effect: { cash: 220, credibility: 3 } },
          lose: { text: 'A sparkler lands in a napkin. Small fire, big fuss.', effect: { risk: 9, cash: -40 } },
        },
      },
      {
        label: 'Not tonight',
        outcome: { text: 'Steady as she goes.', effect: {} },
      },
    ],
  },
  {
    id: 'signature-serve',
    icon: 'shaker',
    title: 'Signature serve',
    text: 'Your mixologist wants to set a drink on fire at the bar, for the crowd.',
    phases: ['mid', 'late'],
    locked: true,
    choices: [
      {
        label: 'Let them put on a show',
        gamble: {
          chance: 0.75,
          stat: 'hustle',
          win: { text: 'Gasps, cheers and a queue for the flaming drink.', effect: { cash: 260, credibility: 5 } },
          lose: { text: 'Eyebrows singed. Security takes the lighter away.', effect: { risk: 10, credibility: -2 } },
        },
      },
      {
        label: 'No flames, just the good stuff',
        outcome: { text: 'Quietly excellent. Regulars notice.', effect: { cash: 90, credibility: 2 } },
      },
    ],
  },
  {
    id: 'photo-viral',
    icon: 'camera',
    title: 'A photo takes off',
    text: 'Last weekend\'s photo of your dance floor is being shared everywhere. People are asking if you are open.',
    phases: ['early', 'mid'],
    locked: true,
    choices: [
      {
        label: 'Post a "come down now" story',
        outcome: { text: 'The line grows fast.', effect: { crowd: 20, credibility: 3, risk: 4 } },
      },
      {
        label: 'Stay mysterious',
        outcome: { text: 'Scarcity works. The right people turn up.', effect: { credibility: 5, crowd: 6 } },
      },
    ],
  },

  // ---------- Staff moments: they come up once two or more bar staff are on the roster (src/staff.ts) ----------
  {
    id: 'sick-call',
    icon: 'phone',
    title: 'A bartender calls in sick',
    text: 'Ten minutes before doors, one of tonight\'s bar staff texts: "So sorry, can\'t make it."',
    phases: ['early'],
    locked: true,
    choices: [
      {
        label: 'Run the bar one short',
        outcome: { text: 'The rest cover the gap. The queue at the bar gets longer.', effect: {}, staff: { bar: -1 } },
      },
      {
        label: 'Call in a casual',
        outcome: { text: 'A casual is there by eleven, on double time.', effect: { cash: -110 } },
      },
      {
        label: 'Work the bar yourself',
        gamble: {
          chance: 0.6,
          stat: 'hustle',
          win: { text: 'You pour faster than anyone. The regulars love seeing the owner on the taps.', effect: { credibility: 3 } },
          lose: { text: 'You are slow and keep getting pulled away. The bar runs one short anyway.', effect: { credibility: -1 }, staff: { bar: -1 } },
        },
      },
    ],
  },
  {
    id: 'pay-rise',
    icon: 'bar',
    title: 'The bar wants a raise',
    text: 'Mid-shift, your longest-serving bartender says the team is underpaid and might walk.',
    phases: ['mid'],
    locked: true,
    choices: [
      {
        label: 'Pay a bonus tonight',
        outcome: { text: 'Cash in hand at close. The team picks up the pace.', effect: { cash: -120, credibility: 2, risk: -3 } },
      },
      {
        label: 'Hear them out after close',
        gamble: {
          chance: 0.55,
          stat: 'charm',
          win: { text: 'They feel heard and stay. Nobody walks.', effect: { credibility: 1 } },
          lose: { text: 'Not good enough. One of them takes off their apron and leaves.', effect: { credibility: -2 }, staff: { bar: -1 } },
        },
      },
      {
        label: 'Tell them there is the door',
        outcome: { text: 'Two walk out on the spot, and the rest go quiet.', effect: { credibility: -4 }, staff: { bar: -2 } },
      },
    ],
  },
];
