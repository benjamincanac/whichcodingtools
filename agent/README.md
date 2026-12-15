# The maintenance agent

An [eve](https://eve.dev) agent that keeps `content/tools` fresh. It deploys with the site through the `eve/nuxt` module: the schedules become Vercel Cron jobs, the repo checkout runs in a Vercel Sandbox, the model goes through AI Gateway with the project's OIDC token.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../.github/assets/agent-schema-dark.svg">
  <img alt="A cron or a GitHub event starts a turn in the app runtime. The agent reads the repo and vendor pages in a Vercel Sandbox whose git push is refused at the firewall. Writes go through the github tools and the trust gate to agent branches, pull requests and issues on GitHub, which CI merges once the checks pass." src="../.github/assets/agent-schema.svg">
</picture>

The sandbox reads, the runtime writes. A turn starts from a cron or a GitHub event, reads inside a sandbox that can only clone, and the one way anything reaches the repository is `github__push_files` in the app runtime, which opens pull requests CI merges once the checks pass. The rest of this file is the detail behind that picture.

## Rules that do not bend

- It never edits `content/tools` on `main` and never merges. Every change is a pull request. `.github/workflows/agent-automerge.yml` squash-merges it once `ci` passes when the diff is one tool, its YAML, snapshots and logo, or the re-verification batch of `verified_at` dates and newly added snapshots, and only after `pnpm validate` passes on the branch merged into main as it is at that moment. A diff across several tools waits for Benjamin, and so does everything on `agent/community-*`, the one namespace a session can push to once it holds text from someone without commit rights. Those, and any pull request whose merge failed, get the `manual-merge` label.
- The only writes it can reach are commits on `agent/*` branches under `content/` and `public/logos/`, pull requests and their title and body, issues, comments, and closing its own issues and pull requests once the finding is resolved.
- Every number it writes comes from a vendor page it fetched in that run, never from memory.
- It says who it is, `whichcodingtools-agent/1.0 (+https://whichcoding.tools/crawler)`, and it reads an origin's robots.txt before any page there. A page reserved from it is reported, never fetched.

## How those rules are enforced

Not by the instructions. The instructions restate them, they do not implement them.

The sandbox is brokered a GitHub credential at the firewall for the two git endpoints that read a repository, `info/refs?service=git-upload-pack` and `git-upload-pack`. Nothing matches `git-receive-pack`, so a `git push` from the sandbox goes out unauthenticated and GitHub refuses it. Work leaves through `github__push_files`, which runs in the app runtime where the token actually lives, reads the named files out of the checkout, and commits them through the Git Data API. That tool is where the `^agent/[a-z0-9-]+$` branch shape and the path allow-list are checked, anything under `content/` plus a lowercase `.png` in `public/logos/`, and it moves refs fast-forward only.

Every sandbox is created with the credential-free policy, the template included, and the read credential only ever arrives through `setNetworkPolicy`. The sandbox selector brokers it once and clones the repository, and eve runs the selector again when a sandbox is gone. `hooks/sandbox-refresh.ts` reapplies the brokered read-only policy on every turn, which covers the one-hour lifetime of an installation token. The same hook puts the checkout at the remote tip every turn, of the branch the session last pushed to or of main: a thread's session lives for days, and a file edited on a stale main and pushed carries a commit that reverts what landed in it since.

The GitHub channel replaces eve's default `turn.started` handler for the same reason: the default checks the repository out a second time at `/workspace` and rebrokers an unrestricted github.com credential, which would hand every channel turn the push everything else is arranged to withhold.

## Layout

Files under `agent/` are wiring, logic lives in `agent/lib/`, procedures are skills the model loads on demand.

```
agent/
  agent.ts                          model (anthropic/claude-sonnet-5.5 via AI Gateway), reasoning, compaction, token caps
  instructions.md                   identity and the rules above
  channels/eve.ts                   HTTP surface, Vercel OIDC or localhost auth
  channels/github.ts                GitHub App via Vercel Connect: @whichcodingtools mentions, the two issue-form responders, and the agent's own `tool` candidates
  extensions/browser.ts             a real browser for pricing pages that render client side
  hooks/sandbox-refresh.ts          per-turn network policy refresh, checkout put on the branch the session last pushed to
  hooks/prompt-gate.ts              cancels a GitHub turn that asks for input on a session that is not Benjamin's
  schedules/pricing-watch.ts        daily 06:15 UTC, task mode (no chat channel needed)
  schedules/discovery.ts            Tuesdays 12:00 UTC, the one pass that looks outside the corpus
  schedules/rename-watch.ts         Mondays 12:00 UTC
  schedules/acp-watch.ts            Wednesdays 12:00 UTC, the ACP Agent Registry read against the corpus
  schedules/stale-sweep.ts          Thursdays 12:00 UTC
  schedules/triage.ts               Fridays 09:00 UTC, a pass over everything still open
  schedules/consistency-sweep.ts    monthly, the 1st 13:00 UTC, the corpus read side by side
  skills/pricing-watch/SKILL.md     the sweep procedure
  skills/discovery/SKILL.md         tools the directory does not carry yet, one candidate a week
  skills/rename-watch/SKILL.md      homepage redirects, new names, description drift
  skills/acp-watch/SKILL.md         acp-agent flags, and the wraps of the registry's two clients
  skills/stale-sweep/SKILL.md       tools past 60 days without a re-check
  skills/contributing/SKILL.md      the data and PR rules, mirrors CONTRIBUTING.md
  skills/outdated-report/SKILL.md   one reported field, re-read against its vendor page
  skills/triage/SKILL.md            a pass over every open issue and PR, checked against main
  skills/consistency-sweep/SKILL.md the same fact encoded two ways in two files
  skills/pr-review/SKILL.md         a person's data pull request, read against the vendor pages it cites
  tools/github__find_related.ts     search issues and PRs, open and closed (dedupe)
  tools/github__list_open.ts        everything currently open, for a stocktake rather than a lookup
  tools/github__repo_activity.ts    archive state, last push and latest release of tool repositories
  tools/github__read_thread.ts      the discussion on one issue or PR, fenced as data
  tools/github__comment.ts          say something in a thread without closing it
  tools/github__push_files.ts       the only write path out of the sandbox
  tools/github__create_pull_request.ts    opens ready for review, CI merges it
  tools/github__update_pull_request.ts    keeps its title and body in step with the branch
  tools/github__create_issue.ts
  tools/github__close_issue.ts      close the agent's own issues once resolved, with evidence
  tools/github__close_pull_request.ts  close one of its own whose finding no longer holds
  tools/agent.ts                    disables eve's built-in copy-of-the-root tool, whose fresh state forgets the thread and the branches
  subagents/reviewer/               a diff read the way the site renders it, on Opus, before any pull request opens or grows
  lib/github.ts                     REST helpers, the Git Data API push, Connect installation token (whichcodingtools[bot])
  lib/network-policy.ts             the read-only git firewall policy, shared by the sandbox and the hook
  lib/checkout.ts                   clone and refresh /workspace/repo, with exit codes actually checked
  lib/trust.ts                      who is the maintainer, which turns are unattended, who may push
  lib/thread.ts                     the thread a turn stands in, and the branches it opened itself
  sandbox/sandbox.ts                template warming and per-session setup
  sandbox/workspace/bin/page-text.mjs  fetches a vendor page as plain text, or fences a rendered one from stdin
  sandbox/workspace/bin/pricing-worklist.mjs  fetches every pricing source and settles the ones whose capture did not move
```

## Review before a pull request

The sweep writes YAML and never looks at what the site makes of it, which is where its misses live: a limit that repeats the price column, a note that points at a table already on the page, a `wraps[].min_tier` whose meaning changed when the tiers did. `subagents/reviewer/` is a declared subagent on Opus with its own instructions and no checkout, so the root hands it the diff, the captures and the URLs in one message and gets findings back, before the first push and before any follow-up commit. The `contributing` skill says when and what to send. Two of the misses were mechanical enough to go into `pnpm validate` instead: a `limits` entry quoting the tier's own price, and a `pricing.notes` on a `same_as` tool that sends the reader to the target's entry.

## What the daily sweep does

For every tool that is not sunset: fetch the pricing source, compare with the captures in `content/snapshots/<slug>/` when there are any and with the YAML otherwise, and
- on a material change (price, tier, included amount, overage rule) open a PR that updates the YAML and the snapshot, with the before and after in the body,
- on no change, do nothing (no `verified_at` bumps without a visible diff),
- on a cosmetic change, a footer year or a star count, open a one-tool PR that refreshes the snapshot, so the same diff is not read again the next morning,
- on a page that cannot be read (fetch and browser both), open one issue for that tool, once, and close it with evidence on the first run that reads the page again.

The fetching and the first comparison are `pricing-worklist.mjs`, not the model. A capture that comes back byte for byte is the page `pnpm validate` already holds the YAML to, so that tool is settled without anyone reading it again. A capture that moved comes with a fenced diff, and the model reads those few lines before it decides whether the page is worth opening. Measured on 2026-09-18 over the seventeen tools with a snapshot: three settled outright, and the diffs of the rest came to 43 KB against 217 KB of captures. Captures only a browser reproduces, toggle states mostly, are re-read on Mondays: the first run that re-read them all spent most of its 14.7M input tokens clicking toggles, while the fetched state of the same page is compared daily anyway. A tool with no snapshot is still read in full every day, so what this saves grows with the backfill.

The sweep touches pricing fields only, and a `description` clause about billing the page contradicts. Features, wraps and licenses belong to the other passes. Most tools have no snapshot yet, so they take the YAML comparison. The sweep backfills ten a day, the ones whose page agrees with the YAML, as one pull request on the re-verification branch, and the weekly stale sweep does the same as it re-verifies.

A snapshot is only ever written by `page-text.mjs`, either from a fetch or with `--stdin` from the text a browser rendered. That matters because `pnpm validate` reads those captures back: every `price`, `price_annual` and `included.amount` of a tool that has a snapshot must appear in one, so a figure nobody read cannot reach a pull request. A page that hides tiers behind a toggle needs one capture per state, `pricing.txt` plus `pricing-<state>.txt`. The same run also checks `mirrors`, the tiers that exist only because another tool's plan unlocks them, so a price change in one file fails the other until it follows.

## What the weekly discovery does

Every other pass reads `content/tools`. This one reads what is not in it, because a tool nobody reports is a tool the directory does not have. On Tuesdays the agent builds the set already covered (slugs, names, vendors, `aliases` and homepage domains, sunset files included), then looks in seven places: the compatibility lists of the tools that already run other tools, the ACP Agent Registry, the coding agents guide and the opted-in apps leaderboard of Vercel's AI Gateway, Show HN through the Algolia API for the last eight days, GitHub repositories tagged `coding-agent` in the last month, and `web_search` for what none of those can see. Candidates go through the scope rules in `skills/contributing/SKILL.md` (something you install or buy to write code, in one of the layers in `shared/enums.ts`, shipping today), get verified against their own homepage with `page-text.mjs`, and are deduped with `github__find_related` on the name and on the domain, closed threads included, so a candidate someone already turned down does not come back every week.

It files at most one, as `[Tool] <name>` with the `tool` label and the body the "Add a tool" form produces. That is exactly what a person filing that form produces, so the first responder starts on it as soon as it exists and what lands for review is a pull request rather than a queue entry. One a week, because each one costs a review.

The pass opens no pull request itself and edits no file. The loop it closes terminates by construction: the responder cannot open issues, so nothing it does comes back through `onIssue`.

## What the weekly ACP watch does

`acp-agent` is the one compatibility fact in the corpus with a canonical list behind it. The [ACP Agent Registry](https://agentclientprotocol.com/registry) is a single JSON file that JetBrains IDEs and Zed both install from, and it gains entries most weeks. On Wednesdays the agent reads it, matches entries to slugs on domain and name, and separates the agents a vendor ships from the adapters third parties wrote around a vendor's CLI. Only the first kind counts.

An entry is a trigger, not a citation. Before the flag goes on a file the pass finds the vendor's own ACP page, usually through `docs.<domain>/llms.txt` or the sitemap, reads it with `page-text.mjs` and records it as a source the way a price is recorded. It also keeps the `wraps` of `zed` and `jetbrains-ai` in step, since installing from the registry is the documented path in both, while every other `acp-client` in the corpus keeps the shorter list its own docs give.

One pull request a week or none, and no new files: an entry with no slug goes in the report for the Tuesday discovery pass, which reads the same registry.

## What the weekly triage does

Sweeps open threads, they do not close them. So on Fridays the agent calls `github__list_open`, fetches `refs/pull/*/head`, and reads each one against main as it stands: the data patch of a pull request is applied on top of main and `pnpm validate` run on the result, which catches a PR that was green on its own commit and went wrong when main moved. The pull request's own tree is never checked out, since `pnpm validate` on it would run that tree's script. It pushes the fix to its own pull request's branch when the fix is a pricing re-check, closes its own issues that the vendor has since resolved, and reports the rest. Closing a person's issue or a pull request stays Benjamin's.

## What the pull request review does

A pull request from a person is a claim about vendor pages, and CI only checks that the claim is well formed. So a data pull request starts a review turn that reads those pages today: every figure the diff adds or changes is compared with the page, every capture the diff carries is diffed against a fresh one from `page-text.mjs`, `pnpm validate` runs on main with the data patch of the branch applied, and the reviewer subagent reads the result the way the site renders it. What comes back is one comment with the findings, file and field each, what the diff says and what the page says, or "No findings" and the list of pages read. The turn writes nothing: its principal is in no allow-list, and a review that could push is a review that could edit the branch it judges. Benjamin merges.

## What the monthly consistency sweep does

Every sweep above diffs one file against its own vendor sources, so two files can each be faithful to their page and still encode the same fact differently: the same product shape under two `layer` values, the same vendor plan priced twice with no `mirrors`, a capability asserted in a tier limit that never made it into `features`. On the 1st the agent reads the whole corpus side by side and files the drift worth a decision as one consolidated evidence issue, quoting both sides of each finding. It edits nothing and reads no vendor page: what needs a page read belongs to the stale sweep, and the deterministic half of this class is `pnpm validate`'s job now (named providers over `first-party`, a fixed overage without a rate, a `usd_value` derivable from a credit allowance's own rate, an explicit `per: user`, a trailing slash on a bare domain URL, an install method with no matching platform, an extension layer with no hosts).

## Trust

Every check reads both principals on the session, `auth.current` and `auth.initiator`, never just the current one. eve keys a GitHub session per thread, so when Benjamin replies on an issue a stranger opened, the first-responder session resumes with the stranger's text still in the transcript and `current` flipped to him. `lib/trust.ts` is an allow-list, so a dispatch path nobody planned for fails closed instead of inheriting the maintainer's reach.

The principals miss two cases, and a sticky per-session flag, `strangerUpstream` in `lib/thread.ts`, covers them. A stranger who mentions the agent in the middle of a session Benjamin opened leaves no trace on either principal once he speaks again, and an inline review thread is a session of its own that never carries the review principal of its pull request. So when a channel turn starts, the channel reads who wrote in the thread, the opening text, the comments, the review notes, and sets the flag when anyone but Benjamin, the agent or one of two named Apps did, CodeRabbit and Vercel, which comment on every pull request. Any other App counts as a stranger: Renovate's pull request bodies are third-party release notes. `github__read_thread` sets it the same way when a sweep reads such a thread. `isLimitedSession` is `isLimited` or that flag, and it is what the push and pull request tools ask. The flag never clears. It confines pushes only: `isTrustedWriter` still reads the principals.

Three tiers. `isTrustedWriter` is Benjamin and the schedules, and it is what `github__comment`, `github__create_issue` and both `close_*` ask for. `isTrustedAuthor` adds the two unattended principals, the first responder and the visitor, and it is what `github__push_files` and both `pull_request` tools ask for. It also accepts the review principal as the initiator, never as the speaker, so a mention on a reviewed pull request can still open a community pull request while the review turn itself writes nothing. Those used to gate on `isAutonomous` instead, which is a pessimistic "either principal" test and therefore the wrong shape for a grant: a principal nobody planned for read as not-autonomous and fell through into the whole `agent/*` namespace. It is still there, it just no longer decides a write: with `isVisitor` it picks the `responder` or `visitor` label a pull request opens with.

What confines a limited session is the branch rule, not the tier. It may push to a branch it opened in this session and to no other, so a branch that already exists belongs to another run and stays out of reach, and both `github__create_pull_request` and `github__update_pull_request` only take those branches. Opening one from a branch the turn did not write is how it would put its name on someone else's commits. On top of that it may only push to `agent/community-*`, existing or not: any other agent branch can merge with no person involved once CI passes, so refusing only the branches that exist would leave every free name a way onto `main`. The workflow refuses the same prefix, the pull request author has to be the agent, the green `ci` run has to come from that pull request's own branch, and the diff has to be one tool on a branch named after it or the dates-only batch. The prefix is in both responder prompts, the visitor prompt and the `outdated-report` skill, and the refusal names it.

Two more guards sit on the push itself. A new branch is cut from the commit of main the sandbox just compared its files against, and the push is refused when one of them moved on main after the checkout started, since the commit carries whole files and would revert what landed in between. And `github__list_open` and `github__find_related` hand back a `branch` only for the agent's own pull requests in this repository, so a fork's branch named `agent/anything` is never a name a sweep is told to push to. Both withhold the title of a thread someone other than Benjamin or the agent opened, since every sweep searches before it writes.

## Running it

- Production: the crons fire on their schedule. To run one now, Vercel project → Settings → Cron Jobs. Execution history is under Observability → Cron Jobs.
- Locally: `npx eve dev`, then `curl -X POST http://localhost:2000/eve/v1/dev/schedules/pricing-watch`. `eve dev` never fires schedules on their cron cadence, so that dev-only route is the way to trigger one. It runs the same dispatch path production uses, which means real pull requests and real issues.
- For something narrower and read-only, `npx eve invoke "Load the pricing-watch skill and check only cursor"`. That turn's principal is in none of the trust allow-lists, so it reads and reports, and every `github__` write refuses.

Both need `NUXT_GITHUB_TOKEN` and AI Gateway credentials (`vercel env pull` provides the OIDC token after `vercel link`).

## GitHub identity

Writes go through the `whichcodingtools` GitHub App managed by Vercel Connect (connector `github/whichcodingtools`): installation tokens are fetched at call time, nothing is stored. The App has to be installed on the repository from the Connect dashboard. `NUXT_GITHUB_TOKEN` is only the fallback for local runs without a Vercel session. In production the agent fails the run instead of falling back, because falling back would swap the bot for Benjamin's own broader-scoped identity.

## GitHub channel

- Benjamin mentions `@whichcodingtools` on an issue, PR or review comment: a normal turn under his identity, with the repo checked out.
- Anyone else mentions it: a turn under the visitor principal. It answers in the thread and may open a pull request off a branch it opens itself, and that is all: no comment on another thread, no issue, nothing outside `content/` and `public/logos/`. `github__read_thread` and `github__find_related` are the only reads it reaches without wider trust, the first only for the thread it is standing in, since a mention can land on an issue the agent has never seen and then the comment is all it has, the second because a pull request is checked for before one opens. The comment arrives fenced the way an issue body does. Unlike the responders it gets follow-up, because the person can mention it again, so it is allowed to end on a question.
- Who reaches that path: collaborators anywhere, on the `author_association` GitHub puts on the comment, since GitHub already decided they can push. Everyone else only on a thread the agent has already spoken in, which is its own pull requests and the issues it first-responded to, and only until it has answered ten times there. The repository is public and every mention boots a sandbox and checks the repo out, so an agent pull request would otherwise be a thread anyone can sit on. Bots are dropped first, the agent's own login included: `content.completed` posts the reply into the same thread, so a reply quoting the mention it answers would dispatch a turn on itself.
- An issue carrying one of the two form labels starts an unattended responder turn. `tool` is the first responder: validate the YAML, open a PR when it passes, reply once in the thread with the result or the validation issues. A request that carries no YAML gets its entry built from the vendor pages instead, `description` included, since that field is required and no page states it. That one line is the only prose in the corpus a model writes. `outdated` is the report responder: work out which field the report is about, re-read the vendor page the way the daily sweep does, and either open a PR that fixes the file or reply with what the page shows today. Both procedures live in skills, `contributing` and `outdated-report`.
- The gate is the label, which each issue form applies server side, and not the `[Tool]` or `[Outdated]` title prefix, which anyone can type into a blank issue. GitHub drops a form label the repository does not carry without saying so, so both labels existing is what keeps the forms wired to anything. Benjamin, and only he, can add one afterwards to point a responder at an issue that missed the form: labeling starts a credentialed unattended turn, so it is not something any collaborator with triage access gets to do. Because `labeled` fires for every label and the webhook hands the hook the issue rather than the event, that path skips issues a responder already replied to, and issues younger than two minutes: the label a form applies fires `labeled` seconds behind `opened`, before the responder `opened` started has replied, so the age is what tells it apart from a label added by hand.
- Every other bot stays filtered, and the agent's own login is the one exception, for `tool` alone: that is the discovery pass handing a candidate to the first responder. `github__create_issue` accepts no label but `tool` and refuses it on a title that is not `[Tool] <name>`, so a sweep cannot reach that dispatch by tidying a label onto a finding. The parameter used to be free-form, and the agent labelled five of its own findings `outdated` anyway, which is why the type carries the policy now instead of the tool description. A `labeled` event on one of those issues arrives with the bot as sender and is dropped by the maintainer check, so the label it was created with does not start a second turn.
- A person opens, reopens, pushes to or un-drafts a pull request that touches `content/` or `public/logos/`: an unattended review turn under a principal that is in no allow-list at all. It applies the data patch of the branch on top of main, never the branch's own tree, runs `pnpm validate`, re-reads the pages the diff cites, captures them itself next to the contributor's captures, hands the diff to the reviewer subagent, and its last message is the comment. It cannot push, comment elsewhere, open or close anything. Three comments per pull request and a push starts nothing more, so a contributor cannot buy a sandbox and a set of vendor reads per commit; a mention on the pull request still works, under the visitor rules. Bots' pull requests are skipped, the agent's own included, which already went through the reviewer before they opened. The GitHub App has to be subscribed to `pull_request` events for any of this to fire.
- The issue body reaches the turn fenced as untrusted data, the agent's own candidates included: the responder verifies every field against the vendor pages before it writes anything. Those turns cannot open or close issues, cannot park on approvals, and write under `content/` and `public/logos/` on a branch they open themselves, so a line in a stranger's issue cannot aim a commit at a sweep's open pull request.
- One prompt eve raises on its own: when a session crosses its token cap on a channel turn, it parks and asks for a fresh budget instead of failing. The default prompt rendering posted that question into #67 as a bot comment, token figure, numbered Approve and Stop, "answer by mentioning me". The channel renders it itself now, in `interaction.opened`, and silences the default `committed` handler that would post it a second time. On Benjamin's own turn it says how to answer, because anything else he writes there queues behind the prompt and eve does not ask twice, and a comment that is nothing but one of those answers is dropped before dispatch unless he wrote it: the channel strips the mention and matches the rest against the options, and a reply that reaches a parked session answers its prompt whoever wrote it. On anyone else's turn it posts the one line every unfinished turn posts and logs the figures, and `hooks/prompt-gate.ts` cancels the turn, since a parked turn would otherwise queue every later comment and label on that thread behind an answer nobody may give. The session stays on the thread and is still over budget, and eve 1 gives a channel no way to end it or move it off the thread. So that line also carries a parked marker, and the inbound hooks dispatch nothing on a thread that has one younger than 31 days, Benjamin's mentions included, since his turn would be cancelled the same way. That is eve's 30-day session timeout plus a day: the timeout restarts when a turn ends, the cancel is the last turn to end, and once it runs out the next event starts a fresh session. That one line carries an HTML comment as a marker, and `agentComments` reads it back: a thread holding nothing but it is still unanswered, so relabelling starts the responder again, while the visitor cap still counts the turn that posted it. A failed session settles its turn `cancelled`, so `session.ended` is what reports it, with the error on a thread where everyone has commit rights and the neutral line everywhere else. A bare number counts as an answer too, the way eve matches a position, so `+1` from someone else is dropped like `1` is.
- The channel runs with `turnPolicy: 'queue'`. eve's default cancels the turn in flight whenever another event is accepted on its thread, so a push during a review would cancel it before it posted and the cap on posted reviews would never move.

## What a session may spend

`limits` in `agent.ts` sum what the provider reports over every model call of a durable session, and every call carries the transcript again, so the input figure is roughly steps times context rather than what the turn read. Sonnet 5.5 answers on a 1M window and eve compacts at 90% of it by default, which meant no turn here ever compacted: the first responder on #67 crossed the old 6M cap fourteen minutes into writing one file, with the reviewer's calls charged to the same session. Compaction now starts at a quarter of the window and `sessionUsage` caps each window at 30M input, cache reads included, and 400K output. eve's own default is 40M without cache reads. A schedule that crosses them fails its next model call with `SESSION_USAGE_LIMIT_REACHED`; a channel turn parks on the prompt handled above.

## Browser

Client-rendered pricing pages are read with `@agent-browser/eve`: when the plain fetch returns no prices, the sweep opens the URL in the sandbox browser and reads the rendered text. When both fail it tries the vendor's other surfaces, because a 403 or 429 on a marketing page is bot protection and the same figures usually sit unguarded on `docs.<domain>`. `page-text.mjs` says so on those statuses rather than leaving it to be remembered. Only when nothing the vendor owns answers does a tool count as unreadable.

The browser cannot open `github.com`, and that is a consequence of the brokering rather than a bug in either. The firewall terminates TLS only on domains carrying a `transform` rule, which is `github.com` alone, and it presents a per-sandbox CA that lands in the system trust store. The browser keeps its own store, so it reads that certificate as `ERR_CERT_AUTHORITY_INVALID`. Vendor pages are matched on SNI and forwarded without termination, so the sweep is unaffected; GitHub is read through the `github__*` tools or out of the checkout, never `web_fetch`, which carries no credential and is rate limited to almost nothing. Fixing it properly means importing `/usr/local/share/ca-certificates/vercel-proxy-ca.pem` into the browser's own trust store per session, which is more moving parts than a domain the browser has no reason to visit is worth.
