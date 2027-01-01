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

## Plan review 3 (Dec 24 2026, start of V_45)

- **Is the database back?** No. At 10:00 UTC `/api/status` says the store is down, and all three sections show plain headlines.
- **Which walks fail?** None: 35 of 35 on `main`.
- **What did the rounds learn?** Checks that open every page in every state find what the authors did not think of: V_44's own search page did not open offline, and an arrow 148 px wide had been live for six rounds. A price from inside a session must never count as a close.
- **What did they cost?** V_42 to V_44 used 1 to 1.5 of their 4 hours. First load is what runs out: 173.2 kB of 175.
- **Order changed.** `lighter-faster` moves from V_49 to V_46. It needs no database, and the three rounds behind it all add to the front page. Threads, evidence and the week follow as V_47 to V_49, and review 4 stays at V_49. Each of them now lists first what works without the database. The scheduled tasks have the new order.
- **Question looked up:** what helps when news goes from children to parents in a chat? No study was found on pictures against text, or on Zalo. A course over WhatsApp helped people over 50 to tell real news from false ([Reuters Institute](https://reutersinstitute.politics.ox.ac.uk/news/whatsapp-course-taught-older-spaniards-spot-misinformation-new-research-suggests-it-worked)). A study in three countries reports that trust in the people of a chat lowers the feeling that a message may be false ([NUS](https://fass.nus.edu.sg/srn/?p=31083)). Both seen in a search summary only. So what a reader sends must name the outlets and the date, and the version for parents ends with the sign of a scam.

## Plan review 4 (Dec 25 2026, start of V_49)

- **Is the database back?** No. At 06:00 UTC `/api/status` says the store is down, as it has been since Dec 16. All three sections show plain headlines, with no word on why anything happened.
- **Which walks fail?** None: 48 of 48 on the build of V_48.
- **What did the rounds learn?** Look at what happens in the minute things come back, not only while they are away: a save in that minute could have wiped a list. A rule must be tried on days it has never met. A check that stops halfway reads like one that passed, unless its last line says how much it saw.
- **What did they cost?** V_45 to V_48 used 1 to 2 of their 4 hours each. First load is what runs out: 158.8 kB of 160.
- **Does V_49 still beat the reserve list?** Yes. Two entries are left there and neither is ready. The week's numbers and dates need no database, so the page is useful from its first day.
- **V_50 is decided: briefings while the database is away.** Nine days without a briefing is the largest gap between this site and its goal, and no other round can close it. Since Dec 20 the AI rests while the database refuses, because the database counts what the AI costs. Vercel's own cache can hold a briefing and limit how often one is written. The section in the plan says how, and what to do if it cannot be proven.
- **What earns no place on the front page?** Nothing was removed. The lines above the news (lessons, reading mode) each close with one tap and stay closed. The week gets no block there: one line at the weekend, when no market is open.
- **Question looked up:** is there proof that a digest that ends, or a weekly one, helps people who avoid the news? No study was found, only opinions from the trade. On looking at prices less often: early experiments found that people who look often take less risk, and later ones did not always repeat it ([review of failed repeats](https://www.cambridge.org/core/product/5DCAF0528D2344B78EC9A0BE83681384/core-reader), seen in a search summary). So the page says "this is the week, and here it ends". It does not say that reading weekly makes anybody a better investor.

## V_65: dates that tell (Jan 1 2027)

The database came back on Jan 1. The first look at the live site with stored briefings showed three small mistakes, all older than this round.

| What a reader saw | Why | Now |
|---|---|---|
| Vietnam's "This week" calls said "Made Thu", and were from Dec 17 and over on Dec 23 | only daily calls could be old, and a time was written with its weekday alone | a weekly run has its dates, and an ended one looks like an old daily one. A weekday about a week or more away always gets its date, everywhere on the page |
| the yen had no mark of an old price, the other currencies did | it followed the holidays of Tokyo's shares | all currencies share one calendar. The yen's chart is now drawn in New York hours, like the others |
| "this briefing is shown in English", above Vietnamese text | the language was part of the sentence | the sentence names the language that is on the page |

- **Found on the way:** the same ended calls went to the morning emails, catch-up and Ask AI's suggestions, where "Today" and "This week" stand beside them. `callsOf` now leaves them out. On normal days and over weekends nothing changes.
- **The database:** it used up December's 500,000 commands by Dec 17, with the code from before V_23 (30,000 to 45,000 a day). V_23's cut was merged only after that, so January is its first real month. The simulated weekday costs 4,561. The mail "limit reached" of Jan 1, 00:05 UTC, is about December: the database refused at 23:53 and stored a briefing at 01:16.
- **Checked:** the new test fails on the old code. 20 of 20 suites, types, both builds, first load 158.0 of 160 kB, and the live site's own answers shown by the local build, on a phone and wide, in English and German.
- **Not checked:** the real number of commands a day. Only the owner can see it (Settings, Status, "Database use today", or Upstash, Usage).

## Check rounds, Dec 29 to 30 2026 (V_55 to V_64)

The owner asked for rounds of 2.5 hours until Dec 30, 03:56 UTC. The goal is review and inspection, better tests and speed. No new features. Each round takes one area, tries to break it, fixes what it finds with a test, runs every check and logs the result here. A round that finds nothing says so and ends early.

| Round | Start (UTC) | Area |
|---|---|---|
| V_55 | Dec 29 03:56 | Links, the backup workflow, all tests, first speed pass (done, below) |
| V_56 | 06:26 | Do the tests catch mistakes? (done, below) |
| V_57 | 08:56 | The turn of the year: every date, session, holiday, release and week from Dec 30 to Jan 5 in all time zones (done, below) |
| V_58 | 11:26 | The front end on a slow phone: the jump of the front page, the blocked time of company pages, room in the first load (done, below) |
| V_59 | 13:56 | The back end: cold answers per route, database commands, AI tokens, what a full outage costs (done, below) |
| V_60 | 16:26 | Are the numbers right? The same price on every screen, against a second source (done, below) |
| V_61 | 18:56 | Emails, share links and pictures in 8 languages (done, below) |
| V_62 | 21:26 | Security and privacy: sign-in, limits, headers, packages (done, below) |
| V_63 | 23:56 | What is redundant: styles, words, code, docs (done, below) |
| V_64 | Dec 30 02:26 | Everything once more, and one report (1.5 hours) (done, below) |

## V_64: everything once more (Dec 30 2026)

All checks ran again on the newest state, V_55 to V_63 together. **Nothing was broken, so no code changed.**

- 20 of 20 suites, types, both builds, first load 157.9 of 160 kB.
- 57 walks (1 skipped), every page in every state, the keyboard, 8 languages at 320 px and wide: 0 problems. The scan: 188 views, 0 findings. Text over pictures: 1,357 texts, none too pale. The crawl: no bad link. 3,137 odd addresses: 0 bad answers.
- On a slow phone: first words after 0.6 s on every page, blocked 54 to 189 ms, the page moves by 0.032 at most.
- The nine branches merge in order without a conflict, and each step gives exactly the state that its pull request tested.
- **Not checked:** the live site and the backup workflow's warning. Both need the merge first.

## V_63: less to carry (Dec 30 2026)

About 900 lines of the app are gone (net), and no page looks different. One thing did change for readers: checks that sat in the dead code now guard the live one.

| What was carried | Why it was dead | Now |
|---|---|---|
| The old briefing call: its prompt, its reply schema, its model loop | Stories replaced it in v19b. Only tests still called it | Removed. Its useful checks moved to the story call |
| The bull, base and bear card | No briefing has written one since v19b | Removed from the page, catch-up, the email, Ask AI and the translation |
| 23 words in 8 languages | No code asks for them | Removed |
| Styles of cards that are gone | No page has the class | Removed |
| `CLAUDE_EFFORT`, `LLM_MAX_TOKENS` | No code reads them, so setting them did nothing | Out of `.env.example` |
| Holdings, a call record and the last briefing, read before each My Interests briefing | Worked out, passed on, never used | Not read any more |
| Six functions that only tests called | The app uses others | Removed, the tests now try what the app uses |

- **Fixed on the way (live since v19b):** a model that wrote "Bullish" for a direction had it read as "flat". A model that filled a card with "N/A" or "TBD" had that printed. A prediction reply with no calls in it was accepted and not sent to the next model. The old call handled the first two, and the new call never got the checks.
- **Fixed on the way, a second one:** a price that did not move was green. "Zero or more is up" stood in 24 places, so "0.00%" looked like a rise on every price card, chip, table and in the emails. `moveTone` (`lib/format.ts`) now decides from the digits shown, a still number is gray, and `same-number.ts` fails on a new copy. The scan of V_43 found it, on a morning when one of the large Vietnamese companies had closed exactly where it started.
- **Found by the last browser run: one silent price source held up a whole page.** Every request waited its whole time, and the callers ask one symbol or batch after another. A source that lets a request run out while it answers nobody else now rests for half a minute (`waitedOut` in `source-rest.ts`). The longest wait is 6 seconds, VNDirect 8. Yahoo, Nasdaq, Eastmoney, DNSE, Vietcap, VNDirect and Finnhub follow the same rule, and `hanging-source.ts` tries each. The time of a World briefing on a server that has just started, without a database:

  | Silent source | Before | Now |
  |---|---|---|
  | None | 3 s | 3 s |
  | Eastmoney | 34 s | 6.5 s |
  | Yahoo | over 40 s | 10.7 s |
  | VNDirect | 12.4 s | 8.4 s |

  Yahoo's 10.7 s is with a stand-in for Finnhub's prices, as production has a key. Without a key it is still 34 s, because Eastmoney is then asked for 36 lines one after another. The time before had no stand-in, so the two are not one to one: the wait for Yahoo itself went from three times 10 s to once 6 s.
- **And the reason that run was slow at all:** Eastmoney sometimes says "busy" (503), but only after about 3 seconds. The app then paused and asked the same index again, about 8 seconds for each, one index after another. Two such indexes made a World briefing take 14.8 and 17.1 seconds. Only a failure that came within 1.5 seconds is tried again at once now.
- **Repeated rules now have one home:** which language a public page opens in (`askedLang`, was in 19 files), the top of a public page (`PageTop`, was in 9), "hardly moved" under 0.05% (`hardlyMoved`, was in 7), "still ahead" for a company's dates (`stillAhead`, was in 2).
- **Docs:** `CLAUDE.md` described the old call, its schema and its playbook. It now says what the code does. Every name that the public docs put in code marks was looked up in the code.
- **New checks:** `nothing-unused.ts` fails on a word no code asks for, a style no page uses, a page-table word nobody reads and an export nothing uses. `v14test` fails on a setting in `.env.example` that no code reads (it only looked the other way before). `i18ntest` checks the `{places}` of every key, where it had looked at four.
- **Proof that nothing looks different:** each page was loaded once and drawn with the new styles and with the old ones. 72 of 72 pictures of 18 public pages were the same to the last pixel (phone and wide, light and dark, normal and largest text). The front page (12 pictures) was the same but for about ten pixels behind the blurred button "Subscribe", which also change between two pictures with the same styles. The served HTML of 22 addresses in 6 language settings was the same but for prices and times. Styles of screens that no walk opens (account menu, holdings, alerts, chats) were checked by reading the code.
- **Tests removed, and why.** All of them tried code that is gone: in `llmtest`, `row11-schema` and `row23-feed-text`, the old schema and its reply shapes (written anew for the story call and the predictions). In `v4test`, technicals, mood, positions and scenarios in the old prompt, and the size of that prompt on Groq (`d5-explain` holds the size of the live one). In `v9test`, `relevantPlaybook` and `analogEventName` (written anew for the rule-based analysis). In `d6-stories`, `row04-quote`, `row25-26`, `v18test` and `guide`, the functions only tests called: the same facts are now tried on what the app uses.
- **Left on purpose:** "key events" and the past patterns with their moves. A site without any AI key still writes its briefing with them. `CLAUDE.md` is 113 kB, which each session reads in full. Its long history could move to a file that is read when needed. That is the owner's call.
- **Cost:** no new AI call, no new store command. First load 157.9 kB of 160, as before. Styles 1.1 kB smaller before compression.

## V_62: locks and privacy (Dec 29 2026)

All 44 routes and methods were asked as a visitor, as another reader and as the owner, with one reader's words, holdings, chat, address and briefing planted. The same again for an install with a password, as nobody, as somebody guessing and as a guest. Everything ran on this machine.

| | Before | Now |
|---|---|---|
| Another reader's things with accounts | never came back | the same, and a test holds it for every route |
| Requests from one address | limited where AI or prices are asked | limited on every route that reads the database, counted in memory |
| Daily limits | two store commands, a read and a write | one counter, so each request has its own number |
| Sign-in | any Google answer | only an address that Google marks as verified |
| Replies about a reader | some did not say who may keep them | `private, no-store` unless a route says otherwise |
| Deleting an account | promised on `/privacy`, done by hand | `npx tsx scripts/forget-reader.ts <email>`, first as a list, with `--yes` for real |
| Price and calendar caches | stayed in the store forever, under a list of tickers | end after 10 minutes and 6 hours |
| A guest's password (own install only) | a guest could read what the owner holds in two places | no holdings anywhere, one filter for all routes |
| Passwords (own install only) | any number of guesses | ten different wrong ones, then ten minutes of waiting |

- **Deleting asks the store for keys**, not a list of names in the code, so a key that somebody adds later is found too. The other reader's data is compared byte for byte. What was written for a list of words that somebody else also follows stays.
- **Holdings** never reach a prompt, a price request or a stored value that others read (`holdings-stay.ts`, with the one-owner install as the control).
- **Every text a route accepts has a length.** Four in the alert settings and Ask AI had none.
- The scheduled GitHub job has no rights in the repository.

**Right as they were:** feed text and links in pages, emails, calendar files and the small frame; where sign-in sends people; what the offline worker keeps; the owner's reports and status; alert emails only to the own address; packages (`npm audit`: 0).

**How it was checked:** 20 of 20 suites with four new parts (`who-may`, `limits`, `forget-reader`, `holdings-stay`), 20 mistakes put into the new code (one got through first, its test is stricter now), 58 walks (two failed once while a Vietnamese price source was slow, and passed when run again), 3,137 strange requests with 0 bad, 640 requests in a minute on a real server (600 answered, 40 refused), first load 157.9 kB of 160.

**Not done:** a script policy (CSP) with a number per page, which Next.js can only do by giving up the pages kept at the CDN. Briefings of a list that a reader used earlier and then changed stay, without a link to the reader. The limits per address are counted by each server instance alone. `forget-reader` was not run against the real database.

## V_61: emails, share links and pictures (Dec 29 2026)

Every email was made on this machine in 8 languages with real numbers (208 files, none sent), read as text, and looked at on a phone's width, light and dark. Every address in them was opened. Every kind of share picture was drawn in 8 languages.

| What a reader got | Before | Now |
|---|---|---|
| A price alert | "EURUSD=X rose above 1.06" for a level of 1.065 | "EUR/USD rose above 1.0650" |
| A fall | "NVDA is down -3.21%" | "NVDA is down 3.21%" |
| An alert's hour | always New York's | the reader's own, with its city |
| A dated event | English in all languages, "Tomorrow" for Monday on a Friday | the reader's language, with the day |
| The end of an email | words that say where to turn it off | a link to that switch, and the same address in the email's header |
| A picture with "＝", "≥", "₫" or "▲" | an empty box | a sign that the letters have |

- **Turning emails off.** Nothing in an email led to the switch. The link now opens Settings at Alerts. Somebody who is signed out signs in first and then stands there (walk `v61`). The emails of one section gave the wrong reason ("alerts are on") to people who only subscribed to that section.
- **Pictures.** Signs outside the picture's letters go through one function (`drawn`), and an emoji can no longer stop a picture. Chinese and Japanese letters are counted as wide as they are. The Japanese gold picture printed its note over the name of the source. The first repair of that did not work and only looking at the picture showed it.
- **Text versions** of the emails had no addresses at all for stories, and left out the calendar and the followed stories.
- **Phones.** Names in the calendar rows had 115 px. The date stands below them now. The link color was too pale in dark mode.
- **Sunday email without closes** left its numbers out without a word. It says so now.
- **Chinese** said both "您" and "你". It says "你" everywhere, and `one-tone.ts` watches it.
- **Search, found by a walk.** "vinamik" plus Enter opened a newspaper article on a day when Vinamilk is in the news. A name that is one letter off now stands above the news about it.

**Right as they were:** all addresses in the emails, the tags and pictures of 23 pages in 8 languages, and the language in every address that somebody sends on.

**How it was checked:** 20 of 20 suites, 19 mistakes put into the new code (the first runs missed two, so the test now also counts letters by hand), 57 walks, `states.cjs` 0 problems, 3,137 strange requests, keyboard 0 findings, first load 158.0 kB of 160.

**Not done:** turning an email off with one press and without signing in. It needs a signed address and a new route, which is a feature. The reason inside an AI-call alert is still English in every language. How real mail programs show the emails was not seen, only a browser.

## V_60: are the numbers right? (Dec 29 2026)

Nineteen addresses of the live site were read within 30 seconds at 16:27 UTC and every price, change and date in them compared by symbol. One live briefing per tab was read line by line.

| Same moment, live site | Strip and chart | Briefing (and the AI's prompt) | True |
|---|---|---|---|
| USD/JPY today | 0.00% | +0.50% | flat: Dec 28 ended at 162.67, VNDirect says 162.73 |
| USD/CNY today | -0.17% | -0.65% | -0.17%: the briefing measured from a price of Dec 18 |
| EUR/USD today | -0.16% (16:26) | -0.18% (14:12) | +0.04% at 14:12: Dec 28 ended at 1.0675, not 1.0698 |
| USD/VND today | -0.08% | -0.15% | 25,970 to 25,950 |

- **Currencies.** Yahoo's daily "close" of a finished currency day is that day's first price. The strip was right, the briefing, the macro lines the AI reads, the 5-day and 1-month changes and the 6-month and one-year charts were a day off. In summer the rows also carry the date of the day before. The yuan's rows stood still for ten days. One function in `yahoo.ts` (`currencyDays`) now makes true closes, and VNDirect fills the days Yahoo missed. Against VNDirect the closes of Dec 21 to 28 now differ by 0.07% or less for the euro and the yen.
- **"Old" every other minute.** Yahoo has the European indexes, the Russell 2000, the VIX and US yields exactly 15 minutes late, and a price counted as old from 15 minutes on. So they turned grey and back, other sources were asked for nothing, and a European mid-day call could be refused with "no live price". The limit is 20 minutes now. A chart says "Live" only about a price under 5 minutes old. An older one shows its time.
- **A weekday from nowhere.** A card said oil rose "on Wednesday", from a headline of Monday Dec 28 that names no day. "What happened" may now name only a day that a report names (in any of our languages), today, or a report's own day and the one before it.
- **Bitcoin had no 1-month change:** 30 closes were kept, and a coin needs 31 or 32. Now 33.
- **Small:** a change that rounds to nothing has no sign ("-0.00%"), and the chart gives a currency's change four decimals ("-0.0031", it said "-0.00").

**Right as they were:** S&P 500, VN-Index, Nikkei, Apple, Nvidia, gold and oil on every screen; the last closes of eight indexes (Yahoo against VNDirect, equal to the last digit); five Vietnamese shares (DNSE against VNDirect); the 10-year yield (Yahoo 5.036, Treasury 5.04); on `/week`, the count of markets that rose and the euro's week. "14.76 points" in the Vietnam briefing is the newspaper's figure and has its source; our closes give 14.72.

**Not checked:** US shares against a second source. CNBC refuses programs, and Finnhub's key is only on the live site.

## V_59: the back end (Dec 29 2026)

A fresh local server without any cache answered one address, and every request it sent was logged. Yahoo and Nasdaq refused with a 403, which is the bad case. The real sources answered the rest, so the times vary by a second or two.

| From cold | V_58 | V_59 |
|---|---|---|
| World briefing, `/api/digest?section=world` | 157 requests, 16.2 s | 28 to 38 requests, 3.9 to 4.6 s |
| Vietnam briefing | 48 requests, 1.9 s | 23 to 24 requests, 1.6 to 5.3 s (VNDirect took 5 s once) |
| US earnings calendar | 16 requests to Nasdaq | 3 |
| 11 Vietnamese shares, DNSE and Vietcap away | 78 requests | 27 |
| The same 11 shares again, over an hour after the close | 22 requests or more, every time | 0 for 15 minutes |

- **Why it was so much:** each source was asked again for each symbol, although it had just refused the whole server.
  - `src/lib/source-rest.ts` is the one pause for a source that says no (403, 429) or does not answer. Yahoo rests 90 s, Nasdaq 5 minutes, DNSE and Vietcap 60 s after three silences in a row. An unknown symbol is an answer and starts no pause.
  - `src/lib/nasdaq.ts` is the one door to Nasdaq. Prices, search and the earnings calendar now share its pause.
  - Parts of one page that want the same VNDirect or Treasury table at the same moment wait for one answer. The same request went out three times before.
  - Vietnamese shares without a line of minutes are asked for in one request to VNDirect, and one to Yahoo while the session is on. Before, each share asked both.
  - The last price of a session that ended over an hour ago is kept 15 minutes, not 25 seconds. Not for currencies, futures and coins, and not when a price after hours is shown.
- **Database:** 4,574 to 4,579 commands on a simulated weekday, of 5,000 we allow ourselves. `main` says 4,516. The app did not change: V_55 corrected the made-up headlines of the simulation, and more of them are different stories now.
- **AI on the same simulated weekday:** 13 calls to gpt-oss-120b (about 78,000 of 200,000 free tokens, if a call costs 6,000), 11 to qwen, 20 of 500 to Gemini Flash-Lite. This is one reader and one second language. It is not a measurement of production.
- **A full outage of the database for a day:** 341 refused commands, no AI call from the schedule, at most 12 spare briefings. Prices, headlines, `/today` and `/week` still come, because a cold answer asks the database once or twice (60 ms each) and goes on. Track record, saved lists and new predictions wait.
- **Live, one GET each at 13:57 UTC, first answer without the shared cache:** status 1.3 s, today 2.5 s, World briefing 1.1 s, Vietnam briefing 1.9 s, World news 2.0 s. Yahoo answered there for ten of eleven home indexes.
- **Looked at and left alone:** `/api/today` still takes its full 6 seconds from cold when Yahoo refuses, because Eastmoney is asked for one index after another on purpose. Then it shows yesterday's closes and asks again after a minute. Sharing the snapshot between servers would help only then, and an old copy could call a price live that is not.
- **One walk depended on the market:** on a day the DAX moved by 0.03% the page says nothing about "days like this", and the walk waited for it. It now brings its own day.
- **Test:** `few-requests.ts` counts requests. Each of 14 breaks made on purpose turned it red.
- **Checked:** types, 20 of 20 suites, both builds, first load 157.6 kB, 57 walks (one skipped: it needs another server; one failed on the DAX and passed after its fix), every page in three states (normal, database away, AI away) with 0 problems, 3,137 requests to public addresses with 0 bad, saves while the database is away.
- **Not checked:** how often Yahoo refuses the live servers, and the live times after this change, since nothing is merged.

## V_58: the front end on a slow phone (Dec 29 2026)

Measured in a browser slowed down four times, on a network of 1.6 Mbit/s, V_57 and the new build by turns on the same data (medians of three, three times).

| | V_57 | V_58 |
|---|---|---|
| Front page: blocked | 622 to 752 ms | 95 to 200 ms |
| `/stock/NVDA`: blocked | 523 to 786 ms | 252 to 346 ms |
| First visit of somebody signed in: the page moves by | 0.388 | 0.032 |
| Briefing without story cards, market strip late: the page moves by | 0.12 | 0.001 |
| First load, of 160 kB | 159.8 kB | 157.6 kB |

`/today`, `/long` and `/week` did not change beyond the noise. The first words come at the same time as before.

- **Why the phone was busy:**
  - The card with the predictions looked at the clock 5,250 times to say when the next ones come. It built 15 days for each of 10 markets and used one entry. It now stops at the answer.
  - Each date and each number made its own `Intl` writer, which is slow to make. `src/lib/intl.ts` keeps them, and about 55 files use it.
  - The price chart wrote every bar out in words again at each step of a finger.
- **Why the page moved:** the note under V_54 named the wrong cause. Headlines that replace an old briefing move the page by 0.003. The causes were these:
  - The mark "Market open" was drawn empty first and grew a line later. It hit the first visit of somebody signed in on a device.
  - The market strip of a briefing without story cards came late, above lines that were already there. It now stands right above the briefing, and its place is kept.
- **Room in the first load:** the web addresses behind the holiday tables went to every phone. They are comments now. The timetable comes later, with the one sentence that needs it.
- **Left as it is:** when somebody chose Calm on another device, the choice arrives after the first picture and the page moves once by 0.08 (0.18 on a private copy without accounts when that answer takes 1.5 s).
- **Tests:** `intl-once` (writers are kept, and the next run is the same as in the whole timetable for a year), `first-load` (no web addresses as data, no word that the first screen does not use), four walks that count and do not measure time, and in `states.cjs slow` a limit of 400 ms blocked (best of three) and a visit of somebody signed in. The new checks in `states.cjs` fail on V_57.
- **Checked:** all 20 suites, types, both builds, 56 walks, a crawl of every link, page states with and without the database and the AI, 464 views in 8 languages, slow phone, keyboard, accessibility scan, contrast, strange addresses.
- **Not checked:** a real old phone. All numbers are from a slowed browser.

## V_57: the turn of the year (Dec 29 2026)

Every exchange was walked through Dec 30 to Jan 5 in steps of five minutes, against a table written by hand from the exchanges' notices. Then the pages were read on a local server whose clock said Jan 1 and Jan 4: `/today` in 8 languages, the week, the days, the front page.

- **Held up:** the closing days, the half days, the schedule of the predictions, the days on which calls are graded, the hours of the 07:00 emails, the week of Dec 28 to Jan 3, dates typed without a year, and the US Treasury's yields while its file for 2027 is still empty.
- **Fixed:**
  - Seoul opens at 10:00 on Jan 4. Prices were called live, and then stale, from 09:00. A call made in that hour counted as made while the exchange was open.
  - The day page and the week page did not name that late opening. They do now, in 8 languages.
  - Oil, gold and currencies were asked every minute on the evening of Dec 31, when nothing trades. The evening belongs to the next day, so they rest from 17:00 New York on the eve of a closed day. They also start again on the evening of a holiday in midweek.
  - The model was told "next session tomorrow" after every close, also on Fridays and before holidays. It now gets the day and the date.
  - After a holiday the followed stories in the 07:00 email went back one day (three on a Monday). They now go back to the last email: eight days after Tet.
  - The long view called a year finished from Dec 28 on. It is "so far" until the year ends.
- **The 2027 dates against the exchanges:** Shanghai (notice of Dec 23), Mumbai (notices of Dec 22) and Frankfurt (its calendar for 2027) match our table on every day and are no longer marked as expected. The same for the half days of Hong Kong and London on Dec 31. The notices were read in search results that quote them, since their sites are not open to this machine.
- **Still expected, not confirmed:** Vietnam's Tet and later holidays, Seoul after Jan 4, London's half days in 2027, Tokyo on Sep 23, and the time (14:05) at which Paris closes on Dec 31.
- **Test:** `turn-of-year`. Eight of the fixes were taken out again one at a time, and it failed each time.

## V_56: do the tests catch mistakes? (Dec 29 2026)

The code was broken on purpose, one small mistake at a time, in 21 files: grading, sessions and holidays, prices, the number check, the store guard, the scheduler, limits, predictions. For each mistake the tests that run that code were asked.

- **Before:** 683 of 1,157 mistakes made a test fail (59%). **Now** 887 (77%). Most of the other 270 were read. Nearly all of those change nothing a reader could see: a copy kept a millisecond longer, a list of 61 and not 60, the text of an error. 26 are in code that only tests run (see V_63 below).
- **Four real mistakes found on the way:**
  - "Trade war" and "price war" were read as a military war. The briefing without AI compared a tariff story with an invasion, and the AI got the wrong past events.
  - A call that came without a confidence was kept as 0% and not as a coin flip. The record would have held that number.
  - A London share was valued in pounds, but its price is in pence: a hundred times too much. It now says GBX.
  - A share from Zurich, Milan, Toronto, Sydney and other places had no currency of its own and was added to the dollars. 20 more exchanges are known now, and an unknown one has its own total.
- **New test parts:** `market-hours`, `prediction-rules`, `model-replies`, `one-source-down`, `rules-briefing`, `vn-prices`, `record-sums`, `alert-pass`, `store-memory`, `small-sums`. `one-source-down` runs 34 mornings: each of 11 sources refuses, answers nonsense or stays silent, and every section still has a briefing, headlines and prices.
- **Checks that never ran:** 3 of 4,343. Two were fixed. The third waits for a kind of button that the app does not have.
- **Redundant:** 5 checks stand in two files. They cost nothing and stay. No test was removed.
- **Checked:** all 20 suites, types, both builds, first load 159.8 of 160 kB (159.6 before), 52 walks, the holdings card on a phone with four currencies. The new tests add about 6 seconds.
- **For V_59:** while two of the Vietnamese sources are silent, a list of 11 shares costs 78 requests. **For V_63:** `analyze` in `llm/index.ts` and what only it uses run in tests only.
- **Not checked:** the pages' own code (`src/components`) was not broken on purpose; the walks cover it.

## V_55: check and tune (Dec 29 2026)

Asked by the owner: check every link, tailor and run all tests, look at speed and at what is redundant. No new features.

- **Links.** No link leads to GitHub or another deployment by mistake: 16 live pages and 464 local addresses were read. A test now fails on such an address, and `crawl.cjs` marks it. **Found:** "Source" under a similar past event opened a screen of raw data for 50 of the 80 events. It now says the name of the source; a readable page is still a link.
- **"Scheduler backup" failed since Dec 26** because the database refuses, and every slot of the day was called late. The tick now answers `storeDown`. The workflow warns on every run and fails once a day.
- **Numbers that did not load stayed away.** An address may ask for prices 90 times a minute, and a phone network can share one address. One refusal left `/today`, the day cards and the company page without numbers for 1 to 10 minutes, and `/long` until the page was opened again. They now ask again after 20 seconds, then 40, 80 and so on. Three copies of that code and a fourth like it became one (`use-ask.ts`, `ask-again.ts`).
- **Speed.** `/week` took 4 s live on a new server, and 9 s here once, without its numbers. A year of closes is now read once per 3 hours for all servers, after the reply: 1.0 to 1.7 s here. The table of indexes is 0.29 MB and not 1.03. A silent Eastmoney costs 4 requests and one pause, not a pause for each of 9 symbols.
- **Tests.** 40 s and not 53. One part asked Yahoo and Eastmoney six times per run: a request to a real host now fails the run. Three addresses had no test. CI checked every pull request twice. The browser checks refuse made-up stories over 20 hours old: the first run of this round failed on those, and the keyboard check had passed without seeing a story card.
- **Redundant.** No unused file, dependency or export; 0.3% repeated code before the round. Removed: the Yahoo job of the backup workflow, which used a browser's name.
- **Looked at and left:** `/api/today` waits only for its sources, which are already asked at the same time.
- **Not checked:** four pages of bls.gov, two of GitHub and one of sec.gov refuse servers or this sandbox.
- **Still open:** the front page moves when headlines replace a briefing over a day old (see V_54); wrong facts without a number.

## V_54: a short briefing is filled, and says why it is short (Dec 28 2026)

Asked by the owner after the second check of the live site.

- **Seen on Dec 26, 08:25 UTC:** the new briefings came on time, but Vietnam had one card (three before) and the US two (seven before). Nothing said why.
- **Now** a briefing with fewer than 4 AI cards also shows plain stories, up to 7 in all: the headline, who reported it, the links. A line says that AI did not explain them, and each has the label "No AI". None is about the same subject as a card. They are also on the day's page and in the voice, and can be saved, followed and explained to somebody.
- **The count** `made` in `/api/digest`: how many stories went to the model, how many it wrote about, how many cards were dropped because they named no report of their own, how many the number check removed, and which numbers. Readers do not see it on the page.
- **Three causes are possible, and the count tells them apart:** the model chose few stories (a quiet Saturday), the number check removed cards, or a small model could take only few stories (one Vietnamese story fitted the Groq fallback in the local test).
- **Cost:** no AI request more. A translation has at most 7 titles more. First load 159.7 of 160 kB.
- **The day's page:** a story explained in the morning keeps its explanation when a later briefing has only its headline.
- **Checked:** `scripts/v19/fill.ts`, all suites, both builds, 51 walks, keyboard (0 findings), page states, 24 views with a pretend AI that writes one card. The walk about a 2.6% fall failed after the holidays because it kept the date of the last session: the walk is fixed, the page was right.
- **Seen, not new:** when a stored briefing is over a day old, the front page moves by 0.31 while the headlines take its place on a slow phone (the same on V_53). *Corrected in V_58: the headlines were not the cause, see there.*
- **Not solved:** wrong facts without a number. On Dec 26 a card called Finland "NATO-adjacent" (it has been a member since 2023), and one left out "allegedly".

## V_53: no card starts in the middle of a thought (Dec 26 2026)

Asked by the owner after the live check of V_52.

- **Seen on the live site:** a Vietnamese card about the dollar rate began with "At the same time, the central rate was also lowered". The sentence before it was gone.
- **Cause:** a sentence with a number that is not in the reports is deleted, and each sentence was judged alone. What came after it stayed, though it leaned on the deleted one. It could happen in every text by AI that goes through this check, in every language.
- **Now** a text ends before its first deleted sentence. If that is the first sentence of "what happened", there is no card, and the story stays in the headlines. If nothing is left of why it matters, the card says "Not clear from the reports" and not an empty line. `/how` says so in 8 languages.
- **Cost:** a few cards get shorter, and now and then one is missing. How often is not measured: deleted sentences are not counted. No AI request more.
- **Tests:** the sentence of that day, and the same in English and Japanese. They fail without the change.
- **Live check of V_52 (02:10 to 02:17 UTC):** the three briefings were written about two minutes after the merge, and later requests got the same ones, so the cache works on Vercel. 17 cards, all with sources per sentence.

## V_52: the briefings without the database are on (Dec 26 2026)

Not a scheduled round. The owner answered the open question of V_50: yes, turn it on.

- **On by default.** While the database refuses, AI writes the World, US and Vietnam briefings, one per section every 6 hours for all readers together, at most 12 a day in one region. `BRIEFINGS_WITHOUT_DATABASE=0` in Vercel plus a redeploy turns it off.
- **A gap closed first.** The database answers for some minutes and refuses again (seen on Dec 25 at 11:51, 16:00 and 17:01 UTC). In such minutes the page would have dropped the AI cards for the plain headlines, because the stored briefing is days old. Now the cards stay until the database holds a fresh briefing. A new one is still written only while the database refuses.
- **What still waits for the database:** the steps of a story, corrections, the stories of `/week`, predictions, emails and My Interests.
- **Checked:** a new test for the minutes in between, which fails without the change. All 20 suites, types and both builds. 50 of 50 walks, and Linh's walk from V_50 on its own server with nothing set. 18 requests at once made 3 AI calls, and a second server process read the same briefings. 64 views in 8 languages at 8 widths: nothing wider than the screen, accessibility scan 0. Every page in four states: 0 problems. First load 159.1 kB of 160.
- **Only the live site can show it:** that Vercel's data cache keeps a briefing between servers. It does: see V_53.

## V_51: the final test (Dec 25 2026)

No new features. The whole product was checked, what broke was repaired, and the docs match it again.

**Found and fixed**

- **"Can't be read" looked like "you have none".** While the database refuses, a signed-in reader saw no holdings, the default interests, no alerts and a track record of zero. Worse: who saved such a form after the database came back replaced their real list with it, and the stories a reader follows were wiped from the device. Now such a request answers 503, the page says in 8 languages that the saved record can't be read, and there is no button that saves. What the server still has in memory is shown as before. Signed-out visitors keep the defaults. The live site was in this state today: the database answers now and then.
- **Settings, Alerts** stayed an empty box for good when it could not load. It says why.
- **Packages:** `npm audit` had 5 findings, now 0 (nodemailer 10, next 15.5.31, postcss 8.5). The risk was small here: production sends mail through Resend, and postcss runs only while building.
- **Dead code:** 8 functions, 13 texts in 8 languages, 3 styles and unused imports in 28 files are gone. `noUnusedLocals` is on, so ci refuses new ones.
- **Docs:** README said that Seoul, Shanghai and Mumbai have no holiday table (they do since V_38). `/week`, `/today`, `/long` and `/search` were missing from About, two pages from the Vietnamese README. A test now compares page names, calendars, terms and past events with the code.
- **Two tests could fail by chance.** They count up to a limit per minute, and a run that crossed a full minute started counting again.

**Checked on the final code**

- 50 of 50 reader walks, and Linh's walk from V_50 on its own server.
- A signed-in reader while the database refuses, in 8 languages: 64 of 64 checks.
- Every page in four states (normal, database refusing, AI refusing, offline), 464 views in 8 languages, five pages on a slow phone: 0 problems. Keyboard only: 0 findings. axe on 236 views, signed in and not, light and dark: 0 findings.
- 3,137 strange requests, 0 bad. Every writing address refuses a signed-out caller or a bad body. No secret and no private address in the repository.
- The simulated days: Wednesday 4,516, Friday 4,708, Saturday 4,020 database commands (limit 5,000). First load 159.1 kB of 160.
- All 20 suites, types, both builds.

**Looked at, not fixed:** the page shift of 0.15 from V_50 needs nearly every price source silent at once. It did not come back today (0.018 at most).

## All rounds, V_34 to V_51 (Dec 22 to 25 2026)

| Round | What readers got |
|---|---|
| V_34 | 60 money words explained in 8 languages, underlined in stories |
| V_35 | Vietnam in numbers: gold and its gap, the dollar, foreign money, sectors |
| V_36 | Seven first lessons, and "Is this a scam?" |
| V_37 | Calm, Quick or Full; listening; saved stories |
| V_38 | Your own market first, 11 markets |
| V_39 | One page per company, "Why did it move?" |
| V_40 | The long view: falls, recoveries, a monthly plan |
| V_41 | Stress test one |
| V_42 | The next 24 hours on your clock |
| V_43 | Charts in words, tables and sound; keyboard; high contrast |
| V_44 | One search; a page for each past day |
| V_45 | A story for a friend, for parents, for a class |
| V_46 | Lighter: first load 173 to 159 kB, "Save data" |
| V_47 | Follow a story over days |
| V_48 | Who said which sentence, corrections, `/how` |
| V_49 | The week on one page |
| V_50 | AI briefings while the database is away (switched off) |
| V_51 | The final test |

**The ten readers.** "Full site" is the local build with stored stories. "Live today" is what the live site showed on Dec 25 with the database refusing and AI resting.

| Reader | Came to do | Full site | Live today |
|---|---|---|---|
| Linh, 22, Hanoi, small phone | say why the VN-Index fell | Pass: 8 walks | **Partly.** The number, how usual it is and the headlines. No reason |
| Mr. Hùng, 61, Cần Thơ, largest text | gold, dollar, savings | Pass: 8 walks | Pass: these numbers need no AI |
| Yuki, 34, Osaka | Japan first, words explained | Pass: 2 walks | **Partly.** Nikkei, yen and Japanese headlines. No explained stories |
| Jonas, 41, Köln, weekly | done in five minutes | Pass: 5 walks | **Partly.** Numbers, calls, dates and words. No stories of the week |
| Min-jun, 29, Seoul | what comes next, at his hour | Pass: 4 walks | Pass: `/today` needs no AI |
| Camille, 31, Lyon | a first step, no unknown word | Pass: 4 walks | Pass: the lessons need no AI |
| Ana, 38, Madrid, avoids news | a calm summary that ends | Pass: 3 walks | **Partly.** It is short and ends, but the headlines of World are in English |
| Thu, 47, Đà Nẵng, blind | everything a chart shows | Pass: 3 walks | Pass: words, table and tones are code |
| David, 45, San Jose | Vietnam in English, his time | Pass: 7 walks | **Partly.** The numbers in English. The headlines stay Vietnamese |
| Wei, 52, Singapore, trusts no AI | who said it, in one tap | Pass: 4 walks | **Partly.** Every headline links to its outlet. Sources per sentence need cards |

(Two more walks belong to Minh, who learns English, and to the owner. "Pass" in "Live today" for Hùng, Min-jun, Camille and Thu rests on their pages being made by code. Only Linh, Yuki, Ana, David and Jonas were opened on the live site today.)

**So the largest gap is not a feature.** Six of ten readers miss the explained stories because the database's free month is used up. The switch of V_50 (`BRIEFINGS_WITHOUT_DATABASE=1`) or the next free month closes it.

**Not verified in any round:** a real phone, a real screen reader, a link preview in Zalo, native speakers for the texts in seven languages, real story links, sentence sources, corrections and the Sunday email from stored stories (there were none), and Vercel's data cache across servers.

## V_50: briefings while the database is away (Dec 25 2026)

- **Shipped, switched off.** While the database refuses, the World, US and Vietnam briefings can be written by AI again, one per section every 6 hours for all readers together, at most 12 a day. They are kept in Next's data cache, which on Vercel is shared by the servers of one region. **Nothing changes on the live site until the owner sets `BRIEFINGS_WITHOUT_DATABASE=1` in Vercel and redeploys.**
- **Why off:** on Dec 20 the owner kept the rule that no AI runs while the database refuses, because the database counts what AI costs. The question whether V_50 may make an exception was asked at the start of this round and had no answer yet. No answer is not a yes.
- **What a reader gets when it is on:** the first one gets the plain headlines at once, as today. The briefing is written after that reply, so nobody waits for AI. Everybody after that gets the AI cards, in their language, with a line that says that this briefing has no memory: no earlier steps of a story, nothing about the last visit, no corrections. A story opens on its own page. "Next update about ..." is left out, because the timetable rests.
- **What it never does:** predictions, emails, My Interests, new words for the glossary, and any write to the database. That holds even when the database comes back while a briefing is being written. From its first answer on, everything goes the normal way.
- **Proven on a local production build** with two server processes on one cache and a refusing database: 18 requests in the same instant made 3 AI calls (one per section), and every reply took less than 0.41 s. The second process and a restarted one read the same briefing without a call. With an AI that refuses, readers keep the plain headlines, and it is tried once more after half an hour. With the switch off, no call. When the cache fails or forgets at once, no AI is asked at all.
- **Found by the test before the merge:** a briefing of 11 hours could sit two turns back, and the code looked back only one. It would have disappeared too early.
- **Not verified, only production can show it:** that Vercel's data cache keeps a value between two servers as the local one does, how long it stays, and whether it survives a deploy. If it does not work there, readers see what they see today. Two regions, or two servers in the very same moment, can write one briefing each: the allowance per process bounds that. The words in the eight languages by native speakers.
- **Cost when on:** at most 12 briefings a day in one region, each one request to the first model that answers. In production that is Gemini (500 requests a day per model). If only Groq answers, about 6,000 tokens each by the older estimate, so about 72,000 of 200,000 a day. Plus one translation per section, 6 hours and language that somebody reads. No database commands. **Cost when off:** none. First load 159.0 kB of 160 (158.9 before).
- **Also found before the merge:** a visitor over their daily limit for translations would have blocked that language for everybody for half an hour, because the turn was taken before the limit was asked. The other way round now, with a test.
- **Checked:** Linh's new walk on a phone in Vietnamese: she never waits, and she can say why the VN-Index fell. 50 of 50 older walks. Keyboard only, 0 findings. Every page in four states, in 8 languages and on a slow phone, 0 problems. With the switch on: 64 views in 8 languages, at 8 widths, light and dark, normal and largest text, in all three reading modes: nothing wider than the screen, axe 0, no note at the top cut off. All 20 suites, types and both builds pass.
- **Seen, not fixed:** when a translation fails, that language is tried again only after half an hour, and until then readers see the briefing as it was written, with the usual line that says so. Seen here with Groq alone, which allows about one translation a minute.
- **Older, for V_51:** when nearly every price source gives nothing at once, the World tab moves by about 0.15 on wide screens while it loads (0.01 with prices). It is the same with the switch off.
- **Production at the start (11:00 UTC):** the database still refuses.

## V_49: the week on one page (Dec 25 2026)

- **Shipped, core:** `/week` for people who read once a week. How far each market moved, and in how many of the weeks before it moved at least as much. The stories that went on for days. How the model's calls ended, next to "always up". Five words worth keeping. The dates of the next week. Then it says that this was the week. Three opening lines per section are written by AI on Saturday. The Sunday email is now this page in short. In 8 languages, in Calm without colors and calls, and read aloud with one tap.
- **Shipped, stretch:** past weeks by date (50 back), a quiz of the week's five words, the week as a picture for a chat.
- **The way to it:** a link in the foot of the front page, and one at the weekend beside the clock of the home market.
- **Different from the plan:** no finished page is stored on Saturday. The page is put together from the daily closes and the stored days when somebody opens it, and only the AI lines are stored. So it stands while the database is away, a late correction reaches it, and old weeks need nothing extra.
- **While the database refuses** the page shows the numbers, the words and the dates, and says in one sentence that stories and calls are missing. Days of which nothing was kept are named.
- **Every number is traced by a test** to a close or a stored record. An AI sentence with a number that is not in its material is dropped.
- **What the Sunday email no longer has:** the share of right calls on the reader's own interests in its subject. It has the shared calls of the week, next to "always up" and with "too few days to judge". The track record page still has the reader's own.
- **Found and fixed on the way:** Spain was missing without a word, because no free source has its closes. Gold, oil and currencies have less than a year of closes at our source, so they show no figure for a year. The dash of a Japanese range of dates came out as an empty box in pictures.
- **Older than this round, also fixed:** every page with a "Listen" button moved by about 0.05 when the button appeared. Answers of the word quiz were underlined like links. A picture on `/start` was 9 px too wide at 320 px with the largest text. Pages behind a password linked to search, which does not exist there.
- **Checked:** 50 of 50 reader walks (2 new: Jonas finishes the week in five minutes at reading speed, Ana reads it in Calm and again without a network). 224 views of the front page, the week and three older pages, in 8 languages, at 8 widths, light and dark, normal and largest text: nothing wider than the screen, axe 0, page shift at most 0.054 (0 on `/week`). axe on 188 more views, 0. Keyboard only, 0 findings. Every page in four states, in 8 languages and on a slow phone, 0 problems. 3,137 strange requests, 0 bad. 20 suites, types, both builds.
- **One older check was changed.** Ana's walk counted all words in Calm, with a limit of 400. The new link in the foot made it 401. It now leaves the foot out, because the foot comes after "that is all for today", and the limit is 360.
- **A trap in our own checks:** a second run of the walks on old data failed twice without a fault in the app. The walks had used up the five reports a day that an address may send, and their own correction was still the newest. The seed script now clears the reports and says to seed before the server starts. The 50 walks above are one clean run after that.
- **Not checked:** opening lines by the real AI, because none runs until the database is back. The Sunday email in a real mailbox. The new words by native speakers. Whether anybody reads once a week.
- **Cost:** three AI calls a week and one translation call per language (7 or 8). A failed step is tried at most twice more. The simulated Wednesday stays at 4,516 database commands of 5,000. Measured for the first time: a Friday takes 4,708, and the Saturday with the new step 3,978 (with an AI that answered in the wrong form, so without the translations, which add a few commands each). A page of a week costs one or two commands per language in 30 minutes. First load 158.9 kB of 160 (158.8 before).
- **Production at the start (06:00 UTC):** the database still refuses.

## V_48: check any sentence (Dec 25 2026)

- **Shipped, core:** small numbers after the sentences of a story card open the report a sentence comes from. When outlets give different figures for the same thing, the card shows who said what. When a card is explained again and changes a figure or takes a claim back, it says so, and a reader who saw the older card gets the mark "Corrected". `/corrections` lists the last 30 days. `/how` says what AI writes, what code checks, what people do, and the record so far. A card's market chip says since when its move counts. In 8 languages.
- **Shipped, stretch:** in Status, the owner turns a reader's report into a correction in one step. `/outlets` counts how many stories each outlet reported, in which sections, and how often alone. No ratings.
- **What code decides and what AI decides.** AI names the report behind a sentence, and code drops an id that is not one of the card's own reports. It cannot check that the report really says what the sentence says: that is what the number is for. Different figures and changed figures are found by code alone. AI may add one sentence when the older card was wrong, and a figure in it that is not in the reports drops the sentence.
- **"Reports give different numbers" on real headlines:** in 685 recorded stories with more than one outlet it speaks up 4 times, and all 4 are real (read by hand). For example, one outlet had the Nasdaq up "more than 8%" and another "more than 4%". A doubtful pair is left out, so expect to see it rarely.
- **Found and fixed before the merge:** a toll that rose from 12 to 15 was marked "Corrected". It is newer news, so a growing count of dead or hurt people and any count of missing people is left out now. Two fires in two places counted as one that was corrected. A link beside plain text was told apart by its color only.
- **Older than this round, found in review and fixed: a save could have wiped a whole list when the database comes back.** While it refuses, a read looks like "nothing there". In the minute of its return, writes already get through and reads still rest. One reader who opened the page in that minute would have replaced the list of all accounts with their own entry. The same held for settings, chats, the track record, reports and ten other lists. Such a save is now held back, the reader is told, and the next try works. The test fails without the repair.
- **Also older:** the home card in Calm kept the same height free on every screen, and small phones got too little, so the page moved by up to 0.086 while it loaded.
- **Checked:** 48 of 48 reader walks (3 new: Wei opens the source of a sentence in one tap and the last correction in two). 224 views of the front page and the new pages, in 8 languages, at 8 widths, light and dark, normal and largest text: nothing wider than the screen, axe 0, page shift at most 0.054. axe on 184 more views, 0, also with 7 to 1. Keyboard only, 0 findings. Every page in four states, in 8 languages and on a slow phone, 0 problems. 2,959 strange requests, 0 bad. 20 suites, types, both builds.
- **Not checked:** sentence sources and corrections written by the real AI, because none runs until the database is back. How often the AI names the wrong report of the right story. The new words by native speakers. A real screen reader.
- **Cost:** no new AI call. The marks add an estimated 120 to 200 tokens to a briefing's answer (6.3 tokens a mark, seven cards, measured with one tokenizer on 2,000 recorded headlines, not with the models' own) and the two rules 115 to its prompt. The simulated weekday stays at 4,516 database commands of 5,000. First load 158.8 kB of 160 (157.8 before): the opened report form moved out of it.
- **Production at the start (01:00 UTC):** the database still refuses.

## V_47: follow a story over days (Dec 24 2026)

- **Shipped, core:** a story that goes on keeps its steps for 30 days. Its page shows "The story so far", oldest first, with today's step marked. A link to a card that is gone opens the short version and leads to the newest step. "Follow this story" is on every card and story page: followed stories come first on the front page when something is new, and first in the 07:00 emails the reader already gets. On this device when signed out, in the account when signed in, at most 20. A company's page lists the stories about it that went on for days. In 8 languages.
- **Shipped, stretch:** what we said to watch stands next to what happened. The days of a company's stories are dots on its chart, with the sentence that a dot does not say that the news moved the price.
- **Left out:** "What changed since this morning". It would be a second new block on the front page, and "Since your last visit" and the followed stories say most of it.
- **How good are the links?** Code joins the steps, from the words in the headlines. The rule was tried on 27 recorded days (Nov 20 to 24, Dec 1 to 9, Dec 12 to 24), 8,041 stories in English and Vietnamese, and every link was read by hand:

| Days | Had the rule seen them? | Links | Wrong |
|---|---|---|---|
| Dec 12 to 24 | yes, it was made on them | 70 | 0 |
| Dec 1 to 9 | no | 71 | 8 |
| Nov 20 to 24, after the repair | no | 21 | 4 |
| All 27 days, after the second repair | yes | 133 | 0 |

  So "no false link in 50" holds on days that the rule knows, and not yet on new ones. Each cause is repaired and its pairs are tests, and the pages say that code joins the steps and that one can be missing or wrong. The first real week has to be read by hand.
- **While the database refuses** there are no steps. The story and company pages and the list of followed stories say so. A followed story is still found among the headlines on the page.
- **Bug found on the way, older than this round:** when the reader's language took more than five seconds to arrive, the search line of My Interests came, left again, and moved the page by 0.15. Now 0.009.
- **Also older, found in the last pass:** a server that started while no news feed answered showed an empty list for 15 minutes, because "no headlines" was kept like a good answer, and longer while the database came and went. An empty list is now asked again after a minute.
- **Found and fixed before the merge:** with the database away and no headlines, the followed stories were not shown at all. And a followed story of another section read "Nothing new since Sunday" when nobody could look. Now that line stands only where somebody could.
- **Checked:** 45 of 45 reader walks (3 new). The front page with four followed stories, in 8 languages and at 8 widths, also with the database away: 88 views, nothing wider than the screen, page shift at most 0.021. Following on two devices of one account, and stopping. axe on 168 views, 0 serious, also with 7 to 1. Keyboard only on 21 pages at two widths, 0 findings. Every page in four states, in 8 languages and on a slow phone, 0 problems. 2,865 strange requests, 0 bad. The email by eye in both forms. 20 suites, types, both builds.
- **Not checked:** links on real days, because nothing is kept until the database is back. A real 07:00 email with a followed story in it. The new words by native speakers. A real screen reader.
- **Cost:** no AI. The simulated weekday stays at 4,516 database commands of 5,000, of which 14 write the steps. A follower's page asks for a section at most once in five minutes. First load 157.8 kB of 160 (156.3 before).
- **Production at the start (20:00 UTC):** the database still refuses.

## V_46: lighter and faster (Dec 24 2026)

Measured with `scripts/stress/measure.cjs`: a processor four times slower, slow 4G (150 ms, 1.6 Mbit/s), a 393 px phone, Vietnamese, the Vietnam tab. The middle of three runs. Both versions on the same machine in the same hour.

| | Before (V_45) | After | With "Save data" |
|---|---|---|---|
| First load of the page's own code (the ci limit) | 174.0 kB | 156.3 kB | the same |
| First words | 632 ms | 608 ms | 572 ms |
| First story | 2,540 ms | 2,177 ms | 2,230 ms |
| Largest part of the screen | 2,596 ms | 2,228 ms | 2,248 ms |
| Longest single block of the phone | 249 ms | 161 ms | 117 ms |
| Movement of the page (0.1 is the limit for "good") | 0.052 | 0.004 | 0.004 |
| Everything fetched in the first 9 seconds | 415 kB, 45 requests | 353 kB, 44 requests | 337 kB, 35 requests |
| A tab change, middle and slowest of ten | 299 and 490 ms | 248 and 313 ms | 195 and 264 ms |
| Memory, then after ten tab changes | 6.6 and 7.2 MB | 6.2 and 7.1 MB | 6.0 and 7.1 MB |
| One quiet minute | 65.7 kB, 5 requests | 4.2 kB, 4 requests | 1.6 kB, 3 requests |

The time in which the phone could not answer a tap, all blocks together, changes much from run to run. Three pairs gave 919 to 666, 940 to 394, and 526 to 632 ms, so the last pair was worse. The longest single block was noted for two of them and got shorter in both (331 to 189, 249 to 161 ms).

- **Shipped, front page:** only what the first screen shows is loaded first. Everything under the stories, the sidebar, the sign-in boxes, the list of feeds and 185 English strings come after it or on demand. A hidden section sends the ids of its headlines for its dot, not the 60 headlines. A visitor's My Interests, which no page showed, is no longer built or sent. An answer that did not change comes back empty (304). The briefing is asked for while the page's own files are still on their way.
- **Shipped, "Save data":** in Settings, and by itself when the device asks for it. Only the open section loads, everything refreshes three times less often, and the blur and the moving background are gone. The reader's own choice wins. In 8 languages.
- **Shipped, back end:** the simulated weekday costs 4,517 database commands (5,440 before). The three largest cuts: copies of Eastmoney's answers are written once an hour and not every ten minutes (about 716), story lists and headlines are read in one command (about 194), and the safety copy of prices is written every half hour (about 13). Briefings, headlines and calls of the open sections may be kept by the CDN for a minute, so ten readers cost what one costs. A translation that failed is not tried again for two minutes. Before, the page asked again every 12 seconds, and each time the AI was called.
- **AI by job, simulated weekday:** stories 20 calls and 180,000 characters, predictions 13 and 96,000, translations 11 and 21,000. A rule that stood beside every price is now said once: on the day's real data a prediction prompt lost 3 percent. Nothing the model needs was taken away. The real use of tokens could not be read, because the database is down.
- **Bugs found on the way:**
  - On wide screens the whole page moved sideways while it opened (layout shift 0.71, "poor" starts at 0.25), and a visitor's Ask AI panel came and went. Now 0.001. On tablets the footer passed through the screen (0.064, now 0.001).
  - On a phone the Subscribe button came late and pushed the page down. On a company's page the chart moved down when the price arrived, and the text under it moved when the chart arrived.
  - Found in this round's own work before the merge: when the sidebar's file did not arrive, the page slid into the sidebar's 200 px. A part that fails to load now says so and keeps its place.
- **Function time**, one request to the live site from the test server, first and second try, before the merge: the front page 1.04 and 0.36 s, the World briefing 3.12 and 0.14, the Vietnam briefing 1.50 and 0.15, a visitor's My Interests 0.89 and 0.17 (8.2 s once at 15:03 UTC), World headlines 1.80 and 0.15, what comes next 2.37 and 0.12, the Vietnam day 1.87 and 0.12, the home market 1.83 and 0.14, prices 1.34 and 0.14, a company page 1.34 and 0.29. The headlines and the calls were never answered by the CDN.
- **Checked:** all 42 walks (4 new). 256 views in 8 languages, 8 widths, light and dark, normal and largest text, with none broken and no movement over 0.03. axe on 160 views, 0 serious, also with 7 to 1. The pixels behind 1,202 texts. Keyboard only on every page at two widths, 0 findings. Four states and 352 more views. 2,819 strange requests, 0 bad, and 1,715 crawled addresses for 41 database commands. 480 combinations of the head script against the app's own rules. 20 suites, types, both builds.
- **Not checked:** a real old phone and a real weak network: both were simulated. Whether an iPhone or a browser other than Chrome tells about its data saving: Safari and Firefox do not, so the choice is in Settings. The new words by native speakers. Real tokens per day and real database commands, until the database is back.
- **The check of "the AI refuses" was weaker than its name** in the rounds before: that server had an empty store, so it only showed "Briefing on its way". It is now checked with the briefing that a failed run leaves behind (10 plain stories on the Vietnam tab, in two languages, nothing broken), and `states.cjs` reports a server without one.
- **Seen once, cause not found:** with the database refusing, the first visitor of a fresh server still saw the placeholder after 12 seconds. About ten more cold starts answered in 2 to 5 seconds, before and after this round alike. A likely cause is a slow news or price source: some have a limit of 12 seconds each, and Google News was limiting the test server that hour. A limit on the whole wait is a candidate for a later round.
- **Known gaps:** React and Next are about 104 kB of the 156, so the next large cut would mean another framework. After the first load the phone still fetches about 125 kB of code for the lower half of the page. The first request to a sleeping server still takes 1 to 3 seconds.
- **Production at the start (15:01 UTC):** the database still refuses.
- **Production after the merge (17:03 UTC):** the new build is live. Headlines and calls are now answered by the CDN (0.13 and 0.15 s, never before). A visitor's My Interests is 53 bytes (19.9 kB before). An unchanged calendar is an empty 304. Hidden sections send ids only. First tries on a sleeping server are as slow as before (World briefing 3.12 s, both times). A pass in a real browser on a phone, a tablet and a wide screen: no script errors, and the front page moved by 0.002, 0.001 and 0. The database still refuses, so readers see the headlines without AI.
- **Found in that pass and fixed after the merge:** one visit of five moved by 0.139. The age of the briefing ("1 minute ago") grew while the page was new, and the words after it jumped to another line. It is older than this round and shows only when the minute changes. On phones the age now has a line of its own: 32 of 40 views moved before, none now. It costs up to 23 px, and the first story still stands above the tab bar.

## V_45: share and teach (Dec 24 2026)

- **Shipped, core:** the share button of a story now asks who it is for. A friend gets three lines. Parents get large words, what the story can mean at home, the numbers of the day (with the SJC gold price in Vietnamese gold stories) and the sign of a scam. A class gets a sheet that prints on one leaf, with the answers on the back. The text can be made in any of the 8 languages, whatever language the sender reads. The day and a story also come as one tall picture (1080 by 1350). Everything is put together by code from the card or the headlines. No AI is asked.
- **Shipped, links:** a sent link opens in the language of the one who gets it, or in the one picked for them. Every public page has the 8 languages at its foot, and offers the browser's language on top. The link says nothing about the sender.
- **Shipped, stretch:** a small frame for a blog or a school page (`/embed`): a headline and a link, no script, no cookie, cached. The code to copy is on the day pages.
- **Bugs found on the way, older than this round:**
  - Every picture drew Chinese with Japanese letter shapes. Each language now has its own.
  - A sent link carried the sender's language and forced it on the reader.
  - A headline about a flight from Shanghai was tied to Shanghai's stock index. The city's name alone no longer counts.
- **Found in this round's own work before the merge:** the class sheet asked whether the "price" of a bond yield would rise, which has no right answer. The German word "Öl" was never recognized. Only one of the lines to write on was printed.
- **Checked:** the pictures in Vietnamese, Chinese, Japanese and Korean by eye. 96 class sheets as PDF (6 stories, 8 languages, A4 and Letter): two pages each. The three versions in 8 languages by test, with and without an explanation, and words that only look like gold or oil ("Golden Globes", French "or"). 256 views in 8 languages and 8 widths with none broken. axe on 152 views and on the new sheet, 0 serious, also with 7 to 1. The pixels behind 1,196 texts. All 38 walks (3 new). Keyboard only on 19 pages. Four states on every page and 352 views. 2,819 strange addresses and 1,715 crawled ones. 20 suites, types, both builds.
- **Not checked:** what Zalo, Messenger, KakaoTalk and LINE show as the preview of a link, and their own share sheets: only a stand-in was used. A real printer: the sheets were counted as PDF pages. The new words by native speakers. A real teacher or parent.
- **Known gaps:** stories in My Interests have only the plain share, because they have no public page. While the database refuses, a story has no page that lasts, so its links lead to the day's page. The story's own text stays in the language it was written in until its translation is stored, and the sheet says so.
- **Cost:** no AI, no new database command. First load 174.0 kB of 175 (173.2 before). The simulated weekday: 5,440 database commands, as before.
- **Production at the start (10:00 UTC):** the database still refuses.
- **Production (10:56 UTC, read-only):** the large-word page in Vietnamese and, from a link with a Vietnamese hint, in German for a German browser. The class sheet in French, two pages as PDF. The sheet on the front page, the tall pictures in Chinese, Japanese and Vietnamese with the address and the date, and `/embed`, the only one of the addresses asked that may be framed. No script errors, nothing wider than the screen. Only the versions made from headlines were seen there, because the database still refuses.

## V_44: find anything (Dec 24 2026)

- **Shipped, core:** one search for companies, explained words, help pages, calendar dates, days, stories and headlines, in the search sheet, the command box and on a page of its own, `/search`. No accents needed. "vinamik" finds Vinamilk, and the page says that this is only close. When nothing fits, it says how much it searched and offers the nearest names. `/day/<date>` shows what the page said on a day, how eleven markets moved then and since, how a story went on, how our model's calls ended, and what was planned. A day to come shows its dates and which exchanges are closed. In 8 languages.
- **Shipped, stretch:** filters by market and time (24 hours, 7 and 14 days) for stories and headlines. Search in the reader's language over translated titles.
- **Each day is kept from now on:** in short, 45 days, by section. Until now a briefing was gone after about two days.
- **Private:** what people type is not stored, not logged and not in any address a server sees. The old search put it in the address. A company's name still goes to the stock searches of Yahoo and Nasdaq, without who asked. The page count now gets paths only.
- **Bugs found on the way:**
  - On wide screens the home market card had an arrow 148 px wide, since V_38. An icon without a size now follows its text, and every walk looks for icons that are too wide.
  - While VNDirect's company list did not come, every search asked for it again and waited. Now once in five minutes.
  - Found in this round's own work before the merge: a price from inside a session counted as a close on the day page, and `/search` did not open without a network.
- **Checked:** ten fixed searches per language (80) with the right first result. At most one database command per search. Nothing typed in the store, the log or an address. 256 views in 8 languages and 8 widths with none broken. axe on 144 views, 0 serious, also with 7 to 1. The pixels behind 1,189 texts. All 35 walks (3 new). Keyboard only on 17 pages. Four states (normal, database refusing, AI refusing, no network), with one fault found and fixed, and 320 views in 8 languages. 2,397 strange addresses and 1,667 crawled ones. Odd search bodies. 20 suites, types, both builds.
- **Not checked:** stories and past days with real data, because the database still refuses: they were built and tested on made-up history. The new words by native speakers. A real screen reader.
- **Known gaps:** companies without a US or Vietnamese listing (Samsung, Siemens) are not found by name, because the only price source for them refuses servers. The page says that nothing was found. No moves for Spain's IBEX. The first search on a fresh server does not know the translated headlines yet, the second one does.
- **Cost:** no AI. First load 173.2 kB of 175. The simulated weekday: 5,440 database commands (5,394 before), because each briefing is also kept in short.
- **Production at the start (05:00 UTC):** the database still refuses.
- **Production (06:12 UTC, read-only):** `/search` in Vietnamese and English, a past day in Korean and Christmas Day in German, with no script errors, nothing wider than the screen and no oversized icon. The past day shows how the markets moved then and since, and says that the stored briefing cannot be read. The live search itself was not asked, because it is a POST: only the word list on the device was seen working there. The database still refuses.

## V_43: all access (Dec 24 2026)

- **Shipped, core:** every chart says its line in words: start, end, high, low and the biggest move, made by code. A large chart also opens as a table and plays as five seconds of tones, with stop. Two skip links. Search boxes that say how many results there are and which one Enter opens. High contrast in Settings, or by the device's own wish. An off switch for single-key shortcuts. Text colors at 4.5 to 1 in both themes, 7 to 1 in high contrast, also in emails. Main buttons 44 px high on touch screens. Forced colors and reduced motion. In 8 languages.
- **Bugs found on the way, all older than this round:**
  - An open box took the focus from the reader's button at every refresh of the page behind it.
  - Tap "5D" before the 1-day chart arrived, and the 1-day line stood under "5D". The three company searches and the track record had the same fault. One shared search now.
  - "Not found" pages ignored the chosen theme, text size and reading way.
  - In Catch up, the space bar turned the card although the focus was on a button.
  - `/long` with two lines asked for the second one twice.
- **Found by reading the accessibility tree, not by the scanner:** two buttons called "Close", 60 called "Save", "68Greed" as one word, headlines and dates that were no lists, Vietnamese headlines without their language.
- **Checked:** axe on 132 views, from 198 serious findings to 0, and the same with 7 to 1. The real pixels behind 1,135 texts over the moving light, 0 too pale (the scanner cannot judge those). 256 views in 8 languages and 8 widths with none broken. All 32 walks (2 new), keyboard only on 14 pages and every kind of button, four states on 272 views, 200% zoom of a laptop (640 px), 20 suites, types, both builds.
- **Not checked:** a real screen reader (VoiceOver, TalkBack, NVDA) and how the tones sound: this machine has neither. The new words by native speakers. Zoom was checked by page width (640 and 320 px) and with the largest text, not with a browser's own zoom.
- **Known gaps:** a stand-in chart (an ETF for an index) says only its change, no words for the line. The words of a minute chart name the hour, not the reason.
- **Cost:** no AI, no new database command. First load 173.3 kB of 175 (172.0 before). The simulated weekday: 5,394 database commands, as before.
- **Production at the start (00:00 UTC):** the database still refuses.
- **Production (01:25 UTC, read-only):** words and table on `/long`, `/stock/PNJ.VN` and `/stock/NVDA` in Vietnamese, German and Korean, the skip link, the words in the market sheet, high contrast and largest text also on a "not found" page. No script errors, nothing wider than the screen. The database still refuses. A server that just started says `storeDown: null` until its first try, so read `/api/status` a second time before believing it.

## V_42: the trading day (Dec 23 2026)

- **Shipped, core:** `/today`, the next 24 hours on one line on the reader's clock, with the market's own clock beside it. It shows markets opening and closing, US statistics, five central banks, results of large US companies, and Vietnamese dividend and futures dates. "Now" is marked. Each kind of event is explained in two sentences with a glossary link. Below the line: what comes in the next three weeks, the last session of the chosen market, what moved and was reported while it was shut, and where its index stands against 52 weeks and the 50 and 200-day averages, in words. Filters by market and importance. Any official date can go into a calendar. In 8 languages, linked from "Up next" and the home market.
- **Release dates:** the live site had none, because the US statistics agency refuses servers. The dates of 2027 are now typed in (`releases.ts`), each with its source. They came from search results that quote the official schedules, because most of those pages could not be opened from here. Where two results disagreed, the date is left out and the page says that it is not known yet.
- **Shipped, stretch:** the last inflation and unemployment numbers under their release, with the month before when it exists.
- **Faster front page:** "open or closed" no longer waits for the server. On a phone four times slower on slow 4G the largest text comes after about 2.4 seconds, 3.5 on the version before (five runs each, in turns). It also stays when the numbers do not load. This was on the V_41 list.
- **Fixed on the way:** eight older German lines in alerts and emails said "Sie" while the app says "du". A test now guards the tone.
- **Checked:** 20 suites with fixed clocks for a clock change, half days, holidays, and a reader whose date differs from the market's. Types, both builds, 30 walks (2 new), 256 views of `/today` in 8 languages with none broken, keyboard only, four states (normal, database refusing, AI refusing, no network), 2,329 strange requests, 1,658 crawled addresses.
- **Not checked:** the new texts by native speakers. Company results with real data before the merge, because this needs the Finnhub key of the live site. The typed-in dates against every official page.
- **Known gaps:** no levels for Spain's IBEX (no free daily table). The Banks of Japan and Korea publish no hour, so their days stand under "no hour given".
- **Cost:** no AI, no new database command. First load 172.0 kB of 175. The simulated weekday: 5,394 database commands.
- **Production at the start (19:00 UTC):** the database still refuses.
- **Production (20:03 UTC, read-only):** `/today` works in four languages and time zones, with no script errors and nothing wider than the screen. All 11 indexes answer, levels for 10. The calendar has its US dates again. Finnhub answered with no large company reporting in the next days, so a real results row has not been seen yet: look again in the middle of January. The database still refuses.

## V_41: stress test (Dec 23 2026)

No new features. The question was whether V_34 to V_40 work together, for every reader and on a bad day.

**The ten readers**

| Reader | Came to do | Result |
|---|---|---|
| Linh, 22, Hanoi, small phone | say why the VN-Index fell | Pass: 5 walks |
| Mr. Hùng, 61, Cần Thơ, largest text | gold and dong without help | Pass: 6 walks, nothing cut off |
| Yuki, 34, Osaka, Japanese | Japan first, words explained | Pass: 2 walks |
| Jonas, 41, Köln, once a week | done quickly, no push to trade | Pass: 2 walks. His weekly page comes in V_48 |
| Min-jun, 29, Seoul, dark | what comes next, at what hour | Partly: market hours yes, US inflation and jobs dates no (see "Listed") |
| Camille, 31, Lyon, French | a first step without an unknown word | Pass: 3 walks |
| Ana, 38, Madrid, Spanish | a calm summary that ends | Pass: 1 walk |
| Thu, 47, Đà Nẵng, blind | everything a chart shows | Partly: last day, first and last value and tables by keyboard. The rest is V_43 |
| David, 45, San Jose | Vietnam in his own time zone | Pass: 4 walks |
| Wei, 52, Singapore, trusts no AI | who said it, in one tap | Partly: outlets of a story yes. Which outlet said which sentence is V_47 |

Minh, a learner of English from V_34, passes too. That makes 28 walks.

**Found and fixed, each with a test or a script that fails without the fix**

- **The front page jumped on a slow phone.** It arrived as "My Interests", became World, then added two lines: a layout shift of 0.605, where 0.1 is the usual limit. Now 0.006. The open section is asked for before the three behind it, so its text arrives about half a second earlier.
- **Closing a box could lose the reader's place.** Linh tapped a word while the home market was still loading, and came back 266 px away from it. The page behind an open box now moves with what arrives, and the waiting home block is about as high as the real one.
- **A page kept for offline could be lost.** The worker deleted the old copy before the new one was complete. A network that dropped in between left nothing. It also downloaded each kept page twice.
- **A made-up symbol asked up to five sources on every request.** Now a failure rests for 30 seconds, one address can try 200 unknown symbols in 10 minutes, and search has a limit.
- **Seven files sent a browser's name to data sources,** six of them with a page address that was not ours, against our own rule. Now every price and calendar source gets one honest name. On production one source stopped answering it and one started (see below).
- **Keyboard:** on a phone the focus could land under the tab bar, on `/learn` under the search box. After the sign-in box closed, the place was lost.
- **Dead ends:** an unknown address showed one English line without a way back. A page whose script fails did the same. Both now speak 8 languages.
- **Charts for a screen reader:** the price chart was called "PNJ.VN chart" in every language. Now it says the range with its first and last value. Small tables have a name.
- **One home for facts that sat in 2 to 7 files:** time zones, VNDirect's address, the shape of a symbol, the shared sections, escaping, source names. A test fails on the next copy.

**Checked**

- 2,191 strange requests to every public address (odd characters, long input, script in names, wrong methods): no crash, nothing came back as markup, nothing slow.
- A crawler over every link and the sitemap: 1,649 addresses, no dead link, no endless loop, 40 database commands in total.
- A public page costs 0 to 2 database commands on its first view and none on the next. The simulated weekday stays under 6,000.
- 16 pages in four states: normal, database refusing, AI refusing, no network. 256 views in 8 languages at 320 px (dark, largest text) and 1440 px.
- Keyboard only on 13 pages at two widths: every stop has a name and a visible ring, no trap, every box closes with Escape.
- Seven ways to arrive on the front page, signed in and not, in a browser with a test account. This found a slip of this round before it shipped: a signed-in reader on a new device landed on World.
- A phone four times slower on slow 4G: first words after about 0.6 seconds on four pages, a tap answers within about 0.12 seconds.

**Listed, not fixed**

- **US release dates are missing on the live site.** The Bureau of Labor Statistics refuses our server (403), before and after the honest name. V_42 has to find another source or leave the line out.
- On the slow phone the largest text of the front page comes after 3.4 to 4 seconds, because it holds live prices. Lines without prices are there after 2 to 2.5 seconds.
- A market chip in a story card shows today's change, also when the story is a day old. The reason next to it can then point the other way ("lifts the price", −3.6%). V_47 has to say since when.
- No file is over 1,000 lines, so none was split.

**Not checked:** a real phone, a real screen reader, the new texts by native speakers.

**Cost:** no AI. First load 172.3 kB of 175. The simulated weekday: 5,387 database commands.

**Production at the start (14:00 UTC):** the database still refuses.

**Production (15:30 UTC, read-only):** the four pages work, an unknown address answers 404 in the reader's language, no script errors, nothing wider than the screen. Two things differed from the local build:

- Yahoo answers our honest name. It refused the browser's name before, so world prices came from substitutes: gold was an estimate and Bitcoin a fund. Now both are the real level. Whether this lasts is not known.
- Nasdaq's earnings calendar does not answer our honest name. That uncovered an older fault: one index or Vietnamese share in a reader's list threw away Finnhub's answers for all companies. Follow-up `V_41-earnings-dates`: each company stands for itself, Nasdaq is only asked by installs without a Finnhub key, and gaps are asked again after half an hour. The company page moved too much while its numbers came (0.126, now 0.02).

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
