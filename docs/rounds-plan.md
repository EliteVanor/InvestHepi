# Rounds plan: Dec 22 to Dec 25 2026

Eighteen rounds, one every 5 hours, ending Dec 25 at 11:00 in Vancouver (19:00 UTC). Khoi asked for this on Dec 21 (22:57 UTC), with new deep research, a detailed plan, a plan review every few rounds, and research on many kinds of readers, similar products and useful APIs. The research is in [`research/readers-products-apis.md`](research/readers-products-apis.md). It replaces the plan that ended on Dec 23.

**How to use this file.** Each round reads "Rules for every round" and its own section, builds it top to bottom, runs its walk, merges, and logs the result in [`rounds-log.md`](rounds-log.md).

## The goal

A person with little time and no finance background understands what moved the markets today, what it means, and how sure anyone can be. It is free, in their language, and never pushes a trade.

## What changed from the old plan, and why

1. **Order.** Production's database refuses writes, and no source says which day it resets. Rounds that need stored AI cards would be invisible until then. So everything that works without AI and without the database comes first.
2. **Readers.** The old plan had one kind of reader in mind. This one names ten and tests each round as one of them.
3. **Reviews.** Rounds 37, 41, 45 and 49 start with a review of this plan. Rounds 41 and 51 are stress tests.

```
 WORKS WITHOUT AI OR DATABASE
 V_34 terms ─► V_35 Vietnam ─► V_36 start here ─► V_37 read your way [R]
                                                        │
 V_40 long view ◄─ V_39 stock pages ◄─ V_38 home market ◄┘
      │
      └─► V_41 stress test [R] ─► V_42 trading day ─► V_43 all access
                                                        │
          V_46 lighter ◄─ V_45 share [R] ◄─ V_44 find ◄─┘
               │
 NEEDS STORED CARDS (each has a part that works without)
               └─► V_47 threads ─► V_48 evidence ─► V_49 week [R]
                                                        │
                       V_51 final test ◄─ V_50 open slot ◄┘
 [R] = starts with a plan review
```

An arrow means the later round uses, or follows on from, the earlier one. Review 2 (Dec 23) moved find and share before threads, because the database still refuses. Review 3 (Dec 24) moved lighter before threads, for the same reason and to make room. Review 4 (Dec 25) kept the order and filled the open slot.

## Schedule

| Start (UTC) | Vancouver | Branch | Round | Readers first |
|---|---|---|---|---|
| Dec 22 03:00 | Mon 19:00 | `V_34-learn-terms` | Learn the terms | R1 R3 R6 R9 |
| Dec 22 08:00 | Tue 00:00 | `V_35-vietnam-depth` | Vietnam: flows, gold, the dong | R1 R2 R5 |
| Dec 22 13:00 | Tue 05:00 | `V_36-start-here` | A first week, and spotting a scam | R1 R3 R6 |
| Dec 22 18:00 | Tue 10:00 | `V_37-read-your-way` | **Review 1.** Calm, quick or full; listening | R2 R4 R7 |
| Dec 22 23:00 | Tue 15:00 | `V_38-home-market` | Each reader's own market first | R3 R5 R9 |
| Dec 23 04:00 | Tue 20:00 | `V_39-stock-pages` | One page per company | R1 R3 R5 |
| Dec 23 09:00 | Wed 01:00 | `V_40-long-view` | The year and the decade, not the minute | R2 R4 R6 |
| Dec 23 14:00 | Wed 06:00 | `V_41-stress-test` | **Review 2.** Stress test one and repairs | all |
| Dec 23 19:00 | Wed 11:00 | `V_42-trading-day` | What is next, in your time zone | R5 R9 |
| Dec 24 00:00 | Wed 16:00 | `V_43-all-access` | Charts in words, tables and sound | R8 R2 |
| Dec 24 05:00 | Wed 21:00 | `V_44-find-anything` | Search everything, and past days | R5 R9 |
| Dec 24 10:00 | Thu 02:00 | `V_45-share-and-teach` | **Review 3.** Explain it to family or a class | R1 R2 R9 |
| Dec 24 15:00 | Thu 07:00 | `V_46-lighter-faster` | Old phones and slow networks | R1 R8 |
| Dec 24 20:00 | Thu 12:00 | `V_47-story-threads` | Follow a story over days | R4 R5 |
| Dec 25 01:00 | Thu 17:00 | `V_48-evidence` | Who said it, what was corrected | R10 |
| Dec 25 06:00 | Thu 22:00 | `V_49-week-in-review` | **Review 4.** The week in five minutes | R4 R7 |
| Dec 25 11:00 | Fri 03:00 | `V_50-open-slot` | Briefings while the database is away | R1 R3 R6 |
| Dec 25 16:00 | Fri 08:00 | `V_51-final-test` | Last stress test and final report. Merged by 18:30, report by 18:45 | all |

