#!/usr/bin/env node
import { Command } from 'commander';
import { analyzeCommand } from '../src/commands/analyze.js';
import { generateCommand } from '../src/commands/generate.js';

const program = new Command();

program
  .name('spectr')
  .description('Multi-agent CLI for building project specs — analyze first, then generate.')
  .version('0.1.0');

program
  .command('analyze <project-path>')
  .description('Phase 1-3: Scout → Archaeologist → Detective. Generates .spectr/questions.md.')
  .action(analyzeCommand);

program
  .command('generate <project-path>')
  .description('Phase 4-5: Writer → Reviewer. Reads answered questions.md → writes specs/.')
  .action(generateCommand);

program.parse();
