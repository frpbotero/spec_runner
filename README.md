# runner_spec

Multi-agent CLI for building specs on projects **in active development**.

Inspired by [reversa](https://github.com/sandeco/reversa) — but instead of documenting existing code, `runner_spec` interrogates the developer to define standards as the project evolves.

## How it works

```
spectr analyze <project-path>   →  Scout → Archaeologist → Detective → .spectr/questions.md
spectr generate <project-path>  →  Writer → Reviewer → specs/*.md
```

| Phase | Agent | Job |
|-------|-------|-----|
| 1 | **Scout** | Maps structure, detects stack, finds existing conventions |
| 2 | **Archaeologist** | Deep-dives each domain: patterns, inconsistencies, gaps |
| 3 | **Detective** | Generates targeted questions based on what was found |
| 4 | **Writer** | Reads your answered questions → prescriptive spec files |
| 5 | **Reviewer** | Validates consistency across all generated specs |

## Install

```bash
git clone https://github.com/fbotero317/runner_spec.git
cd runner_spec
npm install
npm run build
ln -s $(pwd)/dist/bin/spectr.js ~/.local/bin/spectr
chmod +x ~/.local/bin/spectr
```

> Requires `ANTHROPIC_API_KEY` exported in your shell.

## Usage

```bash
# Step 1 — analyze your project (runs Scout + Archaeologist + Detective)
spectr analyze /path/to/your/project

# Step 2 — open the generated file and fill in your answers
vim /path/to/your/project/.spectr/questions.md

# Step 3 — generate spec files from your answers
spectr generate /path/to/your/project
```

### Output

```
/path/to/your/project/
  .spectr/
    questions.md      ← answer these
    analysis.json     ← cached analysis (reused by generate)
    review.md         ← Reviewer's consistency notes
  specs/
    auth.md           ← one file per domain
    api-design.md
    database.md
    ...
```

## Example questions.md

```markdown
## Domain: Authentication
> JWT guard exists but no refresh strategy found

### Q1: Token Refresh Strategy
**Context**: `src/auth/guards/jwt.guard.ts` — no /auth/refresh endpoint found
**Why it matters**: Token expiry handling affects all authenticated flows
**Question**: How should token expiry be handled?

**Answer**:
```
Dedicated /auth/refresh endpoint using httpOnly cookie refresh tokens, 7-day expiry.
```
```

## Requirements

- Node.js 20+
- An `ANTHROPIC_API_KEY` (uses `claude-sonnet-4-6`)

## License

MIT
