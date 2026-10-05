#!/usr/bin/env node
/**
 * Agent instruction files (CLAUDE.md, .claude/rules, skills, agents) are written in English:
 * Polish diacritics in prose fail, except in code spans (a column like `Bez człowieka`), Polish
 * quotation marks citing the interface, and link targets. The list has no soft edges on purpose.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const ROOTS = ['.claude/rules', '.claude/skills', '.claude/agents'];
const POLISH = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;

/** Everything on the allowed-Polish list, removed before the scan. */
export function stripQuotedPolish(text) {
    return text
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`[^`\n]*`/g, ' ')
        .replace(/„[^”\n]*”/g, ' ')
        .replace(/\]\([^)\n]*\)/g, ' ');
}

/** Only drively-* skills are ours (validate-skills.mjs); a vendored skill keeps its upstream language. */
export function isVendoredSkillFile(file) {
    const parts = relative('.', file).split(/[\\/]/);
    return parts[0] === '.claude' && parts[1] === 'skills' && parts.length > 3 && !parts[2].startsWith('drively-');
}

function markdownFiles(directory) {
    let entries;
    try {
        entries = readdirSync(directory, { withFileTypes: true });
    } catch {
        return [];
    }
    return entries.flatMap((entry) => {
        const full = join(directory, entry.name);
        if (entry.isDirectory()) return markdownFiles(full);
        return entry.name.endsWith('.md') ? [full] : [];
    });
}

export function findPolishProse(roots = ROOTS) {
    const offenders = [];
    let checked = 0;

    for (const root of roots) {
        for (const file of markdownFiles(root)) {
            if (isVendoredSkillFile(file)) continue;
            checked += 1;
            const lines = stripQuotedPolish(readFileSync(file, 'utf8')).split('\n');
            lines.forEach((line, index) => {
                if (POLISH.test(line)) {
                    offenders.push({ file: relative('.', file), line: index + 1, text: line.trim().slice(0, 90) });
                }
            });
        }
    }

    return { offenders, checked };
}

function main() {
    const { offenders, checked } = findPolishProse();

    for (const offender of offenders) {
        console.error(`ERROR: Polish prose in an agent instruction file: ${offender.file}:${offender.line}  ${offender.text}`);
    }
    console.log(`AGENT_FILE_LANGUAGE checked=${checked} errors=${offenders.length}`);

    if (offenders.length) process.exitCode = 1;
}

// `process.argv[1]` is absent when this module is imported rather than run, and
// `pathToFileURL(undefined)` throws, so the guard has to check before it converts.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
