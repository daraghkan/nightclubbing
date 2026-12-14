# Menu proposals

A proposal for the screen between nights. Nothing here is on `main`. The three options run in the real game on the `feat/menu-proposals` branch: add `?menu=a`, `?menu=b` or `?menu=c` to the preview address, then start or load a game.

The owner's brief: no scrolling on a phone with the browser bar showing, no big "Tonight at" sign with the opening hours, and Open for the night stays the main action.

## Audit

### Title screen: 4 choices, plus music

| Choice | How often |
| :--- | :--- |
| New game | Rarely |
| Load game | Every visit |
| Account | Rarely |
| Credits | Rarely |
| Music on or off | Rarely |

### Between nights (start screen): 13 buttons, 7 stat tiles

Fourteen buttons with tester mode on. At 360 x 640 the page is 838 px tall, so a player scrolls 198 px to reach the bottom. When money is owed it is 985 px. The first screen shows only Open for the night, Upgrades, Staff and rent, How to play and Check in.

| Button | How often |
| :--- | :--- |
| Open for the night | Every night |
| Upgrades | Sometimes: when there is money to spend |
| Staff and rent | Sometimes: when the crowd changes or rent is due |
| Owner and crew (pick a perk) | Sometimes: at a level-up |
| Hottest clubs | Sometimes |
| Your street: visit friends | Sometimes |
| How to play | Rarely |
| Check in at a real club | Rarely: only when at a real venue |
| Invite a friend: free entry | Rarely |
| Your look | Rarely |
| Club name (the text field in the sign) | Rarely |
| Title | Rarely |
| Music on or off | Rarely |
| Tester tools (only with `?tester=1`) | Testers only |

Stat tiles: cash, credibility, nights run, rent due, best night, owner level and XP. The player needs cash, credibility and rent each night. The rest are for reading now and then.

### After a night (summary screen): 5 buttons

Play another night (every night), Upgrades, Staff and rent, Invite a friend, Back to the street, and Pick a perk when one is owed. Three of these repeat the start screen.

Play another night goes straight to the music pick, so a player running night after night sees this screen, not the start screen. It is 1,231 px tall at 390 x 660, nearly two screens of scrolling ([full page](now-summary-full-page.png)).

### The other screens

| Screen | Buttons | How often |
| :--- | :--- | :--- |
| Load game | Load, Delete (per slot), Back | Every visit |
| Credits | Close | Rarely |
| Character creation and look editor | Choose class, Next or Save look, Done, Back or Cancel | Rarely |
| Pre-night ([music](now-prenight.png)) | Pick music, pick second-room music, pick door policy, Book DJ, Make it the club night, Back | Every night |
| [Upgrades](now-upgrades.png) | Buy (per add-on), Change decor, Done | Sometimes |
| Decor picker | Six styles, Done or Back | Rarely |
| [Staff and rent](now-staff.png) | − and + per role, On shift or Day off per hire, Pay now, Done | Sometimes |
| [Owner and crew](now-owner.png) | Pick a perk, Take, Hire crew, Let go, Change class, Hire, Done | Sometimes |
| [Hottest clubs](now-hottest.png) | Close | Sometimes |
| [Your street](now-street.png) | Visit, Add, Close, then Leave a tip, Back to the street | Sometimes |
| [Invite a friend](now-invite.png) | Share link, Close | Rarely |
| [Check in](now-checkin.png) | I am 18 or over, Not now, Check in now, pick a venue, My stamps, Turn off check-ins, Back to the club, Back, Close (and 4 tester buttons) | Rarely |
| Account | Send sign-in link, Remove email, Sign in, Not now, OK, Close | Rarely |
| Invite reward and visitor tips | Claim, Collect | Sometimes |
| How to play | Next or Let's go, Skip | Rarely |
| Tester tools | +1,000, +10,000, +100,000, Save, Rent due tonight, Clear owed, Reset progress, Tester mode off, Close | Testers only |

In all: 20 screens and about 91 kinds of button. Only the start screen and the summary are crowded; the others are short lists that open from them.

### The every-night loop today

