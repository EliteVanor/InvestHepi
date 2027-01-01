# Handoff: goals, rules and state (Nov 2026)

Read this with `CLAUDE.md` (architecture, commands, technical rules). This file holds the *why*: product goals, decisions the owner made, how they like to work, and what's open.

## Goal

**Changed Nov 19 2026 (owner, v19): news is the main goal.** InvestHepi helps a curious reader (with or without a finance background, Vietnamese first) catch up on important and interesting news, understand it, see its effect on markets and the world, and learn general knowledge along the way. Price predictions stay as a side goal: they are the "impact" part of a story. The description below is the v18 product, which v19 reshapes (see the v19 section).

v18 product: InvestHepi helps someone catch up on market news fast and act on it: a short AI briefing per section (summary, trend, events, movers, scenarios), separate AI predictions with buy / hold / wait calls, confidence, triggers and risks (twice a weekday per market), plus a track record that grades every call at its market's close. Audience: the owner first, then Vietnamese investors (the UI is in 8 languages, Vietnamese matters most).

Hard constraint: **free plans only** (Vercel Hobby, Upstash free, Groq/Gemini free tiers, GitHub Actions). Every feature must keep AI token use and request volume low.

Design: Apple-like and quietly futuristic. Ambient light background tinted per section, translucent cards, clean type, works on phones.

## Product rules the owner decided

