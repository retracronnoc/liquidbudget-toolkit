# Changelog

## 0.40.3 — 2026-12-31

### Fixed: FIRE Forecast
- **The savings-rate table showed the same FI target at every savings rate.** It passed the new spending to the projection under a name the projection doesn't read, so only the saving changed and every FI date in the table except your current one was off. Spending less now lowers the target, as the note under the table always said.

### Fixed: Monte Carlo
- **With "The rule of 55 applies" unticked, the simulation could test an earlier date than the one FIRE Forecast shows.** It took the date that relies on the rule of 55, then ran it without the rule, which made the plan look far worse than it is. It now tests the date shown under "When can you stop working?".
- **"What could you actually spend?" compared two different things.** The answer leaves out loan payments, which the simulation pays on top, but it was set against spending that includes them. Anyone with a mortgage was told to trim by about that much too much. Both sides now leave them out, and the page says so.
- **"In which case" gave 0/mo for any percentile other than 10, 25, 50, 75 or 90.** Any percentile works now.
- **"Limited by" could name the risk floor when your target balance was the real limit.** It compared dollars with a share of paths. It now checks which limit gives way first.
- **It ran without an age, and without a leaving date.** With no Current age set it now asks for one, as it was meant to. When "When can you stop working?" finds no date, it says there is no plan to test instead of testing leaving today.
- Two tests added, for the percentile and the limit.

## 0.40.2 — 2026-12-21

### Fixed
- **"How this works" at the foot of the Pacing page was showing its own bold tags as text.** The note read `...only count what's scheduled. <b>Needs attention</b> holds only facts...` on screen. Mine, from 0.39.0: when the card was split in two I added bold run-ins to the explanation, but that paragraph is built by `h()`, which appends a plain string as a text node rather than parsing it — the right default, since nothing the Toolkit renders should be able to inject markup, but it means a tag inside a string reaches the screen as a tag.
- Emphasis in that note is now written as `**this**` and turned into real elements by a small `rich()` helper, so the prose stays one readable string and markup cannot leak into it again. An unmatched `**` passes through as ordinary text.
- Checked every other string in every widget for the same mistake: this note was the only one.

## 0.40.1 — 2026-12-21

### Fixed: the Calm pill, and everything else that was painting nothing
- **0.40.0 fixed the wrong half of this.** The buttons were a contrast problem; the pills were an existence problem, and they needed different fixes.
- **Liquid Budget's theme builder has no `--success` token at all** — positive money is `--inflow` there — and its subtle surfaces are `--destructive-subtle` / `--warning-subtle`, not `*-content`. `--card-foreground` and `--popover-foreground` are gone too.
- **A `var()` that resolves to nothing makes the whole declaration invalid at computed-value time.** It does not fall back to the property's normal default, so `background: hsl(var(--success))` did not render a default background — it rendered *no* background. That is why the **Calm** verdict pill, the **Covered** pill, the on-track meter, the positive amount chips and the "fully funded" marks vanished completely instead of merely looking wrong.
- Every colour the Toolkit needs is now named once at `:root` with a chain — the old variable, then the app's current token, then a literal:
  `--lbt-good: var(--success, var(--inflow, 160 60% 36%))`, plus `--lbt-good-fg`, `--lbt-good-text`, `--lbt-card-fg` and `--lbt-popover-fg`. The literal at the end means no Toolkit declaration can resolve to nothing again, whatever the app renames next.
- 31 references rewritten across `pacing.css`, `fire.css` and `future-ui.js`. The FIRE page was less visibly broken only because its rules already carried a `var(--success, var(--primary))` fallback — ugly, but visible; those now take the same chain.
- Swept all 34 host variables the Toolkit reads: every one now either exists or ends in a literal.

## 0.40.0 — 2026-12-21

### Removed: the Toolkit's color themes
- **Beach, Sunset and Tennessee are gone**, along with the "Color theme" picker in the popup and the options page. Liquid Budget shipped a theme builder of its own, and two systems writing palettes onto the same page is one too many — the app's own builder does it properly, with every token exposed and a share link. `lib/themes.js` and `theme-ui.js` are deleted, which also removes the MutationObserver that used to reassert the Toolkit palette whenever the page rewrote its variables.
- The Toolkit now simply follows whatever palette the app has, in light and dark, as it always did under "App default". A stored `colorTheme` value is inert and harmless.

