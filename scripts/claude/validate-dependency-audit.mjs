#!/usr/bin/env node
// Dependency vulnerability audit gate (QA-DEPS-006).
//
// Eleven validators in required-checks.mjs's GATES.automation checked skills,
// subagents, the backlog, six kinds of parity, a punctuation rule and a
// commission rate. None of them ever asked a vulnerability registry about the
// 1479 npm packages or 53 Python packages this repository ships and runs.
// The only place that ever did was a human ordering an audit session
// (QA-DEPS-001 through QA-DEPS-005), so a patched CVE's exposure window was
// bounded only by when someone next thought to ask, not by anything in the
// repository.
//
// This queries the same two sources those sessions used by hand: `pnpm audit`
// for the npm side, OSV.dev for `apps/backend/requirements.lock`'s Python
// packages (the pinned, actually-installed versions from QA-DEPS-003, not the
// abstract ranges in requirements.txt). Both need network access, same as
// `pnpm audit` already does on its own; there is no offline mode; a network
// failure is reported as an error, not a silent pass.
//
// Threshold: `high` and `critical` block, `moderate` and `low` are reported
// but do not fail the gate; the four previous sessions' cards were HIGH or
// worse every time. ACCEPTED_ADVISORIES is the escape hatch: a finding
// reviewed and consciously accepted (a dev-only tool with no released patch,
// a path this codebase never reaches) is listed there with a reason, and does
// not block. It starts empty on purpose: a blanket grandfather of everything
// already open on the day this gate landed would defeat the point of adding
// it. New findings surface as their own QA-DEPS-* cards as they are triaged.
//
// Usage: node scripts/claude/validate-dependency-audit.mjs [--json]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const REQUIREMENTS_LOCK = 'apps/backend/requirements.lock';

export const SEVERITY_RANK = { low: 0, moderate: 1, high: 2, critical: 3 };
export const THRESHOLD = 'high';

// Reviewed and consciously accepted, keyed by the canonical advisory ID
// (pnpm's numeric ID for npm findings, the GHSA ID for Python ones since GHSA
// is the entry that carries a usable severity string, see dedupePythonVulns).
// Shape: `"<id>": { reason: "<why this one does not block, for a stranger>" }`.
export const ACCEPTED_ADVISORIES = new Map();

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
 * OSV mirrors the same vulnerability under several IDs (a GHSA one, a
 * PYSEC one, sometimes more), cross-referenced through `aliases`. Grouping by
 * CVE (falling back to the vuln's own ID when it has none) collapses those
 * back into one finding per real vulnerability, and prefers the GHSA-style
 * entry because it is the one carrying a plain-string `database_specific.severity`;
 * the PYSEC mirrors leave that field undefined.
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
        throw new Error(`nie udało się uruchomić pnpm audit: ${result.error.message}`);
    }
    try {
        return JSON.parse(result.stdout);
    } catch {
        throw new Error(
            `pnpm audit nie zwrócił poprawnego JSON-a (wymagana sieć). stderr: ${result.stderr.slice(0, 500)}`,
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
            throw new Error(`OSV query HTTP ${detailResponse.status} dla ${pkg.name}`);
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
        `DEPENDENCY_AUDIT próg=${THRESHOLD} znaleziska=${all.length} blokujące=${result.blocking.length} ` +
            `zaakceptowane=${result.accepted.length} poniżej progu=${result.belowThreshold.length}`,
    );
    for (const finding of result.blocking) console.error(`BLOKUJE: ${formatFinding(finding)}`);
    for (const finding of result.accepted) {
        console.log(`zaakceptowane: ${formatFinding(finding)} - ${finding.reason}`);
    }
    if (result.blocking.length) {
        console.error(
            '\nKażde ma własną łatkę albo wpis w ACCEPTED_ADVISORIES z uzasadnieniem ' +
                '(scripts/claude/validate-dependency-audit.mjs), zanim ta bramka zzieleni.',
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
