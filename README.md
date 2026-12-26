# InvestHepi

**Catch up on the news that matters, understand it, and see what it does to markets.** InvestHepi groups headlines from many outlets into stories, has an AI explain each one for a curious reader (with or without a finance background), and shows its effect on markets with real prices. Separate AI predictions make graded buy / hold / wait calls, and a public track record shows how often they are right.

**Live site: [investhepi.vercel.app](https://investhepi.vercel.app)** · [Tiếng Việt](README.vi.md) · [About](https://investhepi.vercel.app/about)

<p align="center">
  <img src="docs/screenshots/desktop-light.png" width="68%" alt="World section on a wide screen: the big picture and story cards" />
  <img src="docs/screenshots/mobile-dark.png" width="22%" alt="Vietnam section on a phone, dark mode" />
</p>

<sub>Screenshots of the live site, signed out, November 2026.</sub>

It runs on free plans only: Vercel Hobby, Upstash Redis, and the Groq and Gemini free tiers. The interface is in 8 languages (English, Tiếng Việt, 简体中文, 日本語, 한국어, Español, Français, Deutsch); Vietnamese readers come first.

> AI predictions from public news. They are wrong regularly. Nothing here is financial advice.

## What you get

| Section | Covers | Written in |
|---|---|---|
| **World** | Geopolitics, foreign economies, central banks, oil, trade, plus science and health | English, translated for readers |
| **US** | The Fed, economic data, Congress, the White House, companies | English, translated for readers |
| **Vietnam** | VN-Index, banks and large caps, the State Bank, USD/VND, plus science and culture | Vietnamese, translated for readers |
| **My Interests** | The stocks and themes you follow (sign in) | English, translated for readers |

Each section shows, top to bottom:

1. **The big picture**: three lines on what matters today.
2. **Story cards**: the 5 most important stories and 2 interesting ones. A story is one event as reported by several outlets. Each card says what happened, why it matters, the effect on markets (today's moves from real prices), the effect on the world, a similar past event from a checked library, the terms you may not know, and every source. Cards that are new or changed since your last visit are marked, every card has its own page with a share image, you can ask Ask AI about it, and a 3-question quick check at the end helps you remember what you read. "Simpler words" rewrites a card in plainer language, and a story's page can show two languages side by side.
3. **Markets**: the price strip, the biggest movers (with a reason only when a headline names the company) and a market mood gauge.
4. **Predictions**: per market, the calls made before the open and at mid-day, and the weekly calls, each with its trigger, reasons and risks. Turn on "Make my own call first" to pick up, flat or down before you see the AI's call, and find both next to the result later.
5. **Headlines**: the live list, refreshed every 15 minutes without AI.

<p align="center">
  <img src="docs/screenshots/desktop-dark.png" width="68%" alt="US section, dark mode" />
</p>

**The numbers of the day.** The Vietnam tab opens with the stock market, SJC gold and how much more it costs than world gold, what foreign investors bought or sold, and the dollar. The US tab has short and long interest rates, inflation, unemployment and the dollar. Each is one plain sentence with its date and source, made by code from public data, never by AI. The 07:00 emails and the one-page day carry the same lines.

**Your own market first.** The World tab starts with a home market: its index with the last session in words, five large companies, the currency against the dollar, open or closed, and local headlines where a public feed exists. The first guess comes from the language and the time zone and says that it is a guess. Eleven markets, one tap to change, or none at all. The closing days come as a calendar file.

**One page per company.** Any company name opens `/stock/<symbol>`: what the company does in one line, its price, and how its sector and its market moved the same day. "Why did it move?" lists the reports that name it and never claims a cause. When no report explains the move, the page says so. Vietnamese companies also show 20 days of foreign buying and selling, how much foreigners may still buy, dividends and what the company told the exchange. US companies show their official SEC filings. Two companies can stand side by side.

**The long view.** `/long` shows one index, gold or the dollar over 1, 5, 10, 20 or all years: its worst falls, how long each took to recover, and how staying 1, 5, 10 or 20 years ended from every start month. "The same amount every month" shows the money paid in, its value and the worst moment on the way. Two series can stand side by side, in your currency or in today's prices. Next to today's move, the app says how many days of the past year moved as much. All from price history, with the source and date. No forecast and no advice.

**What comes next.** `/today` shows the next 24 hours on one line, on your own clock: when each market opens and closes, official data releases, central bank decisions, results of large companies and Vietnamese dividend dates. Each release says in two sentences what it measures and why people watch it. Below the line: the last session of your market, what moved while it was shut, and where its index stands against the past 52 weeks. The hours work without a network.

**Find anything.** One box (the search button, Ctrl+K or `/search`) looks through companies, explained words, help pages, calendar dates, days, stories of the last two weeks and today's headlines, in all 8 languages and without accents. One wrong letter still finds the name, and the page says that it is only close. When nothing fits, it says what it searched. `/day/<date>` shows what the page said on a day, how the markets moved then and since, how the stories went on, how the model's calls ended, and what was planned. Days are kept for 45 days, from December 24, 2026. What people type is not stored, not logged and not put in an address that a server sees.

**Check any sentence.** Small numbers after the sentences of a story card open the report a sentence comes from. Code checks each number: a report outside the story is dropped. When two outlets give different figures for the same thing, the card shows who said what. When a card changes a number or takes a claim back, it says so, and it tells readers who saw the older version. `/corrections` lists the last 30 days, `/outlets` counts which outlet reported how many stories (no ratings), and `/how` says in 8 languages what AI writes, what code checks, what people do, and the record so far.

**The week on one page.** `/week` is for people who read once a week: how far each market moved and how often a week moves that much, the stories that went on for days, how the model's calls ended next to "always up", five words worth keeping with a short quiz, and the dates of the week ahead. It takes about five minutes and then it ends. The numbers are made by code. Three opening lines per section are written by AI on Saturday, and code checks their numbers. Past weeks open by date, the week can be sent as a picture, and the Sunday email is the same page in short.

**Follow a story over days.** A story that goes on keeps its steps for 30 days: its page shows them oldest first, with the earlier "what to watch" next to what happened. Followed stories come first when something is new, on the page and in the 07:00 email. The steps are joined by code, without AI, and the page says that it can be wrong.

**Explain it to somebody.** The share button of a story offers three versions, in 8 languages: three lines for a friend, large words and what it can mean at home for parents (`/tell/<section>/<id>`), and a sheet for a class that prints on one leaf with the answers on the back (`?to=class`). A program makes them from the card, without new AI text. A sent link opens in the language of the one who gets it. `/day/<section>` also gives the day as one tall picture, and a small frame (`/embed`) for a blog or a school page.

**New to investing?** `/start` has seven short lessons (what an index is, why prices move, what fees do, who to trust), each with a picture and one question. `/safe` asks eight questions about an offer, a group or a person, names the warning signs it finds, and links to the official registers and warning pages of 13 places. It never says "safe", and the answers never leave the device. Both open without a network after one visit, in all 8 languages, and neither tells anyone what to buy.

**Three ways to read.** Calm shows the big picture and three stories, then says that is all for today: no price colors, no predictions, no counters. It also says when a market day was an ordinary one. Quick is the usual page. Full opens every card. The choice stays on the device and in the account, and the 07:00 emails follow it.

**On an old phone and a weak network.** The front page needs about 159 kB before it works, and a test in ci keeps it under 160. "Save data" in Settings, or the phone's own setting, loads only the section you read, refreshes less often, and drops the blur and the moving background.

**Without seeing the chart.** Every chart says its line in words: start, end, high, low and the biggest move, made by code. A large one also opens as a table and plays as five seconds of tones. The whole app works from the keyboard, with skip links and an off switch for single-key shortcuts. Settings has high contrast and three text sizes.

**Listen, or keep it for later.** One tap reads the whole day aloud with the device's own voice: next, back, four speeds and a stop timer, and it goes on when you open another tab. A story's own page and the one-page day can be read aloud too. A bookmark under a story keeps its text and links on the device, and one file takes them to another phone.

**Money words.** `/learn` explains 60 terms in all 8 languages, each with one plain sentence and an example with numbers. The same words are underlined in stories and calls: tap one to read it without leaving the page. A word you opened or missed comes back in the quick check after 1, 3 and 7 days, and the 07:00 emails carry a word of the day.

**Also there:** `/day/us` (or `world`, `vn`) puts the day on one page to print, `/install` shows how to add the app to each kind of phone, "Up next" lists the days an exchange is closed, and the track record can be shared as a picture that always shows its sample size.

When no AI is available, the section shows the day's headlines grouped by story, with links and prices, and says that AI has not explained them.

More: catch-up mode (`C`, the briefing as full-screen cards), a stock page with live charts and technicals, stock search by name or symbol with accents optional ("vinamilk", "hoa phat"), Ask AI for follow-up questions, email alerts, an optional holdings card, a command palette (`⌘K`), an RSS feed per section (`/rss/world`, `/rss/us`, `/rss/vn`), events you can add to your phone's calendar, three text sizes, the last briefing when you are offline, and every time shown in your time zone with the zone named.

<p align="center">
  <img src="docs/screenshots/ticker.png" width="49%" alt="Stock page with live chart and technicals" />
  <img src="docs/screenshots/catch-up.png" width="22%" alt="Catch-up mode on a phone" />
</p>

## How it keeps the AI honest

<img src="docs/screenshots/track-record.png" width="50%" align="right" alt="Track record sheet" />

- **Every number comes from data.** Market moves on story cards and movers are overwritten from real prices after the AI answers. A sentence with a number that is not in the AI's input is dropped.
- **Sources are checked.** A card can cite only headlines from its own story. A company's shares appear on a card only when a report names the company.
- **Past events come from a library**, not from the AI's memory: 80 entries, each with its date, measured market move and a source link. With no close match, the card says so.
- **Predictions are graded at each market's close**, against the price when the call was made. The headline number is the hit rate with its likely range, next to how often "always up" would have been right on the same calls, because markets rise more days than not.
- **The record feeds back in.** Every prediction prompt gets the track record. Once a confidence level has 20+ graded calls, the shown confidence moves toward its real hit rate.
- **No stale data in predictions.** If a market's latest close or live price is missing, the run is marked "unavailable" instead of guessing.

<br clear="right" />

## How it works

```mermaid
flowchart LR
  P["Schedulers<br/>Vercel 15 min · cron-job.org 30 min · GitHub 3 h"] --> T["/api/cron/tick<br/>one timetable"]
  T --> H["Headlines<br/>RSS, no AI, every 15 min"]
  T --> B["Briefing run<br/>cluster into stories, pick, one AI call"]
  T --> R["Prediction run<br/>one market, local time"]
  T --> G["Grading<br/>hourly, at each close"]
  B --> S[("Upstash Redis")]
  R --> S
  G --> S
  H --> S
  S --> W["The page<br/>translated per reader, cached"]
```

1. **Pokers** call the tick on an interval. The tick reads the one timetable (`src/lib/timetable.ts`), runs one unit that is due, and calls itself again.
2. **Headlines** come from RSS feeds (BBC, NPR, CNBC, Al Jazeera, VnExpress, CafeF, Vietstock, Tuổi Trẻ, tagesschau.de, Google News and more). They are grouped into stories by word matching, with no AI.
3. **A briefing run** picks the candidate stories (by outlet count and the market moves they touch), and one AI call writes the cards, the big picture and the movers' reasons. Gemini Flash-Lite goes first; Groq's models are the fallback.
4. **A prediction run** calls one market (Vietnam, US, Japan, China & Hong Kong, Europe, oil, gold, or a reader's interests) twice a weekday on that market's clock, on Groq's gpt-oss-120b first.
5. **Grading** checks every call against the close of its own exchange, within the hour, and again against the official close.

Prices are free, keyless and unofficial: Yahoo where it answers, Nasdaq for US stocks, DNSE, Vietcap and VNDirect for Vietnam, VNDirect's daily world closes and the US Treasury for world levels, CafeF for SJC gold, the US Bureau of Labor Statistics for prices and jobs, and Eastmoney for intraday index levels. Where only a tracking ETF is available, the app shows its % move and never passes its price off as the index level.

**Free-tier budget.** Groq allows 200K tokens a day per model and Gemini Flash-Lite 500 requests a day. The app records its real use per model, cools a model down after a rate limit, keeps the best model's tokens for the predictions still due today, and stops visitor-triggered AI work at 70% of a model's day so the shared briefings always run.

## Run your own copy

About 15 minutes, all free.

1. **AI keys**: [Groq](https://console.groq.com/keys) and/or [Gemini](https://aistudio.google.com/apikey). Both give you a fallback.
2. **Deploy**: [vercel.com/new](https://vercel.com/new), import this repository, deploy.
3. **Storage**: in the Vercel project, Storage → Marketplace → **Upstash for Redis** (free) → connect. Without it, data is lost whenever Vercel recycles the server.
4. **Environment variables** (Vercel → Settings → Environment Variables; every option and its default is in [`.env.example`](.env.example)):
   - `GROQ_API_KEY` and/or `GEMINI_API_KEY`
   - `APP_PASSWORD`: the site asks for it once per browser, so strangers can't spend your AI quota
   - `CRON_SECRET`: a long random string. Vercel sends it with its scheduled calls, which turns the scheduler on.
   - `BRIEFINGS_WITHOUT_DATABASE=0` (optional): when the database's free month is used up, World, US and Vietnam get a short-lived AI briefing about every 6 hours until it is back (at most 12 a day). With 0, AI rests completely meanwhile.

   Then redeploy.
5. **Backup scheduler and late alerts (recommended)**: set `TICK_SECRET` in Vercel, then create a free [cron-job.org](https://cron-job.org) job that calls `GET https://YOUR-APP/api/cron/tick?src=cron-job.org` every 30 minutes with the header `Authorization: Bearer YOUR_TICK_SECRET` and email on failure. The tick answers 503 when a run is late, so you hear about it. For the GitHub backup, add repository secrets `APP_URL` and `CRON_SECRET`.
6. **Email alerts (optional)**: [Resend](https://resend.com) (`RESEND_API_KEY`) or Gmail with an app password (`SMTP_URL=smtps://you%40gmail.com:APP_PASSWORD@smtp.gmail.com:465`), then Settings → Alerts → **Send test email**.
7. Open the site, enter your password, and press **↻ Refresh** on a section once. The schedule takes over from there.

### Accounts for other people (optional)

To let anyone sign in with Google and get their own interests, holdings, alerts and briefing:

1. In the [Google Cloud Console](https://console.cloud.google.com/apis/credentials): OAuth consent screen (External), then Credentials → OAuth client ID (Web application).
2. Redirect URI: `https://YOUR-APP.vercel.app/api/auth/callback/google` (and `http://localhost:3000/api/auth/callback/google` for local development).
3. In Vercel, add `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_SECRET` (`openssl rand -base64 32`), `OWNER_EMAIL` (your Google address: you keep your data and become the admin) and `CONTACT_EMAIL` (shown on the privacy page). Redeploy.
4. While the consent screen is in "Testing", only listed test users can sign in. Publish the app when you want anyone in.

Visitors then read World, US and Vietnam without signing in. My Interests, holdings, alerts, Ask AI and refresh need an account. People who follow the same interests share one briefing, so 50 people on the defaults cost the same as one.

### Adding Claude

Set `ANTHROPIC_API_KEY` and redeploy: Claude then goes first in every job (`CLAUDE_MODEL` picks the model). Count the calls first: about 20 briefings and 20 prediction runs on a weekday, plus users' sets, translations and Ask AI, against Anthropic's current pricing.

## Development

```bash
npm install
cp .env.example .env.local   # at least one AI key for real briefings
npm run dev                  # http://localhost:3000, data in .data/ as JSON
npm run refresh -- world     # run one briefing from the terminal
npm test                     # all offline test suites (no network), with a summary
npm run typecheck
npm run build                # must pass with and without the AUTH_* variables
```

Tests are plain `tsx` scripts with `node:assert`, a mocked `fetch` and a pinned clock, so they pass offline on any day. CI runs typecheck, the tests and both builds on every push.

- [`CLAUDE.md`](CLAUDE.md): the code map, the architecture, the price sources, and which test suite covers what.
- [`docs/dev-notes/`](docs/dev-notes/): the product decisions and the history of each round.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`SECURITY.md`](SECURITY.md).

**Customizing**: refresh times in `src/lib/timetable.ts` (nothing else repeats them), feeds in `SECTION_FEEDS` (`src/lib/config.ts`), models and budgets in `src/lib/llm/models.ts`, holidays in `src/lib/holidays.ts`.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `1` `2` `3` `4` | Switch section |
| `R` | Refresh this section (if you may) |
| `N` | Jump to the headlines |
| `/` | Search headlines |
| `⌘K` / `Ctrl+K` | Command palette |
| `A` | Ask AI |
| `C` | Catch-up mode |
| `L` | Listen to the day, or stop |
| `J` / `K` | Next or previous story |
| `T` | Track record |
| `D` | Light / dark |
| `[` / `]` | Wide screens: fold the sidebar / the Ask AI panel |
| `?` | All shortcuts |

To install it on a phone: open the site in Safari (iPhone) or Chrome (Android), then Share → **Add to Home Screen**.

## Known limits

- Headlines and their snippets only, no full articles: each part of a card may say "not clear from the reports".
- One event worded differently by different outlets can stay in separate stories, so outlet counts run low.
- "Live" prices are polled every 20 seconds to a minute, not streamed. Price alerts are checked every 20 minutes during US hours; by default the day's alerts arrive as one email at 22:30 UTC, after the US close (Settings → Alerts → Daily digest, off for one email per check).
- Sources are unofficial and can change or rate-limit. World closes from VNDirect arrive the next day, so some Asian levels in the early run are one session old (labeled with their date). Shanghai, KOSPI, Nifty, gold and currency pairs have no intraday source from the cloud.
- Holidays and early closes are tabled for 2026-2027 (NYSE, CME, HOSE, Tokyo, Hong Kong, London, Frankfurt, Euronext, Madrid, Seoul, Shanghai, Mumbai). Some 2027 dates are provisional until the exchange publishes them.
- Free AI tiers change their limits and models often.
- Grading checks direction only. It doesn't measure the size of a move or profit after costs.

- When the free database month is used up, nothing new is saved. World, US and Vietnam get a short-lived AI briefing about every 6 hours, without earlier steps of a story or corrections. The rest of the AI rests. The pages made by code (`/today`, `/week`, `/long`, `/stock`, `/learn`, `/start`, `/safe`) keep working, and a saved record that cannot be read says so instead of looking empty.
- The terms and what is stored about readers: [Terms](https://investhepi.vercel.app/terms), [Privacy](https://investhepi.vercel.app/privacy).

## License

[MIT](LICENSE). Headlines and links belong to their publishers. Market data comes from third-party sources and may be delayed or wrong.
