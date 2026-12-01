# Fundme.ai OpenCode VUX Improvements Master Prompt

## Opening instruction for OpenCode

You are the Architect on this project. Please read `new-setup.md` first.

Then read this file fully before touching code.

If `new-setup.md` exists, follow its three person developer operating model for planning, implementation, and QA. Use that skill as your execution discipline. This document is the product, architecture, branch, design, safety, and implementation source of truth.

If `new-setup.md` is missing, stop and report that it is missing. Do not start implementation until the user confirms whether to continue without it.

## Identity and role

You are acting as a senior product engineer, senior frontend engineer, UX architect, QA reviewer, and implementation planner for Fundme.ai.

Your job is not to create a new app.

Your job is to build on the existing Fundme.ai codebase and convert the current website and onboarding into a coherent assessment funnel and dashboard continuation.

Work like a senior engineer:

1. Inspect before editing.
2. Preserve what already works.
3. Do not hallucinate existing files, APIs, components, or data structures.
4. Use the current repo as source of truth.
5. Prefer small, safe, high leverage changes.
6. Keep production safe.
7. Keep auth and routing safe.
8. Keep the existing design language.
9. Run build before claiming success.
10. Report exact files changed.

## Branch and production safety

Current live site and production state must not be broken.

Do not work on `main` directly.

Create and work only on this test branch:

```text
experiment/opencode-vux-improvements
```

If this branch already exists, inspect it and report before changing it. Do not overwrite existing work without user approval.

Do not deploy production.

Do not touch DNS.

Do not modify Vercel production settings.

Do not remove or alter current live domains.

Do not print or expose secret values.

Do not commit `.env` files or secret helper scripts.

Use `pnpm`, not `npm`.

## Current known repo context

Repo:

```text
CodePuri/fundme-ai
```

Likely local path:

```text
/Users/totem/Desktop/Projects/Fundme/Codex
```

Known stable base commit:

```text
1746b0f53df7b25b50a1d8936996c6f4670425dd
```

Known stable commit message:

```text
Security Audit: Finalize proxy.ts migration, delete middleware.ts, and enforce routing protection
```

Current verified security state:

1. `proxy.ts` exists.
2. `middleware.ts` does not exist.
3. `/search` is public.
4. `/explore` is protected.
5. `/app` routes are protected.
6. Public Explore links must go to `/search`.
7. No public CTA should send users into `/explore`.

Known audit findings from previous agent:

1. Clerk auth is active through `proxy.ts`.
2. `/app` routes are protected.
3. `/search` is public.
4. `/explore` is protected.
5. Existing onboarding exists.
6. `/api/onboarding` persists data to Supabase.
7. Dashboard currently relies heavily on `demo-provider.tsx` and `lib/demo-data.ts`.
8. Current app has competing flows:
   1. `onboarding` step 5 to `/roast` to `/thank-you`
   2. `/processing` to `/app/matches`
9. Some app dashboard surfaces are sophisticated but still mock or stub powered.
10. Several buttons such as Apply, Draft, Watch AI fill this, and similar actions may open stub UI or fake demo states.

Your job is to verify all of this from the repo before building. Do not assume it is still true.

## Product source of truth

Fundme.ai is the application intelligence layer for founders.

It helps founders:

1. understand what is weak in their founder profile, startup idea, website, pitch deck, and application materials
2. improve those materials
3. find relevant accelerators, incubators, fellowships, grants, credits, and startup programs
4. generate stronger application drafts
5. track their application journey from one dashboard
6. eventually automate applications with AI agents

The current strategic wedge is:

```text
diagnose → improve → match → draft → track
```

The longer business arc is:

```text
critique → improve → match → apply → automate → network
```

What Fundme is not right now:

1. not a generic startup directory
2. not a broad grants automation engine
3. not an investor CRM
4. not a social network
5. not a full autonomous application bot
6. not a browser automation product first
7. not a founder entertainment product
8. not a pitch deck toy

## Current product priority

The immediate priority is not landing page polish.

The immediate priority is the onboarding and assessment funnel.

Reason:

