import { mkdirSync, writeFileSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import ora from 'ora';
import chalk from 'chalk';
import { runScout } from '../agents/scout.js';
import { runArchaeologist } from '../agents/archaeologist.js';
import { runDetective } from '../agents/detective.js';
import { log } from '../logger.js';

export async function analyzeCommand(projectPath: string): Promise<void> {
  const absPath = resolve(projectPath);

  if (!existsSync(absPath)) {
    log.error(`Project path not found: ${absPath}`);
    process.exit(1);
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    log.error('ANTHROPIC_API_KEY is not set. Export it before running spectr.');
    process.exit(1);
  }

  const spectrDir = join(absPath, '.spectr');
  mkdirSync(spectrDir, { recursive: true });

  console.log(chalk.bold('\n◈ spectr analyze\n'));
  log.info(`Project: ${absPath}`);
  console.log();

  // ─── Phase 1: Scout ───────────────────────────────────────────────────────
  let spinner = ora({ text: 'Scout — mapping project structure', color: 'cyan' }).start();
  let scoutOutput: string;
  try {
    scoutOutput = await runScout(absPath, (tool) => {
      spinner.text = `Scout — ${tool}(...)`;
    });
    spinner.succeed(chalk.bold('Scout') + ' complete');
  } catch (e) {
    spinner.fail('Scout failed: ' + (e as Error).message);
    process.exit(1);
  }

  // ─── Phase 2: Archaeologist ───────────────────────────────────────────────
  spinner = ora({ text: 'Archaeologist — digging into patterns', color: 'cyan' }).start();
  let archaeologistOutput: string;
  try {
    archaeologistOutput = await runArchaeologist(absPath, scoutOutput, (tool) => {
      spinner.text = `Archaeologist — ${tool}(...)`;
    });
    spinner.succeed(chalk.bold('Archaeologist') + ' complete');
  } catch (e) {
    spinner.fail('Archaeologist failed: ' + (e as Error).message);
    process.exit(1);
  }

  // Persist analysis so generate phase can reuse it without re-running
  writeFileSync(
    join(spectrDir, 'analysis.json'),
    JSON.stringify({ scout: scoutOutput, archaeologist: archaeologistOutput }, null, 2),
  );

  // ─── Phase 3: Detective ───────────────────────────────────────────────────
  spinner = ora({ text: 'Detective — generating questions', color: 'cyan' }).start();
  let questionsMd: string;
  try {
    questionsMd = await runDetective(absPath, scoutOutput, archaeologistOutput, (tool) => {
      spinner.text = `Detective — ${tool}(...)`;
    });
    spinner.succeed(chalk.bold('Detective') + ' complete');
  } catch (e) {
    spinner.fail('Detective failed: ' + (e as Error).message);
    process.exit(1);
  }

  const questionsPath = join(spectrDir, 'questions.md');
  writeFileSync(questionsPath, questionsMd);

  console.log(chalk.bold.green('\n✓ Analysis complete!\n'));
  log.info('Next steps:');
  log.dim(`  1. Fill in your answers: ${questionsPath}`);
  log.dim(`  2. Run:  spectr generate ${projectPath}`);
  console.log();
}
