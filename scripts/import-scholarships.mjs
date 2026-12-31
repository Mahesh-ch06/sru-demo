// Read only the generated SRU Buddy calculator export at a specific Git revision.
// Keep its semester totals intact, including mandatory charges. No fee arithmetic.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const [, , repo, ref = 'HEAD'] = process.argv;
if (!repo) throw Error('Pass the path to a local University-AI checkout and an optional revision.');
const git = (...args) => execFileSync('git', ['-C', repo, ...args], {encoding:'utf8'});
const revision = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim();
const path = 'frontend/src/data/feeConfig.json';
const data = JSON.parse(git('show', revision + ':' + path));
assert.equal(data.status, 'ok');
const snapshot = {revision, path, policy:data.policy_id, intake:data.academic_year, programs:{}, tables:[]};
for (const program of data.programs) {
  const rows = program.slabs.map(slab => {
    const {state_board, cbse} = slab.bounds;
    const [first, second] = slab.semesters;
    assert.equal(first.semester, 1);
    assert.equal(second.semester, 2);
    assert([slab.scholarship_percent, slab.tuition_per_semester, first.total, second.total]
      .every(n => Number.isSafeInteger(n) && n >= 0));
    assert(!slab.scholarship_percent || state_board || cbse);
    return {percent:slab.scholarship_percent, state_board, cbse,
      tuition:slab.tuition_per_semester, first:first.total, second:second.total};
  });
  assert(rows.some(row => row.percent === 0));
  // Identical schedules can be shared by multiple programmes.
  let table = snapshot.tables.findIndex(t => JSON.stringify(t) === JSON.stringify(rows));
  if (table < 0) table = snapshot.tables.push(rows) - 1;
  snapshot.programs[program.id] = {level:program.level, minimum:program.minimum_percent,
    confirmed:program.minimum_confirmed, requirement:program.eligibility, table};
}
const compact = JSON.stringify(snapshot, null, 2).replace(/\{\n\s+"(level|percent)"[^{}]+\}/g,
  row => row.replace(/\s*\n\s*/g, ' ').replace(/\[ | \]/g, s => s.trim()));
writeFileSync(new URL('../lib/scholarships.json', import.meta.url), compact + '\n');