### Fixed: controls that vanished on a card
- **Buttons, chips and pills on the Pacing and FIRE pages were filling with the PAGE background while sitting on a CARD.** In most themes the card is the lighter surface, so the two land a per cent or two apart and the control disappears. On Liquid Budget's own Sunset the Pacing buttons were rgb(246,241,234) on a rgb(252,251,247) card — a contrast of **1.05**, leaving nothing but a hairline border to say a button was there.
- Buttons and segmented controls now fill with `--secondary` and take `--secondary-foreground`, which is the app's own "surface with text on it" pair, so the label is guaranteed legible and the fill is a cooler hue than the warm card. On Sunset that is 1.29 against the card with 8.21 for the label, against 1.05 and a hairline before.
- Pills, filter chips and inset panels take `--muted`; inputs take `--input-background`, which is the token meant for them, falling back to `--card`.
- This affected the FIRE Forecast page too, not just Pacing — same defect, ten rules across both stylesheets.

## 0.39.0 — 2026-12-20

### Pacing: "Running out" becomes "Spending vs usual"
- **Fixed: a one-dollar denominator projected a $134,000 December.** The month-end estimate divided what has been spent by what is usually spent by the same day. Giving Gone Wild had gone $0, $0, $1, $2 and $555 by the 20th over six months — a median of **one dollar** — against $1,089 spent this December. That reads as 1,089× the usual pace, which applied to a $181 usual month gave $134,033 and a month-end of −$137K. The 0.36.0 guard only caught a denominator of exactly zero; a dollar sailed through it. Ratio estimators are unstable wherever the bottom number is small, and that case was never defended.
- **A bucket is now only projected forward when its history can support one.** The test is the share of a month's spending that has normally landed by today, against the share an evenly spread month would show. Groceries score 1.23, work travel 0.71, and the gift bucket 0.01 — two orders of magnitude of separation, so the gate at 0.25 is nowhere near a real bucket. Anything that fails it makes no claim about the month at all.
- **No month may claim more than four times the usual**, even past the gate. A projection in a budget tool should not be able to run away.
- **Spending pace no longer produces a run-out date.** That was the card drifting from what it was for. A month that hasn't happened is a comparison, not a warning.

### The card is now two
- **Needs attention** holds only facts: a bucket already below $0, or one that transactions *already dated this month* take below $0, on the day they land. Nothing in it is a projection.
- **Spending vs usual** is the rest, and the point of the thing: spent so far, what is usual by this day, how far off that is, and a plain verdict — ahead, on pace, behind — furthest from usual first. Steady buckets are compared with the same day in past months and still get a projected month total. Bursty ones — gifts, travel, an annual fee — are compared with their whole usual month and show **the range their months actually ran** ("$1,089 spent; the last 6 months ran $1 to $555") instead of a fabricated projection.
- A bucket with nothing spent yet only appears when it is one you spend from steadily, where the silence means something.

## 0.38.0 — 2026-12-05

### New: a Monte Carlo page
- **Your plan, run down thousands of real market histories** instead of one steady average return. New page in the left menu, with its own on/off switch in the popup.
- **Failures are told apart.** A standard retirement Monte Carlo asks whether one pot outlives you, which is the wrong question before 59½: these plans break on liquidity, not arithmetic. Every path runs the same three-pot drawdown as "When can you stop working?", and a failure is labelled **ran out of money** or **ran out of reach** — money that existed but was locked away. Only the second is fixed by changing which account you save into, and the page says so when that is what is happening.
- **Odds for every leaving date**, all run down the same set of histories (common random numbers), so the gap between two dates is a real difference rather than sampling noise. The first date past 75%, 90% and 95% is called out.
- **A fan chart** of the 10th to 90th percentile of net worth over the next 20 years, in today's dollars, with failed paths drawn at zero from the month they fail.
- **A spending solver**, two ways: the most you can spend and still survive a given share of histories, or the most you can spend and still leave a given balance at the end — set that to zero for "die with zero". Read at the 10th percentile, those two questions turn out to have the same answer, which is the strongest check there is that the simulation and the solver agree.
- **Two return models.** Sampled blocks of history (five real consecutive years at a time, so bad decades survive the sampling) and FIRECalc-style runs through every actual start year. Returns and inflation come from the same year together, so the 1970s cannot be sampled apart.

### Market data
- **Bundled, not fetched**: annual stock, 10-year Treasury, T-bill and CPI returns for 1928–2025, from Damodaran (NYU Stern) and the Minneapolis Fed. The extension still makes no network calls, and a seeded generator means the same settings give the same answer every time.
- `tests/market-history.test.js` checks the table against the published geometric means, the real returns, the volatility and the worst and best years on record, so a future edit that corrupts it fails the suite instead of quietly skewing every simulation.

