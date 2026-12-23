# Rounds log

One entry per improvement round, newest first. The roadmap is [`rounds-plan.md`](rounds-plan.md); details are in [`dev-notes/HANDOFF.md`](dev-notes/HANDOFF.md).

## Plan review 1 (Dec 22 2026, start of V_37)

- **Is the database back?** No. At 18:00 UTC `/api/status` still says the store is down, and all three briefings are paused. Upstash's public pages name the limit (500,000 commands a month) but not the day it resets. The safe reading is that it can stay down until the new year.
- **Which walks fail?** None. All 10 pass on today's build. The live site passed its read-only check after V_36: both new pages, their pictures, eight questions, and `/safe` with no network after one visit.
- **What did the rounds learn?** A page that needs nobody else's server is the cheapest thing to build and the only thing readers can see now. Numbers made by code need no AI. Each new block on the front page costs a phone reader a screen, so blocks must earn their place.
- **What did they cost?** V_34 about 2 hours, V_36 about 40 minutes of building in a 5 hour slot. There is room: a round should always reach its stretch list and then the reserve list.
- **Does each coming round still beat the reserve list?** V_38 to V_43 work without the database, so nothing is lost by keeping them. V_44, V_45 and V_47 need stored cards. V_46 and V_48 mostly do not. If the database is still down at review 2, V_46 and V_48 should move ahead of V_44.
- **Question looked up:** do people avoid news because of its mood or its amount? Both. In the 2025 Digital News Report 39% of avoiders named the effect on their mood and 31% the sheer amount (seen in a search summary, not in the report). So Calm must cut the amount and not only the tone.
- **Second question:** can a web page pause a phone's voice? Developers report that Android treats "pause" as "stop". So our player remembers the sentence and starts it again.
- **Decided: the day card on phones.** The first story sat about 1,260 px down on the Vietnam and US tabs. On phones the first two lines keep their sentence. The other lines show their number and open with a tap.
- **Decided: Quick and Full.** The plan called both "today's page". Quick is today's page, with cards closed. Full is the same page with every card open.
- **Order of rounds:** no change.

## Plan review 2 (Dec 23 2026, start of V_41)

