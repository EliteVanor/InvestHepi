# Rounds log

One entry per improvement round, newest first. The roadmap is [`rounds-plan.md`](rounds-plan.md); details are in [`dev-notes/HANDOFF.md`](dev-notes/HANDOFF.md).

## V_34: learn the terms (Dec 22 2026, PR #31)

- **Shipped, core:** a glossary of 60 money words in 8 languages at `/learn`, the same words underlined in stories and calls, words that come back in the quick check after 1, 3 and 7 days, and reader walks as scripts.
- **Shipped, stretch:** "Simpler words" on a card, a word of the day in the 07:00 emails, "Read next" links.
- **Shipped, reserve list:** a story in two languages, the day on one page to print, an install guide per phone, the record as a picture with its sample size, and closing days with Tết in "Up next".
- **Fixed on the way:** the first load had crept to 174 kB. English words that only sheets use now load with the first sheet: 169 kB. ci measures it after the build. The API-surface test missed routes written as `.tsx`. A long outlet name from a live feed made a 320 px page 352 px wide: every list of feed text now breaks long words.
- **Checked:** 20 suites, types, both builds, 5 walks, and a browser pass over every page kind in 8 languages with none too wide.
- **Not checked:** real AI text for "Simpler words" (no AI keys here). The glossary texts and the phone menu names by native speakers or on real phones. Real emails.
- **Production at the start (03:00 UTC, read-only):** the database still refuses. `/api/status` says so, briefings are paused, no story cards. So "Simpler words" and AI concept cards cannot be seen live yet.
- **Dates to confirm:** Tết 2027 closing (Feb 4 to 10) follows the public holiday. HOSE has not announced it, and the page says so.
- **Moved:** "What changed since this morning" to V_44.
- **Size:** about 100 files, 13 reader features, about 2 hours.

## Plan to Dec 25 (Dec 22 2026, docs only)

- **Changed:** the plan runs to Dec 25 19:00 UTC with 18 rounds, V_34 to V_51. Four start with a plan review, two are stress tests. Rounds that work without AI and the database moved to the front.
- **New research:** ten kinds of readers, twelve similar products with strengths and weaknesses, and the data sources tested by hand ([`research/readers-products-apis.md`](research/readers-products-apis.md)).
- **Not checked:** survey and product figures come from search summaries. SEC, FRED, BLS and GDELT were tested after the hosts were allowed: only SEC is usable without a key.

## V_33: a story has its own page (Dec 21 2026, PR #27)

- **Shipped:** story cards without AI while the store is down. A page and a share image per story. Ask about a story. Make your own call first. RSS, calendar files, text size, copy as text, print, a sitemap, and the last briefing without a network. The whole reserve list is done.
- **Fixed:** the top bar on tablets, a 320 px overflow in German, printing from the dark theme.
- **Checked:** 20 suites with 7 new parts, types, both builds, 960 browser views with none too wide, and every new flow in a real browser with made-up stories.
- **Not checked:** previews in Zalo and Messenger, real AI answers about a story, a real phone's calendar and home-screen app.
- **Size:** about 75 files, 11 reader features. Started 22:25 UTC. This is the measure for the next rounds, once Khoi gives a new meter reading.
- **Follow-up the same evening:** old news no longer passes for the day's, and one refused write no longer hides stored values (`V_33-no-stale-news`).
- **Learned:** checking only phones and desktops missed tablets. Every browser pass now includes 720 to 1023 px.

## V_31: read and remember (Dec 21 2026, PR #25)

- **Shipped:** first load 249 kB to 168 kB. New and Updated marks. A link to share one story. A 3-question quick check. A compact phone layout with nothing past the screen from 320 px. A card written again leads with what changed. Tests in about 25 s, from about 60 s.
- **Checked:** 20 suites, types, both builds, a real browser with made-up stories (8 languages, 336 phone views).
- **Production (Dec 21 22:00 UTC, read-only):** the new build is live, and four screen sizes show nothing cut off and no errors. The database is still over its free limit, so there are no story cards there. The marks, the quick check and story sharing could not be seen live.
- **Flaky test fixed:** the paced translation test failed once on GitHub's slower machine. Its fake clock could jump a minute before the second request was recorded. The app's pacing was right. The old test fails on demand with a 60 ms delay, the new one passes.
- **Not checked:** real AI text for the new prompt line, links opened from Zalo or Messenger.
- **Next:** the link stops working when the story leaves the list. V_33 fixes that.
