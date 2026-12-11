// Pre-deploy guard: the exercise sheets are gitignored and must be present
// locally (public/sheets/hs26/) so that a deploy publishes them.
import { existsSync, readdirSync } from 'node:fs';

const dir = 'public/sheets/hs26';
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.pdf')) : [];
if (files.length === 0) {
  console.error(
    `✗ No exercise sheets in ${dir}/ — copy exercise-NN.pdf / solution-NN.pdf there before deploying.`,
  );
  process.exit(1);
}
console.log(`✓ ${files.length} exercise-sheet PDFs will be published.`);