- **Is the database back?** No. At 14:00 UTC `/api/status` still says the store is down, and no briefing ran.
- **What did the rounds learn?** The bugs worth finding came from real data and from walks, not from unit tests: real headlines linked a broker to the wrong company, one slip in a price table became a record fall, a choice in the address could not be opened offline. Rules that live in several copies are missed in the next place: the double full stop came back three times until one helper held it.
- **What did they cost?** V_38 to V_40 each finished in 1 to 2 of their 4 hours, with the stretch and reserve lists done. The limit is no longer the time but the list of things worth building.
- **Does each coming round still beat the reserve list?** V_42 to V_45 work without the database. The reserve list is empty, so yes.
- **Order changed.** `find-anything` is now V_44 and `share-and-teach` V_45, with review 3. Threads, evidence and the week follow as V_46 to V_48. They need stored cards, and each day later is a better chance that the database is back. The scheduled tasks have the new order.
- **Question looked up:** does a chart as sound help blind readers? As a companion. In interviews with 12 screen reader users it gave the overview and the trend but little detail ([study](https://faculty.washington.edu/wobbrock/pubs/w4a-25.01.pdf)). Seen in a search summary, not in the full paper. So V_43 builds words and tables first and sound last.

## V_40: the long view (Dec 23 2026)

- **Shipped, core:** next to today's move of an index, how many days of the year before moved as much (home market, Vietnam card, quick look, company page, emails). `/long`: 13 series over 1, 5, 10, 20 or all years, the worst falls and how long each took to recover. The same amount every month: money paid in, value, worst moment, and the same with a start one year later. Your own savings rate next to it. After a fall over 2% the front page offers this page above the predictions.
- **Shipped, stretch:** the reader's own currency (six). A share picture without an amount.
- **Shipped, extra:** how staying 1, 5, 10 or 20 years ended from every start month there is. The S&P 500 and gold in today's prices, with US price rises taken out. The S&P 500 with dividends. Every year in one list. Two series side by side. The page opens without a network.
- **How far back:** S&P 500 from 1926 and gold from 1971 (monthly averages), VN-Index from July 2000 (daily), other indexes from January 2023, SJC gold from February 2025, the dollar in dong about one year. The page shows the first date. The DAX counts dividends, the others do not, and the page says so.
- **Fixed on the way:** a slip in VNDirect's dollar table (6.7 instead of about 26,000) would have been the worst fall in history. A choice made on the page could not be reloaded without a network. Sentences that end in a short date had two full stops in Korean: the rule existed in five copies, now in one.
- **Checked:** 20 suites, types, both builds, 25 walks (3 new), 2,240 views of `/long` and 128 of the front page in 8 languages with none broken, the database refusing, a dead source, no network. Two results were computed again by a separate script from the raw file: 46 of 247 days, and 121 payments worth 176,573,544 dong. Known history fits: the VN-Index fell 79.9% from March 2007 to February 2009. KOSPI's +17.9% on July 31 2026 looked wrong, but Eastmoney has the same closes.
- **Not checked:** the new texts by native speakers. Whether the free data sets stay updated: the page shows the date of the newest value.
- **Left out, with the reason:** the dong as "your currency" (no free source for more than a year). Fees, tax, and dividends other than the S&P 500's. The page says so.
- **Cost:** no AI, no database command. First load 171.6 kB of 175.
- **Production at the start (09:00 UTC):** the database still refuses.
- **Production (10:00 UTC, read-only):** all series answer, a strange one is refused, the share picture is a picture, the counts show on the front page and on index pages, no script errors, nothing wider than the screen.

## V_39: one page per company (Dec 23 2026)

- **Shipped, core:** `/stock/<symbol>` for US and Vietnamese companies, funds and indexes. What the company does in one line, price and chart, and its sector and market on the same day. "Why did it move?" lists the reports that name it. When none does: "No report we read explains this move." Dates, 20 days of foreign buying and selling, how much foreigners may still buy, what the company told the exchange, and our model's past calls next to "always up".
- **Shipped, stretch:** SEC filings with what each form is. Two companies side by side from the same start. A share picture without a price. Price to profit, price to book value and market value for Vietnamese companies, each with its meaning.
- **Names open the page:** in story cards, headlines, movers, the home market, search, the watchlist and holdings. The number next to a name still opens the quick look.
- **Fixed on the way:** "Intel" was found in every headline with "intelligence", so a story could show the wrong company. Names now match as whole words. An index could show a change from two sessions ago while Yahoo's summary was a day behind (V_38's fix covered one of two cases). A server page showed the raw key "vd.dong" to English readers.
- **Different from the plan:** the news list also uses Finnhub's company news for US companies. Our own feeds rarely name one US company.
- **Left out, with the reason:** next results date for Vietnamese companies, dividend dates and ratios for US companies: no free source we could check. The page says so in one line each.
- **Checked:** 20 suites with two new parts, types, both builds, 22 walks (3 new), 2,240 browser views in 8 languages at 320 to 1440 px with none broken, the database refusing, unknown and delisted symbols, dead sources, and a crawler over eight symbols.
- **Not checked:** SEC's document links (the site is blocked in the build sandbox, its data host is not). The new texts by native speakers.
- **Cost:** no AI. A page view costs at most two database commands, and the next views in that language none for 5 minutes. First load 171 kB of 175.
- **Production at the start (04:00 UTC):** the database still refuses.
- **Production (05:05 UTC, read-only):** the pages, 404s, share picture, SEC list, Finnhub reports and results dates are live, with nothing past the screen. Real headlines showed two faults that made-up ones had not: "Chứng khoán HD", a broker in Hanoi, linked to Home Depot, and stock tips ("5 Best AI Stocks to Buy") stood above the day's reports for Nvidia. Follow-up `V_39-real-headlines`: tips are left out, reports about the price come first, and two capitals in a Vietnamese headline are no US code.

## V_38: your own market first (Dec 22 2026, PR #35)

- **Shipped, core:** the World tab starts with a home market, 11 to choose from. It shows the index with its last session in words, five large companies, the currency against the dollar, open or closed, and headlines. The first guess comes from language and time zone, says so, and changes with one pick. Every number has its day and its source. Real calendars for Korea, Shanghai, Madrid and Mumbai.
- **Shipped, stretch:** the closing days of each market as a calendar file. The home market in the 07:00 World email, only for readers who chose one.
- **Shipped, extra:** the player reads the home market first on World.
- **Fixed on the way:** four exchanges counted as open on their own holidays. Yahoo's "previous close" for the DAX, CAC, FTSE, IBEX and Hang Seng was two sessions old, so a rise of 0.6% could show as 1.9%. Production gets those indexes from other sources, so readers there should not have seen it. With Eastmoney down, the home block alone would have cost about 2,000 database commands a day: the copy now stays in memory. A word opened from inside a card showed its sheet trapped in that card, under the tab bar: since V_35 for the day card, and in the new block. Every sheet now opens over the page. The first version of the block was 1,127 px high on a phone for Vietnam: now 725, and a walk checks it.
- **Headlines per market:** Vietnam: VnExpress and CafeF (tested). US: CNBC and NPR (already in use). Japan, Korea, China, Hong Kong, UK, India: BBC. Germany: tagesschau.de. The BBC and tagesschau addresses could not be opened from the build sandbox. They answer on production. France and Spain: no feed with terms we could read, the page says that headlines are missing. INSEE and INE (the statistics offices) are the best candidates.
- **Different from the plan:** headlines are read when someone opens the market instead of by the tick. That costs no database command and works while the database refuses.
- **Left out, with the reason:** an AI briefing per home market. The plan says to measure the AI day first, and AI runs are paused while the database refuses. RSS per home market: it would republish one publisher's feed. A rupee rate: no free source. Samsung and other companies without a free price.
- **Known limit:** on production the KOSPI, Shanghai, CAC and Nifty come from a daily source that is a day late. The page says so.
- **Checked:** 20 suites with a new part, types, both builds, 19 walks (3 new), 1,600 browser views in 8 languages at 320 to 1440 px with none broken, the database refusing, no network, a dead source, and the rate limit.
- **Not checked:** holiday tables against the exchanges' own pages (they came from search results; most 2027 dates are marked as expected). A delivered World email. The new texts by native speakers.
- **Cost:** no AI. The simulated weekday with all 11 markets open is 5,387 commands of 6,000. First load 169 kB of 175.
- **V_37 on production (Dec 22 19:04 UTC, read-only):** passed. Calm, Quick, the player and the saved list work, six widths without overflow. The database still refused at 23:00 UTC.
- **On production (23:55 UTC, read-only):** passed. All 11 markets answer, 9 with headlines. The block shows in Japanese and Korean, six widths without overflow, no page errors, a word opens over the page. The database still refused.
- **Repaired after that check (PR #36):** Seoul's first answer took 13.4 s and had no index. Quotes now get 5 s, then the last daily close stands in with its own date. The BBC's Japanese, Korean, Chinese and India feeds carry all news, crime included: only headlines about money, companies and the economy are kept, and a day without one says so. The simplified Chinese feed sends traditional characters: the titles are marked as that, and the links go to the simplified page (not opened from here).
- **Moved:** nothing.

## V_37: read your way (Dec 22 2026, PR #34)

- **Shipped, core:** Calm, Quick and Full, picked once under the title or at the end of the page. A line in Calm when the index had an ordinary day. A player that reads the day or one story, with next, back, four speeds, and the line being read. A bookmark that keeps a story's text and links on the device.
- **Shipped, stretch:** `J` and `K` for the next and previous story, a stop timer, the 07:00 emails in a calm form.
- **Shipped from the review:** on phones the day card shows two sentences, and the other lines open with a tap.
- **Shipped, reserve list:** Listen on a story's own page and on the one-page day. Saved stories and headlines as one file: any browser opens it, and the list on another phone reads it back.
- **Fixed on the way:** on tablets of 720 to 768 px the Vietnam tab was cut off in German, Vietnamese, Spanish and French. The counters are dots there now, and the site name gives way first. The first load reached 174.8 kB of 175 with the new parts. The chart, the watchlist and the portfolio now load with My Interests, the only tab that has them: 167.7 kB. A usual daily move of exactly 0.5% was written as 0.6%, a rounding error the new test found.
- **Different from the plan:** the reader's place is kept to within 4 px while switching. Calm still shows a story that a shared link asks for, although it shows only three.
- **Checked:** 20 suites with a new part, types, both builds, 16 walks (6 new), a browser pass over the three ways, the player and the saved list in 8 languages at 320 to 1440 px, the database refusing, and no network.
- **Not checked:** real voices on real phones, above all Android and a locked screen. A delivered calm email. The new texts by native speakers.
## V_36: start here, stay safe (Dec 22 2026, PR #33)

- **Shipped, core:** `/start`, seven short lessons with one picture and one question each. `/safe`, "Is this a scam?": eight questions, the signs found, and what to do now. The official registers and warning pages of 13 places. A "New to investing?" line on the front page for a first visit. Links to `/safe` in the footer and under stories about scams.
- **Shipped, stretch:** a calculator for what a yearly fee does over time. The eight signs as a picture to send to a parent.
- **Shipped, extra:** a Listen button on lessons and glossary words (V_37 can build on `speak.ts`).
- **Fixed on the way:** links to `/learn` and `/day` had no preview picture in chat apps: a page's own tags replaced the site's, picture included. A test now checks every page. The glossary missed the everyday word for "fund" in Chinese and "stock" in Japanese. The briefing's Listen button read one long text, which some browsers cut off: it now reads in short parts.
- **Different from the plan:** the plan asked for each official link to be checked by hand on the day. This sandbox cannot open those sites. Every link was found today in a search limited to the authority's own domain, and the page says "List made on", not "checked". Someone has to click them once.
- **Left out as not confirmed:** phone numbers of the US, Spain, mainland China, Hong Kong and Vietnam.
- **Checked:** 20 suites with 1 new part, types, both builds, 10 walks, 2,032 browser views in 8 languages with none too wide (320 to 1440 px, light and dark, largest text, database refusing), no network after one visit, keyboard only, no JavaScript.
- **Not checked:** the official pages themselves. A real device's voices. Texts in ja, zh, ko, es, fr, de by a native speaker. Previews in Zalo and Messenger.
- **V_35 on production (08:50 UTC, read-only):** the numbers of the day answer for Vietnam and the US with nothing missing, both day pages show them, and the Vietnam tab without AI takes 3.0 s for the first reader (6.7 before) and 0.2 s after. The database still refused at 13:00 UTC.
- **For review 1 (V_37):** the first story on a 390 px phone is at about 1,260 px on the Vietnam and US tabs. Decide whether the day card starts folded.

## V_35: Vietnam in depth (Dec 22 2026, PR #32)

- **Shipped, core:** "Today in Vietnam" on the Vietnam tab: the stock market, SJC gold and its gap to world gold, foreign buying and selling, the dollar, sectors, and the next FTSE step. Each is a sentence made by code, with its date, its source and a word to open. Two 20-day charts with a table each. FTSE's steps and the move of HNX shares to HOSE are in the calendar.
- **Shipped, stretch:** "Today in the US" (short and 10-year rates, inflation, unemployment, the dollar), the five stocks foreigners bought and sold most, and the same lines in the 07:00 Vietnam and US emails and on `/day/vn` and `/day/us`. The card also opens without a network.
- **Fixed on the way:** the holiday table missed Nov 24, a new public holiday, and Jan 2 2026. The page without AI took 6.7 s for the first reader: story comparison did the same work again for every pair, one hanging feed could hold it for 9 s, and it fetched a calendar it did not use. All three are repaired and the CDN now shares that page. The HNX-Index stops on Dec 28 and leaves the page that day by itself.
- **Different from the plan:** sectors use HOSE's own sector indexes, not our averages. Numbers are read every 30 minutes outside trading hours, because gold and the dollar still move. US stocks up and down are left out: Nasdaq refuses servers. Lunar dates stay on the reserve list: the market calendar is not the place for them.
- **Cost of the card:** on a 390 px phone the first story on the Vietnam tab moved from about 680 to about 1,260 px. Review 1 (V_37) should decide whether the card starts folded for readers who come for news.
- **Checked:** 20 suites with 2 new parts, types, both builds, 7 walks, a browser pass in 8 languages with none too wide, dead sources, and no network.
- **Not checked:** the exact FTSE days at FTSE itself (months and weights are confirmed on two CafeF pages, the days come from search results). HNX's own notice. A delivered email. Sentences in ja, zh, ko, es, fr, de by a native speaker. Live unemployment: BLS was over its daily limit for this address.
- **V_34 on production (04:08 UTC, read-only):** all new pages answer, the record picture has real data, nothing is past the screen from 320 to 1440 px. The database still refuses, so underlined words in AI cards and "Simpler words" could not be seen live.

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