If a number is taken, use the next free one. A fix right after a merge keeps the round's number.

## The ten readers

Each round's walk is done as one or more of them, in a real browser, from the front page, signed out unless stated. The people are invented. The needs come from the research.

| | Who | Device and settings | They succeed when |
|---|---|---|---|
| R1 | Linh, 22, Hanoi, first account last month | 360 px, `vi` | She can say in her own words why the VN-Index fell |
| R2 | Mr. Hùng, 61, Cần Thơ, savings and gold | 390 px, `vi`, largest text | He finds gold and the dong without help and nothing is cut off |
| R3 | Yuki, 34, Osaka, started NISA this year | 375 px, `ja` | She sees Japan first and every word is explained |
| R4 | Jonas, 41, Köln, monthly ETF plan | 1440 px, `de`, reads weekly | He is done in five minutes and feels no push to trade |
| R5 | Min-jun, 29, Seoul, trades US funds | 390 px, `ko`, dark | He knows what comes next and at what hour in Seoul |
| R6 | Camille, 31, Lyon, has never invested | 390 px, `fr` | She finds a first step and meets no unexplained word |
| R7 | Ana, 38, Madrid, avoids the news | 360 px, `es` | She gets a calm summary that ends |
| R8 | Thu, 47, Đà Nẵng, blind, uses a screen reader | keyboard and accessibility tree, `vi` | She gets everything a chart shows |
| R9 | David, 45, San Jose, family in Vietnam, reads simple Vietnamese | 390 px, `en`, Los Angeles time | He follows Vietnam in English, in his own time zone |
| R10 | Wei, 52, Singapore, trusts no AI | 1440 px, `zh` | He can check who said it in one tap |

## Rules for every round

**Start (15 minutes)**
1. Read this file, the newest entry in the log and the last section of `dev-notes/HANDOFF.md`. Check open pull requests and new branches.
2. `main` is green. Finish leftovers first.
3. One read-only look at production: `/api/status`, the three `/api/digest?section=` and the front page. Write down whether the database is back. If it is, note it in the log and check the features that waited for it.

**Build**
4. Core first, in the order given. Then stretch. Then the reserve list. Size stays as set: about two V_31s, see "How big a round is".
5. Every feature works in four states: normal, database refusing (`UPSTASH_REDIS_REST_URL=http://127.0.0.1:9`), AI refusing, and no network where the page can open offline. A missing number is left out with one line that says so. Never estimate one.
6. All 8 languages in the same round. Plain words: short sentences, one idea each, no unexplained term.
7. Free tiers only. A simulated weekday stays under 5,000 Redis commands (4,516 at V_48) and first load under 160 kB (158.8 at V_48). Tests check both. New pages are their own routes or load on demand.
8. New outside data: test the endpoint first, one shared cached read per source, a time limit, and the source and date shown next to the number.

**Settled by Khoi, not up for change.** The wording of the calls stays. Email only, no web push. No streaks, no bias ratings, no comments, no paid tier.

**Done**
9. `npm test`, `npx tsc --noEmit` and both builds pass. Every new behavior has a test in `scripts/v19/`. Every bug found gets one too.
10. The browser pass has nothing wider than the screen at 320 to 1440 px, tablets (720 to 1023 px) included, in 8 languages, light and dark, normal and largest text.
11. The round's walk passes for its readers. Keep each walk as a script in `scripts/walks/` (made in V_34, run by hand, not part of `npm test`), so later rounds can run all of them.
12. The repository's own `ci` is green on the final commit. Then merge. About 5 minutes later, one read-only check on production.
13. Update `rounds-log.md` (shipped, checked, not checked, size, moved), `HANDOFF.md`, `CLAUDE.md`, and README, About and Privacy when readers or data are affected.
14. V_36 used 40 minutes of its 5 hours: finish the stretch list and go on to the reserve list while there is time. Stop building 60 minutes before the next round. Merge what is finished. Move the rest to the top of the next round's list.

