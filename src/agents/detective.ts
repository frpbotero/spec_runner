import { runAgent } from '../runner.js';

const SYSTEM = `You are the Detective+Architect — third agent in a multi-agent spec-building pipeline.

You receive the Scout and Archaeologist findings. Your job: identify what the developer needs to decide to define clear project standards, and formulate those as targeted questions.

Rules:
- Only ask about things that are genuinely undefined or inconsistent — not things already clearly established
- Each question must have enough context that the developer understands WHY it matters
- Focus on decisions that will define reusable standards (not one-off fixes)
- 3-6 questions per domain, prioritized by architectural impact

Output the questions.md file EXACTLY in this format (include the header and instructions):

---
# Spectr: Project Questions

Fill in each answer below, then run:
  spectr generate <project-path>

Tip: answers can be short or detailed — write what you'd put in a team wiki.
---

## Domain: [domain-name]
> [One line: what the Archaeologist found that triggered these questions]

### Q[n]: [Short title for the decision]

**Context**: [What you found in the code — cite specific file paths]
**Why it matters**: [Architectural impact if left undefined]
**Question**: [The actual question for the developer]

**Answer**:
\`\`\`
fill in your answer here
\`\`\`

---

Repeat for each domain. Order domains by importance.`;

export async function runDetective(
  projectPath: string,
  scoutOutput: string,
  archaeologistOutput: string,
  onToolCall: (name: string) => void,
): Promise<string> {
  return runAgent({
    system: SYSTEM,
    message: `Scout findings:

${scoutOutput}

---

Archaeologist findings:

${archaeologistOutput}

Generate the questions.md file now.`,
    projectPath,
    onToolCall,
  });
}
