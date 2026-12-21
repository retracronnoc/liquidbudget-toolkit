# Toolkit for Liquid Budget (Unofficial)

A browser extension that adds pages, widgets and small tweaks to the [Liquid Budget](https://www.liquidbudget.com) web app: a **Pacing** page for the current month, a **FIRE Forecast** page that works out both when you can afford to stop working and when you can actually reach the money, a **Monte Carlo** page that runs the same plan through real market history, a **Goals** page, **Days of Buffer** and **Retirement Horizon** widgets, a **Cash Flow** chart in Reports and more. Every feature has its own on/off switch in the toolbar popup.

> [!NOTE]
> **Unofficial.** This project is not made, endorsed or supported by Liquid Budget. It only reads your data. It never changes your budget, and it only talks to liquidbudget.com.

<table>
<tr>
<td width="50%"><a href="#fire-forecast"><img src="docs/screenshots/fire-forecast.png" alt="FIRE Forecast page"></a></td>
<td width="50%"><a href="#pacing"><img src="docs/screenshots/pacing.png" alt="Pacing page"></a></td>
</tr>
<tr>
<td align="center"><sub><a href="#fire-forecast">FIRE Forecast</a></sub></td>
<td align="center"><sub><a href="#pacing">Pacing</a></sub></td>
</tr>
<tr>
<td width="50%"><a href="#goals"><img src="docs/screenshots/goals.png" alt="Goals page"></a></td>
<td width="50%"><a href="#reports"><img src="docs/screenshots/cash-flow.png" alt="Cash Flow tab in Reports"></a></td>
</tr>
<tr>
<td align="center"><sub><a href="#goals">Goals</a></sub></td>
<td align="center"><sub><a href="#reports">Cash Flow in Reports</a></sub></td>
</tr>
</table>

<sub>All screenshots use a made-up demo budget (mid-November).</sub>

**Contents:** [Pacing](#pacing) · [FIRE Forecast](#fire-forecast) · [When can you stop working?](#when-can-you-stop-working) · [Monte Carlo](#monte-carlo) · [Goals](#goals) · [Right-panel widgets](#right-panel-widgets) · [Reports](#reports) · [Display](#display) · [Install](#install) · [API token](#setup-developer-api-token) · [Settings across computers](#settings-across-computers) · [Privacy](#privacy) · [How the numbers work](#how-the-numbers-work) · [Development](#development) · [Changelog](CHANGELOG.md)

## Pacing

A left-menu page (after Projections) about the current month: how your spending compares with your usual pace by the same day, what's still scheduled, which buckets will run out, how far your checking balance stretches until payday, and which quick assigns no longer match your spending. It counts every transaction dated this month, including pending and scheduled ones. Pacing reads your budget through the Developer API, so it needs a [read-only token](#setup-developer-api-token).

### The month at a glance

![Pacing: verdict, month and spending bars, spent so far, still scheduled, projected month-end](docs/screenshots/pacing.png)

- **The verdict** (Calm, On track, Watch or Faster than usual) compares what you've spent so far with your **usual** range: the middle half of what you'd spent by the same day of the month over the last 6 months. It says it in plain words, for example "Spending is a little ahead of where it usually is by now. $4,442 spent by Nov 17 · 6% above your usual."
- **Two bars** show how much of the month is gone next to how much of your money is: spent, still scheduled, and what the current pace adds, out of what you had this month.
- **Spent so far** is net of refunds and reimbursements, so it matches Reports. Below it is your daily rate on everyday spending, and the all-categories figure when some categories are left out. **Still scheduled** lists transactions dated after today. **Projected month-end** shows where the month lands and how that compares with what you had.
- **Categories** lets you leave out the ones that aren't day-to-day spending, such as savings and sinking funds, so the pace isn't skewed by a one-off transfer.

### Spending through the month

![Spending through the month: actual, projected, usual range and last month](docs/screenshots/pacing-spending-chart.png)

The running total of bucket spending for each day of the month. The shaded band is your usual range from the last 6 months, the grey line is last month, and the dashed line is the projection to month end. Scheduled transactions appear as circles on the day they're dated. In the projection, buckets you spend from often (groceries, dining) are carried forward from how this month is running against the same point in the last 6 months, while bills and one-offs only count what's scheduled.

### Needs attention, and Spending vs usual

![Spending vs usual: how this month compares with the same point in past months](docs/screenshots/pacing-vs-usual.png)

Two cards, split by how much is actually known.

**Needs attention** holds only facts — no projections at all:

- a bucket already below $0
- a bucket that transactions *already dated this month* take below $0, with the payee, the amount and the day it lands

**Spending vs usual** is the main event: how this month is running against the bucket's own past, furthest from usual first.

- spent so far, and what is usually gone by this day
- how far off that is, and a plain verdict — **ahead**, **on pace** or **behind**
- a projected month total, for buckets whose spending is spread out enough to support one
- how many of the last 3 months the bucket ended at or below $0

**Spending pace never produces a run-out date.** A month that hasn't happened is a comparison, not a warning, and treating it as one is what made this card cry wolf.

**A bucket is only projected forward when its history can carry a projection.** The test is the share of a month's spending that has normally landed by today, measured against the share an evenly spread month would show. Groceries score around 1.2 and work travel 0.7; a gift bucket that sits untouched until the last week scores 0.01. Anything under a quarter of the expected share makes no claim about the month at all — it's compared with its whole usual month instead, and shows **the range its months actually ran**: *"$1,089 spent; the last 6 months ran $1 to $555."*

> [!NOTE]
> This gate exists because of a real failure. A gift bucket had gone $0, $0, $1, $2 and $555 by the 20th over six months — a median of one dollar — against $1,089 spent in December. Dividing by that median read as 1,089× the usual pace and projected a $134,000 month. Ratio estimators blow up wherever the denominator is small, and guarding only against a denominator of zero isn't enough. A cap of four times the usual now backs the gate up.

### Cash until next payday

![Cash until the next paycheck: balance, bills and card payments day by day](docs/screenshots/pacing-cash.png)

Follows the balance of the accounts you pay from (checking by default) day by day, from today up to the day before next month's first paycheck. That keeps first-of-the-month mortgage and loan payments in view without counting the paycheck. It includes bills, card payments, transfers to savings, loan payments and income. The verdict tells you how much you can spend from checking now without going below $0 before payday, and the lowest point and every transaction still to come are listed below it.

### Suggested quick assign changes

![Suggested quick assign changes with the reason for each](docs/screenshots/pacing-quick-assign.png)

Compares each bucket's quick assign with what you actually spent from it over the last 6 or 12 full months, and suggests a change where the two have drifted apart. Each suggestion shows the average spend, a small bar chart of monthly spending against the quick assign (the dashed line, with months that ran out highlighted), the suggested amount and the reason. There are three kinds:

| Kind | When | The reason reads like |
|---|---|---|
| **↑ Raise** | Average spending runs above the quick assign. | "Spent about $1,091/mo (in 12 of 12 months), more than the $900 quick assign. Ran out in 12 of 12 months." It also mentions when you've been topping it up by hand to keep up, or when the balance has been falling. |
| **↓ Lower** | A fixed quick assign is well above what you spend, in a bucket you spend from at least half the months. | "Spent about $117/mo, less than the $180 quick assign. Balance grew from $1,135 to $1,894." Or, if you've been assigning less by hand, what you actually assign. |
| **+ Set** | No quick assign, but you spend from the bucket almost every month. | "Spent from it in 10 of 12 months, about $73/mo, but it has no quick assign." |

- Suggestions are rounded up to a tidy amount: to $5 under $100, $10 under $500, $25 under $2,000, then $50.
- A change only shows if it's at least $20 or 15% of the quick assign.
- Savings buckets, which rarely spend, are never told to lower. Top-off and minimum quick assigns only ever get a raise, since they just refill what was spent.
- Recurring targets ($X every 12 months) are compared per month. One-off targets are skipped, because Liquid Budget works those out itself.
- The header compares your quick assigns now with the total after these changes, next to your average income.
- You can hide any suggestion. Nothing changes in your budget unless you update the quick assign in Liquid Budget yourself.

## FIRE Forecast

A long-term forecast to financial independence, built from your own budget data and shown in today's dollars by default (switch to **Nominal $** to see future dollars). Every assumption is on the page and saved per budget.

### The headline and the growth chart

![FIRE Forecast: progress to FI, FI date, tiles and the growth-vs-target chart](docs/screenshots/fire-forecast.png)

- **Progress to FI**, with Lean FI (essentials only) and Fat FI (× 1.25) marked on the bar.
- **The headline numbers:** what a safe withdrawal pays today, your spending and saving, your FI date (and age), coast FI (when growth alone would get you there if you stopped saving today), and the Lean and Fat FI dates.
- **An on-track verdict** in plain words: "Saving 5,196/mo, with loan payments redirected to savings as each is paid off, reaches 872K around Jul 2031 (age 46). If you stopped saving today, growth alone would get you there by Jul 2037."
- **Tiles:** invested, the FI target (for example "26.7× spending + 236K to clear loans"), how long the money would last if the income stopped, and the same with no growth.
- **Growth vs. your FI target:** invested (keep saving) and coasting (stop saving today) against a target line that steps down when Social Security starts and as loans are paid off, plus the Lean FI target and any what-if scenario.

### When can you stop working?

![When can you stop working: the date, what unlocks when, and the money reachable in each tier](docs/screenshots/fire-stop-working.png)

Under the headline, the one number the rest of the page doesn't answer: **the earliest month you could stop earning and still cover every month to 100.**

Hitting your FI number and being able to walk away are not the same thing. The FI target asks whether the pile is big enough. This asks whether you can *reach* it, which before 59½ is a different question with a different answer — in the demo budget above, FI arrives at 46 and stopping work doesn't become possible until 55.

| Tier | What's in it | When it opens |
| --- | --- | --- |
| **Any age** | Taxable, cash, and a governmental 457 | The month you separate from the employer sponsoring it |
| **55** | An employer 401(k), 403(b) or ORP | Only if you leave in or after the calendar year you turn 55 — and only that employer's plan. Never an IRA, and rolling the money to an IRA gives it up |
| **59½** | IRAs, Roth, HSA | Age 59½ |

The page sorts each invested account into a tier, then walks the months forward from every candidate quit date — spending, loan payments while they last, retiree health premiums until Medicare, Social Security when it starts, and whatever your home plan does — drawing only from what has opened by that month, and takes the first date that survives to the horizon.

- **Pre-tax withdrawals are grossed up** at the rate you set, so the spending figure is what you actually keep rather than what leaves the account.
- **Health cover** is added from the month you stop until Medicare, which is usually the largest cost a budget doesn't already carry.
- **The windfall, mortgage payoff and house sale** land on the dates already set under Selling and moving.
- **"If you stopped today"** says what breaks, and whether it breaks because the money ran out or because it was locked up.
- **Tiles** show what's reachable at any age, what waits for 55 and for 59½, the tightest point the reachable money gets to, and what's left at 100.
- **Where new saving lands** follows Liquid Budget's own per-account monthly contributions, so a payroll deferral into an ORP is locked until 55 and money going to a brokerage isn't. **Extra saving goes to**, under Saving and spending, decides where anything above those contributions lands — a taxable account, a 457(b), a Roth, an employer plan, a traditional IRA or an HSA. The hint under it shows the resulting split across the three tiers.

> [!TIP]
> If you're short on the bridge between leaving and 59½, the lever is *which* account the money goes into, not how much you save. A governmental 457(b) is reachable at any age once you separate — no 55, no 59½ — which often makes redirecting payroll into it worth more than saving more in total. Set **Extra saving goes to** and watch the tiles, not the FI date: the FI date counts every dollar the same whatever account it sits in.

Because the rule of 55 depends on your plan actually offering withdrawals after you separate, **The rule of 55 applies** under Stopping work decides which date leads. Tick it once your plan has confirmed and the headline uses it; untick it and the headline falls back to 59½ and says what confirming would be worth. The other date is listed beside it either way.

> [!TIP]
> Set **Birth month** under You. Without it every age-based date — 55, 59½, Medicare, Social Security — lands in whichever month you filled the form in, which can be out by almost a year.

### What if… and the spending retirement must cover

![What-if sliders and spending by category](docs/screenshots/fire-forecast-details.png)

- **What if…:** sliders to cut spending, save extra each month, or earn part-time income after FI. They show the scenario's FI date, target, monthly saving and coast date next to your base plan, and draw the scenario on the growth chart.
- **Spending that retirement must cover:** spending stacked by category over the last 6, 12 or 24 months. The window you pick sets the FI target here and in the Retirement Horizon widget. The essentials average sets Lean FI, and a year-over-year figure shows the trend.

### Savings rate

![Savings rate history and the if-your-savings-rate-were table](docs/screenshots/fire-savings-rate.png)

- **Monthly bars:** spent, loan principal, budget surplus saved and money saved outside the budget (payroll and employer contributions), with the savings rate on the right axis and its average for the window (6, 12 or 24 months).
- **Count loan principal** treats the part of each loan payment that pays down principal as saving.
- **If your savings rate were…** re-runs the plan 5 and 10 points either side of your rate, showing spending, saving, FI target, FI date and the difference. Each point moved from spending to saving counts twice: it lowers the target and raises what goes in every month.
- **Stats:** savings rate, budget inflow, budget surplus and money saved outside the budget, all over the chosen window.

### If the income stops

![Runway: how long everything lasts with and without growth](docs/screenshots/fire-runway.png)

How long everything you have (invested + cash − cards) would last at your retirement spending if the income stopped today, with real growth on what's left and with none.

### Debt payoff timeline

![Debt payoff timeline: balance, rate, scheduled payments and payoff date](docs/screenshots/fire-debt.png)

- **Per loan:** balance, rate, the payments you've already scheduled, the monthly payment after that, the payoff date, and whether the payment is part of your spending.
- **Scheduled transfers come first**, in the months they're dated. After that the payment is Liquid Budget's liability-projection payment (base + extra), or your average actual payment when none is set.
- **In the FI target**, loans count as what it takes to clear them: the cheaper of the balance and the remaining payments at your return. They don't count as 25× their payments, since loan payments are fixed in dollars and they end.
- **Once a loan is paid off**, its payment goes to saving in the projection.
- **A home plan** in Assumptions can clear the mortgage with a windfall, or sell and move (rent or buy smaller) in a chosen year.

### How much the assumptions matter

![Sensitivity grid: FI date by withdrawal rate and real return](docs/screenshots/fire-sensitivity.png)

Your FI date rests on two numbers nobody can know in advance: the withdrawal rate and the real return (after inflation). This grid re-runs the same plan across a range of each. Your own rate and return get a column and a row of their own, so the highlighted cell is exactly your plan.

- **Reading across:** a higher withdrawal rate reaches FI sooner only because it lowers the bar. That's a choice about risk, not a faster route; 4% is the usual benchmark, and 3–3.5% is the safer end for an early or long retirement.
- **Reading down:** what markets give you, which you can't control.

The note under the grid gives the full range of dates. Treat your FI date as a range, and let the levers you control (spending and saving) do the work.

### Assumptions

Two rows of three, then what counts as what:

- Withdrawal and growth · Saving and spending · You
- Stopping work · The mortgage and the windfall · Selling and moving

<details>
<summary>Show the Assumptions panel</summary>

![Assumptions: withdrawal and growth, saving and spending, you, stopping work, the mortgage and the windfall, selling and moving, then the accounts and categories that count](docs/screenshots/fire-assumptions.png)

</details>

- **Withdrawal and growth:** withdrawal rate, an optional FI multiple instead of the rate, the Fat FI multiplier, expected return and inflation. The real return they give drives everything.
- **Saving and spending:**
  - money saved outside the budget, filled in from Liquid Budget's asset-projection contributions
  - whether the budget surplus counts as invested
  - whether loan payments go to saving once each loan is paid off
  - how many months of history to average (6, 12 or 24), and what that makes your spending
- **You:** age, birth month, target retirement age, and the Social Security or pension amount with its starting age.
- **Stopping work:** whether the rule of 55 applies to your employer plans, what you'd pay for health cover until Medicare, the age that stops, and the effective tax on pre-tax withdrawals.
- **The mortgage and the windfall:** what the mortgage costs and when it ends, whether the windfall clears it, and the windfall's amount and year.
- **Selling and moving:** the year you sell, the sale price and selling costs, the home costs that stop, the new housing cost and any cash into the next place.
- **What counts:**
  - which accounts are invested (others count as cash buffer), and when you can reach each one
  - which categories count as retirement spending, and which are essential (for Lean FI)
  - which buckets are really savings

![Accounts counted as invested, each with when you can reach it](docs/screenshots/fire-reach.png)

**Reach** is guessed from the account's name — a governmental 457 at any age, an employer 401(k), 403(b) or ORP at 55, IRAs and the rest at 59½ — and the dropdown corrects it. It's the one thing "When can you stop working?" can't work out for itself, and it's worth a minute: a 457 sitting in the wrong tier moves the answer by years. Nothing else on the page uses it.

## Monte Carlo

The stop-working date assumes the market hands you the same real return every year. It never has. This page runs the **same three-pot plan** down thousands of paths drawn from real market history and reports how often it actually works.

Most retirement Monte Carlos ask whether one pot of money outlives you. That is the wrong question before 59.5, because these plans break on **liquidity**, not arithmetic: the money you can reach runs dry while a fortune sits in accounts you are too young to touch. So every failure here is labelled by which of the two things went wrong — **ran out of money**, or **ran out of reach**. Only the second is fixable by changing which account you save into, and the page says plainly when that is what is happening.

- **The odds for the date you'd leave** — the share of histories that get you to the end, with the two kinds of failure counted separately.
- **How the odds change with when you leave** — every candidate date run down the *same* set of histories, so a gap between two dates is real and not sampling noise. The first date above 75%, 90% and 95% is called out.
- **Where you could be, year by year** — a fan of the 10th to 90th percentile of net worth over the next 20 years, in today's dollars. A path that runs dry is drawn at zero from the month it fails, so the lower band reaching the floor is failure, not a dip.
- **What you could actually spend** — solved two ways. Either *the most I can spend and still survive X% of histories*, or *the most I can spend and still leave $N at the end*. Set that second one to zero and it is "die with zero".

> [!TIP]
> Read "die with zero" at the **10th percentile**, not the median. Landing on zero in the middle path means half of all histories get there while you are still alive. At the 10th percentile it means even an unlucky run ends at zero — and that number turns out to be the same one you get by asking to survive 90% of histories, approached from the other direction.

**Two ways to draw the market**, both from the same bundled table of annual returns, 1928 onwards:

- **Sampled blocks of history** stitches random multi-year runs together. Blocks rather than single years, because what kills an early retirement is a bad *decade* at the start, and independent draws can never produce one.
- **Every real start year** is FIRECalc's method: run the plan from 1928, then 1929, and so on. Far fewer samples, but every path really happened. Worth running as a check on whatever the random version claims.

Returns and inflation are drawn from the **same year together**, so an inflationary decade arrives with the returns that came with it — the 1970s, where stocks, bonds and prices all went wrong at once, cannot be sampled away.

Everything else — spending, saving, where it lands, the mortgage, the windfall, Social Security, health cover, withdrawal tax and the three access tiers — comes from **Assumptions** on the FIRE Forecast page. This page changes only what the market does.

**The data is bundled, not fetched.** The extension makes no network calls, and a simulation you can't reproduce tomorrow is worth little. Sources: [Damodaran (NYU Stern)](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html) for stocks, 10-year Treasuries and T-bills, and the [Minneapolis Fed](https://www.minneapolisfed.org/about-us/monetary-policy/inflation-calculator/consumer-price-index-1913-) for CPI. `tests/market-history.test.js` checks the table still reproduces the published geometric means, the real returns, the volatility and the worst and best years on record, so a bad edit fails the suite rather than quietly skewing every simulation.

## Goals

Goals made of any buckets, such as an Emergency Fund built from two reserve buckets, in the order you set with the ▲ ▼ buttons.

![Goals page](docs/screenshots/goals.png)

- **Progress and timing:** each goal shows a progress bar, the amount to go and when you'll get there.
- **Project with** picks how that's worked out:
  - **Your plan:** each bucket's quick assign, or what's already assigned to a coming month if that's more, plus scheduled transactions in those buckets.
  - **Last 12 months:** the average monthly change.
  - **Custom amount:** a monthly amount you pick.
- **What to put in:** with a target date, the goal shows the monthly amount needed and whether your plan covers it, or how much it's short. Without one, it shows what it takes to finish in one or two years. The top of the page adds up what your plans put in and what goals with target dates need.
- **Archived buckets** aren't counted. Their past balances stay in the 12-month history, and you can remove them from the card or the editor.
- **Details:** each goal also has a 13-month history and projection chart and a per-bucket table with each quick assign.

## Right-panel widgets

<table>
<tr>
<td width="300" valign="top"><img src="docs/screenshots/budget-sidebar.png" width="290" alt="All Money Assigned with future months, Days of Buffer and Retirement Horizon in the right panel"></td>
<td valign="top">

**Future assigned months.** All Money Assigned gets a line for each coming month with money in it, with the share of that month's quick assigns already funded. Next month shows a bar and the amount still needed, even when nothing has been assigned to it yet. If you set money aside in a "Next Month" bucket instead, next month can be measured against that bucket ([see below](#getting-a-month-ahead)). The widget's **Assignments** list is opened for you the first time a page loads, since that's where these lines sit.

**Days of Buffer.** How many days an account group (Liquid by default) would last at your average daily spending over the last 90, 180 or 360 days. It can subtract card balances first. Needs the API token.

**Age of money**, under the rule on the same card: how long the money in that group has been sitting there, with six months of history and the change against last month. Turn it off from the card's cog. See [How the numbers work](#how-the-numbers-work) for why it isn't YNAB's version.

**Retirement Horizon.** The FIRE Forecast headline: % to FI, invested vs. target, the safe withdrawal per month and per year, spending, saving rate, FI in, coasting, Lean FI, and how long your money would last if you stopped working. It uses the same model and settings as the page, so the two always agree. The cog opens the page's Assumptions.

**Rearrange right panel.** Drag a card by the grip on its header, or focus the grip and use the arrow keys. The order is saved separately for the budget view and for a selected bucket. Budget Errors and Bucket Warning can stay pinned at the top.

</td>
</tr>
</table>

### Getting a month ahead

<table>
<tr>
<td width="300" valign="top"><img src="docs/screenshots/ama-next-month.png" width="290" alt="Next month measured against a Next Month bucket in All Money Assigned"></td>
<td valign="top">

If you get a month ahead by parking money in a bucket rather than assigning next month bucket by bucket, set **Next month funded by** to **Next Month**. You'll find it in the toolbar popup, or in Settings under the Future months option.

Next month's line then compares what that bucket holds with everything next month's quick assigns ask for. The bar, the percentage and "still needed" all follow from that.

**Being more than a month ahead rolls over.** The bucket fills next month first. Once that month is covered it stops at 100%, and whatever is left moves on to the month after, which gets a bar and a percentage of its own. A month is only listed once the one before it is covered, so a second month appearing means you really are two months ahead.

- The bucket is found by name, "Next Month" by default, and you can change the name in Settings. Case, emoji and punctuation don't matter, so "⏭️ Next Month" matches. Archived buckets are skipped.
- The bucket's own quick assign doesn't count as one of next month's goals.
- The amount on each line is that month's share of the bucket, so the lines add up to what it holds.
- Money assigned straight to those months isn't counted in this mode. Hover a line to see how much there is.
- Months beyond what the bucket reaches are listed the same way in both modes.

</td>
</tr>
</table>

Also on the budget screen:

- **Available includes upcoming:** a calendar-clock toggle in the Available column header takes later-this-month transactions out of each bucket's Available. Needs the API token.
- **Highlight budget errors:** makes warning bars such as Budget Overdraft larger and tinted red.

## Reports

![Cash Flow tab in Reports](docs/screenshots/cash-flow.png)

- **Cash Flow tab:** a Sankey chart of the month: income sources → Budget → categories → buckets. Pending and scheduled amounts are striped, and you can step between months.
- **Include all transactions:** the Overview's Inflow and Outflow bars get a striped extension for this month's pending and scheduled transactions, and Monthly Net and the Liquid Budget total are updated to match.

## Display

<img src="docs/screenshots/dark-mode.png" alt="FIRE Forecast following the app's dark mode">

<sub>Every Toolkit page and widget is painted from Liquid Budget's own theme variables, so it follows whatever palette and light/dark mode the app is showing.</sub>

> [!NOTE]
> Liquid Budget now has a theme builder of its own, so the Toolkit's Beach, Sunset and Tennessee palettes were removed in 0.40.0 — two things writing palettes onto the same page was one too many. Build your own under **Theme Manager** in the left menu and the Toolkit will follow it.

- **Compact left menu:** tighter rows from Budget to Recurring Transactions.
- **Hide Net Worth:** hides the Net Worth card in the sidebar.
- **Hide currency symbol:** shows amounts everywhere without the $ (or your budget's currency symbol).
- **Thicker month dividers:** a bolder line between months in transaction lists.

### Toolbar popup

<table>
<tr>
<td width="300" valign="top"><img src="docs/screenshots/popup.png" width="280" alt="Toolbar popup with a switch for each feature"></td>
<td valign="top">

Every feature has its own switch, and changes apply to open Liquid Budget tabs right away. Features marked **API** need a read-only Developer API token (see [Setup](#setup-developer-api-token)). Everything else reads data through your signed-in Liquid Budget session.

<sub>Shown in full here. The real popup is capped at 600px tall and scrolls.</sub>

</td>
</tr>
</table>

## Install

The Toolkit isn't in the Chrome Web Store. You load it as an unpacked extension, which works in Chrome, Brave, Edge and other Chromium browsers.

1. Download the latest `toolkit-for-liquid-budget-x.y.z.zip` from [Releases](../../releases), or clone this repository.
2. Unzip it into a folder where it can stay. The browser loads the extension from that folder.
3. Open the extensions page (`chrome://extensions`, `brave://extensions` or `edge://extensions`) and turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder that contains `manifest.json`.
5. Open Liquid Budget and reload the page.

**To update:** replace the folder's files with the new version, click the reload icon on the extension's card, then reload Liquid Budget. Your settings stay, because the extension ID doesn't change (see [Settings across computers](#settings-across-computers)).

## Setup: Developer API token

Pacing, Days of Buffer and Available includes upcoming read your budget through Liquid Budget's Developer API:

1. In Liquid Budget, go to **Developer → API Tokens** and create a **read-only** token. It starts with `lbro_`.
2. Click the extension's toolbar icon, open **Settings & API token**, paste the token and save.

The token is kept in this browser's extension storage (`chrome.storage.local`). It isn't synced to other browsers, and it's only ever sent to liquidbudget.com. The other features read data with your signed-in Liquid Budget session and don't need a token.

## Settings across computers

The manifest carries a `key`, so the extension gets the same ID wherever it's loaded unpacked. All feature settings live in `chrome.storage.sync` under that ID: switches, Days of Buffer, panel order, Pacing's category choice, FIRE Forecast and Monte Carlo assumptions, and Goals. In Chrome, signed in with extension sync on, they travel between machines on their own. Brave doesn't sync extension data, so there the settings travel in a file instead.

**If the extension folder lives in a synced drive** (Google Drive, Dropbox, …) and is loaded unpacked from the same path on each computer, use **Settings → Save to the extension folder**. This writes `settings.json` next to `manifest.json`, and the drive carries it across. Each computer imports it the next time the extension starts there, which is the reload you already do after an update. A file is imported only once, so local changes made afterwards stay put until a newer file arrives. Save from one computer only, since the newest file replaces what the others have. **Read it now** imports without restarting the extension.

**Otherwise**, use **Download settings file** on one computer and **Load settings file…** on the next. The API token stays in `chrome.storage.local` and is only included in either file if you tick the box.

> [!IMPORTANT]
> `settings.json` holds your goals and assumptions, and your API token if you ticked that box. It's listed in `.gitignore` so it doesn't end up in a public repository.

## Privacy

- The extension has no server, analytics or tracking. Your budget data stays in your browser.
- Network requests go to `liquidbudget.com` (the app's own data and the Developer API). The popup also loads the Barlow Semi Condensed font from Google Fonts.
- The Monte Carlo page's market history is bundled with the extension, not fetched. Nothing about your plan leaves the browser to be simulated, and the same settings give the same answer on any machine.
- API responses are cached in `chrome.storage.local` with ETags to keep requests light. Feature settings are stored in `chrome.storage.sync`.
- Permissions: `storage`, plus host access to `https://*.liquidbudget.com/*`.

## How the numbers work

Amounts stay in Liquid Budget's scale-4 integers (`123400` = $12.34) until they're displayed.

- **Spending** means net bucket outflow: refunds net off, and bucketed transfers such as mortgage or loan payments count. Off-budget accounts are left out.
- **Available** follows the app's rules: assignments plus bucket activity, leaving out transfers between budget accounts and future-dated transactions. Balances roll forward each month, and a negative balance resets to $0 at the start of a new month.
- **Usual** (on Pacing) is the middle half (25th–75th percentile) of what you'd spent by the same day of the month over the last 6 months. It needs at least 3 months of history.
- **Quick assign goals** match the app's progress bars:
  - A fixed quick assign needs its amount each month.
  - A top-off or minimum needs its fill level minus the balance carried in.
  - A target needs what's left, spread over the months *before* its date and rounded down to the cent. The money is wanted by the start of the target's month, so a $1,000 target dated in April asks for $250 a month from December and nothing in April itself. A recurring target rolls on to the next cycle once its month arrives.
- **Age of money** is the average age of the money you're holding. Every dollar on hand is matched to the income it came from, newest first, and weighted by how long ago that income arrived. Income means money in that isn't a transfer between your own accounts and isn't bucket activity; starting balances count, because that money really is that old.
  - It deliberately isn't YNAB's version, which averages the last ten outflow transactions. That makes one large purchase both a tenth of the average and the thing that eats through months of old income at once, so it drags every reading after it too.
  - It also isn't the age of your single oldest dollar, which climbs a day per day and then falls a whole pay period the moment your spending reaches past another paycheck. Over a year of real data that reads 63, 94, 91, 94, 63, 63, 62… — a sawtooth that says more about when you looked than about what you spent.
  - Weighting every dollar you hold gives a figure that moves with what you spend. A large purchase moves it only by the income that purchase genuinely used up, and how you spent the money — one payment or thirty — makes no difference at all.
  - The six bars are the last five month ends and today. They start a little under the lowest month rather than at zero, since six readings between 25 and 40 days would otherwise sit flat; it's a shape, and the tooltip has the numbers.
- **FIRE Forecast / Retirement Horizon** project month by month in today's dollars. Each month, invested money grows at the real rate ((1 + return) ÷ (1 + inflation) − 1), and the month's saving is added: budget surplus, plus money saved outside the budget, plus loan payments once each loan is paid off. The target is a year of spending ÷ withdrawal rate (or your multiple), plus what it takes to clear the loans still in your spending, bridged to Social Security when an age and amount are set. Balances are the sum of each account's transactions dated up to today.
- **Monte Carlo** reuses that same projection, one path at a time, with the single constant real return replaced by a sampled sequence of real annual returns. Nothing else changes: the same pots, the same unlock months, the same tax gross-up, the same windfall and house plan. A path fails exactly where the deterministic scan would, and it's called a reach failure rather than a money failure when there was still money in a pot that hadn't opened yet. Percentile bands are taken across paths month by month; the spending solver bisects on monthly spending, which only ever makes the outcome worse, so it converges. The random generator is seeded, so the same settings give the same answer every time.
- **When can you stop working?** runs a second, stricter projection. Invested accounts are split into three pots by when you can reach them (any age, 55, 59½), each divided into money that's taxed on the way out and money that isn't. For every candidate quit month it replays the plan: before that month, saving carries on and lands where it actually goes — Liquid Budget's per-account monthly contributions decide the tier and the tax treatment, and anything saved above those follows **Extra saving goes to** (or, left unset, the same split); with no contributions recorded it falls back to the proportions the pots already hold; from that month, spending, loan payments, health premiums to Medicare and everything else are drawn from the pots that have opened, after-tax money first, with pre-tax withdrawals grossed up at your rate. A month fails the moment the open pots can't cover the draw, even when locked pots are full. The answer is the first month that reaches the horizon intact, and it's worked out twice — once with the rule of 55 and once without.
- **Goals:** "Your plan" runs each bucket forward month by month. A month gets the bucket's quick assign, or what's already assigned to that month if that's more ($0 records count as not assigned yet), plus scheduled transactions in the bucket. The quick assign works like this: a fixed amount; top-off and minimum refill to the amount; a target is spread over the months to its date; nothing while snoozed; an end amount stops it once the bucket holds that much. Whatever of this month's quick assign isn't assigned yet lands in the first projected month. Transfers between budget accounts don't move bucket money, so scheduled transfers aren't added. "Last 12 months" is the average month-over-month change over the last 12 complete months, including archived buckets still in the goal. "Needed per month" counts from next month through the target month, net of scheduled transactions.

## Development

The extension is plain JavaScript with no build step and no dependencies.

```text
manifest.json        MV3 manifest
background.js        Service worker: Developer API calls, ETag cache, settings.json import
lib/                 Pure math, shared by the content scripts and the tests
  forecast-math.js     Dates, bucket activity, Available
  pacing-math.js       Pacing page, usual range, Days of Buffer, age of money
  quickassign-math.js  Quick assign suggestions and monthly funding
  cashflow-math.js     Cash Flow Sankey data
  cash-math.js         Cash through next payday
  fire-math.js         FIRE Forecast, Retirement Horizon, Goals and the stop-working scan
  montecarlo-math.js   Bootstrap and historical-cycle simulation, and the spending solver
  market-history.js    Bundled annual stock, bond, bill and CPI returns, 1928 onwards
*-ui.js              Content scripts, one per feature (fire-ui.js: FIRE Forecast, Monte Carlo and Goals)
pacing.css           Styles for the widgets and the Pacing page
fire.css             Styles for the FIRE Forecast, Monte Carlo and Goals pages
popup.html           Toolbar popup (feature switches)
options.html/.js     Settings page (shared with the popup)
icons/               Extension icons
tests/               Node tests for lib/
  goals.test.js            Goal projections, archived buckets, what to put in
  quickassign.test.js      What a month's quick assign goals ask for
  stop-working.test.js     Access tiers, the rule of 55, tax gross-up, health premiums
  saving-mix.test.js       Where each month's saving lands, and what that does to the date
  age-of-money.test.js     The average age of the money you hold
  pacing-projection.test.js Month-end projection, the lumpiness gate and the cap
  running-out.test.js      What earns an alarm, and what is only a comparison
  market-history.test.js   The bundled table against its published aggregates
  montecarlo.test.js       Sampling, the tier drawdown, and the spending solver
docs/screenshots/    README screenshots (demo budget, made-up numbers)
```

Run the tests (Node 18 or newer):

```bash
node --test tests/*.test.js
```

The content scripts work on top of Liquid Budget's own markup. They add elements and data attributes rather than changing the app's React state. If the app's markup changes, a feature may quietly stop showing until it's updated.

### Packaging for the Chrome Web Store

Zip the folder contents (not the folder itself), leaving out tests and docs. Drop `key` from the manifest first, since the store assigns its own:

```bash
zip -r toolkit-for-liquid-budget.zip . -x 'tests/*' -x 'docs/*' -x '.git/*' -x '*.DS_Store' -x 'README.md' -x 'CHANGELOG.md' -x 'settings.json'
```

## Disclaimer

This is a personal project, provided as is. The projections (Pacing, quick assign suggestions, FIRE Forecast, Retirement Horizon, "When can you stop working?" and Goals) are estimates from your own budget data and the assumptions you set. They aren't financial advice, and the account-access rules behind the stop-working date depend on what your own plan documents allow — check them before you count on a date.

## License

No license has been chosen yet.