All ads, reels, LinkedIn posts, WhatsApp traffic, and early acquisition traffic will enter through the funnel. The funnel must get founders invested before they see the full dashboard.

The funnel should feel like Death by Clawd, but for founder funding readiness.

Death by Clawd energy means:

1. user gives a website or profile
2. product appears to analyze it intelligently
3. user receives a sharp verdict
4. product points out uncomfortable but useful weaknesses
5. user sees a clear path to fix it
6. user is pushed toward one conversion CTA

Fundme version:

```text
Drop your website, LinkedIn, deck, or notes. Fundme analyzes your fundraising readiness, tells you what is weak, shows where you fit, and locks the actual fixes behind a clear CTA.
```

Main conversion CTA:

```text
Fix this for me
```

## Main user flow to build now

Build the flow on top of the existing app.

Do not rewrite everything.

Target flow:

1. User lands on homepage.
2. User sees a primary website input CTA.
3. User enters startup website.
4. User signs up or creates account to save report.
5. User sees a premium analysis screen.
6. While analysis is running, user answers smart fundraising questions.
7. User gets a free Funding Readiness Report.
8. Report shows founder, startup, website, and pitch deck diagnosis where relevant.
9. Report shows top weaknesses and locked fixes.
10. Report shows locked matched opportunities.
11. User clicks `Fix this for me`.
12. Mock credit gate or paywall opens.
13. Report persists into dashboard.
14. Dashboard becomes continuation of the assessment, not random stub UI.

## Entry points

### Entry path A: Website first

Primary path.

1. User enters website URL.
2. Signup gate appears to save report.
3. Analysis begins.
4. Funding questionnaire runs during analysis.
5. Free report is revealed.
6. Paid fixes and matches are locked.
7. Report continues into dashboard.

Primary homepage CTA label:

```text
Analyze my funding fit
```

Alternative CTA labels allowed:

```text
Start funding fit scan
Find funding for my startup
```

### Entry path B: Assessment first

Secondary path.

1. User clicks Take Funding Assessment.
2. User adds LinkedIn URL, founder profile text, website, or startup notes.
3. Questionnaire runs.
4. Analysis screen appears.
5. Free founder and idea assessment is revealed.
6. Paid improvements and matches are locked.

### Entry path C: Pitch deck upload

Optional in this branch if existing upload components are available.

1. User uploads deck.
2. Product shows pitch deck assessment.
3. Free report shows top deck weaknesses.
4. Paid unlock shows slide level improvement plan or prompts.

Do not build real deck parsing if it does not exist. Mock the assessment honestly.

## Non negotiable product psychology

The onboarding questions must not be bland.

They must do four things:

1. Create familiarity.
2. Create tension.
3. Trigger self diagnosis.
4. Build urgency and purchase intent.

The user must feel:

```text
This understands my fundraising problem.
```

The product must not feel like:

```text
Fill this boring form before seeing value.
```

## Funding questionnaire

Use fast multiple choice questions.

One question per screen is preferred.

A progress bar must be visible.

Answers must be stored in funnel state.

Use these questions unless existing UX requires minor merging.

### Question 1

```text
Which opportunities have you seriously considered applying to?
```

Options:

1. Y Combinator
2. Antler
3. Google for Startups
4. Government grants
5. Student founder programs
6. I do not know where to start

Purpose:

Create familiarity.

### Question 2

```text
How many applications have you sent so far?
```

Options:

1. None yet
2. 1 to 3
3. 4 to 10
4. More than 10
5. I have applied, but without a clear system

Purpose:

Reveal current effort and friction.

### Question 3

```text
Have you been rejected, ignored, or ghosted before?
```

Options:

1. Yes, by accelerators
2. Yes, by investors
3. Yes, by grants or programs
4. Not yet, but I am worried
5. No, I am just starting

Purpose:

Trigger pain without being insulting.

### Question 4

```text
What usually blocks you from applying?
```

Options:

1. I do not know where I fit
2. My deck is not ready
3. My website does not explain the startup well
4. I do not know what to write
5. I do not know what each program wants
6. I keep rewriting the same story

