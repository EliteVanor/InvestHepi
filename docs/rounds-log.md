# Rounds log

One entry per improvement round, newest first. The roadmap is [`rounds-plan.md`](rounds-plan.md); details are in [`dev-notes/HANDOFF.md`](dev-notes/HANDOFF.md).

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
