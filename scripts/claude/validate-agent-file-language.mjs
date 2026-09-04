#!/usr/bin/env node
/**
 * Agent instruction files are written in English.
 *
 * The language table in `CLAUDE.md` puts `CLAUDE.md`, `.claude/rules/**`,
 * `.claude/skills/**` and `.claude/agents/**` on the English side, together with
 * identifiers, comments and commit messages. Thirteen of them were Polish anyway,
 * which is what happens to a convention nothing measures.
 *
 * The check is deliberately narrow: it looks for Polish diacritics in prose, and
 * prose is what is left after removing the three places where Polish is correct.
 *
 * 1. Fenced code blocks and inline code. A backlog column is called
 *    `Bez człowieka` and `validate-backlog.mjs` reads that exact string, so an
 *    instruction naming it has to spell it the way the file spells it.
 * 2. Text inside Polish quotation marks. A quoted product label („Co teraz?") is
 *    a citation of the interface, not the instruction's own words.
 * 3. Markdown link targets. A path is a path.
 *
 * A file that needs Polish prose for a reason not on that list does not exist
 * today. If one turns up, add it here with the reason rather than widening the
 * rule, because the value of this check is that it has no soft edges.
 *
 * Usage: node scripts/claude/validate-agent-file-language.mjs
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