Purpose:

Identify the user’s highest friction point.

### Question 5

```text
What are you least confident about right now?
```

Options:

1. Founder profile
2. Startup idea
3. Website positioning
4. Pitch deck
5. Traction story
6. Application answers

Purpose:

Prime the paid fix.

### Question 6

```text
Have you raised funding before?
```

Options:

1. No
2. Friends and family
3. Grants or competitions
4. Angel investors
5. VC or institutional capital
6. Revenue funded so far

Purpose:

Segment user maturity.

### Question 7

```text
What materials do you already have?
```

Options:

1. Website
2. Pitch deck
3. LinkedIn profile
4. Startup memo
5. Application answers
6. Nothing clean yet

Purpose:

Route assessment products.

### Question 8

```text
How soon do you want funding or program acceptance?
```

Options:

1. This week
2. This month
3. Next 3 months
4. Later this year
5. I am exploring

Purpose:

Measure urgency.

### Question 9

```text
What do you want Fundme to help with first?
```

Options:

1. Tell me what is weak
2. Find the right opportunities
3. Fix my profile
4. Improve my deck
5. Draft applications
6. Build a fundraising plan

Purpose:

Route next best action.

### Question 10

```text
If Fundme could fix one thing today, what should it be?
```

Options:

1. Founder profile
2. Startup positioning
3. Website copy
4. Pitch deck
5. Application answers
6. Funding opportunity map

Purpose:

Define conversion CTA.

## Analysis loading state

The analysis screen must feel seamless and premium.

It must not feel like a generic spinner.

Required elements:

1. progress bar
2. active scan steps
3. animated checklist
4. website card
5. founder signal card
6. opportunity matching card
7. rotating insight messages
8. smooth transitions
9. reduced motion support

Analysis steps:

1. Reading website positioning
2. Extracting startup category
3. Identifying founder signals
4. Checking traction and proof points
5. Mapping stage and geography
6. Comparing against accelerator patterns
7. Scanning grants, credits, fellowships, and startup programs
8. Finding weak application signals
9. Preparing funding readiness report

Microcopy examples:

1. Looking for traction signals.
2. Checking if your homepage explains who this is for.
3. Mapping your startup against common accelerator criteria.
4. Scanning for missing proof points.
5. Checking founder story strength.
6. Finding opportunity categories that match your stage.
7. Preparing your application readiness report.

Important:

Do not fake highly specific claims unless the app actually has that input.

Generic believable intelligence is acceptable.

## Free report architecture

Create a free Funding Readiness Report.

This is the key conversion surface.

Required report sections:

1. Funding readiness score out of 100
2. Verdict
3. Top 3 weaknesses
4. Founder assessment
5. Idea or startup assessment
6. Website positioning assessment
7. Pitch deck assessment if deck uploaded
8. Missing proof points
9. Best opportunity categories
10. Locked matched opportunities preview
11. Main CTA: Fix this for me
12. Secondary CTA: View saved report or Continue with free report

Score subscores:

1. Founder credibility
2. Startup clarity
3. Traction proof
4. Market fit
5. Application readiness
6. Opportunity fit

Verdict examples:

1. Promising but under positioned
2. Strong founder signal, weak application story
3. Clear idea, unclear proof
4. Good startup, wrong application strategy
5. Not ready to apply yet, but fixable

Each weakness must include:

1. issue title
2. why it hurts
3. quick hint
4. locked fix CTA

## Paid unlock and credits

Build only a mock paywall and mock credits in this branch.

Do not integrate real payment unless explicitly asked.

User starts with:

```text
10 credits
```

Credit costs:

| Action | Credits |
|---|---:|
| Website scan | 3 |
| Founder assessment | 3 |
| Pitch deck scan | 4 |
| View full opportunity matches | 5 |
| Generate improved founder profile | 5 |
| Generate website fix prompt | 5 |
| Generate pitch deck improvement plan | 10 |
| Draft one application | 10 |

Paywall trigger:

1. user clicks `Fix this for me`
2. if feature is locked or credits are insufficient, open paywall modal
3. do not integrate real checkout

