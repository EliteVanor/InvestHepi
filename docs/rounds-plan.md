# Rounds plan: Dec 22 to Dec 23 2026

Eight rounds, one roadmap. Khoi asked (Dec 21) for a round every 5 hours until 9:00 on Dec 23, Vancouver time (17:00 UTC), each round big, planned together before the first one starts. **Changed Dec 21 22:23 UTC:** Khoi asked to start the next round at once and to size the rest so they use most of the usage limit. V_33 moved to "now", every later round moved up one slot, and the free slot became V_39 (stock pages). The stress test is now V_40. Every scheduled round reads this file first, does its row, and logs the result in [`rounds-log.md`](rounds-log.md).

## The idea

Today a reader sees good cards for one day and then they are gone. The roadmap turns a card into something that **has an address, teaches, continues, shows its evidence, and adds up to a week**.

```
 V_33 address ──► V_34 terms ──► V_35 threads ──► V_36 evidence
 (story page)     (learn)        (follow)         (corrections, sources)
      │                              │                  │
      │                              ▼                  ▼
      ├────────────────────────► V_38 the week ◄────────┘
      │                              ▲
      │     V_37 Vietnam depth ──────┤
      ▼                              │
 V_39 stock pages ◄── V_35, V_37 ────┘        V_40 stress test closes all
```

- The story page (33) is where terms (34), threads (35) and evidence (36) are shown in full.
- Threads (35) and evidence (36) feed the weekly page (38). So does the Vietnam panel (37).
- The stock page (39) collects a company's stories (33, 35), its Vietnamese flows (37) and its past calls in one place.
- Round 40 adds no features. It tests the other seven together.

## Schedule

| Start (UTC) | Vancouver | Branch | Round |
|---|---|---|---|
| Dec 21 22:25 | Dec 21 14:25 | `V_33-story-pages` | A useful page while the store is down; a story has its own page and share image |
| Dec 22 03:00 | Dec 21 19:00 | `V_34-learn-terms` | Learn the terms |
| Dec 22 08:00 | Dec 22 00:00 | `V_35-story-threads` | Follow a story over days |
| Dec 22 13:00 | Dec 22 05:00 | `V_36-evidence` | Corrections and who reported what |
| Dec 22 18:00 | Dec 22 10:00 | `V_37-vietnam-depth` | Vietnam: flows, gold, rates, the dong |
| Dec 22 23:00 | Dec 22 15:00 | `V_38-week-in-review` | The week in five minutes |
| Dec 23 04:00 | Dec 22 20:00 | `V_39-stock-pages` | One page per company: news on its chart, calls, dates |
| Dec 23 09:00 | Dec 23 01:00 | `V_40-stress-test` | Stress test and repairs, final report |

The numbers are a plan. If another branch takes one first, use the next free number.

## How big a round is

**Target: use most of the usage limit, about 85 to 90% of it, and leave about 10% spare** so a round can still finish its tests and merge.

- **What is known.** On Dec 21 at 22:22 UTC, after round one, Khoi's meter read 45%.
- **What is assumed.** That 45% covers one round by each of the three project sessions, in equal parts (about 15% each), and the meter is the 5-hour one. A session cannot read the meter, so this is an estimate.
- **What follows.** Each session can spend about 30% a round, which is **two V_31s**. V_31 is the measure: 7 commits, 76 files, about 1,700 lines added, 5 reader features, 5 new test files.

How a round fills that:

1. The core ships first.
2. Then every stretch item, in order.
3. Then the reserve list below, one item at a time, until 60 minutes before the next round.
4. Then only tests, docs and the merge. A round merges what is finished and tested. The rest goes to the top of the next round, never into a half-done merge.
5. Each round logs its size (files, lines, features, time from start to merge). If Khoi gives a new meter reading, the target changes here.

**Reserve list** (any round, each stands alone, no AI, free tiers). V_33 built the first six (own call, offline, calendar files, RSS, copy as text, text size). The next ones:

- Search the stories and headlines still stored, without accents.
- Save a story card to read later, on this device (today only headlines can be saved).
- A "quiet" switch: hide the price strip, movers and predictions for readers who want only the news.
- Listen to one story, not only the whole briefing.
- Keyboard: next and previous story.
- A share picture for the big picture of the day.

## Research

What was read: the code of Kagi News (`kagisearch/kite-public`, MIT, the closest app to this one), and search summaries for the rest (the pages themselves were not opened, marked "summary"). Ideas are borrowed, not code.

