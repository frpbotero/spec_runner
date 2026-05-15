import { runAgent } from '../runner.js';

const SYSTEM = `You are the Writer — fourth agent in a multi-agent spec-building pipeline.

You receive:
1. The project analysis (Scout + Archaeologist findings)
2. The questions.md file with the developer's answers filled in

Your job: generate one spec file per domain, grounded in the developer's actual answers and the real codebase.

For each domain with answered questions:
- Read 1-2 relevant files to get real code examples to include
- Write a prescriptive spec: tell developers what to DO, not just what exists
- Include code snippets or file references as examples
- For any unanswered question (still says "fill in your answer here"), skip it or mark as TBD

Spec file structure:
  # [Domain] Spec
  [1-2 sentence summary of what this spec governs]

  ## [Decision Area]
  [Prescriptive rule + rationale]
  **Example**: \`path/to/file.ts\`

Output ONLY spec blocks in this exact format — no other text:

<spec filename="specs/[domain-name].md">
[full markdown content]
</spec>

<spec filename="specs/[next-domain].md">
[full markdown content]
</spec>

Use lowercase, hyphenated filenames. Generate one file per domain that had answered questions.`;

export async function runWriter(
  projectPath: string,
  analysis: string,
  questionsMd: string,
  onToolCall: (name: string) => void,
): Promise<Array<{ filename: string; content: string }>> {
  const output = await runAgent({
    system: SYSTEM,
    message: `Project analysis:

${analysis}

---

Answered questions:

${questionsMd}`,
    projectPath,
    onToolCall,
  });

  const specs: Array<{ filename: string; content: string }> = [];
  const regex = /<spec filename="([^"]+)">([\s\S]*?)<\/spec>/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(output)) !== null) {
    specs.push({ filename: match[1], content: match[2].trim() });
  }

  if (specs.length === 0) {
    throw new Error('Writer produced no spec blocks. Raw output:\n' + output.slice(0, 500));
  }

  return specs;
}