- Start a night: Open, then pick music, then door policy, then book a DJ. That is 4 taps, or 5 with the second room. Play another night on the summary goes the same way.
- Upgrades: 1 tap in, then buy, then Done.
- Staff: 1 tap in, then change, then Done.

## What all three options share

- The sign and opening hours are gone. Renaming the club moves to Menu, then Rename club.
- Cash, credibility and rent due sit together. Nights run and best night leave the first screen. They can go on the owner screen.
- Open for the night is never the bottom row, so Safari's floating bar on an iPhone cannot cover it. The bottom row is always the least used one.
- The row of icons for add-ons bought (next to the old sign) is dropped. The add-ons already show in the club scene.
- The rarely used items go under one Menu: How to play, Music, Rename club, Account, Save and quit to title, and Tester tools.
- The four street items go under one Street entry: Visit friends, Hottest clubs (with your rank), Invite a friend, Check in at a real club.
- The owner items go under one Owner entry: Owner and crew, Pick a perk, Your look. A gold dot shows when a perk is waiting.
- The tap count to start a night is unchanged (4). Upgrades and Staff stay 1 tap.

## Option A: command menu

![Option A](a-360x640.png) ![Option A, street sub-menu](a-street-sub-menu.png)

The club scene on top. Below it, Open for the night, then a JRPG pause menu: a status window on the left (owner, level, XP bar, cash, credibility, rent) and five commands on the right (Upgrades, Staff, Owner, Street, Menu). Owner, Street and Menu step into a sub-menu in the same place, with Back.

- First screen: Open plus 5 commands.
- Taps: start a night 4, Upgrades 1, Staff 1, anything under Owner, Street or Menu 2.
- Trade-off: the scene shrinks to about half the screen and shows the bar and floor, not the owner at the door.

## Option B: tap places in the club

![Option B](b-360x640.png) ![Option B, menu open](b-menu-open.png)

The whole club stays on screen. Gold signs sit on places: Staff at the bar, Upgrades on the dance floor, Owner by your character, Street at the door. Under the scene: Open for the night, then a slim strip with cash, credibility, rent and a Menu button.

- First screen: Open plus 4 places plus Menu.
- Taps: the same as A.
- Trade-off: the most fun and the biggest scene, but players must learn where things are. The signs cover the people. Each sign has to be placed by hand, and must still fit when the room changes with upgrades and decor. Every new feature needs a place in the room.

## Option C: tab bar

![Option C](c-360x640.png) ![Option C, owner tab](c-owner-tab.png)

A slim strip at the top of the scene holds cash, credibility, rent and a Menu button. Under the scene: Open for the night, a line with the owner's level and XP, then a five-tab bar: Club, Build, Staff, Owner, Street.

- First screen: Open plus 4 tabs (Club is the home tab) plus Menu.
- Taps: the same as A.
- Trade-off: easy to read and familiar, but it looks like a phone app rather than a 16-bit game. The tab bar sits at the very bottom, where Safari's floating bar covers the page on an iPhone. In the owner's screenshot that bar covers about the bottom 80 px. A real build would also move each group's screen inside its tab, which is the largest rebuild of the three.

## Worst case

A save that owes money, has a perk waiting and has tester mode on. All three fit at 390 x 660 with no scrolling.

![A worst case](a-390x660-worst.png) ![B worst case](b-390x660-worst.png) ![C worst case](c-390x660-worst.png)

Today, the same save at the same size: ![Today, worst case](now-390x660-worst.png)

## Recommendation

Option A. It is the closest to a 16-bit JRPG pause menu, it keeps Upgrades and Staff one tap away, and the least used command (Menu) sits at the bottom where the browser bar is. It is also the cheapest to build: the start screen changes and one sub-menu state is added, and the other screens stay as they are. The place signs from B can be added on top later, as shortcuts.

Follow-up for any option: the summary screen needs the same treatment, since a player running night after night lands there, not on the start screen. Keep Play another night, Upgrades and Staff on it, so those stay one tap after each night. Move Invite a friend under Street, and fit the night's results on one screen.
