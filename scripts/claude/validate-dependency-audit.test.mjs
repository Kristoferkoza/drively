#!/usr/bin/env node
import {
    classifyFindings,
    dedupePythonVulns,
    meetsThreshold,
    parseNpmAuditAdvisories,
    parseRequirementsLock,
} from './validate-dependency-audit.mjs';

let failed = 0;
function check(name, ok, detail = '') {
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` ${detail}`}`);
    if (!ok) failed += 1;
}

check('threshold blocks a severity at the floor', meetsThreshold('high', 'high') === true);
check('threshold blocks a severity above the floor', meetsThreshold('critical', 'high') === true);
check('threshold passes a severity below the floor', meetsThreshold('moderate', 'high') === false);
check('an unknown severity string never blocks', meetsThreshold('weird', 'high') === false);

const auditJson = {
    advisories: {
        1124170: {
            id: 1124170,
            module_name: 'next',
            severity: 'high',
            title: 'Middleware bypass',
            url: 'https://example.com/1124170',
            cves: ['CVE-2026-64642'],
        },
        1119441: {
            id: 1119441,
            module_name: 'uuid',
            severity: 'moderate',
            title: 'Missing buffer bounds check',
            url: 'https://example.com/1119441',
            cves: [],
        },
    },
};
const npmFindings = parseNpmAuditAdvisories(auditJson);
check('reads every advisory out of the audit map', npmFindings.length === 2, String(npmFindings.length));
check(
    'keeps the module, severity and CVEs pnpm reported',
    npmFindings.some((f) => f.module === 'next' && f.severity === 'high' && f.cves.includes('CVE-2026-64642')),
);
check('an audit with no advisories key parses to no findings', parseNpmAuditAdvisories({}).length === 0);

const lockFile = [
    '# regenerate with pip freeze, see the header comment',
    'Django==5.2.17',
    'sqlparse==0.5.5',
    '',
    'requests==2.34.2  # trailing comment survives',
].join('\n');
const packages = parseRequirementsLock(lockFile);
check('skips the header comment and blank line', packages.length === 3, String(packages.length));
check(
    'reads name and pinned version',
    packages.some((p) => p.name === 'sqlparse' && p.version === '0.5.5'),
);
check(
    'strips a trailing inline comment off the version',
    packages.some((p) => p.name === 'requests' && p.version === '2.34.2'),
);

// OSV mirrors the same CVE under a GHSA id (clean severity string) and a
// PYSEC id (no database_specific.severity); this is what QA-DEPS-006's card
// found for sqlparse==0.5.5, four real CVEs surfacing as eight raw vuln ids.
const osvVulns = [
    {
        id: 'GHSA-3496-9g83-7v6x',
        summary: 'sqlparse: SQL string breakout',
        aliases: ['CVE-2026-59894', 'PYSEC-2026-3696'],
        database_specific: { severity: 'MODERATE' },
    },
    {
        id: 'PYSEC-2026-3696',
        summary: 'sqlparse: SQL string breakout',
        aliases: ['CVE-2026-59894', 'GHSA-3496-9g83-7v6x'],
    },
    {
        id: 'GHSA-f2ff-p2ww-7p4p',
        summary: 'sqlparse: quadratic DoS',
        aliases: ['CVE-2026-71491', 'PYSEC-2026-3697'],
        database_specific: { severity: 'HIGH' },
    },
    {
        id: 'PYSEC-2026-3697',
        summary: 'sqlparse: quadratic DoS',
        aliases: ['CVE-2026-71491', 'GHSA-f2ff-p2ww-7p4p'],
    },
];
const pythonFindings = dedupePythonVulns(osvVulns, { module: 'sqlparse', version: '0.5.5' });
check('collapses GHSA/PYSEC mirrors of the same CVE into one finding', pythonFindings.length === 2, String(pythonFindings.length));
check(
    'keeps the GHSA severity string, lowercased',
    pythonFindings.every((f) => ['moderate', 'high'].includes(f.severity)),
    JSON.stringify(pythonFindings.map((f) => f.severity)),
);
check(
    'a vuln with no CVE alias groups on its own id instead of colliding',
    dedupePythonVulns([{ id: 'GHSA-solo', summary: 'x', aliases: [] }], { module: 'x', version: '1' }).length === 1,
);

const findings = [
    { id: '1', severity: 'high', module: 'a' },
    { id: '2', severity: 'moderate', module: 'b' },
    { id: '3', severity: 'high', module: 'c' },
];
const accepted = new Map([['3', { reason: 'dev-only tool, no released patch' }]]);
const result = classifyFindings(findings, { threshold: 'high', accepted });
check('an unaccepted finding at the threshold blocks', result.blocking.some((f) => f.id === '1'));
check('an accepted finding does not block, but is still reported', result.accepted.some((f) => f.id === '3'));
check('a finding below the threshold neither blocks nor needs acceptance', result.belowThreshold.some((f) => f.id === '2'));
check('the accepted finding carries its reason forward', result.accepted[0].reason === 'dev-only tool, no released patch');

console.log(failed === 0 ? 'validate-dependency-audit: all checks passed' : `validate-dependency-audit: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
