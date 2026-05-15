import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'fs';
import { join, resolve, dirname } from 'path';
import ora from 'ora';
import chalk from 'chalk';
import { runWriter } from '../agents/writer.js';
import { runReviewer } from '../agents/reviewer.js';
import { log } from '../logger.js';

export async function generateCommand(projectPath: string): Promise<void> {
  const absPath = resolve(projectPath);
  const spectrDir = join(absPath, '.spectr');
  const analysisPath = join(spectrDir, 'analysis.json');
  const questionsPath = join(spectrDir, 'questions.md');

  if (!existsSync(analysisPath)) {
    log.error('No analysis found. Run `spectr analyze <project-path>` first.');
    process.exit(1);
  }

  if (!existsSync(questionsPath)) {
    log.error('No questions.md found. Run `spectr analyze <project-path>` first.');
    process.exit(1);
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    log.error('ANTHROPIC_API_KEY is not set. Export it before running spectr.');
    process.exit(1);
  }

  const analysis = JSON.parse(readFileSync(analysisPath, 'utf-8')) as {
    scout: string;
    archaeologist: string;
  };
  const questionsMd = readFileSync(questionsPath, 'utf-8');

  const unanswered = (questionsMd.match(/fill in your answer here/g) ?? []).length;
  if (unanswered > 0) {
    log.warn(`${unanswered} question(s) still unanswered — those sections will be marked TBD.`);
  }

  console.log(chalk.bold('\n◈ spectr generate\n'));
  log.info(`Project: ${absPath}`);
  console.log();

  const combinedAnalysis =
    `## Scout Analysis\n\n${analysis.scout}\n\n` +
    `## Archaeologist Analysis\n\n${analysis.archaeologist}`;

  // ─── Phase 4: Writer ──────────────────────────────────────────────────────
  let spinner = ora({ text: 'Writer — generating spec files', color: 'cyan' }).start();
  let specs: Array<{ filename: string; content: string }>;
  try {
    specs = await runWriter(absPath, combinedAnalysis, questionsMd, (tool) => {
      spinner.text = `Writer — ${tool}(...)`;
    });
    spinner.succeed(chalk.bold('Writer') + ` complete — ${specs.length} spec file(s)`);
  } catch (e) {
    spinner.fail('Writer failed: ' + (e as Error).message);
    process.exit(1);
  }

  // ─── Phase 5: Reviewer ────────────────────────────────────────────────────
  spinner = ora({ text: 'Reviewer — checking consistency', color: 'cyan' }).start();
  let reviewNotes: string;
  try {
    reviewNotes = await runReviewer(specs);
    const verdict = reviewNotes.includes('APPROVED') ? chalk.green('APPROVED') : chalk.yellow('NEEDS REVISION');
    spinner.succeed(chalk.bold('Reviewer') + ' complete — ' + verdict);
  } catch (e) {
    spinner.fail('Reviewer failed: ' + (e as Error).message);
    reviewNotes = '(reviewer error)';
  }

  // ─── Write output files ───────────────────────────────────────────────────
  const specsDir = join(absPath, 'specs');
  mkdirSync(specsDir, { recursive: true });

  for (const spec of specs) {
    // Writer returns "specs/auth.md" — write to <project>/specs/auth.md
    const filename = spec.filename.split('/').pop() ?? spec.filename;
    const outPath = join(specsDir, filename);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, spec.content);
    log.success(`specs/${filename}`);
  }

  writeFileSync(join(spectrDir, 'review.md'), reviewNotes);

  console.log(chalk.bold.green('\n✓ Generation complete!\n'));
  log.info(`Specs written to: ${specsDir}`);
  log.dim(`Review notes at: .spectr/review.md`);
  console.log();
}