### Under the hood
- The tier drawdown inside `stopWorkingScan` is now a module-level `runPlan(o, q, useR55)` that takes an optional `o.rmAt(t)` for the real return in month t, and an optional `o.track` for the month-by-month balance. The deterministic scan passes neither and behaves exactly as before — the Monte Carlo page reuses the engine rather than forking it, so the two can never drift apart.

## 0.37.0 — 2026-12-03

### When can you stop working?
- **New saving now lands where it actually goes.** The scan used to spread each month's saving across the three access tiers in the same proportions as today's balances. That's a poor guess: it quietly assumed thousands a month into IRAs you can only put $7,000 a year into, and locked that money away until 59½. Liquid Budget already records a monthly contribution per account, and every account already carries a tier and a pre-tax flag, so the destination is a fact rather than a guess — a deferral into an ORP waits for 55, money into a brokerage doesn't.
- **New setting: "Extra saving goes to"** (Assumptions → Saving and spending). Anything saved above Liquid Budget's own per-account contributions — a higher "saved outside the budget", the budget surplus, loan payments redirected once a loan clears — has to be placed somewhere. Choose a taxable brokerage, a 457(b), a Roth IRA, a 401(k)/403(b)/ORP, a traditional IRA or an HSA; leave it on "the same mix as above" for the old behaviour.
- **The hint under it shows the split** — how much of each month's saving is reachable at any age, at 55 and at 59½ — so the effect of the choice is visible without reading the tiles.
- Where no contributions are recorded in Liquid Budget and no destination is chosen, the old proportional spread still applies, so nothing changes for anyone who doesn't set it.
- None of this moves the FI date, by design: that calculation counts every dollar the same whatever account it sits in. It only moves the stop-working date and the reachable-money tiles.

## 0.36.0 — 2026-12-02

### Pacing
- **"Running out" no longer panics on the 2nd of the month.** The projection for a bucket you spend from often was `spent ÷ days elapsed × days left` — a rate fitted to two days of data and multiplied by twenty-nine. One grocery run and a dinner out read as a $2,424 grocery month and a $2,094 dining month, and the card filled up with buckets that were perfectly fine.
- **The projection now leans on the bucket's own history early in the month.** Each bucket is measured against the same point in its last 6 months (spent so far ÷ usually spent by this day), and that ratio is shrunk back toward a normal month by how little of the month has happened: `w = day ÷ (day + 7)`. A week of the current month carries the same weight as the history, so the 2nd is mostly history, the 25th is mostly now, and by month end it has converged on what actually happened. On the numbers above: $748 and $424 instead of $2,424 and $2,094.
- **A run-out date now has to be earned.** Already overspent, and sunk by a scheduled transaction, are facts and still show from day one. A run-out predicted from pace alone is an inference, and it's held back until a week of the month has gone by.
- **New "Running hot" line at the foot of the card** for buckets above their usual pace that it's still too early to call, with how far above they are. The signal without the alarm.
- The "Why" column says what the month is heading for (`Heading for $612 this month`) rather than a daily rate fitted to a few days.

## 0.35.2 — 2026-11-30

### Tennessee
- **The bucket bars and the Available pills are Lady Vol Blue again.** Turning `--success` orange in 0.35.1 took the color much too far, and it put near-black text on a bright orange fill in every pill in the Available column, which is the harshest pairing in the palette. Blue fill with white on it reads far more easily, and orange was never going to carry text well.
- The warm tints under category rows, summary rows, hover and selection were eased back a step.
- The division is now plain: orange for identity — selection, primary actions, the active tab, the warm paper — and Lady Vol Blue for status.

## 0.35.1 — 2026-11-30

### Tennessee
- **The light sidebar is readable.** It was Smokey at full strength, on the theory that the sidebar paints its text from `--sidebar-foreground`. It doesn't — Liquid Budget's nav labels come from plain `--foreground`, so dark Smokey type was landing on a dark Smokey panel. The sidebar is now a light Smokey tint with the orange selection pill on top.
- **More orange through the budget.** The bucket progress bars and the pills that follow them read from `--success`, which was Lady Vol Blue; it's Tennessee Orange now, so the whole table carries the color instead of just the sidebar and the tabs. The warm tints behind category and summary rows, hover, selection and the page ground were all pushed further toward orange too.
- Lady Vol Blue stays on the headline figures — Days of Buffer, age of money, % to financial independence — which keeps orange meaning identity rather than status.
- "Fully funded" and the age-of-money arrow now take the readable success tone rather than the fill color, so they stay legible whatever a theme sets `--success` to.

## 0.35.0 — 2026-11-30

