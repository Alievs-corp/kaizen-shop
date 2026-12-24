# Contributing to Kaizen Shop

Rules for anyone, human or agent, working in this repository. They are not suggestions. A change that violates them is rejected in review even if the code is otherwise correct.

Kaizen Shop is an anime merchandise store and community platform for Azerbaijan: a Next.js storefront and admin panel, and a Spring Boot REST API. Shoppers browse, order, collect bonuses, open Mystery Boxes, vote on the wishlist and join Kaizen events; the team runs everything from the admin panel. The platform is meant to grow into a wider Kaizen ecosystem, so every feature lives in its own module behind the API.

---

## 1. Code only: no comments

**Source files contain code and nothing else.**

- No comments of any kind: no `//`, `/* */`, `/** */`, `#`, `<!-- -->`, no JSDoc, no Javadoc, no `TODO`, no commented-out code
- Names carry the meaning. If something needs a comment to be understood, rename it or extract a function
- `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` and `eslint-disable` are forbidden. Fix the cause
- Documentation lives in `docs/` and in pull request descriptions, never in source
- CI fails on comments in `apps/*/src` (`pnpm check:no-comments`)

---

## 2. Design lock

**The visual language is fixed by `docs/design-spec.md` and `docs/motion-system.md`.** Read both before touching any UI.

- Every colour comes from the tokens in `apps/web/src/styles/tokens.css`. A hex, `rgb()` or `hsl()` literal anywhere else fails CI (`pnpm check:design`)
- **No gradients.** Depth comes from flat cel-shading: a second solid tone with a hard edge
- **No emoji** anywhere in the product. Icons come from Iconsax (`iconsax-reactjs`) only, never another icon set
- On screens narrower than 1024px the header has no navigation menu. Navigation is the bottom tab bar
- Motion follows `docs/motion-system.md`: transform and opacity only, shared primitives from `apps/web/src/components/motion`, `prefers-reduced-motion` respected
- A pull request that changes an existing pattern is a design change. Open an issue labelled `type: design-change` and get the lead's approval first
- A UI pull request attaches desktop (1440px) and mobile (390px) screenshots

---

## 3. Git workflow

**Every task follows this sequence. No exceptions.**

```bash
git checkout main
git pull origin main
git checkout -b <type>/<short-description>
git push -u origin <branch>
gh pr create --base main --title "..." --body-file <file>
```

### Branch naming

`<type>/<kebab-case-description>` with type one of `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `perf`. Good: `feat/cart-checkout-flow`. Bad: `new-stuff`, `diana-branch`, `fix2`.

### Commits

Conventional Commits, in English: `<type>(<scope>): <imperative subject>` with a body that explains why. No period at the end of the subject. No tool or AI attribution lines. Never use `--no-verify`.

### Pull requests

Every pull request must:

1. Link its issue with `Closes #123` or `Part of #123`
2. Carry one `type:` label, at least one `area:` label and one `priority:` label
3. Pass CI
4. Describe what was verified, with the commands that were run
5. Name what was deliberately not done

### Merging

- Merge only when `CI complete` is green. Never merge a red pipeline
- Squash merge. Delete the branch after merge
- If CI fails, fix the cause. Do not disable or skip a check
- The lead reviews pull requests that touch payments, auth, database migrations or the design tokens

---

## 4. Code standards

### Money

**Never use floating point for money.** The API sends money as a decimal string (`"12.50"`), currency `AZN`. Java uses `BigDecimal`. Prices, totals, discounts, bonuses, commissions and refunds are computed on the server; the client only displays them.

### API (`apps/api`)

- Java 21, Spring Boot, Gradle, PostgreSQL, Redis, Liquibase
- One package per domain module under `az.kaizenshop`. A module talks to another through its service, never through its repository
- Every schema change is a new Liquibase changeset with a rollback. `ddl-auto` stays off. Never edit a changeset that is already on `main`
- Every response uses the `ApiResponse<T>` envelope: `{ success, message, data }`
- Every payment mutation is idempotent and keyed
- Every privileged action is written to the audit log
- Stock is reserved at checkout and released on payment failure or timeout
- Secrets come from the environment. Nothing secret is committed

### Web (`apps/web`)

- Next.js App Router, React Server Components by default, TypeScript `strict` and `noUncheckedIndexedAccess`
- No `any`. Use `unknown` and narrow
- Every user-visible storefront string goes through `next-intl`. Languages: Azerbaijani (default), Russian, English. A key added to one message file is added to all three
- Public pages render on the server so search engines receive complete HTML
- Tokens stay in httpOnly cookies. Browser code never sees a JWT

### Admin (`apps/web/src/app/admin`)

- shadcn/ui components, RTK Query for server state
- Every list has search, filters, sorting, pagination and CSV export; every form validates on the client and on the server
- Desktop first, usable down to tablet width
- Admin copy is Azerbaijani

### Testing

- Money arithmetic, order state transitions, bonus ledger, idempotency, stock reservation and permission checks are not optional to test
- A skipped test is a bug nobody filed

---

## 5. Working with issues

Work is tracked on the **Kaizen Shop** GitHub Project as epics with sub-issues.

- Pick a sub-issue assigned to you, not an epic
- One issue, one branch, one pull request
- If an issue says it is blocked by another, start with the unblocked part and agree the API contract in the issue thread
- Issues labelled `status: needs-decision` are blocked on the lead. Do not implement around them
- Ask the lead in the issue thread when something is unclear. Do not guess on payments, auth, money rules or the design

---

## 6. Assets and tools

- Visual assets may be generated in a browser signed in with your own Google account (Gemini for images, Google Flow with the Veo models for video). Signing in to such services with Google is allowed
- Every contributor may install whatever tools a task needs
- Generated art must be original. Never reproduce characters, logos or art from existing anime, games or brands
- Commit only optimised files (WebP or AVIF images, compressed video) under `apps/web/public`
- Never paste secrets, customer data or private keys into a generator

---

## 7. For agents

- Read this file, `docs/architecture.md`, `docs/design-spec.md` and `docs/motion-system.md` before starting
- Never commit to `main`
- Never write a comment, in any language, in any file under `apps/`
- Never claim something works without running it. "Typecheck passes" means you ran it and saw it pass
- Report what failed as plainly as what succeeded
- When a rule here conflicts with a habit, the rule wins
