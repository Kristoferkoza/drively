#!/usr/bin/env node
/**
 * The draft-layout notice every regulated printout carries reads identically in Python and
 * TypeScript, since no sheet may pass for an approved form.
 * Usage: node scripts/claude/validate-print-template-parity.mjs
 */

import { readFileSync } from 'node:fs';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

export const PYTHON_SOURCE =
    'apps/backend/apps/schools/services/print_templates.py';
export const TYPESCRIPT_SOURCE = 'apps/web/src/lib/print/template-version.ts';

/** A Python string assigned to NAME, plain or split across parenthesised parts. */
export const pythonConstant = (source, name) => {
    const direct = source.match(new RegExp(`^${name}\\s*=\\s*"([^"]*)"`, 'm'));
    if (direct) return direct[1];

    const wrapped = source.match(
        new RegExp(
            `^${name}\\s*=\\s*\\(\\s*\\n((?:\\s*"[^"]*"\\s*\\n)+)\\s*\\)`,
            'm',
        ),
    );
    if (!wrapped) return null;
    return [...wrapped[1].matchAll(/"([^"]*)"/g)].map((part) => part[1]).join('');
};

/** A TypeScript string assigned to NAME, possibly wrapped onto the next line. */
export const tsConstant = (source, name) => {
    const match = source.match(new RegExp(`${name}\\s*=\\s*\\n?\\s*'([^']*)'`));
    return match ? match[1] : null;
};

/** Constants that must match, Python name first. */
export const PAIRS = [['WORKING_LAYOUT_NOTICE', 'PRINT_WORKING_LAYOUT_NOTICE']];

export const checkParity = (python, typescript) => {
    const errors = [];

    for (const [pyName, tsName] of PAIRS) {
        const fromPython = pythonConstant(python, pyName);
        const fromTypescript = tsConstant(typescript, tsName);

        if (fromPython === null) {
            errors.push(`did not find ${pyName} in ${PYTHON_SOURCE}`);
            continue;
        }
        if (fromTypescript === null) {
            errors.push(`did not find ${tsName} in ${TYPESCRIPT_SOURCE}`);
            continue;
        }
        if (fromPython !== fromTypescript) {
            errors.push(
                `the working-layout notice differs between the runtimes:\n` +
                    `  ${PYTHON_SOURCE}\n    "${fromPython}"\n` +
                    `  ${TYPESCRIPT_SOURCE}\n    "${fromTypescript}"`,
            );
        }
    }

    // The product must never call a draft layout compliant. Cheap to check here,
    // because this is the file both notices pass through.
    for (const [label, source] of [
        [PYTHON_SOURCE, python],
        [TYPESCRIPT_SOURCE, typescript],
    ]) {
        if (/(?<!nie)oznaczony jako zgodny/.test(source)) {
            errors.push(`${label} calls the working layout confirmed`);
        }
    }

    return errors;
};

const invokedDirectly =
    process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
    const read = (file) => {
        try {
            return readFileSync(file, 'utf8');
        } catch {
            return null;
        }
    };

    const python = read(PYTHON_SOURCE);
    const typescript = read(TYPESCRIPT_SOURCE);
    const missing = [
        python === null ? PYTHON_SOURCE : null,
        typescript === null ? TYPESCRIPT_SOURCE : null,
    ].filter(Boolean);

    const errors = missing.length
        ? missing.map((file) => `cannot read ${file}`)
        : checkParity(python, typescript);

    if (errors.length) {
        console.error('PRINT_TEMPLATE_PARITY: FAIL');
        for (const error of errors) console.error(`  - ${error}`);
        process.exit(1);
    }

    console.log("PRINT_TEMPLATE_PARITY: OK (one sentence, two runtimes)");
}
