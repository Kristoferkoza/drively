import fs from 'node:fs';
import path from 'node:path';

const roots = ['apps/web/src', 'apps/web/tests', 'apps/web/e2e'];
let corpus = '';
const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|tsx|mjs)$/.test(e.name))
            corpus += fs.readFileSync(p, 'utf8') + '\n';
    }
};
roots.forEach(walk);

const dirs = ['apps/web/src/server/api-paths', 'apps/web/src/lib/routes'];
for (const d of dirs) {
    for (const f of fs.readdirSync(d)) {
        if (!f.endsWith('.ts')) continue;
        const p = path.posix.join(d, f);
        const src = fs.readFileSync(p, 'utf8');
        for (const m of src.matchAll(/export const (\w+)(?::[^=]*)? = \{/g)) {
            const objName = m[1];
            const body = src.slice(m.index);
            const keys = [...body.matchAll(/\n {4}(\w+): /g)].map((x) => x[1]);
            const unused = keys.filter((k) => {
                const re = new RegExp('\\.' + k + '\\b', 'g');
                return (corpus.match(re) || []).length === 0;
            });
            if (unused.length)
                console.log(
                    `${p} [${objName}] ${unused.length}/${keys.length} unused: ${unused.join(', ')}`,
                );
        }
    }
}
