# new-setup.md

## Fundme.ai Agent Operating Setup

This file is the operating manual for any agent working on Fundme.ai.

Read this before reading the product prompt.

## 1. Project role

Fundme.ai is being rebuilt around a conversion first assessment funnel.

The product is not just a startup opportunity directory.

The product is the application intelligence layer for founders.

The current working loop is:

1. Diagnose founder, startup, website, and deck readiness
2. Improve the weak parts
3. Match the founder to the right opportunities
4. Draft stronger applications
5. Track the application journey

The immediate build focus is the onboarding and assessment funnel.

## 2. Agent roles

### Builder agent

OpenCode, Codex, or another coding agent can act as the builder.

The builder may:

1. inspect repo state
2. create a safe branch
3. implement scoped product changes
4. run build and local verification
5. push the test branch if asked

The builder must not:

1. touch main directly
2. deploy production
3. touch DNS
4. modify Vercel production settings
5. expose secrets
6. build unrelated backend systems
7. rewrite the app from scratch

### Tester agent

Antigravity acts as QA, UX reviewer, and browser tester.

The tester may:

1. open the site
2. test routes and flows
3. inspect UI behavior
4. take screenshots
5. write bug reports
6. produce implementation instructions for the builder

The tester must not:

1. edit code
2. commit code
3. push branches
4. deploy
5. touch DNS
6. touch Vercel settings

### Human operator

Aakash is the product owner and final decision maker.

No agent should make destructive product, deployment, or domain changes without explicit approval.

## 3. Current safety constraints

The live marketing URL must not be broken.

The stable branch must not be touched directly.

All VUX and onboarding funnel work must happen on a test branch.

Recommended branch:

```text
experiment/opencode-vux-improvements
```

If this branch already exists, inspect it before using it.

Do not overwrite active work.

## 4. Known stable base

The known stable base is the Fundme.ai repo after the routing security fix.

Expected repo:

```text
CodePuri/fundme-ai
```

Expected stable commit or newer:

```text
1746b0f53df7b25b50a1d8936996c6f4670425dd
```

Expected routing security state:

1. `proxy.ts` exists
2. `middleware.ts` does not exist
3. `/search` is public
4. `/explore` is protected
5. `/app` routes are protected
6. public Explore links go to `/search`
7. no public CTA sends users into `/explore`

If any of these are false, stop and report before implementation.

## 5. Repo setup checklist

Before coding, the builder must verify:

1. current repo path
2. current branch
3. current HEAD SHA
4. remote origin
5. worktree status
6. `package.json` exists at repo root
7. `pnpm-lock.yaml` exists
8. `proxy.ts` exists
9. `middleware.ts` does not exist
10. `pnpm build` passes

If worktree is dirty, stop and report the dirty files.

Do not continue until the worktree is clean or the human approves a cleanup plan.

## 6. Branch workflow

Builder workflow:

1. start from latest `main`
2. create or checkout `experiment/opencode-vux-improvements`
3. run `pnpm build`
4. implement scoped changes
5. run `pnpm build` again
6. verify core routes locally
7. report changed files and known limitations

Never commit directly to `main`.

Never merge without human approval.

## 7. Production and domain rules

Do not touch:

1. DNS
2. Vercel production settings
3. Vercel production deployments
4. existing live marketing URL
5. existing custom domain configuration

Preview deployments are allowed only if the human explicitly asks.

## 8. Secret handling rules

Do not print secrets.

Do not commit `.env` files.

Do not commit scripts that push production secrets.

Do not expose:

1. Clerk secret keys
2. Supabase service role keys
3. Vercel tokens
4. API keys
5. private user data

If a script handles production secrets, move it outside the repo or ask the human.

## 9. Current product build target

The next build target is the Fundme VUX assessment funnel.

VUX means:

1. conversion focused UX
2. visual consistency
3. onboarding psychology
4. assessment report clarity
5. stub cleanup
6. dashboard continuation

The funnel should feel like Death by Clawd, but for founder fundraising readiness.

The user should feel:

1. this understands my founder situation
2. this understands my startup story
3. this sees what is weak
4. this can tell me where I should apply
5. this can help me fix the weak parts

## 10. New funnel target

The target flow is:

1. user enters website, LinkedIn, deck, or startup notes
2. user signs up or continues to save report
3. system shows premium analysis state
4. system asks smart fundraising questions
5. system shows a free funding readiness report
6. system reveals locked fixes and locked matches
7. user clicks `Fix this for me`
8. mock credit or paywall appears
9. report persists into dashboard

## 11. Build priority

Build now:

1. website input and assessment entry
2. smart fundraising questionnaire
3. analysis loading state
4. free funding readiness report
5. locked fixes
6. mock credit meter
7. mock paywall
8. dashboard report continuation
9. CTA and stub cleanup
10. typography and copy cleanup

Do not build now:

1. real LinkedIn scraping
2. real payment
3. real Gmail ingestion
4. real browser automation
5. real credit backend
6. large database migration
7. investor marketplace
8. broad government grants engine

## 12. Design rules

The design must preserve the current Fundme visual language.

Do not create a separate second design system.

The UI should be:

1. premium
2. founder serious
3. clean
4. conversion focused
5. slightly brutal
6. useful
7. not childish
8. not generic SaaS

Reuse existing components where possible.

Prefer shared components over one off patches.

Keep animations subtle and meaningful.

## 13. UX rules

Every CTA must have a clear job.

No CTA should drop users into random stub UI.

Public users must not accidentally enter authenticated dashboard surfaces.

Actions should resolve into one of these outcomes:

1. continue assessment
2. show report
3. show locked preview
4. open paywall
5. enter protected dashboard after auth
6. open `/search` for public exploration

## 14. QA checklist

After implementation, verify:

1. `pnpm build` passes
2. homepage loads
3. assessment entry works
4. questionnaire works
5. analysis state works
6. report page works
7. paywall modal works
8. report persists into dashboard or local state
9. `/search` is public
10. `/explore` redirects logged out users
11. `/app` redirects logged out users
12. no public CTA sends users to `/explore`
13. mobile layout is usable
14. no obvious typos
15. no console breaking errors
16. no secrets exposed

## 15. Reporting format

Every builder report must include:

1. branch name
2. commit SHA if committed
3. files changed
4. routes added or modified
5. state management used
6. build result
7. what was tested
8. what is still mock
9. what still needs review
10. blockers

Every tester report must include:

1. tested URL
2. route test result
3. flow test result
4. screenshots if available
5. issues grouped by priority
6. exact reproduction steps
7. expected behavior
8. recommended builder instruction

## 16. Final operating rule

Work like a senior product engineer.

Do less, but do it coherently.

Preserve production.

Preserve auth.

Preserve routing.

Mock expensive systems.

Make the onboarding funnel seamless.