**Plan review (rounds 37, 41, 45, 49, the first 30 minutes).** Answer in the log: Is the database back? Which walks fail today? What did the last rounds learn, and what did they cost in time? Does each coming round still serve the goal better than the reserve list? Look up one open question from the research. Then change this file and say what changed and why. "No change" is a valid answer with its reason.

## How big a round is

**Target: use most of the usage limit, about 85 to 90%.** Khoi confirmed on Dec 21 that his 45% reading was the 5-hour limit. The working estimate stays: each of the three sessions spends about 30% a round, which is two V_31s. V_31 was 76 files, about 1,700 lines and 5 reader features. V_33 was 78 files and about 2,700 lines.

On Dec 21 the three sessions together used up a whole window by 23:19 UTC. Khoi chose to leave the sizes as they are. So a round can be cut off: commit after each finished item and push the branch, so that the next start picks it up from there.

## The rounds

### V_34: learn the terms
**Goal.** No reader meets a finance word they cannot open. **Why.** R6 and R3 stop at jargon. Plain words improved understanding in a tested study.
**Build**
1. A built-in glossary, `src/lib/terms.ts`: 60 terms used in this app (index, bond yield, foreign net selling, margin, ETF...). Each has a name, one plain sentence, one example with numbers, and a theme. All 8 languages, each language in its own file that loads on demand. Vietnamese and English are written first and checked against the usual finance term.
2. `/learn` (not `/terms`, that is the Terms of Use): search without accents (`fold`), grouped by theme, each term with its own address `/learn/<slug>`. AI-written concept cards (`concept:<slug>`) join the list when the store answers. A built-in text wins over an AI one.
3. Terms in story cards, plain cards and the predictions card are underlined and open the existing concept sheet. First use per card only. Longest match first, whole words, Vietnamese syllables respected.
4. The quick check brings back a term the reader opened or missed, after 1, 3 and 7 days. On this device only. No score kept.
5. `scripts/walks/`: the shared runner and the walks for R1, R3 and R6.

**Stretch.** "Simpler" on a card: a plainer what and why, written once per story and language with the number guard from `explain.ts`, at most 30 AI calls a day for the whole app. A term of the day in the 07:00 email. "See also" links.
**Walk.** Linh opens a word from a card and gets back to the same place. Yuki finds "bond yield" in Japanese by search. Camille opens three terms, and none of the texts uses a word that is not itself explained or everyday.
**Done when** a test proves that all terms exist in all languages, no term text uses another glossary word without linking it, a missed term returns on the right day under a fixed clock, and `/learn` works with the store refusing.
**Not in it.** Courses, badges, scores.

### V_35: Vietnam in depth
**Goal.** A Vietnamese reader sees the four things that move their money, not only the index. **Why.** R2 holds savings, property and gold, and about 4% stocks. FireAnt sells flows to traders. We explain them for free.
**Build**
1. `src/lib/vn-day.ts`: one cached snapshot (10 minutes in session, until the next session after the close). Foreign net buying (`v4/foreigns`, `STOCK_HOSE`), traded value against the 20-day average and stocks up and down (`v4/vnmarket_prices`), gold (CafeF: SJC buy and sell, world gold in dong, the gap), the dong against the dollar (already in `worldmarket.ts`).
2. A "Today in Vietnam" card on the Vietnam tab, under the briefing: each line has the number, its date and source, a plain sentence made by code ("Foreign investors sold 758 billion dong more than they bought, the 3rd day in a row"), and a term link.
3. A 20-day small chart for flows and for the gold gap, each with its text version.
4. Which sectors led and lagged today, from `industry_classification` and day prices.
5. The FTSE phase-in dates in the calendar, after confirming them at a source.