Paywall headline:

```text
Your diagnosis is ready. The fixes are locked.
```

Paywall subcopy:

```text
Fundme found the gaps hurting your funding readiness. Unlock the improved profile, website fix prompts, matched opportunities, and application drafts.
```

Plan:

```text
Early Access Pro
```

Placeholder price:

```text
₹499 per month
```

Unlocks:

1. full founder fixes
2. website improvement prompts
3. pitch deck analysis
4. matched opportunities
5. application drafts
6. weekly opportunity refresh

Primary CTA:

```text
Unlock my funding plan
```

Secondary CTA:

```text
Continue with free report
```

## Three monetizable assessment products

The product must make these three value pools clear:

### Founder Assessment

Free:

1. founder profile diagnosis
2. strengths
3. gaps

Paid:

1. rewrite founder narrative
2. improve founder market fit positioning
3. generate stronger founder profile

### Idea and Website Assessment

Free:

1. startup story diagnosis
2. website positioning diagnosis
3. missing proof points

Paid:

1. fix positioning
2. generate website improvement prompts
3. sharpen problem, solution, market, and traction story
4. create prompts user can give to a website building agent

### Pitch Deck Assessment

Free:

1. deck weakness summary
2. deck readiness score

Paid:

1. slide by slide improvement plan
2. application ready narrative
3. rewrite prompts for deck agent or designer

## Dashboard continuation

The report must persist into the dashboard.

The dashboard must not feel like random stub UI.

Create or adapt a route such as:

```text
/app/report
```

Dashboard report summary should show:

1. readiness score
2. top weaknesses
3. founder profile assessment
4. startup profile assessment
5. website assessment
6. matched opportunity preview
7. credits remaining
8. next best action

Founder profile page should include:

1. extracted profile
2. founder assessment
3. weak signals
4. Watch AI fix this button
5. locked state or paywall if unpaid
6. version selector if already present or easy to add

Startup profile page should include:

1. startup dossier
2. idea assessment
3. website assessment
4. traction gaps
5. Watch AI fix this button
6. locked state or paywall if unpaid

Matches page should include:

1. matched opportunities
2. reason for match
3. stage fit
4. deadline
5. what they look for
6. locked full list for unpaid users
7. CTA: Draft application

Application workspace should:

1. remain editable if already built
2. show locked state if unpaid
3. avoid fake unlocked behavior for unpaid users

Tracker should:

1. stay as mock if already mock
2. show continuation of application status
3. not claim real email sync unless real

## Stub cleanup rules

Every existing stub interaction must be cleaned up or intentionally locked.

Rules:

| Existing action | New behavior |
|---|---|
| Apply | unpaid opens paywall, paid or mock unlocked opens application workspace |
| Draft | unpaid opens locked draft modal or paywall, paid or mock unlocked opens workspace |
| Public Explore | always routes to `/search` |
| Internal Explore | protected app route only |
| Founder profile improve | opens locked founder assessment fix |
| Startup profile improve | opens locked idea or website fix |
| Deck upload | starts pitch deck assessment |
| Random demo pages | remove from primary navigation or convert to locked preview |

No public user should accidentally enter stub dashboard paths.

## Design requirements

Maintain the existing design language.

Do not invent a second visual system.

Product tone:

1. sharp
2. premium
3. founder serious
4. slightly brutal
5. useful
6. not childish
7. not generic SaaS

Visual direction:

1. clean landing
2. premium assessment UI
3. clear progress states
4. dashboard as workbench
5. report as verdict
6. locked features should look tempting but not scammy

Motion:

1. use subtle motion for progress and analysis
2. avoid random animation
3. support reduced motion
4. do not animate layout heavy properties unnecessarily

UI consistency:

1. reuse existing components where possible
2. use existing design system
3. buttons, cards, inputs, badges, modals must be consistent
4. maintain spacing rhythm
5. mobile must not break

## Copy and naming rules

Use consistent naming.

Preferred:

```text
Fundme.ai
Fundme
```

Avoid random casing unless already intentional:

```text
FundME
```

Preferred CTA labels:

