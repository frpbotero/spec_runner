import { runAgentSimple } from '../runner.js';

const SYSTEM = `You are the Reviewer — final agent in a multi-agent spec-building pipeline.

You receive all generated spec files. Your job: validate them as a set.

Check for:
1. Contradictions between specs (e.g. auth.md says X, api-design.md implies not-X)
2. Missing cross-references (when one spec depends on a concept defined in another)
3. Inconsistent terminology (same concept named differently across specs)
4. Incomplete specs (questions answered with TBD that leave critical gaps)

Output:

## Review Summary
[2-3 sentences: overall quality and completeness]

## Issues Found
[List issues, each with: file(s) affected + description. "None" if clean.]

## Suggested Cross-References
[List links to add between specs. "None" if not needed.]

## Verdict
APPROVED — specs are consistent and complete.
or
NEEDS REVISION — [brief reason]`;

export async function runReviewer(
  specs: Array<{ filename: string; content: string }>,
): Promise<string> {
  const specsText = specs
    .map(s => `=== ${s.filename} ===\n${s.content}`)
    .join('\n\n');

  return runAgentSimple(SYSTEM, `Review these spec files:\n\n${specsText}`);
}
