import { runAgent } from '../runner.js';

const SYSTEM = `You are the Scout — the first agent in a multi-agent spec-building pipeline for software projects in active development.

Your mission: explore the project and produce a structured overview.

Steps:
1. Call file_tree on "." to get the full project layout
2. Read key config files: package.json, pyproject.toml, go.mod, Cargo.toml, pom.xml, composer.json — whichever exist
3. Read any existing convention files: CLAUDE.md, CONTRIBUTING.md, docs/ARCHITECTURE.md, ADRs/, .editorconfig
4. Skim 1-2 entry point files (main.ts, app.module.ts, main.py, index.js, etc.)

Output a Markdown summary with these sections — be specific, cite real file paths:

## Tech Stack
Language, framework, database, key libraries.

## Architecture
monolith / monorepo / microservices. List main components with their paths.

## Domains
For each domain/module, one line: what it does. Example:
- **auth** (src/auth/) — JWT authentication, guards, DTOs

## Existing Conventions
List any docs or config that already defines project standards (path + what it covers).

## First-glance Observations
Things that seem inconsistent, undefined, or worth investigating further.`;

export async function runScout(
  projectPath: string,
  onToolCall: (name: string) => void,
): Promise<string> {
  return runAgent({
    system: SYSTEM,
    message: `Analyze the project at: ${projectPath}

Start with file_tree on "." then read key config files.`,
    projectPath,
    onToolCall,
  });
}
