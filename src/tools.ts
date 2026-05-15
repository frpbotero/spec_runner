import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';
import type Anthropic from '@anthropic-ai/sdk';

const IGNORE = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', 'out', '__pycache__',
  '.venv', 'venv', 'coverage', '.cache', '.spectr', 'tmp', '.turbo',
  '.angular', 'target', 'vendor',
]);

function buildTree(dir: string, depth: number, max: number): string {
  if (depth > max) return '';
  const lines: string[] = [];
  const indent = '  '.repeat(depth);
  try {
    const entries = readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => (a.isDirectory() ? -1 : 1) - (b.isDirectory() ? -1 : 1));
    for (const e of entries) {
      if (IGNORE.has(e.name)) continue;
      if (e.name.startsWith('.') && depth === 0) continue;
      if (e.isDirectory()) {
        lines.push(`${indent}${e.name}/`);
        const sub = buildTree(join(dir, e.name), depth + 1, max);
        if (sub) lines.push(sub);
      } else {
        lines.push(`${indent}${e.name}`);
      }
    }
  } catch { /* ignore permission errors */ }
  return lines.join('\n');
}

export const TOOLS: Anthropic.Tool[] = [
  {
    name: 'file_tree',
    description: 'Get the directory tree (skips node_modules, .git, dist, etc.)',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Path relative to project root. Use "." for root.' },
        depth: { type: 'number', description: 'Max depth (default 3)' },
      },
      required: ['path'],
    },
  },
  {
    name: 'read_file',
    description: 'Read the contents of a file',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Path relative to project root' },
      },
      required: ['path'],
    },
  },
  {
    name: 'search_code',
    description: 'Search for a text pattern in project files (grep). Returns file:line matches.',
    input_schema: {
      type: 'object',
      properties: {
        pattern: { type: 'string', description: 'Text or regex pattern to find' },
        path: { type: 'string', description: 'Directory to search, relative to root' },
        include: { type: 'string', description: 'File glob filter, e.g. "*.ts" or "*.py" (optional)' },
      },
      required: ['pattern', 'path'],
    },
  },
];

export function executeTool(
  name: string,
  input: Record<string, unknown>,
  projectPath: string,
): string {
  try {
    if (name === 'file_tree') {
      const p = join(projectPath, String(input.path ?? '.'));
      const depth = Number(input.depth) || 3;
      return buildTree(p, 0, depth) || '(empty)';
    }

    if (name === 'read_file') {
      const p = join(projectPath, String(input.path));
      const content = readFileSync(p, 'utf-8');
      const MAX = 12000;
      return content.length > MAX
        ? content.slice(0, MAX) + '\n\n[...truncated at 12k chars]'
        : content;
    }

    if (name === 'search_code') {
      const p = join(projectPath, String(input.path));
      const inc = input.include ? `--include="${input.include}"` : '';
      const pat = String(input.pattern).replace(/"/g, '\\"');
      const cmd = `grep -rn ${inc} "${pat}" "${p}" 2>/dev/null | head -30`;
      const result = execSync(cmd, { encoding: 'utf-8', timeout: 15000 });
      return result.trim() || 'No matches found';
    }

    return `Unknown tool: ${name}`;
  } catch (e) {
    return `Error: ${(e as Error).message}`;
  }
}
