# Rounds log

One entry per improvement round, newest first. The roadmap is [`rounds-plan.md`](rounds-plan.md); details are in [`dev-notes/HANDOFF.md`](dev-notes/HANDOFF.md).

## V_31: read and remember (Dec 21 2026, PR #25)

- **Shipped:** first load 249 kB to 168 kB. New and Updated marks. A link to share one story. A 3-question quick check. A compact phone layout with nothing past the screen from 320 px. A card written again leads with what changed. Tests in about 25 s, from about 60 s.
- **Checked:** 20 suites, types, both builds, a real browser with made-up stories (8 languages, 336 phone views).
- **Production (Dec 21 22:00 UTC, read-only):** the new build is live, and four screen sizes show nothing cut off and no errors. The database is still over its free limit, so there are no story cards there. The marks, the quick check and story sharing could not be seen live.
- **Flaky test fixed:** the paced translation test failed once on GitHub's slower machine. Its fake clock could jump a minute before the second request was recorded. The app's pacing was right. The old test fails on demand with a 60 ms delay, the new one passes.
- **Not checked:** real AI text for the new prompt line, links opened from Zalo or Messenger.
- **Next:** the link stops working when the story leaves the list. V_33 fixes that.