- **A Tennessee color theme**, from the university's published brand values: Tennessee Orange `#FF8200`, Smokey Gray `#4B4B4B`, Anthracite (PANTONE 447 C) and Lady Vol Blue (PANTONE Process Blue C, which has no published hex — the sRGB rendering of that ink is used).
  - Light: white cards on warm paper, the sidebar in Smokey at full strength, orange for selection and primary actions.
  - Dark: Anthracite as the ground with orange at full strength on top of it.
  - Orange never carries text. UTK states that it "does not meet accessibility standards for typography on the web", so it fills, selects and underlines, and whatever sits on it is dark. The brand also says black isn't in the palette, so the darkest ink here is Smokey.
  - Lady Vol Blue does the money-in and on-track work, which keeps orange free to mean identity rather than status.
  - Colors only: no marks, wordmarks or endorsement.

## 0.34.1 — 2026-11-30

- The three headline figures in the right-hand panel now share one colour. Days of Buffer was already the app's inflow blue; age of money was black, and % to financial independence only turned blue once you'd reached it.

## 0.34.0 — 2026-11-30

### Days of Buffer
- **Age of money**, below the buffer on the same card: how long the money in the group has been sitting there, the change against last month, and six months of bars. The cog can turn it off.
  - It's the *average age of every dollar you hold*, not YNAB's average of the last ten outflow transactions. YNAB's window is a count of events rather than a stretch of time, so one large purchase is both a tenth of the average and the thing that burns through months of old income at once — it drags the readings after it as well. Here a large purchase moves the figure only by the income it genuinely used up, and splitting it into thirty payments changes nothing.
  - It isn't the age of your oldest dollar either. That climbs a day per day and drops a whole pay period the moment your spending reaches past another paycheck, which over a year of real data reads 63, 94, 91, 94, 63, 63, 62 — a sawtooth about when you looked, not what you spent.
  - The bars start a little under the lowest month rather than at zero, so six readings between 25 and 40 days show their shape. Hover for the month-by-month numbers.

## 0.33.0 — 2026-11-30

### All Money Assigned
- **Being more than a month ahead now rolls over.** With a "Next Month" holding bucket, the bucket used to show one line that ran past 100% when it held more than next month asked for. It now fills next month first, stops that month at 100%, and moves what's left on to the month after — which gets a line, a bar and a percentage of its own, drawn exactly like next month's. Anything still over rolls on again, up to three months out.
  - A month is only listed once the one before it is covered, so a second month appearing means you really are two months ahead.
  - The amount on each line is that month's share of the bucket, so the lines add up to what it holds.
  - A covered month's footer is just "Fully funded" now; the figure was already on the line above it.
- **The Assignments list opens on load.** These lines sit under Assignments, and the widget used to start with neither list open. It's opened once a page — after that it's yours to close.

## 0.32.1 — 2026-11-29

- The stop-working headline is the same size as the % to FI above it, instead of shouting over it.
- **The rule of 55 applies**, a new tick under Stopping work. Ticked, the headline uses the earlier date; unticked, it falls back to 59½ and says what confirming it with your plan would be worth. Either way the other date sits in the list beside it.
- **Assumptions is laid out in two tidy rows** instead of seven ragged sections: withdrawal and growth, saving and spending, and you; then stopping work, the mortgage and the windfall, and selling and moving. The windfall now sits with the mortgage, since clearing it is what it's for.
- The invested-account rows line up again, with "reach" as a column of its own rather than a dropdown squeezed onto the end.

## 0.32.0 — 2026-11-29

### FIRE Forecast
- **"When can you stop working?"** — a new card under the headline, answering the question the FI date doesn't: the earliest month you could stop earning and still cover every month to 100. Being able to afford it and being able to *reach* it are different things before 59½, so the card sorts your invested accounts into three tiers — reachable at any age (taxable, cash and a governmental 457), waiting for the rule of 55 (an employer 401(k)/403(b)/ORP, and only if you leave in or after the calendar year you turn 55), and waiting for 59½ (IRAs, Roth, HSA) — then walks the months forward and finds the first one that holds.
  - Each account is sorted by name, with a dropdown on every invested account in Assumptions to correct it.
  - Pre-tax withdrawals are grossed up at a tax rate you set, so the spending figure is what you actually keep.
  - Retiree health, vision and dental premiums are added from the month you stop until Medicare.
  - The windfall, mortgage payoff and house sale land on the dates already set under Your home.
  - Both readings of the rule of 55 are shown, since your plan may not offer withdrawals after you separate — the headline, and what it becomes without it.
- **Birth month**, new and optional under You. Without it every age-based date (55, 59½, Medicare, Social Security) lands in whichever month you filled the form in, which can be out by nearly a year. With it they land on the month you actually get there. Setting it also sharpens the Social Security bridge in the FI target.
- New Assumptions: health cover until Medicare, the Medicare age, and the tax on pre-tax withdrawals.