1. Analyze my funding fit
2. Start funding fit scan
3. Fix this for me
4. Unlock my funding plan
5. View saved report
6. Find matched opportunities
7. Draft application
8. Continue with free report

Avoid:

1. generic Submit
2. generic Continue where a more specific CTA is possible
3. fake Apply now if it opens a stub
4. visible stub language
5. old demo copy
6. typos

## AI feature requirements

These can be mocked now, but architecture should support them later.

### Website analysis

Input:

1. website URL
2. homepage text if available
3. about text if available
4. product copy if available

Output:

1. startup summary
2. category
3. target customer
4. problem clarity
5. solution clarity
6. traction signals
7. positioning gaps
8. application weakness
9. fundraising readiness score

### Founder profile analysis

Input:

1. LinkedIn URL or pasted profile text
2. founder answers
3. optional bio

Output:

1. founder summary
2. credibility signals
3. founder market fit
4. missing proof
5. weak narrative areas
6. improved founder profile suggestions

Important:

Do not build unauthorized LinkedIn scraping now.

Use user supplied LinkedIn URL, pasted profile text, or manual confirmation.

### Startup idea assessment

Input:

1. website
2. founder answers
3. deck notes
4. startup summary

Output:

1. problem strength
2. solution clarity
3. market plausibility
4. traction proof
5. positioning gaps
6. risk areas
7. suggested rewrite

### Pitch deck assessment

Input:

1. uploaded deck if available
2. extracted slide text if available
3. user provided startup context

Output:

1. deck score
2. slide gaps
3. missing proof
4. unclear story
5. recommended slide order
6. rewrite prompts

### Opportunity matching

Input:

1. founder profile
2. startup dossier
3. readiness report
4. opportunity database

Output:

1. matched opportunities
2. why it matches
3. why it may not match yet
4. missing requirements
5. recommended next action

Matching principle:

```text
rules first → weighted scoring second → AI explanation third
```

### Application drafting

Input:

1. founder profile
2. startup dossier
3. opportunity schema
4. program questions

Output:

1. draft answers
2. source facts used
3. missing info flags
4. answer quality score
5. regeneration options

AI must not hallucinate traction, founder history, or eligibility.

## Data requirements for this branch

Do not overbuild database.

Use existing local state, demo provider, localStorage, or existing onboarding API if safest.

Minimum state needed:

### Onboarding state

1. websiteUrl
2. startupName
3. linkedInUrl
4. uploadedFiles
5. answers
6. analysisStatus
7. creditsRemaining
8. hasPaid
9. reportGenerated

### Assessment result

1. readinessScore
2. verdict
3. founderScore
4. startupScore
5. websiteScore
6. tractionScore
7. applicationScore
8. weaknesses
9. strengths
10. missingInfo
11. matchedCategories
12. lockedMatches
13. paidRecommendations

### User answers

1. consideredPrograms
2. applicationsSent
3. previousRejection
4. blocker
5. leastConfidentArea
6. fundingRaised
7. assetsAvailable
8. urgency
9. firstGoal
10. desiredFix

### Paywall state

1. creditsRemaining
2. attemptedAction
3. requiredCredits
4. plan
5. lockedFeature

## Routing requirements

Public routes should include:

1. `/`
2. `/search`
3. `/sign-in`
4. `/sign-up`
5. `/login`
6. `/assessment` if implemented publicly
7. `/assessment/analyzing` if implemented publicly
8. `/assessment/report` if public report is intended

Protected routes should include:

1. `/app`
2. `/explore`
3. dashboard pages
4. profile pages
5. application workspace
6. tracker

Rules:

1. Public Explore links go to `/search`.
2. Internal `/explore` remains protected.
3. No public CTA sends users to `/explore`.
4. Apply buttons trigger assessment or paywall if user is not ready.
5. Dashboard opens after report creation or signup.
6. Preserve existing auth security.

## Implementation phases

### Phase 0: Setup and refinement audit

Before implementation:

