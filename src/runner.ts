import Anthropic from '@anthropic-ai/sdk';
import { TOOLS, executeTool } from './tools.js';

const client = new Anthropic();

const MODEL = 'claude-sonnet-4-6';
const MAX_TURNS = 25;

export async function runAgent(opts: {
  system: string;
  message: string;
  projectPath: string;
  onToolCall?: (name: string) => void;
}): Promise<string> {
  const { system, message, projectPath, onToolCall } = opts;

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY environment variable is not set.');
  }

  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: message },
  ];

  let finalText = '';
  let turns = 0;

  while (turns++ < MAX_TURNS) {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8096,
      system,
      tools: TOOLS,
      messages,
    });

    for (const block of response.content) {
      if (block.type === 'text') finalText += block.text;
    }

    if (response.stop_reason === 'end_turn') break;

    if (response.stop_reason === 'tool_use') {
      const toolBlocks = response.content.filter(
        (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use',
      );

      const results: Anthropic.ToolResultBlockParam[] = toolBlocks.map(b => {
        onToolCall?.(b.name);
        return {
          type: 'tool_result' as const,
          tool_use_id: b.id,
          content: executeTool(b.name, b.input as Record<string, unknown>, projectPath),
        };
      });

      messages.push({ role: 'assistant', content: response.content });
      messages.push({ role: 'user', content: results });
    } else {
      break;
    }
  }

  return finalText;
}

// Simpler call without tool loop (for Reviewer which only needs the text)
export async function runAgentSimple(system: string, message: string): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY environment variable is not set.');
  }

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system,
    messages: [{ role: 'user', content: message }],
  });

  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map(b => b.text)
    .join('');
}