## 0.31.1 — 2026-11-29

- **Savings targets now ask for what Liquid Budget asks for.** A target was spread over one month too many, so every month's quick assign goals came out low (a $1,000 target dated 30 April asked for $200 a month in December instead of $250). Targets are now spread over the months between the end of the current one and the target date, rounded down to the cent, the way the app itself works it out — next month's "of …" in All Money Assigned now matches the app's Quick Assign total for that month.
- **Money to spare shows as a percentage over 100%** on next month's line (103%), instead of a separate "… to spare" note in the footer. The exact amount is still in the line's tooltip.
- The "set aside in …" line under next month is gone — the holding bucket is named in the tooltip.
- The footer under the bar no longer wraps mid-phrase in a narrow sidebar.

## 0.31.0 — 2026-11-29

- **Next month funded by a "Next Month" bucket.** A new option for Future assigned months, in the toolbar popup and in Settings. Next month's line in All Money Assigned can compare what a holding bucket holds with next month's quick assign goals, instead of counting what's already assigned to next month bucket by bucket. The bar, percentage and "still needed" follow from that, with what's left over shown once the month is covered.
  - The bucket is matched by name ("Next Month" by default, changeable in Settings), ignoring case and emoji. Archived buckets are skipped, and the bucket's own quick assign isn't counted as a goal.
  - If no bucket matches, the line says so and goes back to counting money assigned to next month.
  - Later months are unchanged.

## 0.30.0 — 2026-11-29

### Goals
- **Reorder goals** with the ▲ ▼ buttons on each card. The order is saved and synced with the rest of your settings.
- **Archived buckets** no longer count toward a goal's balance or plan, and they're hidden from the card. Their past balances stay in the 12-month history, so money you moved out of them into the goal's other buckets doesn't look like a drop. A note on the card has a **Remove from goal** link, and the editor lists archived buckets so you can untick them.
- **Choose how each goal is projected:**
  - **Your plan**: quick assigns, money already assigned to coming months, and scheduled transactions in the goal's buckets.
  - **Last 12 months**: the earlier average-change pace.
  - **Custom amount**: a monthly amount you pick.
- **What to put in:** with a target date, a goal shows the monthly amount needed and whether your plan covers it (or how much it's short). Without a date, it shows what it takes to finish in one or two years. The top of the page shows what your plans put in and what goals with target dates need.
- The bucket table shows each quick assign and what the plan puts in per month, and the goal editor shows quick assigns next to bucket names.

### Everywhere else
- The FIRE Forecast and Goals pages keep your scroll position when you change a setting.
- FIRE Forecast: "How much the assumptions matter" gives your own withdrawal rate and real return a column and a row of their own, so the highlighted cell is exactly your plan (it used to pick the nearest standard cell).
- FIRE Forecast: a tidier growth-chart legend, and the page footer now uses the Toolkit's name.
- Pacing: quick assign suggestions say "Ran out in 3 of 12 months" instead of "Ran out in 3 months".

### Repository
- New README with screenshots from a demo budget (including each Pacing and FIRE Forecast card), this changelog, tests for the Goals math (`tests/goals.test.js`), and a `.gitignore` that keeps `settings.json` out of git.

## 0.29.0
- The FIRE target counts loans as what it takes to clear them (the cheaper of the balance and the remaining fixed-dollar payments at your return), not 25× their payments.
- Home plan on FIRE Forecast: use a windfall to clear the mortgage, and/or sell and move (rent or buy smaller) in a chosen year.

## 0.19 – 0.28 (highlights since 0.18.2)
- **FIRE Forecast** and **Goals** pages, merged in from the standalone Retirement Horizon extension, each with its own switch.
- The **Retirement Horizon** widget uses the FIRE Forecast model, so its numbers match the page.
- FIRE Forecast:
  - 6/12/24-month windows for spending and savings rate.
  - Savings buckets and loan principal can count as saving.
  - "Money lasts" with and without growth replaces Days of Buffer on the page.
  - A clearer sensitivity grid.
- **Color themes:** Beach and Sunset, each in light and dark.
- **Settings across computers:** `settings.json` in the extension folder (for Brave and synced-drive setups), plus downloading and loading a settings file. The manifest `key` keeps the extension ID the same everywhere.
- **Pacing:** "Spent so far" is net of refunds and reimbursements, matching Reports.
- **All Money Assigned:** next month shows the amount still needed, with a divider below.
- **Reports:** a roomier header row.