- **Sections:** My Interests (personal), World, US, Vietnam.
- **Shared sections never show personal stocks.** World = world indexes + global giants + macro. US = S&P 500, Dow, Nasdaq 100, Russell 2000 + mega caps. Vietnam = VN-Index, VN30, HNX, UPCoM + banks + large caps. The AI's calls in shared sections are on market groups, not users' stocks.
- **World has no market open/closed pill** (it spans many exchanges).
- **Refreshing (decided Nov 16, mechanism changed in v13):** briefings refresh on the app's own timetable (`src/lib/timetable.ts`), run by a tick that Vercel Schedules, cron-job.org and GitHub poke on a plain interval; a run that's late or duplicated never spends AI twice, and a slot more than an hour late is reported. Users' interest sets refresh automatically 5 times a day (01:15, 04:35, 08:10, 12:30, 21:20 UTC; 04:35 = 11:35 Hanoi added in v19), the admin's 6 times, **but only for users seen in the last day** (decided Nov 16, v14); someone back after longer gets one catch-up briefing in the background when they open the app (if theirs is over 12 h old). Signed-in users can also refresh their own My Interests by hand: 5 a day, 90 minutes apart, on a lighter model (Gemini Flash-Lite); every press writes a new briefing and tells them how many presses are left. The admin can refresh any section, 10 a day, on the best model. Shared sections can't be refreshed by users. A newly saved interest set gets its first briefing automatically, once.
- **Schedule (v18):** briefings every day (weekends at the weekday rate): World 4, US 5 (02:15, 12:30, 15:30, 17:00, 21:20 UTC), Vietnam 5; the admin's set 6, users' sets 5 (04:35 added in v19: 01:15, 04:35, 08:10, 12:30, 21:20 UTC). Predictions on weekdays only, two per market in the market's own local time (Japan 07:30/11:45 Tokyo, China & HK 08:00/12:15 HK, Vietnam 07:45/11:35 Hanoi, Europe 06:30/12:00 London (the source of truth is `src/lib/timetable.ts`), US, US stocks, oil and gold 07:30/12:00 New York; interest sets split into US and Vietnam parts on those clocks).
- **Predictions (decided Nov 17, v18):** a separate AI job from briefings; briefings make no calls. Daily calls before market and at mid-day, graded at that day's close on the ticker's own exchange (mid-day from the price at that moment); weekly calls only in the before-market run, graded at the 5th trading day's close counting the prediction day (holiday: the previous full session); a holiday weekday is "market closed, not graded"; no predictions on weekends; each run predicts only its own market (owner, Nov 17: "each market got 2 predictions and only predict its market"). A failed run is retried once, then missed: no rule-based predictions.
- **Headlines (v18):** World, US and Vietnam refresh every 15 minutes with no AI. An interest set's headlines refresh every 30 minutes only while someone who follows it has the page open, and right away when a user signs in or comes back to a stale list (owner, Nov 17); nobody reading, no fetches.
- **Latest data (owner, Nov 17):** every prediction must work from the latest data. A market whose benchmark lacks the latest close (or, during its session, a live price) gets "unavailable" instead of a prediction; no prediction is made from older prices, and none is kept as "not counted". Before-market runs must not be missed for lack of a poke: they start 75-120 minutes before each open.
- **Prediction fallback (owner asked Nov 17):** predictions do fall back across models (120b → Gemini Flash-Lite 3.5 → 3.1 → gpt-oss-20b; admin and users' sets: 120b → 20b → Flash-Lite), then one retry 20 min later; only if all of that fails is the run missed. No rule-based predictions (decided in the plan: they would pollute the track record); the card keeps showing the last run with its time.
- **Time zone (v18):** one setting per person (default: the device's), every time labeled with its zone; charts and the open/closed pill stay in exchange time.
- **Models (v18):** predictions on gpt-oss-120b (budget reserved for the shared and admin runs; users' runs use it only beyond the reserve, then 20b, then Flash-Lite); briefings on Gemini Flash-Lite first, 120b as fallback; translation on qwen; Ask AI on 20b.
- **When no AI model works:** keep the last AI briefing and explain it in a banner; readers can switch to a rule-based summary of the latest news (only they see it; cached).
- **One language setting per person**, used for the app, briefings and alert emails. **Every briefing is generated in English and translated** (cached per briefing version). Never regenerate a briefing to change its language.
- **Signed-out visitors** can read World / US / Vietnam; My Interests shows a sign-in invitation. Visitors land on World (Vietnam if their language is Vietnamese).
- **Track record (v18 additions):** each record shows when it was made ("Before market", "Mid-day", or "Week from <day>") and when it's graded; the likely range and the "always up" baseline count each ticker and day once; records from before v18 are labeled "Before market" with their grades unchanged.
- **Track record (decided Nov 16, v16-v17):** it must make predictions better over time. The headline is the up/down hit rate next to the "always up" baseline, with a likely range and an "Early data" label under 30 calls; flat calls are judged against each ticker's usual daily move; Hold/Wait are scored apart (result by action); moves inside the band are "no result"; each call shows its record at that confidence, and from 20 graded calls at a level the shown confidence moves toward the real hit rate (the AI's own number stays visible and is what gets recorded); grading happens within the hour after each market closes; an action must agree with its direction.
- **Wide-screen panels (decided Nov 16, v16):** macOS-style. The sidebar folds to an icon rail with its toggle top-left; Ask AI folds to a slim rail with its toggle top-right in the same spot as the close button; both slide; refined glass look, minimal, Apple-like.
- **Search like Apple Stocks:** find any US, Vietnamese or global stock / ETF / index (accents optional), tap + to follow. Following creates a one-ticker interest.
- **Prices must never just disappear:** Vietnamese prices come from Vietnamese brokers (DNSE, Vietcap, VNDirect); Yahoo is batched and backs off; Yahoo-only symbols fall back to tracking ETFs (tagged); last good prices fill gaps (dimmed). Grading never uses stale prices.
- **No scraped API keys** and no bypassing rate limits (an automated permission check blocked both; respect that).

## How the owner likes to work

The working rules (session start, stress testing, research and ideas, delivering, lines not to cross) are in `CLAUDE.md` under "Working with the owner", so they load in every session. The owner answers questions by number ("1 A, 2 yes"), says "go" to start a planned round and "merge" to merge it; anything that can only be checked later (a deploy, a close, the next tick) is a scheduled check-in, never a wait inside the session (owner, Nov 17); when busy they ask for the plan and then the whole job without check-ins. In short: direct, concise writing with no em dashes or jargon; stress-test ideas and give other perspectives; research before building; short branch names; ask before merging to `main`.

## Current state

- `main` = v18, deployed on Vercel at `investhepi.vercel.app` (Nov 17 ~02:52 UTC).
- Scheduler fully set up (Nov 16): Vercel Schedules from `vercel.json`, the owner's cron-job.org job (`TICK_SECRET` in Vercel, failure emails on), GitHub backup every 3 h. Watch it at `/api/status?schedule=1`.
- Multi-user mode is on (Google sign-in via Auth.js). Vercel env vars in use: AI keys (`GROQ_API_KEY`, `GEMINI_API_KEY`), Upstash (`KV_REST_API_*`), `APP_PASSWORD`, `CRON_SECRET`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `OWNER_EMAIL`, optionally `CONTACT_EMAIL` (shown on `/privacy` and `/terms`). GitHub repo secrets `APP_URL`, `CRON_SECRET` drive the GitHub backup poker.
- Optional knobs: `TRANSLATE_DAILY_LIMIT` (80), `AUTOGEN_DAILY_LIMIT` (6), `REFRESH_DAILY_LIMIT` (admin, 10), `USER_REFRESH_DAILY_LIMIT` (5), `USER_REFRESH_GAP_MIN` (90), `RULES_DAILY_LIMIT` (30), `ASK_DAILY_LIMIT`, `TICK_SECRET` (lets cron-job.org poke the scheduler and nothing else), model overrides `GROQ_MODEL`, `GROQ_SMALL_MODEL`, `GROQ_TRANSLATE_MODEL`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, limits `GROQ_TPD`, `GEMINI_RPD`.
- Google OAuth consent screen: branding filled in, privacy/terms pages exist; publishing needs no logo (a logo triggers brand verification).
- A personal Claude cloud environment named `invest-helper` exists with network access to the market-data hosts (Yahoo, Nasdaq, DNSE, Vietcap, VNDirect, ...) for live testing. Node needs `NODE_USE_ENV_PROXY=1` there.
- Tests: 19 offline suites (`npm test`), all passing (v18test added Nov 17).

## Stress test, Nov 16 2026 (branch `claude/stoic-davinci-nncgqw`)

Checked against production. Fixed on the branch (not deployed yet):
- Vietnam briefing could not be translated into Vietnamese (reply cut off at 1,500 tokens). Translation is now chunked with a per-chunk output budget, falls through to the next provider on a malformed reply, and a failed briefing isn't retried for 10 minutes (it was burning the daily cap).
- Yahoo refuses Vercel, so indexes, oil, gold, dollar and VIX are ETF stand-ins in production. The AI was given those ETF prices as levels and wrote "oil below $144", "Hang Seng support 22.8", "USD/VND above 29.6". The prompt now gets "level unknown, % moves only" for proxied rows, distances instead of levels in technicals, and "unavailable" for missing macro rows. The mood gauge no longer scores the VIXY price as the VIX.
- VNDirect history used unadjusted prices (FPT's stock dividend looked like a crash). Now uses the adjusted columns.
- US/global search found only a built-in list in production (no Coca-Cola, Costco, Walmart, Berkshire). Falls back to Nasdaq's autocomplete when Yahoo fails; Yahoo-only symbols (Tencent HK, Samsung, LVMH, US 10Y) aren't offered then. BRK-B style share classes now chart via Nasdaq.
- Nasdaq intraday charts were 4-5 hours off (Nasdaq sends New York wall time as UTC).
- Track record graded Vietnam and Asian calls on sessions that were already open or closed when the call was made. Calls now target the next session on their own exchange.
- Analogs: the prompt padded every day with three US entries, so a China slowdown got "hot CPI 2022" and the raw tag showed in the UI. Only matching entries now, plain descriptions, China and Vietnam entries added, Vietnamese keywords added.
- Untranslated UI: market group names, calendar titles and notes, mood details, macro labels, a few aria labels. VN30 futures expiry (third Thursday) added to the calendar.

## Budget round, Nov 16 2026 (same branch)

- Groq limits are per model (gpt-oss-120b, gpt-oss-20b, qwen3.8-27b: 200K tokens/day each). Gemini free tier on this project: Flash models 20 requests/day (the old default `gemini-flash-latest` was at 23/20), Flash-Lite 3.5 and 3.1 500/day each. Defaults now use Flash-Lite.
- Translation now includes headlines (cited ones + top 20, skipping ones already in the reader's language) and runs on qwen, so it no longer competes with briefings.
- Yahoo returns 429 to GitHub Actions runners too (tested Nov 16 with a Yahoo-only workflow run), so the planned price relay was dropped.
- The admin can see per-model use today in `/api/status` (`aiUsage`).

## Prices and layout round, Nov 16 2026 (same branch)

- Owner reported the Vietnam strip disagreeing with the chart (UPCoM green +0.12% on the strip, red on the chart). Cause: DNSE's daily series has no bar for today during the session, so live quotes showed Friday's close and change all day. Live VN quotes now come from the chart's own 1-day data; strip and chart match by construction (verified live for all symbols).
- The HNX/UPCoM spikes and steps in the 1-day charts are real exchange prints (DNSE and Vietcap identical to the minute); HNX's 52-week high of 339.91 (Jun 18 2026) is confirmed by three sources.
- Real world levels without Yahoo: VNDirect's public data API (world indexes, commodities, FX) and the US Treasury's daily yield file. Briefings now quote real levels with dates; ETF stand-ins remain only for Euro Stoxx 50, DXY, VIX and Bitcoin. World strip: Sensex replaced by Nifty 50 (real data available).
- Owner's idea of asking Yahoo in small chunks doesn't help (Yahoo refuses Vercel and GitHub on the first request) and would be rate-limit dodging, which the rules exclude.
- Wide-screen layout (left sidebar, Ask AI docked right), saved chat history per account, briefing-based suggestions.

## v11 (branch `v11`, Nov 16 2026)

- Phone sheets fit the visible screen (iOS `vh` counted the area behind the browser bars, so the stock sheet's title/close/follow slid off the top). Overlays track `visualViewport` (`--app-h`), keep the header outside the scrolling body, and lock the page the iOS way (`openOverlay` in `primitives.tsx`).
- Wide sidebar: "Headlines" item jumps to the news list (also `N`), top-5 headlines open articles; sidebar folds to an icon rail (`[`), Ask AI dock hides (`]`), both saved per device.
- Feeds from `.vn` sites that stamp Hanoi time as UTC (Tuổi Trẻ, 7 h in the future) are shifted back (`fixFeedTimes` in `news.ts`).
- Audit of the first v10 briefing (VN, 07:20 UTC, Groq 120b): levels, RSI, ranges and movers' numbers all matched the data. Fixed: movers' reasons now need a cited headline that names the company (`alignMovers`/`headlineMentions`), Vietnam rules explain SBV dollar buying/selling, names copied exactly. Gemini 3.5/3.1 Flash-Lite model ids confirmed working (they wrote World/US when Groq 120b hit its daily limit).
- Design polish: header News button (phones too), the briefing's story count links to the headlines, sidebar accent bar, focus rings, card hover only on pointer devices; jumping to `#headlines` lands below the sticky bar.
- Movers carry `source_ids` (schema + prompt); a mover's reason is kept only if a cited headline names the stock.
- GitHub's scheduler is unreliable: since Nov 15 only one scheduled run fired (01:15 slot ran at 02:22); the Sunday 22:35 slot never ran; the Monday 08:10 slot hadn't started by 08:41. **Most urgent fix:** move the timetable to an external free scheduler (cron-job.org or Upstash QStash) calling `/api/refresh` with `Authorization: Bearer $CRON_SECRET`, keep GitHub as backup.
- Competitor and AI-for-stocks report (a private report, not published). Main takeaways: make the graded track record the front door (with a do-nothing baseline), get a Vietnamese legal read on publishing buy/hold/wait calls (the SSC warned about unlicensed recommendations in 2026), add fundamentals and foreign flows for VN tickers, web push; don't build order books, screeners, community or trading.

## v19 (branch `v19-overhaul`, started Nov 19 2026): full overhaul, news first

**Status (Nov 21): v19a built, reviewed and stress-tested on `v19-overhaul`; waiting for the owner's merge decision. v19b next.**

**Owner decisions (Nov 19)**
- Overhaul scope: code health plus product direction (1B); deep audit (2B); Claude builds each fix itself, `plans/` optional as a record (3A); product rules are open to change (4B); split sessions at handoff points (5A); branch `v19-overhaul` (6); no reference apps (8).
- Reported problems (7): (a) iPhone Safari home-screen app hides sign-in and the top bar; (b) stock prices disagree between screens; (c) briefings feel stale or slow to appear.
- **New goal: news first** (see Goal). Story cards, all accepted as recommended:
  1. A story is a group of headlines about one event from several outlets, explained once.
  2. Explanations use titles and snippets from every outlet in the group plus our price and macro data; no full-article fetching; each part may say "not clear from the reports".
  3. Ranking: outlet count + whether a touched market moved + the model's importance score; about 1 in 5 slots for "interesting" (science, culture).
  4. Written for a curious reader with or without finance background; terms defined or linked.
  5. Card: title + outlet count, what happened, why it matters, effect on markets (today's moves from our data), effect on the world, similar past events, concepts, sources.
  6. Past events only from a curated library: expand `analogs.ts` to ~50 researched entries (date, what happened, measured market move, source link), owner reviews the list; the model cites only from it or says "no close precedent", and says what is different this time.
  7. 6 stories per shared section per run (5 important, 1 interesting); My Interests up to 6 about followed stocks.
  8. Cards at each briefing slot, plus a big new story (many outlets at once) gets a card within ~15-30 min via the headline tick, max 6 extra AI calls per section per day.
  9. Page order: "The big picture" (3 lines), story cards, markets (strip, movers, mood), predictions. Summary/trend/events merge into cards; scenarios become a "what to watch" line in a card.
  10. Concept cards: up to 3 concepts per story, written right after the story in the same tick (readers never wait), max 10 new a day, cached forever, translated once per language. Recall questions and a weekly recap are a later round.
  11. Predictions keep running unchanged this round; the card moves below the news; each call links to the stories behind it.
  12. News may use up to about half of the Flash-Lite and qwen free allowance.
  13. Shared-section story and concept cards pre-translated into Vietnamese; other languages on first read.
- v19 includes audit rows 1-29; row 30 (splitting large files) goes through the design step. Holidays: a holiday and early-close table for 2026-2027 (US, Vietnam, Japan, Hong Kong, Europe), dates checked on each exchange's official calendar. FOMC 2027 dates too.

**Fix-plan decisions (owner, Nov 19, second grilling round, all as recommended)**
1. Two merges: **v19a** = phases A-C (tests and CI, the three reported problems, bugs, security); **v19b** = phases D-E (news-first build, cleanup). Ask before each merge.
2. After the US close, the strip and chart show the regular-session close, with a small separate "after hours" figure.
3. The page reloads the briefing when the reader comes back after 5+ min and every 10 min while open; only the visible tab polls news and predictions.
4. Add the 04:35 UTC slot (11:35 Hanoi) to every user's My Interests (5 a day; +1 Flash-Lite request per active user per day).
5. Pre-translate each My Interests refresh into the languages of that set's followers seen in the last day.
6. Alert emails go only to the Google account's own address (the owner may set any).
7. Daily AI ceiling: when a model passes ~70% of its free allowance, user-triggered AI work (catch-ups, manual refreshes, first briefings) pauses until the next day; shared and admin runs continue; users see "busy today".
8. Predictions on phones sit below the markets, folded by default to each market's main call.
9. Holiday dates live in a table in code; a test fails from Dec 1 if next year's dates are missing.
10. v18 briefings keep showing until the first v19 run replaces them; history shows both formats.

**Design decisions (owner, Nov 20, architecture grilling round 1, all as recommended unless noted)**
- Architecture report: 6 candidates (current-quote module, story clustering, story explainer + past-event library, section data module, story job + store, file splits). Order: 1 (quote), then 2+3 (stories) for v19b; 4 and 6 built as described; story cards stored beside `Digest.analysis` so v18 briefings stay readable.
- Quote module (row 4, also rows 6, 7, 15): Q1 one server module (`src/lib/quote.ts`) returns, per symbol, the regular-session price (the close once the session ends), previous close, day change, session date and state, a separate after-hours or pre-market figure, basis (real level / ETF stand-in / estimate), currency, stale + as-of, source; every screen reads only it. Q2 pre-market treated like after hours. Q3 the chart header always shows the current quote and day change, with the selected range's change beside it. Q4 stale = live price 15 min without an update during its session, or a daily-only price older than the latest finished session; the label is never dropped by an overlay. Q5 an ETF stand-in price is never shown as a level (its % with "via <ETF>"); alerts on stand-ins are % only, existing level alerts on them are paused with a note. Q6 portfolio: separate subtotals per currency, no conversion. Q7 (owner condition: must handle holidays across up to a month) 5D = the close 5 sessions back (holidays have no bar); 1M = the last close on or before the same calendar date one month earlier on the exchange's calendar (not 21 sessions, which drifts over Tet). Q8 live polling follows each symbol's exchange hours (FX, futures, Bitcoin near-24h). Q9 pin the untested behaviours first, then build the module, then move callers one commit at a time.
- Q10 pre-translation of My Interests capped at `PRETRANSLATE_DAILY_TOKENS` (default 50K qwen tokens/day, 25%): admin's set first, then sets with most followers; the rest translates on read (built, row 5).
- Q11 My Interests headlines also polled every 30 min while its tab isn't visible (2 small requests per reader per hour) so its list and dots stay fresh.

**Progress (Nov 20)**: on `v19-overhaul`: phase A (clock-pinned tests, one runner `scripts/run-tests.ts`, CI `.github/workflows/ci.yml`, v19 parts in `scripts/v19/`), row 2 (safe areas), row 3 (`shell/section-data.ts`), row 5 + fix-plan items 4, 5 (translations, 04:35 slot). Each reviewed with review-code + thermo-nuclear; findings fixed before merge. Not verified yet: real iPhone, Upstash lock-release script, real translation token counts.

**Handoff (Nov 21, end of the v19a session)**
- Goal: v19 overhaul, news first, on `v19-overhaul`. v19a (phases A-C) is done there; v19b (phases D-E) is next.
- Decisions: this section (fix plan 1-10, design Q1-Q11, stories Q12-Q19 with 5 important + 2 interesting, Q20 verify by opened pages, Q21 analogs fixed). Owner approved merging v19a to `main` on Nov 21; the push was blocked by the session's permission guard, so it is NOT merged yet.
- Changed: see "v19a summary" above (79 commits on `v19-overhaul`).
- Ruled out: Next 16 this round, Upstash changes before measuring, full-article fetching, past events from model memory, cross-language grouping, one AI call per story, a strict script-src CSP without nonces.
- Open items: (1) merge v19a to `main` (owner's approval stands; needs a push the guard allows, or the owner merges), then a check-in ~5 min later: new build live when `/api/status?schedule=1` returns a `holidayGaps` field, then read-only endpoint checks and a browser pass (wide + phone); (2) owner reviews the verified past-event list (64 entries; scratchpad copy `past-events-verified.md/json` may be gone in a new session: re-run the verification or ask the owner for the reviewed list); (3) cleanup leftovers for row 30: duplicated 45/30 headline defaults (prompt.ts / llm/index.ts), repeated id parsing in schema.ts.
- Next step: v19b. Design the story modules with codebase-design (story clustering, story explainer + past-event library, story job + store; interfaces, seams, tests), count AI calls/tokens per day against the free limits, then build D (rows 21-22 news foundation, 24 live headline translation, story cards, concept cards, big-story trigger, new feeds, page order: big picture, stories, markets, predictions folded on phones) and E (rows 25-27, 29-30), one fix per commit, pinned tests first, review-code + thermo-nuclear per fix, stress test, ask before merging v19b.
- Working pattern that worked: builders in worktrees (Sonnet for scoped fixes, Opus only for the hardest design work and big reviews), reviews before every merge, cherry-pick onto `v19-overhaul`, `npm test` twice + typecheck + both builds before push.
- Skills to load next: how-i-work, how-i-think, codebase-design, review-code, thermo-nuclear-code-quality-review; grilling for new decisions.

**v19a summary (Nov 20-21, branch `v19-overhaul`, not merged to `main`)**
- Changed (each fix reviewed with review-code + thermo-nuclear before merge, findings fixed, regression tests in `scripts/v19/`): phase A (clock-pinned suites, one runner, CI, per-run `STORE_DIR`); rows 2, 3, 5 (safe areas, `shell/section-data.ts`, translations + 04:35 slot + pre-translation cap); rows 4/6/7/15 (`src/lib/quote.ts` + `quote-view.ts`: one current quote everywhere, regular close vs after hours, lunch breaks, early closes, per-symbol polling, per-currency portfolio, ETF stand-ins never shown as levels, same-hours ETF estimate only one session ahead); row 9 (`holidays.ts` 2026-2027 incl. CME, year guard); rows 8/10/12/13/14 + Q11 (grading failures visible, failed runs reported, outages expire instead of "closed", 120b hold-off); rows 11, 16-20 (empty AI replies rejected, alert emails to own address, AI ceiling per model, per-IP limits, headers, generic errors); row 23 partial (`analogs.ts` figures without an opened source removed); row 28 tests.
- Verified: `npm test` (20 suites) twice per merge, typecheck, both builds; stress test on real prices (10 symbols agree across strip, chart 1D/5D/1M, watchlist; production agrees), fresh-briefing timing, injected iPhone safe areas, Thanksgiving / Nov 27 / Japan Nov 23 clocks, 6 of 8 languages in the UI (all 8 have the keys), phone + wide, light + dark, no console errors; production World briefing audited line by line (no invented numbers).
- Not verified: a real iPhone; Upstash-specific paths (Lua lock release, pipelined counters) against live Redis; real AI calls and translation token counts (no keys in the sandbox); multi-user UI (blocked-email note, busy toast, expired label); official exchange holiday pages (unreachable; dates from search results quoting them, provisional ones flagged); when Nasdaq corrects its evening daily row.
- Open: owner reviews the verified past-event list (64 entries) before story cards cite it; owner decides the v19a merge to `main`; then v19b (rows 21-22, 24-27, 29-30, story pipeline Q12-Q19, page order).

**v19b progress (Nov 25, branch `claude/brave-cerf-ccrvoy`, based on `v19-overhaul`; not merged)**
- Owner answers (Nov 25): v19a goes to `main` by PR #1 (open, CI green, waiting for the owner's merge); past-event list re-verified by opened pages (2 Sonnet agents) and shared with the owner for review (data `docs/research/past-events-v19b.json`: 80 entries, 16 dropped); until approved, cards say "no close precedent"; the Vietnam section is written in Vietnamese; no big-story trigger for My Interests; budget from estimates; design done in-session (`docs/DESIGN-v19b.md`).
- Built, each reviewed (review-code + thermo-nuclear from D6 on; D1-D5 and D9 reviewed in-session without the skills loaded) and merged with `npm test` twice + typecheck + both builds: D1 row 21 clustering (review: opposite moves, dates, unique ids); D2 row 23 feed text (caps, undated items, headlines-are-data rule); D5 explain call (row 22 folded in: Gemini gets the full prompt); D6 story job + pipeline + per-card translation (review: one AI call per run, Q14); D7 concept cards; D8 big-story trigger (review: one try/finally in the tick); D9 interesting feeds; D10 news-first page (review: card % follows the strip's current quote). D11 row 24 live headline translation (cached per headline, 40 a request); E1 rows 25-26 (Flash-Lite reserve for scheduled runs: 33 requests at 09:00 UTC on a weekday; locks on catch-up, headline and concept translation; review: a headline request that loses the lock returns at once, no Redis polling); E2 rows 27, 29, 30 (sheets, palette and chat lazy-loaded: first-load JS 231 → 222 kB; docs drift; one constant for the 45/30 defaults; sections.tsx and sheets.tsx split by feature, 16 screenshot pairs pixel-identical (one 2 px pair is noise); globals.css left whole because a test reads it by path).
- Stress test (Nov 25, real feeds, no AI keys): clustering + picking + prompt on World, US, Vietnam. Found: Taiwan's elections in three clusters took 3 of 5 important slots. A merge pass was tried and rejected (it merged two different Ukraine war events, Nvidia's fall with gold's, Belize with Taiwan's elections); fixed instead in the picker (one card per subject). Prompt size about 2.0-3.3K tokens (estimate, chars/3) for 7 stories, inside Groq's ~5K input room, so the Groq fallback should rarely drop stories. Google News rate-limited the sandbox and BBC/Al Jazeera/NPR/CNBC are unreachable from it, so US was empty on one run.
- Verified on real feeds: Vietnam clustering (216 headlines → 137 stories; real duplicates grouped, daily columns kept apart). Feeds checked from the sandbox: VnExpress Khoa học công nghệ and Giải trí, Google News Science/Health (en) and Khoa học (vi); BBC/Guardian/NPR/NASA/ScienceDaily/Smithsonian/Tuoi Tre/Thanh Nien unreachable from the sandbox, not added.
- Not verified: a real AI-written story run (no keys in the sandbox), real token counts, translated cards in the UI, a real iPhone.
- Known limits: one event can split into several clusters (Jensen Huang: 3); story prompts no longer get holding weights, technicals or the mood gauge; concepts are translated on read, not pre-translated; `sections.tsx` 644 lines (row 30); circular import pipeline ↔ stories (alignMovers/headlineMentions; `mentions.ts` now holds the browser-safe matcher).
- Nov 25 (later): PR #1 (v19a) merged by Claude at the owner's request (7275715); deploy check passed (holidayGaps live, endpoints 200, ticks and grading running, no console errors at 1440/390). Found on production: every visitor saw the briefing's provider note ("Fell back after: gemini-3.5-flash-lite ... cooling down"); since D6 it could carry an error message, so it is now admin-only (`providerNoteFor`). D4: the 80 verified entries are in `src/lib/stories/past-events.ts`, `LIBRARY_APPROVED` still false (owner gate, Q19). Owner then said "build everything till the end, do as you think best": v19b merged via PR #2 without the preview AI run (needs an admin Refresh Claude can't send); a real story run is audited on production after the 08:10 UTC slot instead (read-only).
- F (Nov 25): catch-up, the morning email and Ask AI read story cards on v19 digests (`newsItemsOf`; they read the empty `events` before); World/US concept cards pre-translated into Vietnamese (decision 13); `alignMovers`/`headlineMentions` moved to `movers.ts` (no pipeline ↔ stories cycle). Merging PR #2 was blocked by the session's permission guard; the owner merges it.

- Nov 25: the owner merged PR #2 (v19b, ~06:46 UTC) and approved the whole past-event list; `LIBRARY_APPROVED = true` (prompt +~800 tokens per story call for up to 3 candidates per story).

- Nov 25 08:45 audit of the 08:10 runs (World 08:17, Vietnam 08:16 UTC): numbers trace to the snapshot; Google News still 429 on every Google feed; BBC/NPR carried World. Found: (1) owner Q16 was not built: the code picked 7 and the model explained all, so with single-outlet stories World showed the newest (a UK fly-tip, "White Christmas?"); fixed: up to 10 + 4 candidates, the model picks 5 + 2 and scores importance, `selectCards` keeps the quota (prompt about +1.5-2K tokens per story call, still under Groq's room after whole-story fitting); (2) two PNJ stories in Vietnam: `relatedStories` now treats a shared company code plus one distinctive word as one subject. PR to merge after the owner's OK.

**Handoff (Nov 25, end of the v19b session)**
- Goal: v19 news first. v19a is live on `main` (PR #1). v19b is complete on `claude/brave-cerf-ccrvoy` as PR #2 (CI green), waiting for the owner's merge.
- Decisions: this section (Nov 25 answers above; owner: "build everything till the end, do as you think best"; past-event citations stay off until the owner approves the list).
- Open items: (1) owner merges PR #2; then a deploy check (read-only: endpoints, browser pass) and, after the next shared briefing slot (08:10, 12:30 or 21:20 UTC), a line-by-line audit of the first real World and Vietnam story runs (cards, numbers vs input, Vietnamese text, provider, request count); (2) owner reviews the past-event list (a private report, not published)), then set `LIBRARY_APPROVED = true` in `src/lib/stories/past.ts` (drop any ids the owner names from `past-events.ts`); (3) watch Flash-Lite 3.5 rate limits (seen cooling down on Nov 25) and the gold before-market prediction (failed Nov 24).
- Not verified: a real AI story run, real token counts, translated cards in the UI, a real iPhone, feeds unreachable from the sandbox.
- Skills to load next: how-i-work, how-i-think, review-code, thermo-nuclear-code-quality-review; debugging if the first real run misbehaves.
- Next (superseded, kept for the record): the owner merges PR #1 (v19a), then a deploy check-in; the owner reviews the past-event list, then D4 (data into `past.ts`, flip `LIBRARY_APPROVED`); a real AI story run audited line by line once keys are available (production after merge, read-only); ask before merging v19b (PR from `claude/brave-cerf-ccrvoy`, which contains v19a, into `main` after PR #1).

**Audit 2 (Nov 26, branch `claude/lucid-maxwell-w539dy`, not merged)**
- Deploy check for PR #5: production 200 at 1440 and 390, no console errors, endpoints 200, ticks and grading running (last tick 00:31 UTC). PR #5 merged at 23:52 UTC Nov 25, after the 21:20 slot, so the first Q16 run is the 01:15 UTC slot (World, Vietnam), audited by a check-in.
- Found in the Nov 25 21:20 runs (read-only GETs of `/api/digest`): Google News still 429 on every Google feed (now all day); US had 15 headlines (NPR 10, CNBC 5); every World story had 1 outlet; a BBC story in BBC World and BBC Business counted 2 outlets; market links with no real tie (Europe's protests "contribute" to the FTSE's fall, Iraq's court ruling "keeps oil traders attentive"); "why it matters" repeated "what happened"; the meta line said "60 stories" for 60 headlines.
- Fixed (each with a regression test in `scripts/v19/audit2-*.ts`): `Feed.outlet` (one publisher = one outlet); World adds NPR World and CNBC World, US adds BBC US & Canada, NPR Business, NPR Politics, CNBC Top News (hosts production already answers; URLs not checkable from the sandbox, so check `feedErrors` after the deploy); Google back-off 30 min → 6 h while it keeps refusing; prompt rules for market links and "why"; concept labels cleaned (`conceptTerm`); `runStories` ranks once (`pickForRun` returns its candidates, `bigStoryPlan`); English meta line "{n} headlines".
- First Q16 run audited (01:15 UTC Nov 26, World 01:17 and Vietnam 01:16, Gemini 3.1 Flash-Lite): every new card has `importance`, 5 important + 2 interesting, no filler (World: Hormuz traffic down 40% after tanker attacks, broad US tariffs, Taiwan's tariff deal, Netanyahu case, US storms; NASA asteroid and a weight-loss drug study as interesting). Every number traces to the input; past ids resolve (Hormuz → israel-iran-strike-2025-06-13, tariffs → yields-spike-2025-04); Vietnam is written in Vietnamese. Google News answered this time (no feed errors), so its refusals come and go.
- Found: (1) market links to companies no report names: Apple's iPhone story → FPT ("not directly related"), Taiwan's tariff deal → TSMC, a Wegovy study → Novo "despite"; fixed with a code guard: a company's shares need a report naming the company (`alignMarkets` with the story, `isMarketWide` in `symbols.ts`); whole markets stay the prompt's call (the new prompt rule). (2) The asteroid card counted BBC Science + BBC World as 2 outlets: the `Feed.outlet` fix. (3) Vietnam still showed 3 cards from before Q16 (no `importance`, kept while under 12 h old), among them PNJ's executive pay with an invented cause ("up because of the pay news"); they age out by about 13:00 UTC today, so no code change.
- Not verified: the new feed URLs from production; the prompt changes on a real model (no keys in the sandbox).
- Later: one event reported by different outlets in different words stays in separate clusters, so outlet counts are low; the picker's `relatedStories` could add a related story's outlets to the kept one's score (it inherits relatedStories' false positives, so measure first). Pre-existing: the three shared sections' parallel fetches read and write `news:cool` without a lock (a lost update only shortens a rest).

**Final check (Nov 26, branch `v19-final`): did v19 go as planned?**
- Plan coverage: fix plan 1-10, design Q1-Q11, stories Q12-Q19 and audit rows 1-30 each map to a commit and a test (`scripts/v19/row*.ts`, `d*.ts`, `f-*.ts`, `audit*.ts`); row 22 was folded into D5, row 1 is phase A (tests and CI). Nothing planned is missing.
- Review coverage: v19a and D6 onward were reviewed with review-code + thermo-nuclear; `src/lib/stories/*` (D1, D5) was re-reviewed with the skills in audit 2. Not yet reviewed with the skills: `news.ts` (row 23, D9, the back-off) and F1 (catch-up, email, Ask AI). Reviewed now; found and fixed:
  1. My Interests called `fetchFeeds` once per interest in parallel: a refusing host (Google) was asked once per interest before its rest was written, and the calls raced on `news:cool`/`news:strikes`. Now one call per set (`interestFeeds`, `Feed.tag`).
  2. Finnhub items skipped the parse-time guards RSS items get (http(s) links, capped title and summary) and one item without a headline dropped the ticker's whole reply. Now both go through `newsItem`.
  3. Ask AI's top-news suggestion used one variable for two meanings (a market label or an interest id); now `topNews` returns the title and the name.
- Architecture: the TS files are split (row 30; the "sections.tsx 644 lines" note above is from before the split, the largest part is now 209 lines). The one file over 1,000 lines was `globals.css` (1,150 before v19, 1,218 after): split at its own top-level banners into four parts imported in order by `layout.tsx`. Verified: the parts concatenate byte for byte to the old file, and both builds serve the same 814 CSS rules in the same order (read from the browser). It is still grouped by round (v3, v4, v16) inside the parts; regrouping by feature would reorder rules, so it needs a pixel check with seeded v19 story data first (later).
- Not changed (known, low impact): the three shared sections' parallel fetches can still race on `news:cool` (a lost write only shortens a rest).
- PR #6 deploy check (02:46 UTC, read-only GETs): live (US lists BBC and NPR, each publisher one outlet). Live headlines: World Al Jazeera 25, BBC 24, CNBC 11; US CNBC 29, BBC 17, NPR 14 (was 15 headlines in all); Vietnam 4 outlets. No digest `feedErrors`. NPR World and Google items are missing from World's live list at 02:46; `/api/news` doesn't expose feed errors, so check the 08:10 World digest's `feedErrors` for NPR World (1004). Browser at 1440 and 390: news-first layout, no console errors.
- US 02:15 run (Gemini 3.5 Flash-Lite, 74 headlines): 5 important + 2 interesting with `importance`, no numbers to trace, "why" states the consequence (the new prompt rule works), company links name the company. 4 of 5 important cards are about Nvidia (export rules, Trump-portfolio trades, Fed signals, congressional questions): different events, so the owner's rule (same company plus a shared distinctive word = one subject) keeps them. Open for the owner: cap cards per company per run? Also a gap of the same class: company names (Nvidia) don't count as codes (NVDA), so the same event about one company in English needs 3 shared words; not seen causing a duplicate yet, measure before changing.
- CI on PR #7 failed v14test once: a reader polled `ib:<hash>:last` while a background catch-up rewrote it, and the local file store returned null (`fs.writeFile` empties the file before writing). Fixed: `setJSON` writes a temp file and renames it into place; `scripts/v19/final-store.ts` (16 of 50 reads were null before, 0 after). Production uses Redis (atomic SET), so only tests and local runs were affected.
- Tests: `scripts/v19/final-news.ts` (fails on the old code at the Finnhub link guard); `row02-safe-area` reads the stylesheet parts.

**Recheck (Nov 26, branch `claude/vibrant-brown-vax9li`): did the overhaul go as planned?**
- Plan coverage re-checked against `docs/AUDIT-v19.md` and the decision lists above: every row and decision maps to a commit and a test; the audit's untested items (ukey isolation, touchUser, rulesVariant, gradeAll throttle, the tick chain) are covered by `row28-coverage`, `row08-14-scheduler` and `budgettest`. Review coverage: every v19 file was reviewed with the skills by the end of the final check.
- Architecture: one runtime import cycle was left: `pipeline.ts` ↔ `predictions.ts`, hidden behind a late `await import("./predictions")` in `runAlerts`. Fixed: `coverage`/`marketData`/`marketTtl` moved to `src/lib/market-data.ts`, `alignAction` and `SHARED_CALLS` to `track.ts` (they are about calls); `predictions.ts` no longer imports the pipeline and the pipeline imports it statically. Tests moved to the new modules (v14test, v17test, vntest, row04). New guard `scripts/v19/final-import-cycles.ts`: fails on any runtime import cycle in `src/` (type-only imports don't count, dynamic local imports do); it failed on the old code with `predictions > pipeline > predictions`. The 9 cycles madge still lists are all type-only.
- Docs: two stale open items removed (FOMC 2027 is in `calendar.ts`; the strip shows the regular-session price with after-hours apart since row 4); CLAUDE.md code map has `market-data.ts`, and the pipeline paragraph says it runs the story job (it said `analyze()`).
- Production (read-only GETs, 04:01 UTC): all 19 slots of the last 24 h `done`, grading clean (last pass 03:31), ticks every 15-30 min, `holidayGaps` empty, the three digests 200 with 7 cards each and no feed errors. NPR has no item in World's live list (60 newest: Al Jazeera 15, BBC 14, CNBC 11): the list keeps only the newest, the story run reads every fetched item, and NPR is unreachable from the sandbox, so whether NPR World feeds stories is checked on the 08:10 World run (check-in).
- Verified: `npm test` (20 suites) twice, typecheck, both builds. Not changed (known, low impact): the `news:cool` race between the shared sections' parallel fetches; the stylesheet's grouping by round inside its four parts.
- PR #9 merged (f7f64bb); deploy check at 04:13 UTC: endpoints 200, every slot done, page at 1440 and 390 with no console errors; a tick after the merge is re-checked at 04:30.
- **Owner decision (Nov 26): at most 2 cards per company per run** (the US 02:15 run had 4 of 5 important cards on Nvidia). Shared sections only; My Interests keeps every card about a followed company. A story is about a company when one of its headline titles names a single-company ticker of the snapshot (code or name via `headlineMentions`; indexes, funds and futures don't count). Applied twice: the model's candidates (so the freed places go to other stories before the AI call) and the shown cards (older kept cards count too; a pinned big story counts toward the cap). No extra AI calls or tokens. Replayed on the real US 02:16 run: the Nvidia cards ranked 3rd and 4th drop. Test: `scripts/v19/final-company-cap.ts` (fails on the old code). Limit: a company outside the snapshot (not on the strip or in a market group) isn't recognized.

**Public docs (Nov 26, owner answers: 1 B, 2 A, 3 A, 4 A, 5 A, 6 A, 7 yes)**
- Owner: an About page for site visitors (1 B), plus the repository docs for public readers: internal notes kept and moved to `docs/dev-notes/` with private report links removed (2 A), MIT license (3 A), the live site linked in the README (4 A), an English README and a short Vietnamese one (5 A), screenshots retaken (6 A), a secret scan of the history (7).
- Built: `/about` (English, and Vietnamese at `?lang=vi`; the footer links it, with `?lang=vi` for Vietnamese readers; label `foot.about` in all 8 languages); README rewritten for the news-first product (story cards, how the AI is kept honest, a Mermaid diagram, setup, limits) and `README.vi.md`; `LICENSE` (MIT, EliteVanor), `CONTRIBUTING.md`, `SECURITY.md`; `docs/dev-notes/README.md`; the privacy page now lists saved Ask AI chats (30), time zone, per-address request counts (IP or IPv6 /64, expire within a day), translation text sent to AI providers, alert emails only to the sign-in address; terms mention story cards; both dated Nov 26.
- Screenshots retaken from the live site, signed out (World light, US dark, Vietnam phone dark in Vietnamese, the S&P 500 sheet, the track record, catch-up); the palette and desktop catch-up shots were dropped.
- Found while taking them and fixed: catch-up's first card repeated the big picture's first line (the pipeline stored it as `analysis.headline` and again as `analysis.summary[0]`; the morning email and Ask AI's context repeated it too). `analysis.summary` is now the rest of the big picture; stored digests keep the repeat until their next run.
- Secret scan (the classifier refused running a downloaded gitleaks binary): every commit of the full history (234) searched for key patterns (Groq, Gemini, Anthropic, OpenAI, Resend, GitHub, Slack, AWS, Google OAuth, private keys, Upstash URLs, assigned secret variables): none; only `.env.example` is an env file; no real email address in any diff; commit authors are noreply addresses.
- Owner to do: switch the repository to public in GitHub settings, and turn on private vulnerability reporting (Settings → Security) so `SECURITY.md`'s instructions work.

**Story design decisions (owner, Nov 20, grilling round 2, all as recommended unless noted)**
- Q12 grouping: word matching with no AI, Unicode-aware (Vietnamese accents) plus character trigrams, within one language only.
- Q13 a story keeps its id while it shares headlines with the previous tick's story (id from its earliest headline); re-explained only when it gains 3+ new outlets or its card is over 12 h old.
- Q14 one AI call per briefing run writes the story cards, "The big picture" (3 lines), movers' reasons and the "what to watch" line, replacing today's briefing call (no extra requests per slot); stories with a fresh cached card are left out. On a fallback to Groq (~8k tokens/minute) the lowest-ranked stories are left out whole (e.g. 7, 5, 3), never single headlines inside a story; left-out stories keep their previous card or wait for the next run.
- Q15 concept cards: a second small call right after, same tick; max 10 new a day app-wide; cached for good.
- Q16 ranking: outlet count + today's move of a market it mentions (our data), top 10 to the model for an importance score. **Owner: keep 2 interesting stories (Q16b A): 5 important + 2 interesting = 7 per shared section per run** (replaces decision 7's 6).
- Q17 add 2-3 free science/culture RSS feeds per section, each checked from the cloud first.
- Q18 big story: a new story reaching 4+ outlets within 30 min with no card gets one at the next 15-min headline tick, max 6 extra calls per section per day.
- Q19 past-event library: a research draft of ~50 entries (date, what happened, measured move + source link, what's different) is being written now; the owner reviews it before any card can cite it.

**Handoff (Nov 20)**
- Goal: v19 overhaul, news first, on `v19-overhaul`.
- Decisions: this section (fix plan, Q1-Q11 design, Q12-Q19 stories).
- Done and merged on the branch: phase A, rows 2, 3, 5 (see Progress). Being built in worktrees (each reviewed with review-code + thermo-nuclear before merge): row 4 quote module (also 6, 7, 15); row 9 holidays 2026-2027 + FOMC 2027; rows 8, 10, 12, 13, 14 + Q11; rows 16-20 security incl. the AI ceiling. Past-event library draft in research.
- Ruled out: Next 16 this round, Upstash changes before measuring, full-article fetching, past events from model memory, cross-language grouping (Q12), one AI call per story (Q14).
- Open items: owner reviews the past-event draft; after v19a merges are reviewed, ask the owner before merging v19a to `main`.
- Next step: merge the four builders' work after review, stress test v19a on real data, ask to merge v19a; then design the story module interfaces (clustering, explainer + library, story job + store) and build v19b (D then E: rows 21-24, story cards, page order, rows 25-30).
- Skills to load next: how-i-work, how-i-think, codebase-design, review-code, thermo-nuclear-code-quality-review; grilling for any new decision.

**Audit (Nov 19)**: report (private, not published), working notes with file:line in `docs/AUDIT-v19.md`. Baseline: typecheck passes; `selftest` and `vntest` fail on the real clock (test bugs), and `npm test` stops at the first failure so 17 suites don't run; no CI; `npm audit` highs not reachable (postcss build-time, nodemailer in an unused Auth.js provider).
- Causes of the reported problems: (a) `black-translucent` + `viewport-fit: cover` in `layout.tsx` with no `env(safe-area-inset-top)` on `.topbar` (`globals.css:171-178`); (b) Nasdaq 1-day uses after-hours `lastSalePrice` and an unreliable previous close (`chart.ts:157-158`), the chart header follows the selected range (`LiveChart.tsx:342`), the strip overlay drops `stale` (`strip.ts:36`); (c) the page loads briefings only on mount (`page.tsx:126`), My Interests is never pre-translated (`scheduler.ts:205`).

**Row 5 (translations, fix-plan items 4-5): what runs and what it costs (estimates, not measured on real briefings)**
- My Interests briefings are pre-translated after each refresh into the languages of the set's followers seen in the last day (never English); the first 04:35 UTC slot reaches every user's set (5 a day).
- Budget (recommended, owner decision pending): pre-translation may use `PRETRANSLATE_DAILY_TOKENS` (default 50,000, 25% of qwen's 200K) a day, counted from the models' real usage; the admin's set goes first, then the sets with the most followers; beyond it, the briefing is translated on first read. One translation is about 4 chunks, about 6.7k tokens and 4 requests, so the cap is about 7 translations (about 28 requests) a day. Shared sections' Vietnamese is about 14 translations (about 94k tokens, 56 requests) a day, so qwen runs at about 72% with the cap fully used; the rest spills to Flash-Lite only when qwen is cooled down.
- Pacing: chunks are paced by reserved tokens per minute (`GROQ_TPM` x 0.94: two chunks of about 3k fit). The scheduler's pre-translation waits for the next minute (it has 120 s and no reader). A reader waiting on `/api/translate` never waits: a chunk over the minute's tokens goes to Flash-Lite at once (3.5, then 3.1; counted in their request usage), so a 4-chunk briefing finishes in one call: 2 chunks on qwen (about 3.3k tokens) and 2 Flash-Lite requests per on-read translation (when `GEMINI_API_KEY` is set; without it the reader path waits like the scheduler). The route stops starting chunks after 50 s (finished chunks are kept, retry after 2 min).

**Handoff**
- Goal: v19 overhaul, news first, on `v19-overhaul`.
- Decisions: above.
- Changed files: `CLAUDE.md` (goal line, compaction note), `docs/HANDOFF.md` (goal, prediction times fixed, this section), `docs/AUDIT-v19.md` (new). No code changed.
- Ruled out: Next 16 upgrade this round (own round after CI); acting on the Upstash quota before measuring; timing-safe password compares; full-article fetching; past events from model memory.
- Open items: none from the owner (grilling finished: two rounds on the news design, one on the fix plan). The owner reviews the past-event library when it is drafted.
- Next step: run `improve-codebase-architecture` (with `codebase-design`) to design module shapes for the story pipeline (group, rank, explain, concept cards, analog library) and for row 30, then build v19a (phases A → B → C, see the report), ask to merge, then v19b (D → E), one fix per commit, pin behavior first, regression tests in `scripts/v19test.ts`, `review-code` + thermo-nuclear per fix. Count AI tokens and calls per day for the story and concept cards before building them. Stress test on real data (`invest-helper` environment for market hosts), docs, ask before merging.
- Skills to load next: how-i-work, how-i-think, improve-codebase-architecture, codebase-design, review-code, thermo-nuclear-code-quality-review; debugging for bugs; better-interface for UI.

## v19 row 9 (holidays and early closes, Nov 20 2026)

What changed: one table, `src/lib/holidays.ts` (per exchange and year: closed weekdays, early closes with local time, `provisional` dates, source URLs). Wired into `markets.ts` (trading days, `dailyTarget`, `nthWeekday(date, n, tz)`, `closeUtc`/`sessionClosed` with early closes, `preDeadline`, `lastFinishedSession`), `timetable.ts` (a prediction slot does not exist on its market's holiday), `track.ts` (holiday daily call closed at once; weekly end skips holidays), `predictions.ts` (weekEnd and gradeDate), `market.ts` (`freshenQuotes`: an early close ends the session at that time, so an after-hours print can't be the close; previous session skips holidays), `marketTime.ts` (the open/closed clocks) and `llm/prompt.ts` (market phase text). FOMC 2027 added to `calendar.ts` (decision days from the Fed's revised schedule of Nov 12 2026: Jan 27, Mar 17, Apr 28, Jun 9, Jul 28, Sep 15, Nov 17; Oct 26-27 is strategy-only). Test: `scripts/v19/row09-holidays.ts`, including the year guard (`holidayGaps`): from Dec 1 2027 it fails until 2028 tables exist.

How the dates were checked: the exchanges' own sites were not reachable from the build sandbox, so every date comes from search results that quote the official pages (NYSE Group's Dec 2025 release, JPX calendar, HKEX circulars CT/075/25 and CT/077/2026, gov.hk gazette lists, Deutsche Boerse's 2026 calendar, Euronext's calendar pages), cross-checked where a second source existed. **Someone should open each source URL (listed in the table's comments) and tick off the provisional dates.**

Provisional (treated as closed or early, but not confirmed on the exchange's own notice):
- HOSE 2027, all but Jan 1: Tet Feb 4, 5, 8, 9, 10 (government 7-day break Feb 4-10; some sites still show a longer variant to Feb 14), Hung Kings Fri Apr 16, Apr 30 and Mon May 3, National Day Thu Sep 2 and Fri Sep 3. HOSE/HNX normally publish these about a month ahead.
- HKEX 2026 half days Feb 16, Dec 24, Dec 31 (usual pattern; only seen on third-party calendars). 2027 half days (Feb 5, Dec 24, Dec 31) are in HKEX's circular.
- LSE Dec 24 and Dec 31 12:30 early closes (2026 and 2027): LSE's business-days page was not readable; two calendar sites and Cboe Europe agree.
- Xetra 2027 closures (Jan 1, Mar 26, Mar 29, Dec 24, Dec 31): Deutsche Boerse's standing rule; its 2027 PDF was not seen. Euronext Dec 24 close time 14:05 Paris (the usual time, not read from the calendar).
- JPX Sep 23 2027 (autumn equinox, by the Act on National Holidays).
- Also unchecked: NYSE option-only hours (13:15), FOMC Nov 17 2027 having projections (the code adds them by month, so it doesn't).

Review fixes (same day): the year guard now tests the real clock (the test pins the clock after capturing it) and `/api/status` carries `holidayGaps`; mid-day runs are dropped when under 2 h of session remain (HK half days, US Nov 27/Dec 24) and a mid-day deadline never passes the close; Europe runs when London or Frankfurt trades and calls on a closed exchange's ticker are dropped; oil and gold use a CME calendar (Thanksgiving is an early close, not a closure; CME's early times are third-party, provisional); Euronext Dec 31 half days added (provisional); catalyst reminders skip NYSE holidays and no morning email on one. Price alerts still run on holidays (no AI).

Known limits: calls stored before this change keep their stored `endDate` (a weekly call made Nov 23 before the table was deployed ends Nov 27, not Nov 30). The US mid-day prediction slot still runs at 12:00 ET on Nov 27 and Dec 24 (one hour before the early close). Oil and gold use New York's calendar although CME has its own holiday hours. The price-alert window is still weekday-based (a wasted tick on a holiday, no AI).

## Session summary, Nov 17 2026 (v18)

One long session; the details are in the v18 section below.

**Goal (unchanged):** catch up on market news fast and act on it, on free tiers only. Briefings explain; predictions make the graded buy / hold / wait calls; the track record grades every call at its market's close and feeds the record back to the model.

**Rules set this session (owner)**
- Predictions are a separate AI job; briefings make no calls. Two runs per market per weekday (before market, mid-day), each run predicts only its own market (World split into Japan, China & HK, Europe, US stocks, oil, gold); interest sets split into US and Vietnam parts. Weekly calls only from the before-market run. No predictions on weekends.
- Grading: daily at that day's close on the ticker's own exchange (mid-day from the price at that moment); weekly at the 5th trading day's close (holiday: the previous session); holiday weekday = "market closed, not graded"; graded within the hour (provisional), re-checked against the official close.
- Every prediction uses the latest data (latest close; live price during the session); otherwise "unavailable" with the reason, never stale. Calls on a non-benchmark ticker need a headline naming it.
- Prediction times are in each market's local time, starting 75-120 min before the open; briefings every day (US 5 a day, weekends at the weekday rate).
- Models: predictions on gpt-oss-120b (falls back to Flash-Lite and 20b, then one retry; never invented), briefings on Gemini Flash-Lite first.
- Headlines: shared sections every 15 min without AI; an interest set every 30 min only while someone reads it, and at once when they sign in or come back.
- Time zone setting (device default, every time labeled; charts stay in exchange time).
- Workflow: anything that can only be checked later (a deploy, a close, the next tick) is a scheduled check-in, never a wait or poll inside the session.

**What changed:** v18-docs merged; v18 built (predictions job, local-time timetable with per-item deadlines and two lanes, track record phases/weekly/closed/provisional/by-day stats, live headlines, time zones, Predictions card, AI use in the Status panel); latest-data layer (Eastmoney intraday for Nikkei, Hang Seng, DAX, FTSE, Euro Stoxx, S&P, Dow, oil; `freshenQuotes` for late closes; same-hours ETF moves for US-hours mid-day starts); stress-test fixes (Nasdaq fills, caps, Eastmoney reliability, futures dating, provisional grades); production fixes (phantom late slots, stored audit inputs, headline guard for extra tickers).

**State at the end:** `main` = v18 (c0b9d72) live; headlines refresh every 15 min; first real predictions ran (Japan, China & HK, Vietnam mid-day) from live prices; scheduled check-ins at 08:35 UTC (first graded closes, Europe's before-market run) and 22:20 UTC (US runs and grading). Open items are listed at the end of this file.

## Session summary, Nov 16 2026 (v13 to v17)

One long session; each round has its own section below.

| Round | What it did | Key files |
|---|---|---|
| v13 | Scheduled refreshes didn't run (GitHub dropped the schedules; the legacy Vercel cron never fired). Replaced by one timetable in code and a tick endpoint that any poker can call; Vercel Schedules (every 15 min), cron-job.org (every 30 min, emails on a late slot) and GitHub (every 3 h) poke it. Idempotent slots, late-slot 503s, public schedule report. | `timetable.ts`, `scheduler.ts`, `api/cron/tick`, `vercel.json`, `refresh.yml` |
| v14 | Scheduled interest refreshes only for users seen in the last day, with a catch-up briefing for returning users. Refactor for readers: `pipeline.ts` split into `interests.ts` / `briefings.ts` / `pipeline.ts`, `v3.tsx`/`v4.tsx` into feature files, `i18n.ts` into one file per language, one date helper, dead code removed, `.env.example` rewritten and guarded by a test. | `interests.ts`, `briefings.ts`, `dates.ts`, `i18n/`, `.env.example` |
| v15 | `page.tsx` (883 lines) split into hooks and frame components, pixel-identical to before; README rewritten with fresh production screenshots; stock-page range tiles fixed. | `components/shell/*`, `README.md` |
| v16 | Track record that teaches the model: grading on each exchange's own close (hourly in the tick), volatility-scaled flat band, skill vs "always up" with a Wilson range, Brier, results by action, calibrated confidence with the raw number recorded, redesigned sheet. Sidebar and Ask AI dock slide and fold to rails; dark-mode native controls; account menu no longer clipped. | `track.ts`, `components/track.tsx`, `globals.css` |
| v17 | Up/down moves inside the band are "no result" (also retroactively); actions must agree with directions (prompt rule + `alignAction`). | `track.ts`, `pipeline.ts`, `prompt.ts` |

Production at the end of the session: v17 live; the scheduler ran every slot since the v13 deploy (Vercel ticks every ~15 min, cron-job.org every 30 min); the first real grades came in (7 Vietnam calls for Nov 16: up/down 2/5, "always up" 2/5, flat 1/2).

## v13 (branch `v13`, Nov 16 2026): a scheduler that runs

**Why scheduled refreshes didn't run.** GitHub dropped them: since Nov 15 only one of about 12 refresh slots fired (67 min late) and the price-alert workflow never ran (0 of 8 weekday slots by 15:25 UTC Nov 16), although both workflows were "active", the cron lines were valid and manual runs worked. Not a bot-actor issue (alerts.yml was last edited by the owner; the one scheduled run's actor was the owner) and not billing. It matches many 2026 GitHub community reports of schedules never or rarely firing on new private repos on the Free plan; GitHub documents that scheduled runs can be delayed or dropped under load. The legacy Vercel cron (10:30 admin interests) showed no invocations either, and Vercel now marks Cron Jobs "Legacy" in favor of Schedules.

**What changed (and what was removed).**
- One timetable in code (`timetable.ts`); `scheduledPerDay` counts from it, so the 120b reserve can't drift from the schedule again.
- `GET /api/cron/tick` (`scheduler.ts`): lock, alerts if due, one unit, chain to the next tick. Idempotent (skip anything written since 30 min before the slot, manual refreshes included), one retry 20 min after an AI failure, slots open until the next slot (max 6 h). 503 for an hour after a slot goes late.
- Pokers only poke on an interval: Vercel Schedules every 15 min Sun-Fri (`vercel.json`, about 2,500 of Hobby's 5,000 runs a month), cron-job.org every 30 min (owner sets it up, it's also the watchdog that emails), GitHub every 3 h (about 200 Action minutes a month instead of about 1,500).
- Removed: `refreshScheduled`, `AUTO_MIN_AGE_MIN`, `INTEREST_BATCH`, `INTEREST_ROUNDS`, the shell loop in refresh.yml, alerts.yml and `/api/alerts/check` (alerts run in the tick), the cron branch of `/api/refresh`, the legacy `crons` entry.
- Monitoring: `/api/status?schedule=1` (public, no secrets: last tick and its source, last 24 h of slots as done / partial / running / late / missed); a "Scheduler" row in the admin's Status panel (8 languages).

**Rejected:** an external cron dispatching the GitHub workflow (a third party holding a repo-write token, still GitHub's queue and minutes); QStash (works, but no failure emails and an unverified free schedule count, and Vercel Schedules does the same without a new account); one Vercel schedule per slot (15-min jitter would collide sections on Groq's per-minute limit, and the times would be duplicated); making the repo public (doesn't make GitHub's scheduler reliable, would publish the prompts and these notes).

**Verified on production (Nov 16):** the first Vercel Schedule tick fired at 16:35:02 UTC (the 16:30 run, 5 min of jitter) and, through the chain alone, wrote US 16:35:14, World 16:36:20, Vietnam 16:37:25 (all 120b, 65 s apart), then the interest set(s); the slot was marked done at 16:38:43. Only one set ran there (others fresh or not active); the report now shows set counts to confirm on the next slot.

**Verified offline:** `npm test` (new `v13test.ts`: timetable math, order, 65 s gap, skip rules, retry and give-up, lock, late/missed, alerts window, route auth and 503, public report), v5test now runs the multi-user grouping through the tick; typecheck; build with and without `AUTH_*`. A production build run locally: the tick answered in 36 ms, then one poke ran a whole slot (us, world, vn, the interest set) 65 s apart through the self-chain and stopped on its own.

**Not verified yet:** Vercel accepting the `schedules` block on Hobby and the chain on Vercel (checked after the merge with `/api/status?schedule=1`); cron-job.org until the owner sets it up.

**Owner setup (once):**
1. Make a long random secret (e.g. a password manager's generator, 40+ characters). This is `TICK_SECRET`. Don't reuse `CRON_SECRET`: `TICK_SECRET` can only poke the scheduler, which never spends AI twice.
2. Vercel → the project → Settings → Environment Variables → add `TICK_SECRET` (Production) → Save. Then Deployments → the latest production deployment → ⋯ → Redeploy (env vars apply on the next deploy).
3. cron-job.org → sign up (free) → Create cronjob:
   - URL: `https://investhepi.vercel.app/api/cron/tick?src=cron-job.org`
   - Schedule: every 30 minutes
   - Advanced → Headers → add `Authorization` with the value `Bearer ` followed by the secret (one space after Bearer). Method GET.
   - Notifications: on for "execution fails" and "succeeds after failure".
   - Save, then "Test run": expect HTTP 200 and `{"ok":true,"late":[]}`. 401 means the header or the Vercel variable doesn't match (or the redeploy hasn't happened).
4. Vercel → the project → Schedules: `tick` should be listed and active; the old Cron Jobs entry is gone. Its history shows each run.
5. Optional clean-up: delete the GitHub repo variable `INTEREST_ROUNDS` and any `INTEREST_BATCH` env var (both unused now). GitHub secrets `APP_URL` and `CRON_SECRET` stay.

## v14 (branch `v14`, Nov 16 2026): 1-day cutoff, refactor for readers

**Owner decision:** scheduled interest refreshes only for users seen in the last day (was 14). The failure case is a user back after 2+ days seeing an old briefing, so `/api/me` now refreshes it in the background when it's over 12 h old (one AI call, counted against `AUTOGEN_DAILY_LIMIT`) and the page waits for the new version. Price alerts still reach users seen in the last 30 days (no AI).

**Refactor (behavior unchanged, pinned by `v14test` first):**
- `pipeline.ts` (576 lines, four jobs) split into `interests.ts` (who follows what), `briefings.ts` (key layout, reading, saving) and `pipeline.ts` (build and refresh). Moved by declaration with a script; dependencies go one way (interests → briefings → pipeline).
- `v3.tsx`/`v4.tsx` (named after releases) split into feature files: `live`, `cards`, `alerts-tab`, `palette`, `setup`, `toast`, `catchup`, `portfolio`, `track`; `Toggle` joined `primitives`.
- `i18n.ts` (3,941 lines) became `i18n/<lang>.ts`; `en.ts` defines the keys.
- One `dayIn(timeZone, at)` in `dates.ts` replaced 8 copies of the same formatter (cached per zone). `ictDay` stays as a fast fixed-offset shortcut, and a test proves it agrees.
- One `background()` helper (run after the response) replaced two copies; model defaults live only in `models.ts` (`openai-compat.ts` had dead copies).
- Removed dead code: unused exports (`IconClock`, `IconInfo`, `playbookFor`, `isCron`, `vnPriceName`, `VN_CALLS`, `SECTIONS`, `getQuote`, `sharedLanguages`), unused imports, the unused language parameter of `currentInterestSet`/`currentCallsKey`/`loadHistory`, the legacy `lastRefresh:<s>` read.
- `.env.example` rewritten from the code (it still listed removed knobs and a wrong default, and missed 12 variables); `v14test` fails if code reads an undocumented variable (checked by removing one).
- CLAUDE.md: code map and a map of what each test suite covers.

**Bugs found on the way:** `vntest` failed every evening between 17:00 and 24:00 UTC: its mock put "today's session" in the 30 minutes before now, which crosses Hanoi midnight. Real sessions never do; the mock now ends sessions at 07:00 UTC. The setup checklist still told admins to add GitHub secrets for the scheduler (8 languages fixed). The Status panel showed slot ids (`wd-0115`); it shows times now.

**Verified:** `npm test` (15 suites), typecheck, `tsc --noUnusedLocals` clean, build with and without `AUTH_*`; local production build in Chromium (wide and phone): home, command palette, Settings → Alerts / Holdings / Status, tab switches, no console errors (the only 404 is Vercel Analytics' script, which exists only on Vercel).

**Not verified:** the catch-up on production (needs a signed-in user who was away); the new files on Vercel until merged.

**Later (not done, ranked):** split `page.tsx` state (878 lines) into hooks (high UI risk, wants a visual check with the owner); split `chart.ts` (554 lines) by source; rename test suites by feature instead of round (the test map covers it for now).

## v15 (branch `v15`, Nov 16 2026): page.tsx split, README rewritten

**page.tsx (883 → 518 lines).** Its ~30 pieces of state and 20 effects now live in named hooks in `src/components/shell/hooks.ts` (viewport and wide layout, saved tab, collapsing title, briefing polling, rule-based copies, translate-on-read, new-headline dots, refresh-button state, shortcuts). The frame (top bar, sidebar, tab bar, footer, skeleton) moved to `shell/chrome.tsx`, the price strip's merge logic to `shell/strip.ts`. Removed duplication: the section-icon mapping (2×), the "99+" badge (5×), the refresh button (2×), the side cards (written once for phones, once for the desktop rail). Shortcuts read the latest handlers through a ref instead of a 12-item dependency list.

**Verified:**
- Pixel comparison against the old page: 15 views (phone: 4 sections; wide: 4 sections, track record, palette, folded sidebar, hidden dock, shortcuts), same seeded data, frozen clock, animations off. 14 identical, 1 differs by 4 pixels, the same as two runs of the old code.
- Interactions in a real browser: theme toggle (D), dock hide/reopen (] and A), catch-up (C), "/" focuses the headline search, the phone's Ask tab, the phone title collapsing to the section name on scroll. No console errors.
- `v15test` pins the extracted logic: which symbols the strip shows, live vs snapshot (an ETF's live price never replaces a real index level), chart symbols, who sees Refresh and what it says (left, limit, wait).
- `npm test` (16 suites), typecheck, unused-code check, both builds.

**README** rewritten around what the app does instead of release history. Corrected stale facts: the scheduler (was GitHub calling `/api/refresh`), per-job model routing (was "Claude → Groq → Gemini"), real world levels from VNDirect and the Treasury (said indexes fall back to ETFs and US 10Y had no source), Nifty 50 (said Sensex), one language setting (said a separate briefing language), 5 Vietnam runs (said 2). New screenshots taken from production as a signed-out visitor (real AI briefings); the four that need sign-in (alerts, Ask AI, morning email, watchlist) were removed rather than kept with the old "Invest Helper" name.

**Bug found and fixed:** the stock page's 52-week (and day) range overflowed its tile into "Volume" on wide screens (a `white-space: nowrap` rule from v4). Ranges may now wrap at the dash; previewed on the production page with the rule injected.

Signed-in views checked too (multi-user build, fake sessions): the admin and a regular user on wide and phone get My Interests, the holdings card, Ask AI and the Refresh button (the user's shows 5 presses left), no console errors.

**Not verified:** a real Google sign-in after the refactor (production, after merge).

## v16 (branch `v16`, Nov 16 2026): track record that teaches the model, panels that slide, dark-safe controls

**Owner decisions:** macOS-style toggles (sidebar top-left, chat top-right, always in the same place), keep the icon rail, refine the glass look; flat calls graded on a band from each ticker's typical move; the track record must improve predictions over time (richer prompt record, "right x of y" on each call, confidence pulled toward the record once a level has 20+ graded calls, the model's own number kept); Hold/Wait scored apart from the up/down hit rate; grade within the hour after each close.

**Why everything showed Pending:** no session had closed since calls started on Nov 16 (US calls for Nov 16 need the official close VNDirect posts the next morning; the VN calls on screen were for Nov 17). Fixed on the way: grading used New York's clock for every market, so a HOSE close was graded ~12 h late; now each exchange's own close (+15 min), and the tick grades hourly.

**Track record:**
- Grading: exchange closes, ETF stand-ins on New York hours (grading one at the European close would have used a live price), volatility-scaled flat band, `band` stored.
- Stats: up/down hit rate with a 90% Wilson range, "always up" baseline and skill (research: directional accuracy alone overstates skill because markets rise more often than not), flat calls apart, Brier score, per horizon, per action (positive = the action paid off; Wait/Sell/Trim/Avoid earn the drop avoided), per ticker, pending with "graded in ...".
- Learning loop: the prompt gets all of the above plus an instruction to lower confidence where the record is weak; each call card shows "Right x of y at this confidence"; from 20 graded calls at a level the shown confidence moves toward the real hit rate (n/(n+20)), "AI said 75%, adjusted by its record"; the model's raw number is recorded so calibration keeps learning from the model.
- Sheet redesigned (summary card with range, skill and "Early data" under 30 calls; tiles; faded thin calibration buckets; result by action; waiting list; graded list). CSV export filename fixed (it was literally `investhepi-calls${...}.csv`).

**UI:** both side panels slide with a spring (0.45 s, off with reduced motion): the shell keeps three columns, the dock stays mounted and folds to a 56px rail with its reopen button where the close button was, the sidebar's toggle moved top-left and icons don't move while labels fade; no floating Ask button on wide screens. Dark-mode native controls: `<option>` colors (the owner's white language menu), themed thin scrollbars (the sidebar's light Windows scrollbar), autofill. The sidebar account menu opens upward and floats above the page (it was cut off).

**Verified:** `npm test` (17 suites, new `v16test`), typecheck, unused-code check, both builds; in Chromium: dark mode on a light system (option colors computed as #1C1C1E / #F5F5F7, scrollbar color), a sidebar mid-animation frame, both rails folded, the dock reopen button in place and working, the account menu inside the window, the track sheet with seeded calls in English and Vietnamese, wide and phone, light and dark; the CSV header.

**Not verified:** Windows' native select popup itself (headless Chromium can't screenshot OS popups; the computed option colors are what Chrome on Windows uses); real graded calls (the first arrive after the Nov 16 US close is posted and the Nov 17 HOSE close).

## v17 (branch `v17`, Nov 16 2026): no-result moves, actions that match the call

From the first real grades (7 Vietnam calls, Nov 16): HPG "up" moved exactly 0.00% and was marked wrong; VHM was called "down" with the action "Hold".
- An up/down call whose move stays inside the ticker's flat band is now graded as **no result** (`noResult`): not a hit, not a miss, not pending. The sheet shows "–" and "{n} moved less than the ticker's usual range: not counted"; the prompt is told the count. Calls graded before v17 are converted on the next grading pass (production's HPG call included).
- **Actions must agree with the direction.** Prompt rule: up → Buy/Add/Hold/Wait, down → Sell/Trim/Avoid/Wait (Hold only for a position the investor holds), flat → Hold/Wait. Code backstop `alignAction` in `pipeline.ts`: up + Sell/Trim/Avoid → Hold, down + Buy/Add → Wait, down + Hold → Wait unless positions were given; the model's own action is kept in `aiAction`, and the shown action is what gets recorded and graded.

**Verified:** `npm test` (18 suites, new `v17test`: no result for a 0.00% move, the retroactive fix, never stuck pending, stats and prompt text, `alignAction` cases, a full refresh where the mocked model answers "down + Buy" and readers see Wait), typecheck, unused-code check, both builds.

**Not verified:** on production until merged (the HPG call should flip to no result at the first hourly grading after deploy).

## v18 (branch `v18`, Nov 17 2026): predictions apart from briefings, time zones, weekend briefings, live headlines

Plan and decisions: `docs/PLAN-v18.md`. One change during the round: the owner asked (Nov 17) for each market to have its own two predictions that predict only that market, after I flagged that Europe's 07:30 UTC run lands after London's open in summer. So World runs per market (Japan, China & HK, Europe, US stocks, oil, gold: 12 runs a weekday instead of 8) and prediction times are written in each market's local time, so summer time can't move a before-market run past the open.

**What changed**
- **Predictions** (`predictions.ts`, `llm/predict.ts`, `markets.ts`): their own prompt and schema, one market per run, the live price at the time for mid-day runs, `pred:<scope>` storage, translations on read (Vietnam pre-translated into Vietnamese), alerts after interest-set runs, `/api/predictions`. Briefings lost their calls and the track record in their prompt (smaller prompts, Flash-Lite first).
- **Timetable and scheduler**: briefing slots every day; prediction slots in local time with `tz`; each item has its own deadline (before market: the open; mid-day: 90 min; briefings: the next run of the same briefing); two lanes (predictions, briefings) each 65 s apart; headline refresh in the tick. `vercel.json` and refresh.yml now poke every day (Saturday briefings).
- **Track record**: phases (`:d` before market, `:m` mid-day, `:w` weekly), weekly end date and holiday rule, `closed`, mid-day calls measured from the price then (`baseChg`) or kept out of the headline without one (`noLiveBase`), stats by independent ticker-day (`rateByDay`), by phase; rows show when made and when graded.
- **Headlines**: `news:<section>` refreshed every 15 min; `news:ib:<hash>` every 30 min only while the set is being read (`news:active`, marked by the page's 5-minute `/api/news` polls), and at once for a reader back to a stale list; per-host 30-min rest after a 429/503; the page shows the live list with "Key" by id.
- **AI use in the Status panel** (admin): per model, today's tokens or requests against the free allowance, what it's for, and any cooldown (it was only in `/api/status` before).
- **Time zone setting**: Settings → Appearance & language → Time zone (Automatic, Hanoi, New York, UTC, then every zone with its offset), saved per account and device; briefing, history, prediction, track-record, status and banner times follow it with the zone named, plus "your time" next to market times when they differ.
- **UI**: the Predictions card under the briefing; catch-up, "since your last visit", Ask AI (suggestions and context), the stock page and the watchlist read predictions; the morning email lists them.

**Free-tier cost (counted)**
- gpt-oss-120b: 16 shared + up to 4 admin prediction runs a weekday. Real prompts built from live data on Nov 17: 2.3K-2.8K input tokens + 0.6K-1.8K reserved output (US before market, 8 calls, is the largest at ~4.6K). About 60-80K of the ~194K usable a day; the reserve (`reserveFor120`) keeps that much for them.
- Gemini Flash-Lite: briefings now start there: 14 shared + 6 admin a day, every day, plus 4 per active user; with 10 active users ~60 requests a day per model, of 500.
- qwen (translations): Vietnamese pre-translations of shared briefings rose from 11 a weekday (6 Sunday) to 14 every day, plus 2 Vietnam prediction translations a weekday (small). Other languages translate on first read; a section's predictions translate in one call.
- Headlines: ~1,350 feed requests a day for World/US/Vietnam, plus ~24 per hour (12 feeds every 30 min) for each interest set only while someone is reading it.
- Vercel Schedules: every 15 min every day = ~2,980 runs a month of Hobby's 5,000.

**Verified**
- `npm test` (19 suites, new `v18test`), typecheck, build with and without `AUTH_*`.
- Real data from the sandbox (`NODE_USE_ENV_PROXY=1`), fake AI only: every market's prompt built from live prices, technicals and headlines (VN prompt audited line by line: levels, dates and headlines all trace to the sources); prompt sizes as above; calls recorded with the right sessions (VN before the open → today; Tokyo after its close → next session; Hang Seng before 09:30 HK → counted from the previous close).
- Browser (production build, seeded data, frozen clock): wide and phone, light and dark, Vietnamese and the other 6 languages on World; the Predictions card, the track sheet (made/graded labels, closed, uncounted), the time zone setting; no console errors except the expected translate 502 (no AI key here) and Vercel Analytics' 404.

**Found and fixed on the way**
- Nasdaq's daily history lags by hours (at 01:30 UTC Tuesday SPY's history still ended Friday while Monday was -2.3%); the prediction prompt now says "the <date> session's close isn't in the data yet" instead of passing an older close off as the latest.
- Graded-at labels showed close + 15 min of settling (15:00 for HOSE); they show the close (14:45) now.
- An expanded prediction stretched the card next to it; World's six markets now sit in a grid on wide screens without repeating the market name.

**Follow-up the same day (owner's notes)**
- **Latest data everywhere:** `freshenQuotes` fills a close the daily source hasn't posted yet from an intraday series (Eastmoney for indexes and WTI, the 1-day chart's last regular-session bar for US stocks/ETFs), checked against our previous close; briefings and predictions use it, grading doesn't (official closes only).
- **Intraday for Japan, China/HK and Europe:** new `eastmoney.ts` (researched from the sandbox: Eastmoney's trends2 answered for Nikkei, Hang Seng, DAX, FTSE, Euro Stoxx 50, S&P 500, Dow, WTI, with previous closes matching ours exactly for S&P, Dow, DAX, FTSE; its "NDX" is the Nasdaq Composite; Shanghai and KOSPI timed out; gold unreliable). It's a 1-day chart source, so the strip, live quotes and the chart sheet show the same live level. Rejected or not tested: Yahoo (refuses Vercel), Stooq/CNBC/Investing (bot checks), Nikkei's official CSV and stoxx.com files (couldn't be tested this session).
- **"Unavailable" instead of stale predictions:** a run whose benchmark lacks the latest close or a live price makes no AI call; the card says what was missing ("no live price for Hang Seng", "DAX's close for Mon isn't out yet"); retried once 20 min later. Calls on other tickers without fresh data are dropped. `noLiveBase` calls no longer come from mid-day runs.
- **Wider before-market windows:** Japan 07:30 Tokyo, China & HK 08:00 HK, Vietnam 07:45 Hanoi, Europe 06:30 London (75-120 min before the open; was 30-45).
- **Interest-set headlines** only while someone reads the set (see Product rules), **AI use per model** in the admin's Status panel.
- Network: the `invest-helper` environment got six market-data hosts (Eastmoney x2, Nikkei, HSI, STOXX, FT) for research; an automated check then blocked further outside requests from the sandbox, so Nikkei/STOXX/HSI/FT weren't tested.

**Stress test before the merge (Nov 17, 02:40 UTC, real data from the sandbox, fake AI only)**
- Freshness audit of every symbol each section shows (75): found 24 with Friday's close on Tuesday morning and 7 missing in a big batch. Causes and fixes: Nasdaq's intraday "previous close" field is unreliable (SPY read 754.37 at 01:30 and 757.12 at 02:45), so the check rejected good closes: Nasdaq fills now take the same provider's regular-hours bars without that check, plus a 25% sanity bound; a 24-symbol cap in the fill and a 30-symbol cap in the fallbacks were too low (now 48 and 40); Eastmoney failed intermittently, so requests go one at a time with one retry on network errors/5xx and the last good answer is saved; oil's futures session was dated wrong (a CME day starts 18:00 New York the evening before), which the previous-close check had caught. After the fixes: Vietnam, US and interest sets fully current except gold (no intraday source; VNDirect posts it by ~07:00 UTC, before the 12:30 run); World current except Shanghai, KOSPI, Nifty and FX pairs (dated daily closes).
- Every market's prediction run at that moment: Vietnam (mid-day, live from DNSE), Japan and China & HK (mid-day, live from Eastmoney), Europe and US (before market, Monday's closes filled) ran; gold was "unavailable" (no Monday close yet), as intended.
- Track record on production's real records (public CSV for VN, US, World) through v18 grading with real prices: old grades unchanged, all labeled before market; Monday's US and World calls had been pending 5+ hours after the close (daily sources post late), breaking "graded within the hour". Fixed: provisional grades from the intraday close (S&P, Nasdaq 100, Dow, SPY, QQQ, DIA, Nikkei, Hang Seng, oil graded at once), re-graded from the official close when it posts. Only Shanghai and gold wait for the official close.
- Mid-day for US-hours benchmarks without a live level (e.g. gold): the same-hours ETF's move today (GLD, SPY, DIA, QQQ, IWM, USO).

**Verified on production after the merge (read-only, Nov 17 02:52 UTC)**
- The new build answered `/api/predictions` 2 minutes after the push.
- Eastmoney reaches Vercel: `/api/chart?range=1d` for Nikkei, Hang Seng, DAX, S&P 500 and WTI all came back with `"source":"eastmoney"`, live levels and the right previous closes (e.g. Nikkei 58,956.67 vs 59,662.02).
- Found: the schedule report listed the past 24 h of new slot ids as late/missed (they never existed) and the tick would answer 503 for an hour; fixed with `TIMETABLE_SINCE` (slots before the cut-over aren't reported).

**Check-in 1 (Nov 17, 03:36 UTC, read-only)**
- Ticks run on v18: headlines refreshed at 03:30 (World, US, Vietnam: 60 each); the 02:15 US briefing ran at 03:01 on Gemini Flash-Lite.
- First real AI prediction: Japan mid-day at 03:01 UTC (12:01 Tokyo) on gpt-oss-120b, measured from the live Nikkei (58,956.67 = Eastmoney's live level), recorded as `2026-11-17:^N225:m` with `baseChg` -1.182; graded at Tokyo's 15:30 close.
- Audit: start point and "±2.8%" (typical day) trace to the data; the "20-day range high 66,929" couldn't be checked (production's technicals come from a different source than the sandbox's 65,712). Fixed for next time: each run's data block is stored and served at `/api/predictions?section=&inputs=1`; the track CSV gained phase, base_chg, no_result, provisional, closed and graded_on columns.

**Audit check-in (Nov 17, 04:51 UTC, read-only)**
- China & HK mid-day (04:16 UTC, 120b): start point 23,571.61 (-0.8%), downtrend and range trace to the data; Shanghai skipped (no live price), as designed. "RSI near 50" for 46 is loose but not invented.
- Vietnam mid-day (04:46 UTC, 120b): every start point, "≈1% below" level, RSI (32, 29) and the ±2.4% band trace to the data; track rows have phase=mid and base_chg.
- Found: the model added calls on BID, VND and PNJ "following the sector", though the prompt allows extra tickers only with a headline about them. Fixed with a code guard: a non-benchmark call is kept only if a headline the run saw names the ticker (BIDV and Novaland had one; VNDirect and PNJ didn't). Also: the stored audit input now includes the headlines, so headline-based reasons can be checked too.

**Not verified (at merge time)**
- ~~Eastmoney from Vercel~~ (works, see above). If Vercel can't reach it, Japan, China/HK and Europe before-market runs will mostly show "unavailable" (VNDirect posts their closes the next morning, after those runs), and their mid-day runs will too. Check right after the merge: `/api/chart?symbol=%5EN225&range=1d` should say `"source":"eastmoney"`.
- A real AI prediction (no AI keys in the sandbox): check the first production runs (prompt rules, calls per market, the action/direction fix) at the first slot after the merge.
- Mid-day live prices in production: Vietnam (DNSE 1-day chart), US ETFs (Nasdaq intraday), and Japan/China/Europe/S&P/Dow/WTI through Eastmoney if Vercel reaches it; otherwise those runs are "unavailable".
- The tick's headline refresh and the two lanes on Vercel (check `/api/status?schedule=1` and that `news:*` lists move every 15 min).
- Real graded weekly calls (the first weekly grades come 5 trading days after the merge).

## Dec 1 2026: concept chips, past-event matching, Vietnamese reply cut off

- Concept chips (owner 1A): a chip showed for every term the model listed, but at most 10 new concept cards were written a day app-wide, so most chips opened "not ready yet" (production had no card for "export controls"). Now a run writes concepts first and keeps chips only for written ones; the cap is 40 a day (`CONCEPTS_DAILY_LIMIT`; still one call per run, ~7K more tokens a day at most).
- Past events (owner 2A): entries matched only their exact headline phrases, so "Nvidia tightens AI chip export controls" missed both chip-export entries. `TYPE_TRIGGERS` in `past.ts` (English + Vietnamese words per event type) count as one hit; still at most 3 candidates, the model picks one or none; no new entries. Replayed on production's Dec 1 cards: US 1 -> 2 cards with a candidate (the Nvidia story), World and Vietnam unchanged.
- Vietnam briefing: Gemini's Vietnamese reply hit the 2,500-token limit and stopped mid-JSON ("Expected ',' or ']' ... position 6620"), so the run fell back. `explainMaxTokens("vi")` is 4,500; a cut reply now says "(reply cut off at the N-token limit)" in the admin note. Groq fallback for Vietnam has ~2K fewer prompt tokens, so `fitStories` drops more stories there.
- Test: `scripts/v19/concepts-past-match.ts`; `d7-concepts.ts` pins its cap test at 10 via env.

## Future additions

- Past-event library expansion (owner 2B, later): research about 20 verified entries for thin types (chip export controls 2, earnings beat/miss 1 each, currency shock 1, China stimulus 1, AI demand 1, jobs strong 1), each with an opened source, approved by the owner before going live.

## Open items / known gaps

- BLS release dates (CPI, jobs) return 403 to Vercel, so the calendar has no US macro releases; the AI was inventing dates (now told not to). Options: hardcode the BLS schedule yearly like FOMC (needs dates checked on bls.gov), or fetch it from GitHub Actions.
- Yahoo is blocked from Vercel and from GitHub's runners. Real daily levels now come from VNDirect and the US Treasury (see above); still missing: intraday for non-US indexes, Euro Stoxx 50, DXY, VIX, non-US listings (Samsung, Tencent, LVMH). The Treasury file hasn't been confirmed reachable from Vercel yet (BLS, another .gov site, refuses Vercel); check `/api/quotes?symbols=%5ETNX` after deploy.
- VNDirect's world closes are posted the next day, so Asian indexes in the 01:15 UTC run are one session old (labeled with their date).
- Nasdaq has no intraday data for share classes (BRK-B): those get no 1-day chart while Yahoo is blocked.
- Usage counters aren't atomic (two calls at once can undercount slightly); the 3% headroom absorbs it. Groq's daily reset time isn't documented; the tracker assumes UTC midnight.
- Gemini model ids `gemini-3.5-flash-lite` / `gemini-3.1-flash-lite` are assumed from AI Studio's names; override with `GEMINI_MODEL` / `GEMINI_FALLBACK_MODEL` if the API names differ (a 404 just falls through to the next model; check `aiUsage.lastError`).
- `/api/status` tells anonymous visitors which AI providers and services are configured (no secrets).

- Translations are covered by tests with a fake AI but haven't been checked with a real AI key; verify output quality on the live site.
- Holidays (v19 row 9): `src/lib/holidays.ts` covers NYSE, HOSE, JPX, HKEX, LSE, Xetra and Euronext for 2026-2027; Seoul, Shanghai and Mumbai have no table (weekends only; Shanghai's 000001.SS is the one benchmark that matters). A closure the table lacks still falls back to the old rule (closed once a later bar exists or 48 h pass). Still weekday-based: price-alert window (13:00-22:00 UTC weekdays), `predictionAlerts` date, VN30 expiry. See the v19 row 9 note for provisional dates.
- Shanghai (000001.SS) has no intraday source from the cloud: China & HK's benchmark is the Hang Seng, so Shanghai calls are dropped when its data isn't current.
- cron-job.org: if the owner's job runs on weekdays only, set it to every day (briefings run on weekends now). Vercel Schedules and GitHub were changed in the repo.
- Time zones: calendar event times ("14:00 ET") stay in their source's zone, labeled; converting them is a later step.
- Interest sets saved in Vietnamese before v8 get their first English briefing on the next scheduled run.
- Alert emails to other users need a verified Resend domain or Gmail SMTP (Resend's test sender only reaches the account owner).
- After v17's deploy: HPG's Nov 16 "up, 0.00%" call should flip to "no result" at the first hourly grading pass (~20:26 UTC Nov 16); check `/api/track?section=vn` (`direction.noResult` >= 1, up/down 2/4). VHM's old "down + Hold" keeps its action (the fix applies to new briefings only).
- First US grades: the Nov 16 calls need VNDirect's posted official closes (next morning, Asian time), then the next hourly pass.
- Not verified with real users: a real Google sign-in after the v15 refactor; the Windows native `<select>` popup in dark mode (computed option colors were checked, the OS-drawn popup can't be screenshotted headless).
- `docs/PLAN.md`, `PLAN-v3.md`, `PLAN-v4.md` are historical design notes from early versions; some details there are out of date (the README and this file are current).

## Nov 30 2026: sector heatmap freshness

- Bug: before the US open the Sectors card showed the last session's moves (Friday Nov 27, matched to the hundredth) with no label, so it looked stuck; a tile without a current quote showed the briefing's number as if live; a failed poll waited 2-5 min.
- Fix: `src/lib/heatmap-view.ts` (`heatTiles`, `heatSession`, `liveMood`); the page fetches the sector quotes once (`useSectorQuotes`) for the heatmap and the gauge; the card names the session when nothing trades; briefing tiles are dashed; `useLiveQuotes` retries a failed request after 30 s; the gauge's breadth "rising today" share follows current sector moves on US and My Interests (other gauge parts are multi-day and unchanged). Test: `scripts/v19/heatmap-live.ts`.
- Verified: npm test, typecheck, both builds; real `/api/quotes` locally and on production (read-only); browser pass at pre-open and open with a frozen clock (vi, dark, wide).
- Not verified: phone layout, signed-in view on production, a real pre-open morning.

## Dec 4 2026: track record by kind of call (branch `V_20-track-by-category`)

- Owner asked: for each section, a separate record for before-market, mid-day and weekly predictions, because each starts from a different price and runs a different span.
- Owner answers: three categories (1A); World also gets a per-market filter (2B); calibration stays pooled (3A); equity curve for before market and mid-day, none for weekly (4A); tabs Before market, Mid-day, Weekly, All with Before market first (5); the prompt gets each category's record (6); branch `V_20-track-by-category` (7B).
- Changed: `track.ts` (`CategoryStats`, `categories`, `callsInMarket`, prompt text), `track-view.ts` (new, browser-safe), `/api/track` (`market` param, 400 on a bad one), `components/track.tsx` (market row for World, category tabs, tiles: flat, always up, waiting, Brier), 9 new i18n keys in all 8 languages, `scripts/v19/track-categories.ts`.
- A category's baseline is computed from its own calls: before-market and mid-day calls on one ticker-day are no longer pooled inside a category (they still are in "All", unchanged).
- Verified: `npm test` (20 suites), typecheck, both builds; local production build with a seeded World book: `/api/track?section=world&market=jp`, screenshots wide (English, light, Weekly tab) and phone (Vietnamese, dark, Mid-day tab); the only console errors were the Vercel insights script that doesn't exist locally.
- Not verified: production data (needs the merge and a look at `/api/track?section=world` after the next grading pass), the other six languages visually (keys and the i18n suite only), signed-in My Interests view.
- Cost: no AI calls, no new store reads; `/api/track` reply is larger (four lists of up to 40 recent and 60 pending calls, about 140 KB worst case before compression); the prompt grows by three short lines per run.
- Open: weekly stays "Early data" for weeks (about one outcome per ticker per week); per-category calibration was left out on purpose.

## Dec 4 2026: why mid-day calls trail "always up", and a second baseline (branch `V_21-mid-follow-baseline`)

- Question: production World mid-day calls were right 41% (range 30-54%) against an always-up baseline of 56%. Read-only look at the three production CSVs (Nov 16 to Dec 3, about 14 sessions): no bug in grading.
  - The starting move is sound: `base_chg` against the full-day move has corr 0.83 (World), 0.89 (US), 0.82 (VN).
  - By the time a mid-day call is made most of the day's move is done (World: mean morning move 1.3%, full day 1.5%), and the call is graded only on the rest, so results sit near a coin flip and more calls land in the no-result band (World mid 31% vs before market 19%; US 53% vs 29%).
  - The model copies the morning move: 38 of 41 World calls (15 hits), 17 of 17 US; Vietnam mixed (copying 21/32, going against 8/16) and its mid-day record beats the baseline (61% vs 37%). Correlation of the morning move with the rest of the day is -0.11 in World and US, 0.03 in Vietnam: weak, not proven.
  - Ruled out: a wrong starting price, one ticker dragging the average (3-10 calls each).
- Change: the mid-day record gets "follow the morning move" next to "always up" (`followBaseRate`, `direction.followBase`, `followSkill`; tile and hint on the mid-day tab; a clause in the prediction prompt). 2 new i18n keys in all 8 languages; test `scripts/v19/track-follow-baseline.ts`.
- Verified: `npm test`, typecheck, both builds. Not verified: production numbers after the merge (check-in scheduled), the other six languages on screen.
- Open: the sample is small and calls on one day are correlated (Nov 23 was +4% everywhere): recheck in a couple of weeks. If the model still only copies the morning, consider giving the mid-day run a different job (for example, call the rest of the day against the morning).

## Dec 17 2026: US prices stuck since Dec 15, Finnhub + freshness check (branch `V_22-us-price-source`)

- Owner saw: charts that "only show a line", stale predictions. Read-only check of production (18:36 UTC, US open):
  - `/api/chart?symbol=SPY&range=1d` returned 2 daily bars of Dec 14-15 (`stale: true`); NVDA stuck on Dec 10-11, GLD and BTC (IBIT) on Nov 13, XLY "Chart unavailable"; the strip showed SPY -1.27% (Dec 15) while the S&P 500 was +2.9%; every sector tile dashed.
  - Predictions: US `unavailable` (^NDX via QQQ and ^RUT via IWM had no Dec 16 close), Europe (^STOXX50E via FEZ), gold (GC=F via GLD, no live price). The cards kept Dec 16's runs.
  - Cause: Nasdaq's public API stopped answering Vercel (from the sandbox: HTTP/2 stream reset, HTTP/1.1 hang; later the same evening it did answer the sandbox through Node, but production stayed on Dec 15). No code changed after Dec 4.
  - Fine: Eastmoney indexes, Vietnamese prices, scheduler ticks, grading, headlines, briefings.
- Owner answers: Finnhub for quotes + Eastmoney for the 1-day line (1A), Nasdaq kept as the fallback, and a checker that tests whether each answer is up to date so the fallback happens.
- Changed: `src/lib/finnhub.ts` (new), `eastmoney.ts` (`emUsSeries`, market lookup), `chart.ts` (source order, `upToDate`, `mergeFinnhub`, Nasdaq 5-min rest, `cachedChart`), `quote.ts` (Finnhub readings), `market.ts` (`freshFrom` cut, stale flag on old saved series), `types.ts`, `.env.example` (`FINNHUB_PER_MIN`), test `scripts/v19/us-source-fallback.ts`.
- Verified: `npm test` (20 suites), typecheck, both builds; real 1-day charts for SPY, XLY, NVDA through the new chain from the sandbox (Eastmoney refused the sandbox at that moment, Nasdaq answered: all current, 263 bars to 18:52 UTC).
- Not verified: Finnhub's real answers (finnhub.io isn't allowed from the sandbox and its key lives in Vercel); its free plan's per-minute limit (docs name 30/s and a 429, not the minute figure); whether its quote carries ETFs like XLY (expected, not confirmed); Eastmoney US from Vercel. Check after the deploy: `/api/quotes?symbols=SPY,XLY,QQQ,IWM,FEZ,GLD` (`source: "finnhub"`, today's session, not stale), `/api/chart?symbol=NVDA&range=1d` (Eastmoney line), and that the next US / Europe / gold prediction runs aren't `unavailable`.
- Cost: no AI. Finnhub: one call per US symbol per 30 s per instance at most (strip + 12 sector ETFs ≈ 30 symbols while the page polls), capped at 40 a minute per instance. Eastmoney: one request per opened US chart a minute, plus up to 3 once per new symbol to find its market.
- Open: 1M/6M/1Y for US stocks still need daily history; with Nasdaq refusing Vercel they come from saved `chart:<sym>` plus Finnhub's last closes (5D/1M left out across the gap). A keyed daily-history source (or Nasdaq returning) would close it.

## Dec 19 2026: alerts as one daily digest email (branch `V_24-alert-digest`)

**Why.** The owner got about 22 alert emails in a week (each 20-minute price check and each AI run sent its own email: big moves, call changes, high-confidence calls, catalyst reminders). He asked for one daily digest instead.

**What changed.**
- `alerts.ts`: `digest` setting (default on, also for settings saved before it). In digest mode `dispatch` queues alerts at `alerts:pending` instead of sending (`mergePending`: one big move per ticker at its latest level, no repeated keys, newest 60); queued counts as handled, so once-only price rules disarm and the ledger de-dupes as before. `sendAlertDigest` sends one email (`renderDigest`: grouped Price alerts, Big moves, AI call changes, High-confidence calls, Catalyst reminders, each with the time it fired in the reader's zone, New York if unset), logs it, clears the queue; `digestItems` drops alerts older than 48 h and catalyst reminders for a day already under way. Alerts off or a blocked address drops the queue; a failed send keeps it.
- `timetable.ts`: `ALERT_DIGEST_AT = "22:30"` UTC and `lastDigestMark`. 22:30 UTC is after the last price check (22:00) and the 21:20 briefing slot whose catalyst reminders it carries: 17:30 New York in winter, 18:30 in summer; 15:30 Vancouver (BC is on UTC-7 all year from Nov 2026 in tzdata 2026e).
- `scheduler.ts`: the tick runs `runDigests` when `digestDue` (`sched:digest`: once per mark, a missed evening sends at the next tick, failed sends retried every 30 min, 4 tries).
- Settings → Alerts: "Daily digest" toggle (8 languages: `al.digest`, `al.digestHint`, `mail.digestTitle`, `mail.digestSubject`). `PUT /api/alerts` keeps the saved choice when an older page sends no `digest` field.
- Morning briefing, weekly recap and test email are unchanged and never queued.

**Verified.** `scripts/v19/alert-digest.ts` (new): digest time and due rules, the queue, what a digest shows, end to end (queued not sent, once-only disarm, one email, failure kept and retried, scheduler pass, Vietnamese subject, reader's zone, alerts off drops the queue, digest off sends at once). `npm test`, typecheck, both builds.

**Not verified.** A real digest email (Upstash is over its free limit until the monthly reset, so the tick can't run in production; see the V_23 entry). The Settings → Alerts toggle was not seen in a browser. Email HTML not seen in a mail client (same template as the other emails).

**Cost.** No AI. Redis: one GET of `sched:digest` per tick (until V_23's tick prefetch includes it: add `sched:digest` to `tickStateKeys` when both are merged); a queued alert costs the same GET + SET as the ledger write it replaces plus one queue GET + SET; the daily pass is ~3 commands per active user. Email: at most one alert email per user per day instead of up to 20.

**Open.** Conflicts with open PR #17 (V_23) in `scheduler.ts`, `CLAUDE.md`, `HANDOFF.md` and the i18n files: whichever merges second rebases. When cron-job.org is turned back on, the digest needs no extra job: the existing tick sends it.

## Dec 19 2026: Upstash limit hit, Redis commands cut ~85% (branch `V_23-redis-budget`)

**What happened.** From about Dec 16 every API route answered 500 at random and the scheduler stopped: Upstash's free plan (500K commands a month) was used up (`ERR max requests limit exceeded. Limit: 500000, Usage: 500000` in the Vercel logs, also on the deployment from before V_22). The dashboard showed ~45K commands a day. December is the first full month with v18/v19's background work (repo started Nov 15; v19 merged Nov 24-25).

**Cause (measured).** A fake Upstash that bills like the real one (`scripts/redis-sim.ts`) and a simulated weekday: 31.5K commands, of which ~22.8K were `GET story:<scope>:<id>`: the big-story check (`markBigStory`, every headline tick, 3 sections, every 15 min) loaded the card of every story in the scope (~100) one GET at a time. The rest: the tick reading ~20 small state keys one by one, the same keys read several times per unit (charts, model counters, digests), predictions 6 GETs per poll, the status report a GET per slot.

**Owner decisions (Dec 19).** 1 A: target 12K a day. 2 B: headlines may go to every 30 min if needed (not needed: kept at 15). 3 B: no special handling when Upstash refuses (routes still 500 then); replaced Dec 20 by the store guard (V_25), which the owner kept. 4 A: a usage meter in Status. 5 A: key changes allowed (only one added: `redis:cmds:<date>`). Stay on the free plan and wait for the monthly reset (no paid plan).

**What changed.**
- `store.ts`: `withMemo` / `noMemo` (per tick and per request, 15 s), `getMany` (MGET), `prefetch`, the command meter (`flushMeter`, `redisToday`, `REDIS_DAILY_TARGET`).
- Story cards in one MGET; the big-story check loads cards only for stories that would qualify without one (`bigCandidates`, usually none); the story index is saved only when it changed.
- The tick: one MGET of its state at the start (`tickStateKeys`); grading prefetches every call store; `lateNow` and `scheduleReport` one MGET.
- Routes: every `gate()` request has a memo; predictions one MGET (+ one for translations); a shared briefing with `?lang=` reads no settings and prefetches its keys; status one MGET for the refresh marks; model counters one MGET (`prefetchUsage`); `currentInterestSet` one MGET.
- The translation wait polls one MGET every 2 s past the memo (was 2 GETs a second).
- Status panel: "Database use today" (admin), 8 languages.

**Verified.** `scripts/v19/redis-budget.ts`: the simulated weekday went from 31,523 to 4,051 commands (background 3,263; one reader tab open 12 h 788); idle tick ≤ 4; predictions 1; briefing read 1; status ≤ 6; 100 story cards 1 MGET; big-story check with 100 ordinary stories ≤ 2 and no card reads. `npm test` (20 suites), typecheck, both builds. The security suite's own fake Redis learned MGET and INCRBY (it threw on them, and the Upstash client's retries made each request take ~4 s).

**Not verified.** Production numbers: Upstash refuses everything until the monthly reset, so the real daily count shows only after it (the meter and Upstash's Usage page). The simulation has one reader and one interest set; production has more readers and sets, but those paths are now 1-2 commands each. The Status panel block was not seen in a browser (it shows only with Redis).

**Open items.** Check the meter and Upstash's daily chart the day after the reset: the target is under 12K. The Upstash Insights screenshot the owner sent was Upstash's sample data (needs a paid plan), so it gave no production breakdown.


## Dec 20 2026: improvement round 1 of 3 (branch `V_25-store-outage`)

**Ask (owner, Dec 20 00:54 Vancouver).** Three big improvement rounds toward the news-first goal: one now, one at 04:40 and one at 09:40 Vancouver (scheduled check-ins in this session), with deep research on what readers want, which features help and what to improve; mid-round the owner added a UX/UI test of the whole product. Unattended reading taken: build on branches, push, open draft PRs, never merge (the owner merges).

**Found first.** Production was down: `/api/status`, `/api/digest` and `/api/news` all 500 (read-only GETs, 07:55 UTC) because Upstash's free monthly allowance ran out on Dec 16; PR #17 (V_23, the 85% Redis cut) was still unmerged and conflicted with V_24. Prices (`/api/quotes`, `/api/chart`) still answered, since they never touch Redis.

**What changed.**
- V_23 merged into this branch on top of V_24 (conflicts in `scheduler.ts` imports and this file resolved; `sched:digest` added to the tick's prefetch as V_24 asked; `redis-budget` seeds the digest mark so the idle tick measures the idle path). PR #17 is superseded by this branch.
- **Store guard (reverses owner decision 3 B of Dec 19; owner kept it on Dec 20):** every Redis call goes through `viaRedis` in `store.ts`. On an error the store is marked down 60 s; reads, locks and counters fall back to this instance's memory (up to 500 values it read or wrote); writes always try Redis and, when they fail, the request is marked and `gate()` answers 503 `{error: "store"}` on routes that save a change ("Couldn't save that right now", 8 languages). While down: the tick does nothing (no AI, grading or emails), `available()` offers no model, `/api/digest` serves the rule-based copy from live headlines with `storeDown: true` (banner `ai.pausedBanner`, 8 languages), `/api/news` fetches shared lists live (15 min per instance), `/api/status` gives `storeDown` (since when; the cause only in the server log). Reason for reversing: the outage had lasted 4 days with up to ~12 more until a calendar-month reset, and the news-first goal fails when nothing loads.
- **Headlines never wait on the AI** (UX pass finding): `/api/news?section=vn&lang=en` took 27-38 s on first load because the route translated up to 40 titles before answering. `localizeHeadlines` now returns the list at once with `translating: true`, translates after the reply (`background()`), and the page asks again 12 s later (up to 3 times). Kept translations are read in one MGET (was one GET per headline, ~60 commands per request).
- **Guard review fixes** (a separate code review of the guard found 6 issues): the 503 now applies only to routes that save the reader's change (`gate(..., { saves: true })`: settings, interests, portfolio, alerts, chat delete), so an Ask or translation answer already paid for is never thrown away over a lost cache write; the Claude path (`guarded()` in `llm/index.ts`) also stops while down; the Upstash client retries once after 100 ms instead of 5 times with growing waits (~4 s per command); only availability errors (quota, limit, timeout, 5xx, network) mark the store down, any other Redis error (e.g. WRONGTYPE) is thrown as before; memory copies are made only on writes, reads are kept 6 h, at most 500 keys, and headline lists and rule-based copies are evicted last; while down, a write tries Redis at most every 5 s (a request writing 10 keys doesn't wait 10 times). These are in the guard commits' follow-up `Store guard review fixes`.
- Tests: `scripts/v19/store-down.ts`, `scripts/v19/headline-later.ts` (new); `row24-headline-translation.ts` moved to the reply-first interface; `settleBackground()` in `background.ts` for detached work in tests.

**UX/UI pass (local production build, real feeds and prices from the sandbox, stand-in AI text; Chromium wide 1440 and iPhone 13, light and dark, English and Vietnamese).** First paint and the big picture at 0.4 s; no horizontal overflow on any tab; no page errors (the only console errors were the Vercel insights script, absent locally, and translation 502s, expected with no AI key). Story card expand, stock sheet, search, track record, headlines and predictions all open on both sizes. Outage mode checked in the browser against a fake Upstash answering the real quota error: every route 200, banner in Vietnamese, rule-based copy shown. Findings not fixed this round: the rule-based copy is English only (no AI to translate it); the first rule-based build in an outage takes ~16 s; the S&P 500 1D sheet stayed blank locally because the sandbox reaches Eastmoney slowly (production answered with Eastmoney's line at 08:30 UTC, so not a product bug); on phones the first screen is all big picture, the first story card starts below the fold.

**Research (deep research, 3 researchers + writer).** Private report artifact "InvestHepi reader needs and features" (find it with list_artifacts; not linked here because the repo is public). No source page could be opened from the sandbox: every figure is from search summaries. Ranked list (value against effort, free tiers):
- Now: (1) trust panel: "how this was made" page, "AI-written, can be wrong" label, "reported by N outlets", report-an-error; (2) reframe the Vietnam calls as graded model views, no imperative buy/sell on named VN stocks, and a Vietnamese lawyer's read (press reports say the SSC treats buy/sell/hold posts as licensed advice and fined a company for them; Decree 147/2024 may require a license for aggregated news sites); (3) a morning "today in 3 lines" email from the big picture.
- Next: story-so-far timeline from story ids; "you're caught up" end state and a Vietnamese finance-term audit of concept cards; explainers on live VN storylines (foreign selling, margin debt, FTSE upgrade); weekly recap with the track record; Zalo/Facebook share previews.
- Later: Listen via browser speech (check Vietnamese voices on real phones), "explain simpler" toggle, web push, daily quiz. Skip: streaks, bias ratings, comments, paid tier.

**Verified.** `npm test` (20 suites), typecheck, both builds, after each commit; the browser passes above.

**Not verified.** Production behaviour of the guard (needs the merge while Upstash still refuses, or a later outage); Next's `after()` keeping the user context for background headline translation (the owner's ceiling exemption); real AI translation timing for the background batch.

**Cost.** No AI. Redis: a reader asking for translated headlines costs 1 MGET instead of ~60 GETs; during an outage, each write still makes one refused call.

**Open for the owner.** (1) Decided Dec 20: keep the store guard. (2) Merge this branch (it contains V_23 and supersedes PR #17); after Upstash resets, check the meter. (3) Vietnam calls wording: reframe now, or wait for a lawyer. (4) Morning email (research Now 3): email only, or also web push.

## Dec 20 2026: improvement round 2 of 3 (branch `V_26-trust-and-caught-up`, stacked on V_25)

**Reading taken (scheduled, unattended).** Build the top items from round 1's ranked list that need no owner decision: the trust panel (Now 1) and "you're caught up" (Next 2). Left for the owner: the Vietnam call wording (Now 2, legal) and the morning email channel (Now 3). Branch stacks on `V_25-store-outage` (PR #19), so merge #19 first.

**Production at 11:40 UTC (read-only GETs).** Still down: `/api/status` and `/api/digest?section=world` answer 500; `/api/news?section=vn` answers 200 with a list from Dec 17 22:16 UTC. The Upstash monthly allowance is still used up; PR #19 is what keeps the site readable until it resets.

**What changed.**
- **Trust line** under "Today's stories": "Written by AI from the outlets' own reports. It can get things wrong. How this is made ›" (8 languages), linking to the About page's "How the AI is kept honest" (`#honest`, Vietnamese page for Vietnamese readers). The per-card outlet count was already there.
- **Report a problem** on every story card (behind "More", after the sources): wrong fact / bad translation / something else, an optional note (300 characters), Send. `POST /api/report` (`src/lib/reports.ts`, browser-safe kinds in `reports-view.ts`): open to signed-out readers, 5 a day per address (`ipHit`), 200 a day app-wide, kept at `reports:<UTC date>` for 30 days, answers 503 "couldn't save" when Redis refuses (`saves: true`). The owner sees the last 7 days in Settings → Status ("Reader reports", newest first, one MGET). No AI, no email. About and Privacy pages updated (what's kept, 30 days, not linked to the account).
- **You're caught up** at the end of the stories: "You're caught up. 7 stories from 12 outlets. Updated 08:15 Hanoi. Next update about 12:30 Hanoi." The next time comes from the one timetable (`nextBriefingRun` in `timetable.ts`; My Interests uses everyone's slots). A briefing older than 12 h shows its date.
- Test: `scripts/v19/trust.ts` (report checks, per-address and daily limits, owner-only listing order, next-update times across midnight and the admin-only slot); the API surface golden list in `v14test` has `api/report`.

**Verified.** `npm test` (20 suites), typecheck, both builds. Browser pass on a local production build with stand-in story cards: wide 1440 and iPhone 13, light and dark, English and Vietnamese; trust line, report flow (pick, note, send, thanks), the limit message after 5 reports from one address, caught-up line with the date for an old briefing, no horizontal overflow, no page errors.

**Not verified.** Reports on production (needs the merge and Redis back). How readers use the button (no analytics on it). Screen reader announcement of the thanks line (role=status, not tested with VoiceOver).

**Cost.** No AI. Redis: a report costs 4 commands (INCR+EXPIRE pipeline billed as 2, GET, SET); the owner's Status adds 1 MGET. At the 200/day cap that is at most 800 commands a day, normally a handful.

**Findings not fixed.** On phones the big-picture card is ~350 px tall, so with the no-AI-key banner (local only) the first story starts at the fold; in production without banners its title shows above the tab bar. A "Listen" button already exists on the big picture, so round 1's "Later: Listen" is partly done.

**Now / Next / Later after round 2.**
- Now (owner): merge #19 then this branch; Vietnam call wording (reframe or lawyer first); morning email channel.
- Next (round 3): story so far (keep each story's earlier "what happened" lines when its card is rewritten, show a short timeline); Vietnamese finance-term check of concept cards (needs Redis back to read them); share previews for Zalo/Facebook (Open Graph per section).
- Later: explain-simpler toggle, weekly recap with the track record, web push, quiz. Skip: streaks, bias ratings, comments, paid tier.

## Dec 20 2026: improvement round 3 of 3 (branch `V_27-story-so-far`, stacked on V_26)

**Reading taken (scheduled, unattended).** Build round 2's "Next" items that need no owner decision and no Redis: "story so far" and share previews. The Vietnamese concept-term check waits for Redis (the concept cards are only in the store). Then a whole-product check on real data. Merge order: #19, then #20, then this PR.

**Production at 16:40 UTC (read-only GETs).** Still down: `/api/status` and `/api/digest` answer 500 (Upstash allowance used up).

**What changed.**
- **Story so far:** when a story's card is re-explained, the new card keeps what the old card said, newest first, at most 2 lines (`earlier` on `StoryCard`, `carryEarlier` and `EARLIER_MAX` in `stories/job.ts`). An unchanged line doesn't push the list. The card's "More" opens with a short timeline: earlier lines with their time, then "Now" (8 languages). The earlier lines are translated with the card (`cardSlots`). No extra AI call and no extra Redis command: the old card is already loaded by the run.
- **Share previews:** Open Graph and Twitter tags in `layout.tsx` with a news-first description in Vietnamese then English (the old one talked about "your stocks"), `metadataBase` from `appUrl()` (moved to `src/lib/app-url.ts` so the layout doesn't pull in nodemailer; `email.ts` re-exports it), and `src/app/opengraph-image.tsx`: a static 1200x630 PNG with the mark, the name and the line "Tin quan trọng hôm nay, giải thích dễ hiểu" (Vietnamese diacritics checked in the rendered image).
- Test: `scripts/v19/story-so-far.ts`.

**Whole-product check on real data.** Production price routes (they don't touch Redis), Sunday 16:40 UTC: the strip quote (`/api/quotes`) and the chart header (`/api/chart`, 1D) agree on price, % change and session date for ^VNINDEX.VN, FPT.VN, ^GSPC, SPY, ^N225, CL=F, ^STOXX50E and GC=F; gold is flagged stale (Dec 17 close; no intraday gold source from the cloud, known). The briefing side couldn't be compared: `/api/digest` is 500 on production. Browser pass on a local production build with stand-in story cards: all 8 languages on wide 1440 and iPhone 13, Vietnamese also in dark; the timeline shows its heading in each language, no horizontal overflow, the only console error is Vercel's analytics script (404 locally only).

**AI cost per day.** Round 1: none. Round 2: none. Round 3: the earlier lines add at most 2 short sentences per re-explained card to translation. Estimate (not measured): World and US are pre-translated into Vietnamese, about 9 briefing runs a day across both, about 3 re-explained cards a run, 2 lines of about 40 tokens: about 2K tokens a day on qwen (Groq's 200K a day per model), plus the same again only for readers of other languages on first read. Redis: no change from round 3.

**Not verified.** How Zalo and Facebook actually show the preview (needs the deployed URL; their debuggers can't reach a sandbox). The timeline on real data (needs Redis back and two runs of the same story). The concept-term check.

**Now / Next / Later after the three rounds.**
- Now (owner): merge #19 (store guard kept, Dec 20), #20, #21 in that order (all merged Dec 20); Vietnam call wording (kept as is, Dec 21, see below); morning email channel (email only, Dec 21). After the merges and the Upstash reset: check `/api/status` (the meter) and run Facebook's sharing debugger on the site URL.
- Next: Vietnamese finance-term check of concept cards; phone first screen (the big-picture card is ~350 px, the first story sits at the fold); give the prompt the earlier line so a re-explained card says what is new.
- Later: explain-simpler toggle, weekly recap with the track record, web push, quiz.

## Dec 21 2026: call wording kept (branch `V_28-keep-call-wording`, docs only)

**Owner decisions (Dec 21).**
- **Keep Buy / Add / Hold / Wait / Trim / Sell / Avoid as they are, in every market, Vietnam included.** No reword of the card, triggers, scenarios' "Do:" line, alerts, the digest email or Ask AI; holdings still go to the My Interests prediction prompt. This closes research "Now 2" (reframe the Vietnam calls) and replaces the Dec 20 "reword now" decision. Don't raise it again unless the owner does.
- The model keeps returning and storing `action` (answer 3 B); the track record's results by action stay.
- Morning email (research "Now 3"): **email only** for now, no web push.

**Risk the owner accepted (for the record, not to re-argue).** Press reports say Vietnam's SSC treats buy/sell/hold posts on named stocks as licensed advice and fined a company for them; commentators say a "not advice" disclaimer doesn't remove that. The About and Terms pages already have a "Not financial advice" section.

**Changed.** This section only. No code, no tests, no AI or Redis cost.

**Now / Next / Later.**
- Now: the morning "today in 3 lines" email from the big picture (email only). After the Upstash reset: check `/api/status` ("Database use today") and Facebook's sharing debugger.
- Next and Later: unchanged from round 3 above.

## Dec 21 2026: 07:00 emails and section subscriptions (branch `V_29-morning-email`, includes V_28)

**Owner decisions (Dec 21).** The My Interests morning email goes out at 07:00 in the reader's own time zone (it waited for a refresh between 7:30 and 9:30 New York, which is evening in Hanoi). World, US and Vietnam get a "Subscribe" button: that section's briefing by email, a separate email per section (2 B), at 07:00 the reader's time. Recommended options taken for the rest: signed-in readers only, to their Google address; weekdays, skipping that market's holidays; the button next to the section title plus switches in the Alerts tab. Content and the buy/hold/sell wording unchanged.

**What changed.**
- `src/lib/morning-mail.ts` (new): the reader's zone (`mailZone`: chosen, else the device's, else Hanoi for Vietnamese and New York for the rest), when an email is due (`mailDue`: weekdays 07:00-10:00 local, once per local date, a failed send retried after 10 min, 4 tries), holidays per section (`holidayZone`), the subscriber list `mail:subs` (`syncMailSub`) and the record `mail:sent`, and the tick's pass `runMorningMail`.
- `alerts.ts`: `sections` in the alert settings (default all off); the morning branch removed from `afterRefresh`; one template `briefingMail` behind `renderMorning` and the new `renderSectionMail` (dates in the reader's zone; the stories heading is left out when there are none).
- `scheduler.ts`: the tick runs the pass after the alert digest; `mail:subs` and `mail:sent` join its first MGET. `timetable.ts`: `MORNING_MAIL_AT` 07:00 and `MORNING_MAIL_UNTIL` 10:00, the one place for the times.
- Routes: `PATCH /api/alerts {section, on}` (the button; fills in the account's own address; signed-out 401 opens sign-in); `PUT /api/alerts` keeps `sections` when a page sends none; `PUT /api/settings` takes `deviceZone`; `/api/me` returns `mail` (which sections are on). The page saves the device's zone when it changes.
- UI: `components/subscribe.tsx` next to the section title (World, US, Vietnam; signed-out readers see it too), three switches in the Alerts tab, new strings in all 8 languages, "al.morningHint" now says 07:00 your time. Privacy page: the 07:00 and section emails, and the device's zone.
- Tests: `scripts/v19/morning-mail.ts` (new); `v3test` moved off the old 7:30-9:30 ET timing (a refresh sends nothing now; the template checks kept); `redis-budget.ts` seeds `mail:subs` as it already seeds the digest mark.

**Verified.** `npm test` (20 suites), typecheck, both builds. Local production build, multi-user with fake sign-in: the button on US in English (wide, light) and Vietnamese (phone, dark) turns into "Subscribed" with the toast; signed out it opens the sign-in sheet; not shown on My Interests; no horizontal overflow, no page errors. A Vietnam section email rendered in Vietnamese at phone width.

**Not verified.** A real send on production (the store is down until Upstash resets, and Resend's test sender reaches only the Resend account owner, so readers get nothing until a domain is verified). The device-zone save from a real phone.

**Cost.** No AI. Email: one per reader per subscribed kind per weekday (Resend free: 100 a day). Redis: the two keys ride in the tick's existing MGET (0 extra on an idle tick); a send costs about 8 commands per email; the first tick after the deploy builds the list once (about 3 reads per user seen in 30 days). Simulated weekday: 4,084 commands.

**Open.** Verify a domain on Resend so readers outside the owner's inbox get emails. Check `/api/status` after the Upstash reset.

## Dec 21 2026: page head on phones (branch `V_30-phone-head-wrap`)

**Why.** The post-merge check of V_29 on production found the Vietnam tab 426 px wide on a 390 px phone (iPhone 13): the new Subscribe button and the market pill ("HOSE · Market open · Lunch break in 1h...") sat on one row that could not wrap, so the pill was cut off. US was 418 px wide at 360 px. The local check missed it because the local pill text was shorter.

**What changed.** `.page-head-side` in `1-core.css` wraps (`flex-wrap: wrap; min-width: 0; max-width: 100%`). New test `scripts/v19/page-head-wrap.ts`: every flex row in the page head (`.page-head*`) must wrap; it fails on the old CSS.

**Verified.** `npm test` (20 suites), typecheck, both builds. The same CSS injected into production: iPhone 13 (390 px) and 360 px stay at the screen width on Vietnam, US and World.

**Not verified / found.** At 320 px (first-generation iPhone SE) the top bar's icon buttons and the tab bar run 32 px past the screen on every tab. That predates V_29 and is not fixed here.

## Dec 21 2026: read and remember (branch `V_31-read-and-remember`)

**Asked.** One improvement round: research what readers want, plan, build, merge when the tests pass. The approval covered the plan and the merge.

**Research** (search summaries only, the pages were not opened). News avoidance is at a record in the Reuters Digital News Report 2026 (https://reutersinstitute.politics.ox.ac.uk/digital-news-report/2026/dnr-executive-summary). Rivals add story timelines and "what changed" (Signal News, DayStart on the App Store) and count what is new since the last visit (https://www.newser.com/whatsnew.aspx). Quizzes help people remember news, not judge whether it is true (https://link.springer.com/article/10.1186/s41235-023-00488-9). Facebook and Zalo lead in Vietnam (https://www.decisionlab.co/blog/vietnams-digital-landscape-q3-2025), so sharing one story matters more than a feed.

**What changed.**
- First load 249 kB to 168 kB: the page carried all 8 language files and the past-event library. Now one language file, and the library loads apart. A sheet whose file can't be fetched says so in a toast (it used to be an uncaught error). The server's English words no longer flash before the reader's language.
- Phones: compact big picture (the first story's title is above the tab bar at 390 px; before, it started below it), Subscribe beside the title, no clipped buttons. The top bar no longer pushes Settings off the screen (320 px on every tab, noted in V_30; also 360 px signed out in vi, de, es, fr, ja, found here). The sector map no longer widens a 320 px page in es, fr, de.
- "New" / "Updated" marks and "Since your last visit" per section, from this device only.
- Share one story, with a link that opens its section and scrolls to the card. A story that has left the list says so.
- Quick check: up to 3 questions built from the cards in the browser. No AI, nothing stored.
- The AI is told what readers were last told about a story it writes again, so the new text leads with what changed.
- Concept cards and card translations are read with one MGET each. Suites run 4 at a time, each with its own store: about 60 s to about 25 s.

**Verified.** `npm test` (20 suites), typecheck, both builds. Real browser on both local builds with made-up stories: marks between two briefings, the quick check in 8 languages, sharing, story links (found and gone), a blocked file, signed in and out, light and dark. 336 phone views (8 languages, 320-430 px, 3 sections, signed in and out, clock set to an open Hanoi session): none too wide.

**Not verified.** Real AI text with the `Last told readers` line (no AI keys here): read a re-explained card on production. A shared link opened from Zalo or Messenger on a phone. Checked on production after the merge (read-only): the build is live and nothing is cut off at 320, 360, 390 and 1440 px, but the store is still down, so no story cards, marks or quick check there yet.

**Cost.** AI: no new call; one line (about 40 tokens) per re-explained story. Redis: simulated weekday 4,010 commands (was 4,084); a quick check adds one MGET when a reader starts it, once per term and page view.

**Now / Next / Later.** The next rounds are planned in [`docs/rounds-plan.md`](../rounds-plan.md) and logged in [`docs/rounds-log.md`](../rounds-log.md). Next: a shared link keeps working for the card's 3 days (serve the stored card by id; today it only finds stories still in the list). Later: a per-story share image for Zalo and Facebook.

## Dec 21 2026: a story has its own page (branch `V_33-story-pages`)

**Asked.** Start the next round of [`docs/rounds-plan.md`](../rounds-plan.md) at once and size the rest so they use most of the usage limit. The approval covers the plan and the merges.

**What changed.**
- Without AI (the store refuses, or every model fails) a section shows the day's headlines grouped into stories, with a link per outlet and the markets a headline names, labeled as not explained by AI. Before, it was one list with no stories.
- `/s/<section>/<id>`: the whole card on its own page, for its 3 days, with a title, description and share image per story. A gone or mistyped id is a real 404. "Share" sends this address in accounts mode. Print, copy as text, previous and next, a sitemap and `robots.txt`.
- "Ask about this story": three questions from the card. The server reads the card itself. A link types the question in and never sends it.
- "Make my own call first": open daily calls stay hidden until the reader picks up, flat or down. Both stand next to the result in the track record. This device only, no totals.
- RSS per section, calendar files, three text sizes, and the last shared briefings open without a network (`public/sw.js`).
- Fixed on the way: at 720-1023 px the section tabs pushed "Sign in" and Settings off the screen; a long card title button widened a 320 px page in German; printing from the dark theme gave black on black; `clip` could cut an emoji in half.

**Verified.** `npm test` (20 suites, 7 new parts), typecheck, both builds. Real browser on local production builds with made-up stories, one server with a dead store: 960 views (8 languages, 320-1440 px, two text sizes, light and dark, six page kinds) with none too wide; the ask, share, offline, own-call and calendar flows; share images in Vietnamese, Chinese, Japanese and Korean.

**Not verified.** Previews in Zalo, Messenger and Facebook. Real AI answers about a story (no AI keys here). Adding a file to a real phone's calendar. Installing and opening offline on a real iPhone.

**Cost.** No new AI call on a schedule. A story page: one MGET per section and language, or one read per other story, each kept 5 minutes per instance. Simulated weekday: 4,010 commands, unchanged (page views by crawlers are not in it). First load 172 kB (was 168).

**If the offline worker misbehaves.** Replace `public/sw.js` with a file whose `activate` handler calls `self.registration.unregister()`. Removing the file alone leaves the old worker on devices that have it.

**Found on production right after the merge (branch `V_33-no-stale-news`).**
- Upstash started to answer some reads again, but the tick had not run since Dec 17. Readers flipped between the Dec 17 World briefing and the day's headlines, and the World headline list was 4 days old. Now a shared briefing over a day old (`STALE_BRIEFING_MS`) gives way to the day's headlines, its stories open as old ones and leave the sitemap, and a list nobody refreshed for 2 hours is fetched live.
- The store marks reads and writes down apart. A refused write no longer hides stored values for a minute.
- The rule-based page has no daily cap during an outage: it is built at most every 15 minutes per instance.
- The loading placeholder made a 320 px page 325 px wide. Grid columns are capped at their box, with a test.
- Regression test: `scripts/v19/old-news.ts`.
- Branch number: this is a follow-up to V_33, because V_34 to V_51 are reserved by the scheduled rounds.

**New plan (branch `V_33-plan-to-dec-25`, Dec 22, docs only).** Khoi asked for a round every 5 hours until Dec 25 11:00 Vancouver, a more detailed plan, a plan review every few rounds, and research on many kinds of readers, similar products and useful APIs. The old plan had covered only young readers and two similar products. Now: 18 rounds (V_34 to V_51), ten readers whose tasks test each round, and the research in [`docs/research/readers-products-apis.md`](../research/readers-products-apis.md). Rounds that need no AI and no database come first, because production's database still refuses writes. Khoi was told that three sessions at once used up a 5-hour window and chose to keep the round sizes.

**Next.** V_34 (`docs/rounds-plan.md`).

## Dec 22 2026: learn the terms (branch `V_34-learn-terms`)

**Asked.** The scheduled round V_34 of [`docs/rounds-plan.md`](../rounds-plan.md): core, stretch, then the reserve list. The approval covers the plan and the merge.

**What changed.**
- `/learn` and `/learn/<word>`: 60 terms in 8 languages (`lib/terms/`), search without accents, themes, links between words. AI concept cards join the list from one stored index (`concepts:all`). Words from one account's interests are never put in that index.
- Words are underlined once per card in stories, plain cards and calls, and open in a sheet. The files load when the page is idle.
- The quick check asks again about a word the reader opened or missed, after 1, 3 and 7 days (`ih-terms`, this device).
- "Simpler words" (`POST /api/simpler`): the server reads the stored card, never text from the page. One AI call per card version and language, 30 a day for the app, 6 per address. A sentence with a number the card does not have is refused.
- 07:00 emails end with a word of the day (4-week cycle, a word from the briefing first).
- `/s/...?with=<lang>` shows two languages. `/day/<world|us|vn>` is the day on one page. `/install` picks the reader's phone from the browser. All three work without AI.
- `GET /api/track/image`: a shared section's record as a picture, with sample size, range and "always up". Nothing graded gives 404, a password app 400.
- "Up next" names closing days: a single day two weeks ahead, a break of three or more days two months ahead (`lib/market-breaks.ts`).
- English strings are in two files. `en-more.ts` loads with the first part opened on demand (`loadOr` waits for it).

**Verified.** `npm test` (20 suites), typecheck, both builds. Local production builds in a real browser with made-up stories, one server with a dead store: the sweep (8 languages, 320 to 1440 px, light and dark, two text sizes), five reader walks (`scripts/walks/v34-learn.cjs`), all sheets in English and Vietnamese after the split, "Simpler words" with stand-in replies.

**Not verified.** Real AI text for "Simpler words". Glossary texts in ja, zh, ko, es, fr, de by a native speaker. Phone menu names on real devices. The word of the day in a delivered email. Sending the picture from a real phone.

**Cost.** Redis: the simulated weekday stays at 4,010 commands. `/learn` reads the concept index with 2 commands an hour per instance and language. AI: at most 30 short calls a day for "Simpler words". First load 169 kB (was 172).

**Open.** Tết 2027 dates are provisional in `holidays.ts` until HOSE publishes its notice (expected about a month ahead).

**Next.** V_35 (`docs/rounds-plan.md`).

## Dec 22 2026: Vietnam in depth (branch `V_35-vietnam-depth`)

**Asked.** The scheduled round V_35 of [`docs/rounds-plan.md`](../rounds-plan.md): core, stretch, then the reserve list. The approval covers the plan and the merge.

**What changed.**
- `GET /api/day?market=vn|us`, and the cards "Today in Vietnam" and "Today in the US" under those briefings (`day-card.tsx`). How it reads and what the numbers mean: `CLAUDE.md`, "The numbers of the day".
- The same lines in the section emails and on `/day/<vn|us>` (`day-view.ts`, at most 4 s, else left out).
- `vn-events.ts`: FTSE's four steps and HNX's move to HOSE, in the calendar. `INDEX_ENDS` retires HNX-Index and HNX30 on Dec 28.
- `holidays.ts`: Nov 24 (Vietnam Culture Day) and Jan 2 2026. A test compares the table with the exchange's own series.
- The page without AI: `relatedStories` works out a headline's subject once, feeds get 3.5 s while a reader waits (9 s in scheduled runs), no calendar, and the CDN shares it for a minute where reading is open. Fetch limits now cover the body, not only the headers.
- The last snapshot is kept on the device (`offline.ts`).

**Data facts, measured Dec 22.** VNDirect's values are in full dong. Foreign flows include put-through deals and differ from CafeF's by up to 10% on single days. A row of zeros is a missing day (Aug 28 and Nov 23 2026). SJC's history has weekends, world gold does not.

**Ruled out.** Nasdaq's screener for US stocks up and down (refuses servers). Bank deposit rates (no reliable free source). A paid or keyed source for BLS: 25 requests a day are enough with a 12-hour copy.

**Verified.** `npm test` (20 suites; new parts `vn-day.ts`, `us-day.ts` from recorded replies), typecheck, both builds, seven walks (`scripts/walks/v35-vietnam.cjs` is new and needs the network), the browser pass, sources refusing one by one, and offline.

**Not verified.** FTSE's exact days and HNX's notice at their own sites (blocked from the build sandbox). A delivered email. Live unemployment (BLS over its limit for this address). Six languages by native speakers.

**Cost.** No AI. Redis: a few commands a day for `day:bls`, none for Vietnam. Simulated weekday 4,010 commands, unchanged. First load 169 kB of 175.

**Next.** V_36 (`docs/rounds-plan.md`).

## Dec 22 2026: start here, stay safe (branch `V_36-start-here`)

**Asked.** The scheduled round V_36 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** `/start`, `/safe`, the first-visit line, links under scam stories, the fee calculator, the share picture, Listen on lessons and words, and preview pictures for every public page. The code map in `CLAUDE.md` names the files.

**How the official list was made.** `src/lib/guide/official.ts`. On Dec 22 each address appeared in a search limited to the authority's own domain. The pages could not be opened from the cloud sandbox, so nobody has clicked them yet. `LISTED_ON` is the date shown to readers: change it only after going through the list again. The test allows only the authorities' own domains. Not in the list because no official page confirmed them: SEC's phone number, Spain 017, mainland China 96110, Hong Kong 18222, a Vietnamese hotline, Hong Kong's register.

**Rules of the texts.** At most 150 words a lesson. No product names, no "buy", never "safe" as an answer. "Not sure" is not a sign, but the answer says to find out first. The fee example (10,000 at 5% before fees, 20 years, 0.2% against 1.5%) comes from one function that the lesson and the calculator share.

**Traps found.** The front page writes `ih-tab` on the first visit, so it is not a sign of an old reader. A page that sets its own `openGraph` loses the site's picture. The worker is not in control during a first visit, so the page tells it to keep its own address: a walk that reloads offline must wait for that.

**Not verified.** The official pages, real voices, native speakers, previews in chat apps.

**Next.** V_37, which starts with plan review 1.

## Dec 22 2026: read your way (branch `V_37-read-your-way`)

**Asked.** The scheduled round V_37 of [`docs/rounds-plan.md`](../rounds-plan.md), with plan review 1 first. The approval covers the plan and the merge.

**What changed.**
- Calm, Quick, Full: `lib/reading.ts`, `reading-picker.tsx`, `keep-place.ts`, `settings.reading`. The rules for new front-page parts are in `CLAUDE.md`.
- The player: `play-queue.ts` (what is read, pure), `player-box.tsx` (the player), `player.tsx` (in the app), `page-player.tsx` (on `/s` and `/day`, words from the server, `PLAY_WORDS`).
- Saved stories: `saved-stories.ts`, `saved.ts`, `sheets/saved.tsx`. The file: `saved-file.ts`. It treats a file as untrusted: known fields only, each checked, web links only.
- `ls.ts` holds the storage helpers that were in `prefs.tsx`. `overlay.ts` holds the scroll lock that was in `primitives.tsx`.
- The chart, watchlist and portfolio load with My Interests only.

**Decisions.** Quick is the default, so nobody's page changed. The steady line compares today with the 75th percentile of the last month's daily moves and needs 15 days. A voice is chosen per sentence by language: a text without a voice is left out and counted, never read by a wrong voice.

**Traps found.** Browsers announce their voices several times: the list must not restart then. iPhones allow speech only inside a tap, so the tap says an empty text before the player's code arrives. `clientHeight` of the page changes while cards load: `keepPlace` holds the part for 4 seconds, or until the reader touches the page.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Cost.** No AI, no new Redis command (the emails read the choice with the language). First load 167 kB of 175.

**Next.** V_38 (`docs/rounds-plan.md`).

## Dec 22 2026: your own market first (branch `V_38-home-market`)

**Asked.** The scheduled round V_38 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** The home block on World, its setting, the calendar file and the lines in the World email. The code map and the rules are in `CLAUDE.md`, "Home market (V_38)".

**Decisions.** Headlines are read when a reader opens the market, not by the tick. The email uses only a chosen market, never the guess. The account's choice wins over a guess on the device.

**Sources, measured Dec 22.** VNDirect's world table is a day late and can repeat a row: the pound showed Friday's value on Monday (`withoutRepeats`). Yahoo's spark reply has a wrong `previousClose` for five indexes, but a right `fulldayChange`. Production reads GSPC, N225, HSI, GDAXI, FTSE from Eastmoney, and KS11, Shanghai, CAC, NSEI from VNDirect.

**Ruled out.** Yahoo Japan and Euronews feeds (terms), GDELT (timeouts, off-topic), RTVE (blocks outside apps from its podcasts, no terms found). INSEE and INE: not ruled out, their pages could not be opened from here.

**Open question for the owner.** Google News says its feeds are only for personal feed readers and non-commercial use. The app uses them for several sections. V_38 adds none.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_39 (`docs/rounds-plan.md`).

## Dec 23 2026: one page per company (branch `V_39-stock-pages`)

**Asked.** The scheduled round V_39 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** `/stock/<symbol>`, `GET /api/stock`, company names as links, headline matching by whole words. Files and rules are in `CLAUDE.md`, "Company pages (V_39)".

**Decisions.** The server renders only what we hold. The browser asks for prices. So a crawler starts no price request, and a page opens at once. A symbol that nobody could check right now is not called unknown. A hit rate shows only from 5 days on, with its range and "always up". Price boards ("Giá vàng hôm nay: PNJ ...") never stand under "Why did it move?": the company is their source, not their subject.

**Data facts, measured Dec 23.** VNDirect: `effectiveDate` is the first day without the right, `currentRoom` is what foreigners may still buy, `totalRoom` the most they may hold. Ratio codes 51006 (P/E), 51012 (P/B), 51003 (market value) and 53007 (profit per share) were recomputed for PNJ, VNM and VCB. 51033 (dividend yield) did not fit and is left out. SEC's data host answers a generic client name.

**Traps found.** A listing request can fail for a minute: the page then says "cannot check". A page of its own never loads `en-more.ts` unless its provider asks for it. German and French short dates end in a full stop.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_40 (`docs/rounds-plan.md`).

## Dec 23 2026: the long view (branch `V_40-long-view`)

**Asked.** The scheduled round V_40 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** `/long`, `GET /api/long`, `/long/image`, and the sentence that says how common a day's move was. Files and rules are in `CLAUDE.md`, "The long view (V_40)".

**Decisions.** Falls count from 10%. A stay needs 24 start months. In today's prices the savings field goes away, because a savings rate is in the money of its day. The 2% offer covers only indexes that have a long series.

**Data facts, measured Dec 23.** DNSE has the VN-Index daily from 2000-07-28. VNDirect's world table starts on 2023-01-26, its dollar table about a year back, and it can hold a slip. Shiller's S&P 500 file (public domain licence) has dividends and US consumer prices, and its newest dividends come months late. Gold is the World Bank's monthly average, exchange rates are the Federal Reserve's. Monthly averages hide part of a fall that lasts a few days: the page says so.

**Traps found.** Playwright's `waitForFunction` with an async check returns at once: walks use `kept()` from `run.cjs`. A page that writes its state into the address needs one worker copy for all of them. German pages for readers say "du".

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_41 (`docs/rounds-plan.md`), with plan review 2 first. For its repairs: seven readers (`worldmarket.ts`, `vnmarket.ts`, `vnlist.ts`, `chart.ts`, `search.ts`, `calendar.ts`, `yahoo.ts`) still send a browser's name. VNDirect accepts the honest one on production.

## Dec 23 2026: stress test (branch `V_41-stress-test`)

**Asked.** The scheduled round V_41 of [`docs/rounds-plan.md`](../rounds-plan.md), with plan review 2 first. The approval covers the plan and the merge. No new features.

**What changed.** Repairs, listed with the ten-reader table in [`docs/rounds-log.md`](../rounds-log.md). New tools in `scripts/stress/`. Rules in `CLAUDE.md`, "Stress scripts (V_41)".

**Decisions.** A visitor's section is decided before the first paint, from what the device knows (`landingTab`). `ih-in` marks a device where somebody is signed in. A source that refuses our honest name is a source we do not have. A symbol nobody could price rests 30 seconds, not longer, because a source can be down for a minute.

**Traps found.** Walks and the address script must not run at the same time: the flood of requests uses up the limits, and three walks failed for that reason alone. A stand-in for the database must answer like the real one: ours sent base64 without being asked, and every count was wrong until then. Nvidia's 14% fall on Nov 20 2026 looks like a slip in the table and is not: AMD fell 13% the same day.

**Honest name on production.** Yahoo started to answer, Nasdaq's earnings calendar stopped. Earnings dates come from Finnhub, one question per company (`earningsOf` in `calendar.ts`).

**For V_42.** The US calendar has no release dates on production: `www.bls.gov` answers 403.

**Next.** V_42 (`docs/rounds-plan.md`).

## Dec 23 2026: the trading day (branch `V_42-trading-day`)

**Asked.** The scheduled round V_42 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** `/today`, `GET /api/today`, `/api/today/ics`, and `releases.ts`, the list of official dates that replaced the BLS feed our server never got. Files and rules are in `CLAUDE.md`, "What comes next (V_42)" and "Official dates".

**Decisions.** Dates are typed in, not fetched: they change once a year, and the publishers refuse servers. Other countries' central banks reach a section's calendar only when it follows that market. A release's last result comes from the US card (`/api/day?market=us`), not from a new source. The page's market choice does not touch the saved home.

**Data facts, Dec 23.** VNDirect's world table is a day late for some exchanges, so a finished session known from the quote is added as the next row of the levels. Spain's IBEX has no daily table there: no levels. The inflation line has no month before, because the October 2025 figure was never published. January's release has one again.

**Traps found.** VNDirect's firewall refuses date ranges in the events query: use the form the app already has. The largest text is `ih-size`, stored as JSON: a sweep that sets it wrongly tests the normal size and passes.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_43 (`docs/rounds-plan.md`).

## Dec 24 2026: all access (branch `V_43-all-access`)

**Asked.** The scheduled round V_43 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** `chart-words.ts`, `chart-more.tsx`, `chart-sound.ts` (a chart in words, as a table, as tones), `use-search.ts` (one company search), `news-lang.ts`, `look-again.tsx`, high contrast (`ih-contrast`), the switch for single keys (`ih-keys`), new text colors. New stress scripts `scan.cjs`, `behind.cjs`, `tree.cjs`. Rules are in `CLAUDE.md`: "All access", "Colors", "Focus".

**Decisions.** Words first, then the table, then sound (plan review 2). Small charts have words only. The colored light behind the front page is weaker in both themes, because words stand on it. The choice that is on, in dark, is a lighter gray, not a darker one.

**Traps found.** axe marks text over a gradient as "incomplete" and passes it: use `behind.cjs`. The price limit per visitor stops a sweep after a few hundred views: let the sweep reuse answers. `onended` of a tone never comes without a speaker: a timer ends it. A script that React adds to a page does not run.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_44 (`docs/rounds-plan.md`).

## Dec 24 2026: find anything (branch `V_44-find-anything`)

**Asked.** The scheduled round V_44 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** `lib/find/` and `/search` (one search for seven kinds of answers), `POST /api/search` instead of GET, `lib/said.ts` (each day kept in short for 45 days), `lib/old-day/` and `/day/<date>`, `lib/planned.ts`. Rules are in `CLAUDE.md`: "Find anything" and "One day".

**Decisions.** What people type stays out of addresses, because hosts log addresses: a POST, and a "#" part on the page. "One letter off" is shown as close, never as a match. Two letters off is only offered when nothing else fits. A story is listed once, although two sections had it. The day pages are not in the site map: they are empty until the database is back.

**Traps found.** An icon without a size grows as wide as its box. A list that does not come must be remembered as "not there" for some minutes, or every search asks again. The daily table holds today's price while a session runs: use `finishedCloses`, never the raw rows. VNDirect has no IBEX.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_45 (`docs/rounds-plan.md`), with plan review 3 first.

## Dec 24 2026: share and teach (branch `V_45-share-and-teach`)

**Asked.** The scheduled round V_45 of [`docs/rounds-plan.md`](../rounds-plan.md), with plan review 3 first. The approval covers the plan and the merge.

**What changed.** `lib/tell/` (the versions, their words, their addresses), `/tell/<section>/<id>`, `GET /api/tell`, `sheets/tell.tsx`, two tall pictures (`tall-picture.tsx`), `/embed`, `lib/page-lang.ts` (which language a page opens in, which address is sent), `page-langs.tsx`. Rules are in `CLAUDE.md`: "Explain it to...", "Languages in addresses", "Pictures", "/embed".

**Decisions.** The general sentences ("when oil gets more expensive, petrol usually costs more too") are ours, hedged, and picked by code: no AI writes a new claim. A story without AI has no lasting id, so its links go to the day's page. `lang` in an address is a choice, `hl` only a hint. The `/tell` pages are not indexed. A story that is gone answers 200 there, because the 404 page would know neither the language nor the section.

**Traps found.** `next/og` picks Japanese shapes for Chinese letters unless the text has a `lang`. `\b` never stands before "Öl". A repeating gradient prints as one line in a PDF: use real borders. A sweep that ties the page to `n % 4` always sees it in the same theme and size.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_46 (`docs/rounds-plan.md`): first load is at its limit.

## Dec 24 2026: lighter and faster (branch `V_46-lighter-faster`)

**Asked.** The scheduled round V_46 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** `below.tsx`, `shell/sidebar.tsx`, `account-gate.tsx` and others split off the first load. `head-script.ts` (look, columns and first request before the app is here), `saver.ts` (Save data), `same-reply.ts` (304 and CDN), `feeds.ts` (out of `config.ts`), ids-only headlines for hidden tabs, `scripts/stress/measure.cjs`. Limits in tests: first load 160 kB, a weekday 5,000 commands. Rules are in `CLAUDE.md`: "Lighter", "The head script", "Save data", "Replies".

**Decisions.** The device's wish for less data is followed without asking, and the reader's choice wins. A shared answer is kept by the CDN only when it is final: not while its translation is on the way, not after Refresh, never for My Interests. Prompts lost repeated words only, no data.

**Traps found.** Playwright's `route` switches off the browser cache, so no 304 is ever seen: shut other hosts off with `--host-resolver-rules`. A plain space in an empty line has no height. A file that fails to load must keep its column in the grid. The server does not know the width of the screen: what the app will lay out in columns has to stand in columns from the first paint (`.shell-wait`).

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_47 (`docs/rounds-plan.md`), story threads. The front page may grow again by about 3.5 kB in all before the limit.

## Dec 24 2026: stories over days (branch `V_47-story-threads`)

**Asked.** The scheduled round V_47 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** `stories/thread.ts` with its word lists (is this the same event), `threads.ts` (the steps, one key per section), `follow-match.ts`, `lib/follows.ts`, `GET /api/follows`, `settings.follows`, the steps on the story and company pages, dots on the company's chart, "Stories you follow" on the front page and in the 07:00 emails. Rules are in `CLAUDE.md`: "Stories over days" and "Following a story".

**Decisions.** The link is made by code, not by AI: it costs nothing and can be tested. A doubtful pair is left out. The pages say that code joins the steps and that one can be wrong. "What changed since this morning" was left out: it would be a second new block on the front page, and "Since your last visit" and the followed stories say most of it. My Interests stories cannot be followed, because their ids belong to one reader's set.

**Traps found.** A rule tuned on two weeks of headlines looked perfect on them and was wrong 8 times in 71 on a week it had not seen. Always keep days apart that the rule has never met. A story of the day can hold two events of one kind: what it is recognized by must fit the headline it shows. A company's ticker in brackets is not a second thing in common.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_48 (`docs/rounds-plan.md`), evidence. When the database is back: read the first week of real links by hand (`threads:world`, `threads:us`, `threads:vn`).

## Dec 25 2026: check any sentence (branch `V_48-evidence`)

**Asked.** The scheduled round V_48 of [`docs/rounds-plan.md`](../rounds-plan.md). The approval covers the plan and the merge.

**What changed.** `stories/cite.ts` (sentence sources), `differ.ts` (two outlets, two figures), `fixes.ts` and `corrections.ts` (what a card corrects, key `corrections`), `POST /api/corrections` (owner only), `/how`, `/corrections`, `/outlets`, "Correct the card" in Status, the mark "Corrected". `report-form.tsx` left the first load. Rules are in `CLAUDE.md`: "Evidence", "Corrections", "`/how`".

**Decisions.** The page never says which outlet is right. A changed figure is called "A number changed", because the older one may have been right at its time. The owner's correction is shown in the words and the language it was written in, never translated. `/how` says openly that nobody reads a card before it appears, and that the word list, the lessons and the page itself were written in advance with AI's help. The owner can change that wording in `lib/how/words.ts`.

**Traps found.** A count that grows is news, not a mistake: think of the ordinary case before calling a change a correction. Styles of `.legal` win over a part that is also used on cards: look at a shared part on every page that shows it.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_49 (`docs/rounds-plan.md`), the week, with plan review 4 first. When the database is back: read the first real sentence sources and corrections by hand (`corrections`, and the `cites` of `story:<section>:<id>`). The front page has 1.2 kB left before the limit.

## Dec 25 2026: the week on one page (branch `V_49-week-in-review`)

**Asked.** The scheduled round V_49 of [`docs/rounds-plan.md`](../rounds-plan.md), with plan review 4. The approval covers the plan and the merge.

**What changed.** `src/lib/week/` (math, read, terms, lines, view, play, words), `/week`, `/week/<date>` and its picture, `week-quiz.tsx`, the Sunday email (`renderWeekly`), a step in the brief lane on Saturdays (`scheduler.ts`). Rules are in `CLAUDE.md`: "The week" and "The opening lines".

**Decisions.** Nothing is built on Saturday but the AI lines: the page is made when it is opened, so it works without the database. A week runs from Monday to Sunday and is over from Saturday 00:00 UTC. The email shows the shared calls of the week and no longer the hit rate of the reader's own interests in its subject.

**Traps found.** A list without an entry says nothing about the one that is missing: name it (Spain). A made-up price table must be as long and sorted like the real one, or a test checks the wrong thing. A part that appears after loading needs its place from the start.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_50: briefings while the database is away (the section in the plan says what must be proven first). On the first Saturday after the database is back: read `week:<monday>` by hand, and the Sunday email. The front page has 1.1 kB left before the limit.

## Dec 25 2026: briefings while the database is away (branch `V_50-briefings-without-store`)

**Asked.** The scheduled round V_50 of [`docs/rounds-plan.md`](../rounds-plan.md), as plan review 4 wrote it. The approval covers the plan and the merge.

**What changed.** `src/lib/keep-outside.ts` (Next's data cache as a shelf), `spare.ts` (read), `spare-write.ts` (write, claims, allowance), `leaveNoTrace` in `store.ts`, `/api/digest` and `/api/translate`, one banner, `briefingsWithoutDatabase` in `/api/status`, `scripts/walks/pretend.cjs`. Rules are in `CLAUDE.md`: "Briefings while the database is away".

**Decisions.** It ships switched off (`BRIEFINGS_WITHOUT_DATABASE`), because the owner kept the store guard on Dec 20 and has not answered whether this may be an exception. A Vietnamese reader gets the Vietnam briefing as it was written, other languages are translated once and kept.

**Traps found.** `unstable_cache` runs its function on a miss and makes the caller wait: the function here only hands over what was brought. It also gives out values past their time, so the reader of a value checks its age. A window of 12 hours can touch three turns of 6. The Vietnam briefing is written in Vietnamese, so a pretend AI must answer in the language it is asked for.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** V_51, the final test. For the owner: turn the switch on or leave it. After turning it on: open Vietnam twice, a minute apart, and look for the line about the missing memory.

## Dec 25 2026: the final test (branch `V_51-final-test`)

**Asked.** The last scheduled round of [`docs/rounds-plan.md`](../rounds-plan.md): no new features, everything checked, docs that match. The approval covers the plan and the merge. No further round is scheduled.

**What changed.** `ownUnread` and `readsRefused` in `store.ts`, `gate({ own: true })` in `users.ts`, `down` in `/api/track`, `/api/predictions` and `/api/history`, the forms in Settings, `err.record` in 8 languages, `scripts/v19/unread.ts`, `scripts/stress/unread.cjs`, `holdClock` in `scripts/redis-sim.ts`, `noUnusedLocals`, packages. Rules are in `CLAUDE.md`: "Storage".

**Decisions.** A reader's own data that can't be read is an error, never an empty form. nodemailer stays at 10 and next at 15: the next major versions are not needed for a known hole.

**Traps found.** The guard of V_48 protects one request. A form is filled in one request and saved in another, so it needs the answer "can't be read" at the start. Replacing `Date.now` does not hold `new Date()`.

**Verified and not verified, and all rounds in one table.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** For the owner: the switch of V_50, and the reset day on Upstash's usage page. When the database is back: read by hand the first real story links, sentence sources, corrections, opening lines (`week:<monday>`) and the Sunday email.

## Dec 26 2026: briefings without the database are on (branch `V_52-briefings-on`)

**Asked.** The owner's answer to the question of V_50: "Yes, turn it on". The approval covers the merge and the check on the live site.

**What changed.** `spareAllowed` is on unless `BRIEFINGS_WITHOUT_DATABASE=0`. `spareBriefing` no longer asks whether the database refuses at this moment: its callers use it when the stored briefing is missing or old. `/api/digest`, `/api/translate`, `scripts/v19/spare.ts`, and `WALK_PRETEND=1` for the V_50 walk.

**Decisions.** Writing needs a refusing database, showing does not. The banner on the page stays as it is.

**Traps found.** "The database answers" is not "the database is back".

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

**Next.** When the database is back: check that the stored briefings return by themselves, then the list under "The final test" above.

## Dec 26 2026: no card starts in the middle of a thought (branch `V_53-whole-thoughts`)

**Asked.** The owner said yes to fixing the cut card that the live check of V_52 found.

**What changed.** `upToFirstCut` in `src/lib/stories/explain.ts`, used by `dropUntraceable` and `citedText`, and `WHY_UNCLEAR`. One line of `/how` in 8 languages.

**Decisions.** A text ends at the first deleted sentence. A list of words like "at the same time" per language would miss "it" and "that", and would have to be kept for ever.

**Traps found.** A check that judges sentences one by one must also ask what is left.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

## Dec 28 2026: short briefings are filled (branch `V_54-fuller-briefings`)

**Asked.** The owner said "Ship V_54": plain cards for short briefings, and a count of why cards are missing.

**What changed.** `fillStories` in `src/lib/stories/plain.ts` (`FEW_CARDS` 4, `FULL_BRIEFING` 7), `made` from `explain.ts` through `job.ts` into the digest, `PlainFill` on the page. A digest can now have `stories` and `plainStories` together: every place that took one or the other takes both.

**Traps found.** First load is at 159.7 of 160 kB: the next thing on the front page needs something taken out.

**Next step.** Read `made` in `/api/digest?section=vn|us|world` over some days before changing the number check or the prompt.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

## Dec 29 2026: check and tune (branch `V_55-check-and-tune`)

**Asked.** Check every link, tailor and run the tests, look at speed and at what is redundant. Rounds like this are for review, tests and speed, not for features.

**What changed.** `keepAsking` in `src/lib/ask-again.ts` and `useAsk` in `src/components/use-ask.ts` (the one loader of the day cards, the home block, `/today` and the company page). `shared` in `src/lib/keep-outside.ts`. `storeDown` in the tick's answer. `silent` in `eastmoney.ts`. `data` in `past-view.ts`. New test parts: `links`, `addresses`, `silent-source`, `shared-closes`, `ask-again`. `scripts/no-net.cjs`, `scripts/walks/seeded.cjs`.

**Traps found.** A browser check on old test data fails where the app is right, or passes without having looked. A page that says "did not load" must also say to itself when to try again. VNDirect refuses some hand-made queries: test through the app's own code.

**Verified and not verified.** In [`docs/rounds-log.md`](../rounds-log.md).

## Dec 29 2026: do the tests catch mistakes? (branch `V_56-tests-catch-mistakes`)

**Asked.** Second of the check rounds: break the code on purpose, see whether a test fails, add what is missing.

**What changed.** Ten new test parts and nine extended ones (list in `docs/rounds-log.md`). Four fixes: `analogs.ts` (a trade war or price war is no military war), `percentIn` in `llm/predict.ts` (a call without a confidence is 50, not 0), `currencyOf` in `quote-view.ts` and its use in `portfolioMath.ts` and `chart.ts` (pence, and exchanges we do not know).

**Traps found.** A check inside `if` may never run. A list of made-up stories without one of a kind tests nothing about that kind. A regular expression for "war" needs the words before it.

**For later rounds.** V_59: with DNSE and Vietcap silent, a list of 11 Vietnamese shares costs 78 requests, because `getChart` asks VNDirect and Yahoo per share before the batch in `quote.ts` is reached. V_63: `analyze` in `llm/index.ts` (the briefing call from before v19) and what only it uses run in tests only.

## Dec 29 2026: the turn of the year (branch `V_57-turn-of-the-year`)

- One function per question now: `openMinsOn(key, date)` next to `closeMinsOn` (late openings), used by `sessionState`, `isStale` and `dailyTarget`. Do not read `SESSIONS[tz].open` for a given day.
- `liveHours` for futures and currencies looks at the trading day an evening belongs to (from 17:00 New York it is the next day). Currencies rest on Jan 1 and Dec 25.
- `marketPhase` and `vnMarketPhase` name the next session with its date.
- `mailBefore` (`morning-mail.ts`) is the moment of the email before, over weekends and the holidays on which that email is skipped.
- `holidays.ts`: Shanghai, Mumbai and Frankfurt 2027 are confirmed. When HOSE publishes Tet 2027 and KRX its 2027 list, compare the dates and take them out of `provisional`.
- To see the pages on another day, start a local server with a small preload that replaces `Date`. Next.js copies the class's own functions, so `parse` and `UTC` must be defined on it and not only inherited.

## Dec 29 2026: the front end on a slow phone (branch `V_58-slow-phone`)

- `src/lib/intl.ts` is the one place that makes `Intl` writers (`dateFmt`, `numFmt`, `relFmt`, `listFmt`, `nameFmt`), next to `dates.ts` and `markets.ts`. `scripts/v19/intl-once.ts` fails on a new one elsewhere, also on `toLocaleString` and its like.
- `nextRuns` in `timetable.ts` stops at the answer. Do not build whole days to show the next run.
- `components/next-update.tsx` keeps the timetable out of the first load. Sources of data go in comments, not in data that the browser gets.
- A part that is drawn only once the page is ready may read the clock in its first draw. An empty first draw moves the page.
- A part that arrives late belongs in the place of the grey boxes, not above lines that are already on the screen.
- `states.cjs slow` also makes the first visit of somebody signed in (`E2E_FAKE_AUTH=1`). Before V_58 only visitors were measured.

## Dec 29 2026: the back end (branch `V_59-back-end`)

- A new price source gets a `SourceRest` (`src/lib/source-rest.ts`): `refused()` on a 403 or 429, `unanswered()` on silence or a 5xx, `answered()` on anything the source says about the question itself. Its tests-only `clear` belongs in `clearPriceCaches`.
- Nasdaq only through `nasdaqGet`. Lists of days or symbols go through `pool`, a few at a time, so that a refusal can stop the rest.
- `vnMinutes` in `chart.ts` is for readers of many shares (`quote.ts`). `getChart` stays the full chain for one chart.
- `settled` in `quote.ts` decides which prices are kept 15 minutes. A price of the session that is on, or that ended less than an hour ago, never is.
- A test whose fake request never ends must call `clearWorldCache()` after it: the next reader of the same table waits with the first one. Real requests end after 12 s.

## Dec 29 2026: are the numbers right (branch `V_60-numbers-right`)

- A currency's daily rows from Yahoo are never read as they come: `currencyDays` in `yahoo.ts` makes closes of them. A new reader of daily rows goes through `yahooSpark(…, "1d")` or `getChart`, which both do it.
- A currency's day is London's and a coin's is UTC's (`sessionDate` in `quote.ts`), not the clock its chart is drawn in.
- `STALE_MS` is 20 minutes because Yahoo is exactly 15 late for the European indexes, the Russell 2000, the VIX and US yields. "Live" on a chart has its own limit (`LIVE_MS`, 5 minutes).
- `strayWeekdays` checks "what happened" only. "Why" and "watch" may name a day of the calendar.
- `fmtPct` and `fmtChange` in `format.ts` are the two ways to write a move. The alert emails had their own copy of the first.
- CNBC's quote address refuses programs. Do not use it as a second source.

## Dec 29 2026: emails, share links and pictures (branch `V_61-emails-and-pictures`)

- Every email ends with `reason()` and the address `MAIL_OFF_PATH` (`/#alerts`), in the HTML, in the text and as the `List-Unsubscribe` header (`EmailMessage.off`). The page side is `useMailLink` in `shell/hooks.ts`. The test email has neither, because nothing is subscribed.
- `mailPrefs()` in `alerts.ts` gives an email's language and zone together. `mailZone` moved to `zones.ts`.
- A picture's text: `cutTo` and `sizeFor` (`lib/picture-text.ts`), never `.length`. Two texts side by side: the long one gets `flex: 1`, the short one `flexShrink: 0`. `flexShrink` alone prints one over the other.
- After a change to a picture, look at it in Japanese and Chinese. The tests read what is handed to the picture library, not what it draws.
- `inARow` joins sentences, because Chinese and Japanese put no space after their full stop.
- Search: with `near`, companies and words stand first whatever the news scores.

## Dec 29 2026: locks and privacy (branch `V_62-locks-and-privacy`)

- Somebody asks for deletion by email: compare the sender with the account's address, then run `npx tsx scripts/forget-reader.ts <email>` with the live settings in the environment (its header lists them), read the list, and run it again with `--yes`. If the database refuses, it says so: run it again later.
- `caller.ts` imports nothing, so that `auth.ts` can use it. `ratelimit.ts` hands on `memHit`, `ipKey` and `clientIp`.
- `hit()` is one INCR on a key per day. A limit that is reached is remembered by the instance and costs nothing.
- Limits per address: `CALLER_PER_MIN` (600) and `CALLER_PER_DAY` (10,000). A tab that is open for a whole weekday asks these routes about 800 times (`redis-budget`), so 10,000 is about 12 such tabs or a class of 30 reading for a while. Raise them if a school or an office is refused.
- `keysWith` in `store.ts` walks all keys. Never call it from a page or a tick.

## Dec 30 2026: less to carry (branch `V_63-less-to-carry`)

- `llm/schema.ts` is `llm/reply.ts` now: `extractJSON`, `saidText`, `directionOf`. A new kind of model reply goes through them.
- `scripts/v19/nothing-unused.ts` fails on what nobody uses. A word whose key is put together at run time goes into its `BUILT` table, an export only tests may use into `FOR_TESTS`.
- A public page on the server gets its language from `askedLang` (`lib/page-ask.ts`) and its top from `PageTop` (`page-langs.tsx`).
- `hardlyMoved` (`lib/hardly-moved.ts`) is the one rule for a move that would round to 0.0%.
- A price source also calls `waitedOut(since)` when `timedOut(e)`: a request that ran out while the source answered nobody. Its limit is `PRICE_WAIT_MS`. `hanging-source.ts` has one line per source, so a new one is added there.
- The color of a move is `moveTone(pct, digits)` with the digits that `fmtPct` shows. Never `pct >= 0 ? "up" : "down"`.

## Dec 30 2026: state after the check rounds (V_55 to V_64)

- **Goal:** review, inspection, tests and speed. No new features. All ten rounds are done.
- **State when this was written:** V_55 to V_63 are pull requests #60 to #68, stacked in that order, all green. V_64 changed no code.
- **To merge:** only after the owner's yes. Locally, one after another with `--no-ff`, then check that the tree equals the tested commit, then push `main`.
- **After the merge, read only:** `/week`, `/today`, the source under a past event as plain text, and that the next "Scheduler backup" run warns and does not fail.
- **Once the database answers again:** do stored briefings return, the first story links by hand, corrections, opening lines, the Sunday email, and `forget-reader.ts` as a list.
- **Open:** without a Finnhub key a silent Yahoo still costs about 34 s. Emails were not seen in real mail programs. The 2027 dates marked as expected (V_57). `CLAUDE.md` is 113 kB, and its history could move out.

## Jan 1 2027: dates that tell (branch `V_65-dates-that-tell`)

- V_55 to V_63 were merged on Dec 31 (`52b1a74`). The database answers again since the new month.
- A time for a reader goes through `timeAt` or `marketTime`. `dayClockIn` stays without a clock of its own, because tests call it with fixed dates.
- `ended(run, today)` in `predictions-view.ts` is the one rule for a run that is over. `callsOf(sets, now)` is for places that write "Today" or "This week" beside a call.
- No currency has an exchange of its own in `exchangeTz`. Its day is still London's (`sessionDate` in `quote.ts`).
- A sentence never names a language itself. It takes `{lang}`.
- **Open:** the 07:00 emails still write "Today" beside yesterday's daily call, because the new one comes at 07:45. Owner's choice: leave daily calls out of those emails, or name their day.
- **Open:** January's real use of the database. The target is under 12,000 commands a day.
