// `npm run bench` entry point (contracts/bench-cli.md). Handles argv, file I/O and exit status;
// everything else lives in bench/run.ts, loaded through Vite's runnerImport (research R1).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = join(ROOT, 'bench', 'baseline.json');

function usageError(message) {
  process.stderr.write(`bench: ${message}\n`);
  process.exit(2);
}

function parseArgs(argv) {
  const opts = { check: false, writeBaseline: false, reason: undefined };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--check') opts.check = true;
    else if (a === '--write-baseline') opts.writeBaseline = true;
    else if (a === '--reason') {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) usageError('--reason needs a value');
      opts.reason = v;
    } else if (a.startsWith('--reason=')) opts.reason = a.slice('--reason='.length);
    else usageError(`unknown argument "${a}"`);
  }
  if (opts.check && opts.writeBaseline) usageError('--check and --write-baseline cannot be used together');
  if (opts.reason !== undefined && !opts.writeBaseline) usageError('--reason is only valid with --write-baseline');
  return opts;
}

function readJson(path, what) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    usageError(`cannot read ${what}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

const opts = parseArgs(process.argv.slice(2));

const { module: run } = await runnerImport(join(ROOT, 'bench', 'run.ts'), {
  configFile: false,
  root: ROOT,
  logLevel: 'silent',
});

const topics = readJson(join(ROOT, 'bench', 'topics.json'), 'bench/topics.json');
const tricky = readJson(join(ROOT, 'bench', 'tricky-topics.json'), 'bench/tricky-topics.json');
if (!Array.isArray(topics) || !Array.isArray(tricky)) usageError('benchmark fixtures must be JSON arrays');

let baseline = null;
if (existsSync(BASELINE)) {
  try {
    baseline = run.parseBaseline(readJson(BASELINE, 'bench/baseline.json'));
  } catch (err) {
    usageError(`malformed bench/baseline.json: ${err instanceof Error ? err.message : String(err)}`);
  }
}

const files = run.GENERATOR_FILES.filter((p) => existsSync(join(ROOT, p))).map((p) => ({
  path: p,
  text: readFileSync(join(ROOT, p), 'utf8'),
}));
const generator = run.generatorId(files);

if (opts.writeBaseline && baseline !== null && opts.reason === undefined) {
  usageError('a baseline already exists; pass --reason "<text>" to reset it (FR-015a)');
}
if (opts.check && baseline === null) usageError('no baseline committed (run --write-baseline first)');

const result = run.runBenchmark(topics, tricky, generator);
process.stdout.write(run.renderReport(result, baseline, tricky));

if (opts.check) {
  const failures = run.checkGate(result, baseline);
  process.stdout.write('\n' + run.renderGate(failures));
  process.exitCode = failures.length > 0 ? 1 : 0;
} else if (opts.writeBaseline) {
  writeFileSync(BASELINE, run.serializeBaseline(run.toBaseline(result, baseline, opts.reason)));
}