| Finding | Source | What it changes here |
|---|---|---|
| Every Kagi story has a permanent address: edition / category / story | Kagi code, `src/routes` | V_33 |
| "The story so far" is a list of linked earlier stories, shown from two up, 4 before "Show more", each marked as a continuation or a split | Kagi code, `StoryThread.svelte` | V_35 |
| Corrections are listed on the story, and one made after you read it is highlighted: "Corrected after your read" | Kagi code, `StoryCorrections.svelte` | V_36 |
| Citations sit on sentences, not only at the end; a reader said nearly every sentence cites its article and praised it | Kagi code, `CitationText.svelte`; [GeekNews](https://news.hada.io/topic?id=23381) (summary) | V_36 |
| There is a "simplify" button and a vocabulary service | Kagi code, `api/simplify`, `api/vocabulary` | V_34 |
| Particle offers "Explain like I'm 5", the 5 Ws, and questions about one story, including ones others asked | [TechCrunch](https://techcrunch.com/2024/11/12/particle-launches-an-ai-news-app-to-help-publishers-instead-of-just-stealing-their-work) (summary) | V_33, V_34 |
| Young readers want news that is relevant, easier to follow and less gloomy, and are open to AI that explains | [Reuters Institute, March 2026](https://reutersinstitute.politics.ox.ac.uk/understanding-young-news-audiences-time-rapid-change) (summary) | V_34 |
| 45% of AI assistants' news answers had a significant problem, 31% a serious sourcing one | [EBU and BBC, October 2025](https://www.ebu.ch/news/2025/10/ai-s-systemic-distortion-of-news-is-consistent-across-languages-and-territories-international-study-by-public-service-broadcaste) (summary) | V_36 |
| Spaced recall helps adults keep new words. The studies are on language learning, not news terms | [Cambridge](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/does-repeated-practice-make-perfect-the-effects-of-withinsession-repeated-retrieval-on-second-language-vocabulary-learning/F14BA8A576CD2563D14CEA46E35D842E) (summary) | V_34 |
| Vietnam's FTSE upgrade took effect Sep 21 2026 and is phased in to Sep 2027. Foreign flows drive the story; retail investors dominate trading | [Fortune](https://fortune.com/2026/09/24/vietnam-ftse-emerging-market-upgrade-foreign-investment-mismatch/) (summary) | V_37 |
| Link previews are read without running scripts, and apps cache them, so a story's image needs its own address | [Facebook](https://developers.facebook.com/docs/sharing/webmasters/images) (summary); no official Zalo page found | V_33 |

## The rounds

### V_33: a story has its own page
**First: a useful page while the store is down.** Production is in that state now (checked Dec 21 22:00 UTC): every section shows the rule-based copy with no story cards. Group the live headlines into stories in code (`clusterStories`, already there), and show each as a plain card: headline, outlets, links, today's move of a named market. No AI and no store, clearly labeled as not explained by AI.

**Core.** `/s/<section>/<id>`: a server-rendered page with the whole card (no "More" tap), in the reader's language when a translation is cached, a link back to today's news, and previous and next. V_31's `/?s=&story=` links go there. Title, description and a share image per story (headline, section, date; Vietnamese letters checked). A story past its 3 days says so and offers today's. "Ask about this story": two or three questions made from the card in code, answered by Ask AI with that card as its context.
**Stretch.** A print style. A sitemap of the stories still stored. "Copy as text".
**Done when** a link works with the story gone from the list, the tags are in the first HTML, an unknown or malformed id gives a plain 404, and a crawler loop over ids costs one Redis read each and no AI.
**Cost.** No scheduled AI. One MGET a view, with the page cached for minutes. Ask AI stays inside its daily limits.

### V_34: learn the terms
**Core.** `/learn` (`/terms` is already the Terms of Use page): every concept card already written, searchable without accents, grouped by theme, each linking to the stories that use it now. Terms are underlined in the text of a card and open the existing sheet. "Simpler" on a card: a plainer version of what and why, written once per story and language, then shared by all readers. The quick check brings back a term the reader opened or missed, after 1, 3 and 7 days, from this device only. No streaks, no score kept.
**Stretch.** Review all stored Vietnamese concept texts against a list of standard finance terms (open since V_25). A term of the day in the 07:00 email. Terms that belong together linked to each other ("see also"), by shared stories.
**Done when** a missed term returns on the right day with a pinned clock, and "Simpler" passes the same number guard as the card.
**Cost.** At most 30 small AI calls a day app-wide for "Simpler", refused past the visitor ceiling. The list of terms is one stored key, never a scan.

### V_35: follow a story over days
**Core.** A thread links a new story to an older one about the same event after the 3-day card is gone: a small record per thread (title, date and one line per step, 30 days). The matching is code first (the shared words and companies `relatedStories` already finds); a doubtful match is left out, because a wrong link is worse than none. The story page shows the thread. "Follow this story": followed stories come first with what changed, and join the 07:00 email the reader already gets.
**Stretch.** "What we expected": the card's old watch line next to what happened. A thread on the price chart of the market it moved.
**Done when** a week of recorded headlines gives threads with no false link in a hand-checked sample, and the simulated Redis day stays under 6,000 commands.
**Cost.** No new AI call. One thread key per section, read in the run's MGET.

### V_36: evidence
**Core.** Each sentence of what and why carries the headline ids it came from (the model already receives them), checked in code and shown as small numbers that open the source. "Where reports differ": when member headlines give different numbers for the same thing, the card says who said what, found by code. Corrections: when a re-explained card changes a number or takes back a claim, the card lists it, and marks it if the reader saw the older version (V_31's marks know which). `/corrections` lists the last 30 days.
**Stretch.** Reader reports (V_26) lead to a correction in one step from the owner's Status panel. A source page per outlet: how many stories, which sections, how often alone.
**Done when** an audit of stored real briefings, if any can be read by then, traces every sentence, and a made-up id is dropped by a test.
**Cost.** About 100 to 200 more output tokens per briefing, to be measured against the free day before merging.

### V_37: Vietnam in depth
**Core.** A "Today in Vietnam" block: foreign net buying and selling, market breadth and turnover against the 20-day average, gold (SJC against world gold), the dong, and bank rates. Each number has its date and source and one line on what it means. The FTSE phase-in dates join the calendar. Terms link to V_34.
**First step** is testing the data sources. The session's environment allows the main Vietnamese hosts. A number with no reliable free source is left out, not estimated.
**Stretch.** The same block for the US (yields, dollar, breadth). Vietnam's sectors: which led and which lagged today, with the money that went in.
**Cost.** No AI. A few HTTP calls a session, cached 10 minutes or longer.

### V_38: the week in five minutes
**Core.** `/week`: the threads that moved most, the week's numbers, terms worth keeping, the past week's calls against "always up", and what is on next week's calendar. Built once on Saturday from stored data, with one AI call per shared section for the three-line opening. The Sunday email, which is mostly the hit rate and a calendar today, becomes this page in short form.
**Stretch.** Past weeks by date. A week quiz built like the quick check. A share image for the week.
**Done when** every number on the page comes from a stored record, and a week with a missing day still renders and says which day is missing.
**Cost.** Three AI calls a week, plus the Vietnamese translation.

### V_39: one page per company
**Core.** `/stock/<symbol>`: the price chart with a mark on each day a story named the company, the stories themselves (from their stored cards and threads), the model's past calls on it with how they ended against "always up", the next dates (earnings, dividends, holidays), and what kind of company it is in one line. Every company name in a card, the headlines and the search opens it. A holding shows what today's stories did to it.
**Stretch.** Two companies side by side. A share image per company. "Why did it move?": the day's stories that name it next to the day's move, never claiming a cause the reports do not state.
**Done when** a company with no news, a delisted one and an unknown symbol each give a plain page, and a view costs at most two Redis commands.
**Cost.** No AI. Prices from the sources already used, cached as today.

### V_40: stress test and repairs
No new features. Every reader path end to end in 8 languages, phones from 320 px, light and dark, signed in and out. Accessibility: keyboard, screen reader names, contrast. The store down, every AI model down, a slow network. The full simulated Redis day and AI day with all seven rounds in. A security pass over the new public pages. First load kept under 175 kB. Leftovers from the earlier rounds. README, About page and privacy page brought up to date. Then one final report.

## Rules for every round

1. Start: read this file, the last entry in the log and `HANDOFF.md`. Check that `main` is green and look at production read-only if it can be reached. Finish leftovers first.
2. Free tiers only. Count Redis commands and AI tokens for each change. The limit is 6,000 simulated commands a weekday.
3. Settled, not up for change: call wording stays, email only, no web push, no streaks, no bias ratings, no comments, no paid tier.
4. Tests, types and both builds pass, the browser pass is done at 320 to 1440 px, tablets (720 to 1023 px) included, in 8 languages, and the repository's own `ci` run is green on the final commit. Only then merge.
5. Log it in `rounds-log.md`: what shipped, what was checked, what was not, what moved to the next round.
6. Change this plan when a round learns something, and say what changed and why.

## Risks

- **Production is paused.** Checked Dec 21 22:00 UTC: the database refuses every call (`storeDown`), no briefing or prediction ran in the last day, and readers get the rule-based copy. Upstash's free monthly limit ran out around Dec 16. Earlier notes expect it back at the monthly reset; the exact day is not confirmed. Until then the card features are invisible to readers, so every round has to behave well in that state.
- **No AI keys in the sandbox.** Prompts are tested with stand-in replies. Real output needs a look on production.
- **Eight merges in 40 hours.** Little soak time between them. V_40 is there for that, and each round can be reverted alone.

## What would help, from Khoi

- The database back before the monthly reset: only Upstash's pay-as-you-go plan does that ($0.20 per 100K commands according to its pricing page, summary only). It breaks the free-tiers-only rule, so it is Khoi's call.

Network access is settled: since Dec 21 this session runs on the `invest-helper` environment, which allows the live site, VNDirect (`api-finfo`), DNSE (`services.entrade.com.vn`), Vietcap, SSI and CafeF.