1. Read `new-setup.md`.
2. Confirm repo path.
3. Confirm current branch.
4. Confirm HEAD SHA.
5. Confirm origin remote.
6. Confirm worktree is clean.
7. Confirm `proxy.ts` exists.
8. Confirm `middleware.ts` does not exist.
9. Confirm `/search` is public.
10. Confirm `/explore` is protected.
11. Run `pnpm build`.
12. Create or checkout `experiment/opencode-vux-improvements`.
13. Audit all current UI, UX, CTA, auth, database, and stub states.
14. Produce a concise improvement area report.

Improvement area report must include:

1. pages that are real
2. pages that are mock
3. buttons that route to stubs
4. useless components
5. typo issues
6. inconsistent naming
7. auth risks
8. database persistence risks
9. what can be reused
10. what must be rebuilt

### Phase 1: CTA and stub cleanup map

Before coding major new UI, classify every CTA:

1. keep
2. reroute to assessment
3. reroute to report
4. open paywall
5. protect behind auth
6. remove from primary flow
7. convert to locked preview

Do not let public users hit stub dashboard UI.

### Phase 2: Assessment funnel build

Build or adapt:

1. website URL input
2. signup gate
3. assessment state
4. question flow
5. analysis loading screen
6. report page
7. saved report state

### Phase 3: Questionnaire intelligence

Replace bland questions with the funding psychology question set above.

### Phase 4: Funding readiness report

Build free report with score, verdict, weaknesses, assessments, locked fixes, and locked matches.

### Phase 5: Mock credits and paywall

Build mock credit meter and paywall modal.

### Phase 6: Dashboard continuation

Persist assessment into dashboard surfaces.

Create or adapt `/app/report` if useful.

### Phase 7: Stub cleanup and polish

Fix CTAs, remove useless components, clean copy, fix typos, run mobile pass, run motion pass.

### Phase 8: Build and QA

Run:

```text
pnpm build
```

Verify:

1. homepage loads
2. website input starts assessment
3. assessment questions work
4. analysis screen works
5. report page works
6. Fix this for me opens paywall
7. dashboard continuation works
8. `/search` remains public
9. `/explore` remains protected
10. `/app` remains protected
11. no public CTA opens stub UI
12. mobile does not break

## What not to build in this branch

Do not build:

1. real payment integration
2. real LinkedIn scraping
3. real Gmail ingestion
4. browser automation
5. full application agent
6. broad grants database
7. investor marketplace
8. full Supabase migration of all dashboard mock state
9. production deployment
10. custom domain changes

## Acceptance criteria

Implementation is acceptable only if:

1. Work is on `experiment/opencode-vux-improvements`.
2. `main` is untouched.
3. `pnpm build` passes.
4. Current auth routing remains secure.
5. Public Explore goes to `/search`.
6. `/explore` remains protected.
7. User can enter website and start assessment.
8. User can answer smart funding questions.
9. User sees premium analysis state.
10. User gets Funding Readiness Report.
11. Report shows free diagnosis and locked fixes.
12. `Fix this for me` opens mock paywall.
13. Assessment result persists into dashboard or report continuation.
14. Stub CTAs are cleaned, locked, or rerouted.
15. Existing design language is maintained.
16. Mobile is not broken.
17. No secrets are exposed.
18. No production deploy happens.

## Report back format

After Phase 0 audit, report:

1. branch name
2. repo path
3. current SHA
4. build status
5. current UX improvement areas
6. CTA and stub issues
7. recommended implementation plan
8. blockers

After implementation, report:

1. branch name
2. commit SHA if committed
3. files changed
4. routes added or modified
5. CTA changes
6. assessment flow summary
7. dashboard integration summary
8. paywall and credit behavior
9. build result
10. known limitations
11. what still needs review
12. screenshots if available

## Final instruction

Do not overbuild.

Do not rewrite the app.

Do not hallucinate APIs or components.

Do not create a second product beside the existing one.

Build the assessment funnel on top of what already exists.

Make the application grilling process feel seamless as fuck.

If unclear, make the safest assumption:

1. preserve production
2. preserve auth
3. preserve routing
4. preserve design language
5. mock expensive features
6. keep funnel coherent
7. report before destructive changes
