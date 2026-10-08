#!/usr/bin/env node
// Dependency vulnerability audit: `pnpm audit` for npm and OSV.dev for the pinned
// requirements.lock; high and critical block, a network failure is an error, and
// ACCEPTED_ADVISORIES holds reviewed exceptions with a reason. Usage: [--json]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const REQUIREMENTS_LOCK = 'apps/backend/requirements.lock';

export const SEVERITY_RANK = { low: 0, moderate: 1, high: 2, critical: 3 };
export const THRESHOLD = 'high';

// Reviewed exceptions keyed by advisory ID (pnpm's for npm, GHSA for Python):
// `"<id>": { reason: "<why it does not block, for a stranger>" }`.
const EXPO_METRO_IMAGE_SIZE =
    'image-size 1.x reaches the app only through @expo/metro, which reads the dimensions of our own bundled images at build time; the fix is 2.x, which Expo SDK 54 does not accept';
export const ACCEPTED_ADVISORIES = new Map([
    ['1239765', { reason: EXPO_METRO_IMAGE_SIZE }],
    ['1239766', { reason: EXPO_METRO_IMAGE_SIZE }],
    [
        '1240912',
        {
            reason: 'node-forge reaches the repo only through @expo/cli, which uses it for iOS code signing (expo run:ios) and expo-updates manifest signing; the app runs in Expo Go, signs nothing and verifies no RSA signature, and no node-forge release fixes it yet',
        },
    ],
    [
        '1240992',
        {
            reason: 'braces reaches the repo only through build and test tooling (micromatch under Jest, Metro, fast-glob and Tailwind, which NativeWind runs at build time), which expands glob patterns from our own configuration and never from a request; no braces release fixes it yet',
        },
    ],
    [
        '1241332',
        {
            reason: 'shell-quote reaches the repo only through react-native > react-devtools-core, a development tool that quotes our own editor command and never a request; the owner chose to clear it with the Expo SDK upgrade in DEP-02 rather than an override',
        },
    ],
]);

export function meetsThreshold(severity, threshold = THRESHOLD) {
    const rank = SEVERITY_RANK[severity];
    const floor = SEVERITY_RANK[threshold];
    return rank !== undefined && floor !== undefined && rank >= floor;
}

/** `pnpm audit --json`'s `advisories` map, keyed by numeric ID, to one shape with the Python side. */
export function parseNpmAuditAdvisories(auditJson) {
    const advisories = auditJson?.advisories ?? {};
    return Object.values(advisories).map((advisory) => ({
        id: String(advisory.id),
        ecosystem: 'npm',
        module: advisory.module_name,
        severity: advisory.severity,
        title: advisory.title,
        url: advisory.url,
        cves: advisory.cves ?? [],
    }));
}

