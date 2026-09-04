import { readFileSync, writeFileSync } from 'node:fs';

const p = 'docs/backlog/zadania.md';
const lines = readFileSync(p, 'utf8').split('\n');
const out = [];
let i = 0;
let resolved = 0;

while (i < lines.length) {
    if (lines[i].startsWith('<<<<<<<')) {
        const sep = lines.indexOf('=======', i);
        const end = lines.findIndex(
            (l, n) => n > sep && l.startsWith('>>>>>>>'),
        );
        const ours = lines.slice(i + 1, sep);
        const theirs = lines.slice(sep + 1, end);
        resolved += 1;

        if (resolved === 1) {
            // Each side deleted the row the other kept. Both deletions stand.
            console.log('conflict 1: dropping both QA-07 and QA-08');
        } else {
            // Both sides invented QA-21. Theirs landed first, so ours renumbers.
            const renumbered = ours.map((l) =>
                l.replace(/^\| QA-21 \|/, '| QA-23 |'),
            );
            out.push(...theirs, ...renumbered);
            console.log('conflict 2: keeping main rows plus ours as QA-23');
        }
        i = end + 1;
        continue;
    }
    out.push(lines[i]);
    i += 1;
}

writeFileSync(p, out.join('\n'));
console.log('resolved', resolved, 'conflicts');