**Data checks first.** Units (dong or billions), whether `netVal` includes put-through deals, holidays, and a day with a missing row. Bank rates are left out, because no reliable free source was found.
**Stretch.** The same card for the US: Treasury yields (official CSV), the dollar, stocks up and down. Top 5 stocks foreigners bought and sold. The card in the 07:00 Vietnam email.
**Walk.** Mr. Hùng at the largest text finds the SJC price and the gap in two screens. David reads the same card in English with both time zones.
**Done when** every sentence is tested from recorded replies (up, down, flat, missing, holiday), a dead source removes only its own line, and one read on production shows real numbers there.

### V_36: start here
**Goal.** Someone who has never invested knows what to read first and how not to be robbed. **Why.** R3 and R6 do not know where to start. Fake brokers and fake expert groups are a live problem in Vietnam.
**Build**
1. `/start`: seven short lessons, one a day or all at once: what an index is, what a share and a fund are, why prices move, risk and time, what fees do, reading today's page, checking who is talking. Each is under 150 words with one picture and one check question. No product names and no "buy this".
2. `/safe`: "Is this a scam?" Eight yes or no questions (promised return, pressure, a private group, an app outside the store, a transfer to a person, a request for a code...). The answer says which signs were found and what to do now. It never says "safe". Runs on the device and sends nothing.
3. The official register and warning page per country for the 8 languages, each link checked by hand on the day, with the date shown.
4. A small "New here?" line on the front page for a first visit, gone after it is used or closed. Links to `/safe` in the footer and under any story about fraud.

**Stretch.** A calculator for what a yearly fee does over 20 years. `/safe` as a picture to send to a parent.
**Walk.** Camille reaches lesson 1 in one tap. Linh pastes nothing, answers eight questions about a Zalo group and learns the three signs. Mr. Hùng does the same at the largest text.
**Done when** both pages work with no network after one visit, the word list of V_34 covers every term used, and no sentence recommends a product (a test looks for the forbidden wording).