export function parseRequirementsLock(text) {
    const packages = [];
    for (const line of String(text).split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const match = /^([A-Za-z0-9_.-]+)==([^\s#;]+)/.exec(trimmed);
        if (match) packages.push({ name: match[1], version: match[2] });
    }
    return packages;
}

/**
 * OSV mirrors one vulnerability under several IDs, so they are grouped by CVE (or their own ID),
 * preferring the GHSA entry, the one carrying a plain-string severity.
 */
export function dedupePythonVulns(vulns, { module, version } = {}) {
    const groups = new Map();
    for (const vuln of vulns) {
        const cve = (vuln.aliases ?? []).find((alias) => alias.startsWith('CVE-'));
        const key = cve ?? vuln.id;
        const existing = groups.get(key);
        const hasSeverity = typeof vuln.database_specific?.severity === 'string';
        if (!existing || (hasSeverity && !existing.database_specific?.severity)) {
            groups.set(key, vuln);
        }
    }
    return [...groups.values()].map((vuln) => ({
        id: vuln.id,
        ecosystem: 'PyPI',
        module,
        severity: (vuln.database_specific?.severity ?? 'unknown').toLowerCase(),
        title: vuln.summary ?? vuln.id,
        url: `https://osv.dev/vulnerability/${vuln.id}`,
        cves: (vuln.aliases ?? []).filter((alias) => alias.startsWith('CVE-')),
        pinnedVersion: version,
    }));
}

export function classifyFindings(findings, { threshold = THRESHOLD, accepted = ACCEPTED_ADVISORIES } = {}) {
    const blocking = [];
    const acceptedFindings = [];
    const belowThreshold = [];
    for (const finding of findings) {
        if (!meetsThreshold(finding.severity, threshold)) {
            belowThreshold.push(finding);
        } else if (accepted.has(finding.id)) {
            acceptedFindings.push({ ...finding, reason: accepted.get(finding.id).reason });
        } else {
            blocking.push(finding);
        }
    }
    return { blocking, accepted: acceptedFindings, belowThreshold };
}

function runNpmAudit() {
    const result = spawnSync('pnpm', ['audit', '--json'], {
        cwd: repoRoot,
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        shell: process.platform === 'win32',
    });
    if (result.error) {
        throw new Error(`could not run pnpm audit: ${result.error.message}`);
    }
    try {
        return JSON.parse(result.stdout);
    } catch {
        throw new Error(
            `pnpm audit did not return valid JSON (network required). stderr: ${result.stderr.slice(0, 500)}`,
        );
    }
}

async function fetchPythonFindings() {
    const lockPath = path.join(repoRoot, REQUIREMENTS_LOCK);
    if (!fs.existsSync(lockPath)) return [];
    const packages = parseRequirementsLock(fs.readFileSync(lockPath, 'utf8'));
    if (!packages.length) return [];

    const batchResponse = await fetch('https://api.osv.dev/v1/querybatch', {
        method: 'POST',
        body: JSON.stringify({
            queries: packages.map(({ name, version }) => ({
                package: { name, ecosystem: 'PyPI' },
                version,
            })),
        }),
    });
    if (!batchResponse.ok) {
        throw new Error(`OSV querybatch HTTP ${batchResponse.status}`);
    }
    const batch = await batchResponse.json();
    const flagged = packages.filter((_, index) => (batch.results?.[index]?.vulns ?? []).length > 0);
    if (!flagged.length) return [];

    const findings = [];
    for (const pkg of flagged) {
        const detailResponse = await fetch('https://api.osv.dev/v1/query', {
            method: 'POST',
            body: JSON.stringify({ package: { name: pkg.name, ecosystem: 'PyPI' }, version: pkg.version }),
        });
        if (!detailResponse.ok) {
            throw new Error(`OSV query HTTP ${detailResponse.status} for ${pkg.name}`);
        }
        const detail = await detailResponse.json();
        findings.push(...dedupePythonVulns(detail.vulns ?? [], { module: pkg.name, version: pkg.version }));
    }
    return findings;
}

function formatFinding(finding) {
    const cves = finding.cves.length ? ` (${finding.cves.join(', ')})` : '';
    return `[${finding.severity}] ${finding.ecosystem}:${finding.module}${cves} #${finding.id} - ${finding.title}`;
}

async function main(argv) {
    const npmFindings = parseNpmAuditAdvisories(runNpmAudit());
    const pythonFindings = await fetchPythonFindings();
    const all = [...npmFindings, ...pythonFindings];
    const result = classifyFindings(all);

    if (argv.includes('--json')) {
        console.log(JSON.stringify({ threshold: THRESHOLD, ...result }, null, 2));
        return result.blocking.length === 0 ? 0 : 1;
    }

    console.log(
        `DEPENDENCY_AUDIT threshold=${THRESHOLD} findings=${all.length} blocking=${result.blocking.length} ` +
            `accepted=${result.accepted.length} belowThreshold=${result.belowThreshold.length}`,
    );
    for (const finding of result.blocking) console.error(`BLOCKING: ${formatFinding(finding)}`);
    for (const finding of result.accepted) {
        console.log(`accepted: ${formatFinding(finding)} - ${finding.reason}`);
    }
    if (result.blocking.length) {
        console.error(
            '\nEach one needs its own patch or an ACCEPTED_ADVISORIES entry with a reason ' +
                '(scripts/claude/validate-dependency-audit.mjs) before this gate turns green.',
        );
    }
    return result.blocking.length === 0 ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2))
        .then((code) => process.exit(code))
        .catch((error) => {
            console.error(`ERROR: ${error.message}`);
            process.exit(1);
        });
}