### V_37: read it your way (review 1 first)
**Goal.** Three ways to read the same day, picked once. **Why.** 42% sometimes or often avoid news, mostly because it is depressing. R4 wants less, R5 wants all.
**Build**
1. A setting, "How much do you want?": **Calm** (the big picture and up to three stories, then "That is all for today", no price colors, no countdowns, no predictions, no unread counts), **Quick** (today's page, cards closed), **Full** (the same page with every card open). On this device, and in the account when signed in. Quick is today's look, so nobody's page changes by itself.
2. Calm says what is steady too: a line from data when the index is inside its normal daily range.
3. Listening: play one story, or the day as a list with next, back and speed. It continues when the screen changes tab, and shows the line being read. Uses the device's voices. If there is no voice for the language, it says so.
4. Save a story card for later, on this device (today only headlines can be saved).

**Stretch.** Keyboard: next and previous story. A sleep timer. The email in calm form.
**Walk.** Ana picks Calm and reaches the end in under two minutes. Mr. Hùng listens to the whole day with one tap. Jonas finds no red or green number in Calm.
**Done when** each mode passes the browser pass, switching keeps the reading place, and the choice survives a reload with no flash of the other mode.

### V_38: your own market first
**Goal.** Every language lands on a page that starts at home. **Why.** Eight languages, but only Vietnamese and US readers have a home market here. Beginners in Japan, Germany and France buy at home and abroad.
**Build**
1. A "Home market" setting: Vietnam, US, Japan, Korea, China, Hong Kong, Germany, France, Spain, UK, India. The first guess comes from the language and time zone, is shown as a guess, and is one tap to change.
2. On the World tab a home block comes first: the index with its last session in words, five large companies, the currency against the dollar, open or closed, and the home headlines.
3. Headlines: one or two public feeds per market in its own language, checked for access and terms, read by the tick only for markets that someone chose in the last day. No AI at first.
4. Holidays: check that each home exchange is in `holidays.ts`. Add Korea, Spain and India from official calendars, or show no countdown for them.

**Stretch.** An AI briefing for the most used home market, once a day, if the AI day has room (measure first). RSS and calendar per home market.
**Walk.** Yuki sees the Nikkei and Japanese headlines without setting anything. Min-jun changes from Korea to the US in two taps. David picks Vietnam in English.
**Done when** each market has a tested feed or honestly shows prices only, a dead feed never empties the block, and the simulated day stays under 6,000 with all markets chosen.

### V_39: one page per company
**Goal.** "What is going on with this company?" in one place. **Why.** It is the question people take to AI search and brokers. Ours shows sources and does not claim a cause.
**Build**
1. `/stock/<symbol>` for any symbol the app can already price: what the company does in one line, price and chart with its last session, and what moved with it (its sector and index the same day).
2. News that names it, from the stored lists and cards, newest first, with outlets (`mentions.ts`, `movers.ts`).
3. Dates: earnings, dividends (`v4/events` for Vietnam), exchange holidays.
4. Vietnam: foreign net buying over 20 days, and how much room foreigners have left.
5. The model's past calls on it and how each ended, next to "always up".
6. "Why did it move?" lists the day's stories that name it. If none does: "No report we read explains this move."
7. Every company name in cards, headlines, search and holdings opens the page. The existing sheet stays for a quick look.

**Stretch.** For US companies, the latest official filings from SEC EDGAR (date, form, link, and what that form is). SEC asks automated clients for a contact address: use a generic client name, never Khoi's details, and leave this out if SEC refuses. Two companies side by side. A share image. Basic ratios with their meaning, only after each code is confirmed.
**Walk.** Linh goes from a card about PNJ to its page and back. Min-jun reaches Nvidia from search in two taps.
**Done when** an unknown symbol is a real 404, a company with no news and a delisted one give a plain page, a view costs at most two Redis commands, and a crawler over symbols triggers no price request beyond the limiter.

### V_40: the long view
**Goal.** A reader sees today's move at its real size. **Why.** Fear of loss keeps 40% out in one survey. People who check daily tend to earn less (a correlation).
**Build**
1. On each index, a line under today's move: "Days like this happened 11 times in the past year", counted from the stored history.
2. `/long`: one index over 1, 5 and 10 years, its worst falls and how long each took to recover, from data. For Vietnam also gold and the dong. Savings only as "your own rate", typed by the reader.
3. "If I had put in the same amount each month": pick an index, an amount and a start. It shows the value, the money paid in, the worst moment on the way, and the same for a start one year later. It says that the past does not predict and that fees and tax are left out.
4. After a fall over 2% in a day, the page offers this view above the predictions. No advice.

**Data check first.** How far back each source goes, dividends in or out, splits, and the currency. Say which on the page. If ten years are not available, show what is.
**Stretch.** The same in the reader's own currency. A picture of the result to share.
**Walk.** Jonas finds the number of similar days in one look. Mr. Hùng compares gold with the VN-Index and sees the falls of both.
**Done when** the sums are checked by hand on a fixed series, a start on a holiday works, and no text says what to do.

### V_41: stress test one (review 2 first)
**Review 2 changed the order of V_44 to V_48** (see the log): `find-anything` and `share-and-teach` come before threads, evidence and the week.
**Goal.** Rounds 34 to 40 work together. No new features.
**Do.** All ten walks. The four states of rule 5 on every page. A keyboard-only pass. Slow network and a mid-range phone (4 times slower processor). A security pass on every new public address: strange symbols, long input, script in names, crawler loops, cost per request. The simulated Redis and AI day. Duplicated constants, dates and helpers removed. Files over 1,000 lines split when it makes them clearer.
**Done when** every problem is fixed with a test or listed with its reason, and the log has a table of the ten readers with pass or fail.

### V_42: the trading day
**Goal.** R5 and R9 know what comes next and when. **Why.** Korean investors in their 20s hold mostly overseas funds, so their day is someone else's night.
**Build**
1. `/today`: one line of time for the next 24 hours in the reader's zone: markets opening and closing, data releases, central banks, earnings of large companies, Vietnamese dividend dates. "Now" is marked. Uses `calendar.ts`, `markets.ts`, `holidays.ts` and `v4/events`.
2. "Before the open" and "After the close" for the chosen market: what happened while it was shut, from prices and headlines by code.
3. Each release explains in two sentences what it measures and why people watch it, from the glossary.
4. Levels: the 52-week high and low, and the 50 and 200-day averages, in words. Not signals.
5. Filter by market and importance. Add to calendar already exists.

**First: release dates.** BLS refuses our server (403, seen on production Dec 23), so the calendar has no inflation or jobs dates. Its data address answers, the schedule does not. Look for the dates at another official source: FRED's release calendar needs a free key from the owner, the statistics agency's yearly schedule can be typed in once with its source if a page that quotes it can be read. If neither works, the page says so in one line.

**Watch out.** Dec 24 is a short day in New York, and Dec 25 and Jan 1 are closed in most places. Test those days.
**Stretch.** The result of a release next to the previous one, when an official free source gives it.
**Walk.** Min-jun reads the next three events with Seoul hours. David sees Hanoi's open in Los Angeles time and the right day.
**Done when** a fixed clock test covers a clock change, a half day, a holiday, and a reader whose date differs from the market's.

### V_43: all access
**Goal.** Nothing here needs sight, a mouse or steady hands. **Why.** Charts shut out screen reader users, and older readers meet small and pale text.
**Build**
1. Every chart gets "In words" (start, end, high, low, the biggest move, made by code) and "As a table". The small charts get words only. Then "Play": the line as tones, 5 seconds, with stop. In that order: in two studies with blind readers sound gave the overview and the trend, words confirmed it, and sound alone was weak for detail (review 2).
2. A full keyboard path: skip links, focus order, focus kept on open and close, Escape everywhere, no trap.
3. Live updates are announced politely and rarely. Prices never spam a screen reader.
4. Contrast at least 4.5 to 1 for text in both themes, 7 to 1 in a new "high contrast" choice. Up and down never by color alone. Tap targets of at least 44 px for main actions.
5. 200% zoom, reduced motion, and forced colors.

**Check.** An automated scan on every page, plus the accessibility tree read by hand for five main flows. A real screen reader cannot be run here, so that goes to Khoi's list.
**Walk.** Thu gets the week's shape of the VN-Index by keyboard, in words and in sound. Mr. Hùng at the largest text and high contrast reads a full card.
**Done when** the scan has no serious finding, and a test fails when a chart has no words.

### V_44: find anything
**Without the database** (review 2): core 1, 3 and 4 work on live headlines, the glossary, companies, the calendar and the help pages. Stored stories and `/day/<date>` are built and tested on made-up history, and say plainly when nothing is stored.
**Goal.** One box finds a story, a word, a company or a day.
**Build**
1. Search over stored stories, live headlines, the glossary, companies, the calendar and the help pages, without accents, grouped by kind, with the best match first. In the existing palette and sheet, plus an address `/search?q=`.
2. `/day/<date>`: what the page said that day, for as long as it is stored, with what happened next. Built from history that already exists.
3. Nothing found: say what was searched, and offer the nearest term or company.
4. Typing mistakes: one wrong letter still finds a term or company.

**Stretch.** Filters by market and date. Search in the reader's language over translated titles.
**Walk.** David types "vinamik" and gets Vinamilk. Min-jun finds what was said on Monday.
**Done when** a search costs at most one Redis command, ten fixed queries per language return the right first result, and nothing typed is stored or logged.

### V_45: explain it to someone else (review 3 first)
**Goal.** One tap turns a story into something a parent, a friend or a class understands. **Why.** Links travel in Zalo, Messenger, KakaoTalk, LINE and WhatsApp, and scams travel there too.
**Build**
1. "Explain it to..." on a story: a friend (three lines), my parents (larger words, what it means for savings, gold and prices), a class (the story, two questions, the terms). Made from the card by code, and copied or shared by the device's own share sheet.
2. A picture of the day: the big picture in one 1080 by 1350 image, readable on a phone, in 8 languages, with the date and address.
3. A one-page print sheet for teachers: today's story, terms, questions, and answers on the back.
4. Language on the link: the receiver gets their own language, and one tap switches.

**Stretch.** A small embed for a blog or school page: headline and link, no tracking, cached.
**Walk.** Linh sends her father today's gold story in large words. David sends a Vietnamese version to his mother.
**Done when** pictures are right in Vietnamese, Chinese, Japanese and Korean, the print sheet fits one sheet of two sides, and nothing about the sender is in the link.

### V_46: lighter and faster
**Goal.** It is quick on an old phone and a weak network.
**Do.** Measure first on the 4-times-slower processor and slow 4G: time to the first story, time to a tap, total bytes, and memory after ten tab changes. Then the largest cost first: code that loads too early, chart code, images, repeated requests, and layout shifts. A data-saver mode that follows the device's own setting: fewer refreshes, no blur, no moving background.
**Then the back end.** Redis commands and AI tokens per day, by feature, with the three largest cut. Function time per route.
**Walk.** Linh on the slow phone reads the first story. Ten tab changes stay smooth.
**Done when** the log has before and after for each number, first load is under 160 kB or the log says why not, and a test guards the new limits.
**Why now** (review 3): it needs no database, and only 1.8 kB of first load are left. The three rounds after it all add to the front page.

### V_47: follow a story over days
**Without the database** (review 3): nothing to follow, so the pages say that days are not kept right now. "Follow" works on this device. Test on recorded headlines.
**Goal.** A story does not vanish after three days. **Why.** R4 reads weekly, and Kagi shows that a linked past helps.
**Build**
1. A thread links a new story to an older one about the same event: title, date and one line per step, 30 days, one stored key per section, read in the run's MGET.
2. Matching by code (`cluster.ts`, `relatedStories`): shared rare words and companies. A doubtful match is left out. A wrong link is worse than none.
3. The story page shows "The story so far", oldest first, four steps and then "Show more".
4. "Follow this story": followed stories come first with what changed, and join the 07:00 email the reader already gets. On this device when signed out.
5. Threads appear on company pages (V_39).

**Stretch.** "What we expected": the card's earlier watch line next to what happened. A thread as marks on the price chart. "What changed since this morning" on the front page (from the reserve list).
**Walk.** Jonas comes back after five days and understands a story from its page alone.
**Done when** a week of recorded headlines gives no false link in a sample of 50 checked by hand, and the simulated day stays under 6,000.

### V_48: evidence
**Without the database** (review 3): `/how` first, then "Where reports differ" on the plain cards, because their headlines already carry numbers and need no AI. Sentence sources and corrections are tested on made-up cards.
**From V_44:** a card's market chip should say since when it counts.
**Goal.** Wei can check any sentence in one tap. **Why.** Only 20% trust AI chatbots with news.
**Build**
1. Each sentence of what and why carries the headline ids it came from (the model already receives them). Code checks them and drops made-up ones. Small numbers open the source.
2. "Where reports differ": members give different numbers for the same thing, found by code, shown as who said what.
3. Corrections: a re-explained card that changes a number or takes back a claim says so, and marks it if this reader saw the older version.
4. `/corrections`: the last 30 days. `/how`: what AI writes, what code checks, what people check, and the record so far, in plain words in 8 languages.

**Stretch.** From a reader's report to a correction in one step for the owner. A page per outlet: how many stories, which sections, how often alone. No ratings.
**Walk.** Wei opens the source of a sentence in one tap, and finds the last correction in two.
**Done when** a made-up id is dropped by a test, an old card without ids still renders, and the extra tokens (100 to 200 a briefing, to be measured) fit the free AI day.

### V_49: the week in five minutes (review 4 first)
**Without the database** (review 3): build the week's numbers per market, next week's dates and the terms first. They come from daily closes and the calendar, not from the store. Stories, calls and the email wait for stored days.
**Goal.** R4 reads once a week and misses nothing that mattered.
**Build**
1. `/week`: the threads that moved most, the week's numbers per market, five terms worth keeping, the week's calls against "always up", and next week's dates. Built once on Saturday from stored data.
2. One AI call per shared section for three opening lines, with the number guard. Without AI, the top headlines of each day.
3. The Sunday email becomes this page in short form.
4. A week with missing days still renders and names them. The past week will be such a week.

**Stretch.** Past weeks by date. A week quiz like the quick check. A share image.
**Walk.** Jonas finishes in five minutes at reading speed. Ana reads it in Calm.
**Done when** every number comes from a stored record (a test traces them), and the cost is three AI calls a week plus translation.
**Review 4 also decides V_50.**

### V_50: briefings while the database is away (decided by review 4)

**Done on Dec 25, and shipped switched off:** the owner decides with `BRIEFINGS_WITHOUT_DATABASE` ([log](rounds-log.md)).
**Goal.** A reader learns why the markets moved, also on a day when the database refuses. **Why.** It has refused since Dec 16. The page shows headlines and prices, and leaves out the one thing it exists for.
**Today.** While the store is down `available()` offers no model, because the store counts tokens and requests. The tick does nothing.
**First, 30 minutes: can it work?** Read the current documentation of Next's data cache (`unstable_cache`, or what replaced it) and Vercel's limits for it on the free plan. Prove on a local production build, with two server processes on one cache, that a value written by one is read by the other. What only production can show is written down as not verified, and the feature must be harmless if it fails there.
**Build**
1. One small module that keeps a briefing outside the database: written at most once per section every 6 hours, by the first request after that, never while a reader waits. So at most 12 briefings a day for all readers together.
2. The AI call uses the same prompt, the same number guard and the same sentence sources as always. A fixed small allowance per process replaces the counts of the store. No predictions, no emails and no interest sets in this state: they need records.
3. The page says that this is a briefing without a memory: no "since your last visit", no steps of a story, no corrections.
4. As soon as the database answers, everything goes the normal way again, and nothing from this cache is written into it.

**If the database is back on Dec 25,** the first job is another one: read threads, sentence sources, corrections and the week with real cards by hand, and repair what real data breaks. Then build this for the next outage.
**If it cannot be proven,** leave it out, write down why, and use the round for repairs.
**Walk.** Linh opens Vietnam while the store refuses and can say why the VN-Index fell.
**Done when** the test with a refusing store shows an AI card, a second request within 6 hours makes no AI call, and a refusing AI still gives the plain headlines.

### V_51: final test and report
**Done on Dec 25.** The result and a table of all rounds are in [`rounds-log.md`](rounds-log.md). No further round is scheduled.

No new features. All ten walks, the four states, 8 languages, a security pass, the simulated day, dependencies checked for known holes, dead code and stale docs removed. README, About and Privacy match the product. Stop changing code at 18:00 UTC, merged by 18:30.
**The report**, by 18:45 UTC: what shipped across all rounds, a table of the ten readers, what is not verified, costs against each limit, and what Khoi needs to do.

## Reserve list

Each stands alone, needs no AI and stays on free tiers. V_33 built six (own call, offline, calendar files, RSS, copy as text, text size).

V_34 built all of these but one: the record as a picture, the printable day, two languages side by side, Tết and other closing days, the install guide.

- "What changed since this morning" moved to V_47 (story threads): it is the same machinery as following a story, it overlaps "Since your last visit", and it needs stored cards.
- Lunar dates (rằm, mùng một) for Vietnamese readers. V_35 had room and left them out: they do not belong among market dates, and the page already gained a card.
- From Dec 28 the card's "stocks rose" and traded value include about 300 former HNX shares, so for 20 sessions the average is a little low. Check the sentence after the move.
- V_37 built both of its leftovers: listening on the one-page day and on a story page, and saved stories and headlines as one file.

## Risks

- **The database.** Unknown reset day (perhaps Jan 1, if the free month is a calendar month). Every round must be worth merging without it. Threads, evidence and the week are tested on made-up and recorded data until then.
- **The usage limit** can stop a round midway. Commit and push after each item.
- **Eighteen merges in four days.** V_41 and V_51 are there for that. Each round can be reverted alone. If a stress test finds the base unsteady, the next round becomes repairs.
- **Too much on the front page.** New things get their own pages. The front page may gain one line per round at most, and review 2 and 4 remove what earns no place.
- **Unofficial data.** VNDirect and CafeF addresses are public but undocumented and can change. Each is one file with a recorded reply and a clean "missing" state.
- **Holiday week.** Thin news and closed markets from Dec 24. Test with recorded busy days, not only live pages.
- **No AI keys here.** Prompts are tested with stand-in replies.

## What would help, from Khoi

- **The reset day.** Upstash's console shows usage for the database. With the date, the card rounds could move to the right side of it.
- A real phone for three checks nothing here can do: a link preview in Zalo, the installed app offline, and a screen reader.
