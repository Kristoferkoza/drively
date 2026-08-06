#!/usr/bin/env node
/**
 * Mechanical rule sweep for the Phase 7 audit (L26-AUD-01).
 *
 * The rubric in docs/backlog/faza-7-rubryka.md holds 78 rules. Fifteen of them
 * are pure measurement (overflow, alignment, radius scale, shadow colour,
 * uppercase, console, network), and measuring those by hand across 154 routes
 * and six widths is where an audit quietly stops being thorough. This script
 * does only that measurable part and prints what it found; every judgement
 * call stays with the human reading the screenshots.
 *
 * Usage:
 *   node scripts/claude/faza7-sweep.mjs --discover
 *   node scripts/claude/faza7-sweep.mjs --role owner --routes /szkoly,/szkoly/{slug}
 *   node scripts/claude/faza7-sweep.mjs --role owner --block A
 *
 * Output: .claude/runtime/faza7/ (gitignored) - one JSON per run plus PNGs.
 * The web server and backend are expected to be up already.
 */

import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const BASE = process.env.DRIVELY_WEB_URL ?? 'http://127.0.0.1:3001';
const OUT = path.join('.claude', 'runtime', 'faza7');
const AUTH = path.join(OUT, 'auth');
const SHOTS = path.join(OUT, 'shots');
const WIDTHS = [320, 390, 768, 1024, 1440, 1920];
const PASSWORD = 'StrongPass123!';
const ACCOUNTS = {
    owner: 'owner@drively.com',
    student: 'student@drively.com',
    instructor: 'instructor@drively.com',
    office: 'school-office@drively.com',
    anon: null,
};

/**
 * Turns a comma-separated route list into concrete paths.
 *
 * Exported because a placeholder that silently stays unresolved is the one
 * failure mode that does not look like a failure: the sweep would sail on and
 * report findings for `/szkoly/{slug}`, a route that answers 404.
 */
export function resolveRoutes(list, vars = {}) {
    return String(list ?? '')
        .split(',')
        .map((route) => route.trim())
        .filter(Boolean)
        .map((route) => route.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`));
}

export const unresolved = (routes) => routes.filter((route) => /\{\w+\}/.test(route));

const argv = process.argv.slice(2);
const flag = (name, fallback = null) => {
    const i = argv.indexOf(`--${name}`);
    return i === -1 ? fallback : (argv[i + 1] ?? true);
};

for (const dir of [OUT, AUTH, SHOTS]) mkdirSync(dir, { recursive: true });

/* ------------------------------------------------------------------ auth */

async function sessionFor(browser, role) {
    const context = await browser.newContext({
        baseURL: BASE,
        viewport: { width: 1440, height: 900 },
    });
    if (role === 'anon') return context;

    const statePath = path.join(AUTH, `${role}.json`);
    if (existsSync(statePath)) {
        await context.addCookies(JSON.parse(readFileSync(statePath, 'utf8')).cookies);
        // A stale session does not fail loudly, it renders the sign-in screen,
        // and a sweep would then happily measure that screen 154 times.
        const probe = await context.newPage();
        await probe.goto('/szkoly', { waitUntil: 'domcontentloaded' }).catch(() => {});
        const expired = new URL(probe.url()).pathname.startsWith('/logowanie');
        await probe.close();
        if (!expired) return context;
        await context.clearCookies();
    }
    // Login is throttled (10/min per address, 5/min per account), so the state
    // file is the point: one sign-in per role for the whole audit.
    const page = await context.newPage();
    await page.goto('/logowanie');
    await page.locator('input[type=email]').fill(ACCOUNTS[role]);
    await page.locator('input[type=password]').fill(PASSWORD);
    await page.locator('button[type=submit]').click();
    await page.waitForURL((url) => !url.pathname.startsWith('/logowanie'), { timeout: 30000 });
    writeFileSync(statePath, JSON.stringify(await context.storageState(), null, 2));
    await page.close();
    return context;
}

/* ------------------------------------------------------- the measurements */

// Runs in the page. Returns one object per rule with a list of offenders.
// Every offender carries a human-readable locator so a finding can be repeated
// by hand without re-running this script.
function measure() {
    const NEUTRAL_TOLERANCE = 24;
    const RADIUS_SCALE = [0, 4, 8, 16];
    const LIFTED = '[role=dialog],[data-slot=popover-content],[data-slot=sheet-content],[data-sonner-toast],[role=tooltip],[data-slot=dropdown-menu-content],[data-slot=select-content],[data-radix-popper-content-wrapper]';

    const describe = (el) => {
        const id = el.id ? `#${el.id}` : '';
        const slot = el.getAttribute('data-slot');
        const cls = (el.className && typeof el.className === 'string')
            ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.')
            : '';
        const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 48);
        return `${el.tagName.toLowerCase()}${id}${slot ? `[${slot}]` : ''}${cls}${text ? ` "${text}"` : ''}`;
    };
    // Screen-reader-only text is clipped on purpose (1px box, overflow hidden),
    // so measuring it reports every skip link and every chart summary as a
    // clipping defect. It is excluded here rather than filtered downstream.
    const all = [...document.querySelectorAll('body *')].filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1) return false;
        return !el.closest('.sr-only,[aria-hidden=true]');
    });
    const parseColor = (str) => {
        const m = str.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const parts = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
        return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
    };
    const out = {
        a1: null, a3: [], a4: [], a8: [], b1: [], b3: [], b4: [],
        c1: [], c2: [], d1: [], d3: [], d4: [], h1: [], fonts: [],
    };

    // A1 - the document itself must not scroll sideways.
    const doc = document.documentElement;
    if (doc.scrollWidth > doc.clientWidth + 1) {
        const wide = all
            .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1)
            .filter((el) => getComputedStyle(el).position !== 'fixed')
            .slice(0, 5)
            .map(describe);
        out.a1 = { overflowBy: doc.scrollWidth - doc.clientWidth, widest: wide };
    }

    for (const el of all) {
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();

        // A3 - vertical scrollbars outside the page flow.
        if (el.scrollHeight > el.clientHeight + 2
            && ['auto', 'scroll'].includes(cs.overflowY)
            && !el.closest(LIFTED)
            && !el.matches('[data-radix-scroll-area-viewport]')
            && el.clientHeight < doc.clientHeight * 0.9) {
            out.a3.push(describe(el));
        }

        // A4 - clipped text with no ellipsis and no wrapping.
        if (el.children.length === 0
            && el.scrollWidth > el.clientWidth + 1
            && cs.overflow !== 'visible'
            && cs.textOverflow !== 'ellipsis'
            && (el.textContent ?? '').trim().length > 0) {
            out.a4.push(describe(el));
        }

        // B3 - radius scale. Pills (>=100px) are a legitimate shape, not a step.
        const radii = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius]
            .map((v) => Math.round(parseFloat(v) || 0));
        const maxR = Math.max(...radii);
        const hasSurface = cs.borderStyle !== 'none' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)';
        if (hasSurface && maxR > 0 && maxR < 100 && !RADIUS_SCALE.includes(maxR)) {
            out.b3.push(`${describe(el)} radius=${maxR}px`);
        }

        // B4 - a child cannot be rounder than the surface it sits in.
        if (hasSurface && maxR > 0 && maxR < 100) {
            const parent = el.parentElement;
            if (parent) {
                const pcs = getComputedStyle(parent);
                const pr = Math.round(parseFloat(pcs.borderTopLeftRadius) || 0);
                const parentSurface = pcs.borderStyle !== 'none' || pcs.backgroundColor !== 'rgba(0, 0, 0, 0)';
                if (parentSurface && pr > 0 && pr < 100 && maxR > pr) {
                    out.b4.push(`${describe(el)} radius=${maxR}px inside radius=${pr}px`);
                }
            }
        }

        // C1/C2 - elevation. A coloured shadow is the withdrawn glow.
        if (cs.boxShadow && cs.boxShadow !== 'none') {
            const colour = parseColor(cs.boxShadow);
            if (colour && colour.a > 0.05) {
                const saturation = Math.max(colour.r, colour.g, colour.b) - Math.min(colour.r, colour.g, colour.b);
                if (saturation > NEUTRAL_TOLERANCE) {
                    out.c1.push(`${describe(el)} shadow=${cs.boxShadow.slice(0, 60)}`);
                } else if (!el.closest(LIFTED) && !el.matches(':focus-visible')) {
                    out.c2.push(describe(el));
                }
            }
        }

        // D1 - uppercase belongs to the label role only. The role is recognised
        // by its shape (small, tracked, muted), not by the class name, because
        // most call sites spell it out in utilities instead of `.text-label`.
        if (cs.textTransform === 'uppercase' && el.children.length === 0
            && (el.textContent ?? '').trim().length > 2) {
            const size = parseFloat(cs.fontSize);
            const tracking = parseFloat(cs.letterSpacing) || 0;
            const looksLikeLabel = size <= 13 && tracking >= 0.5;
            if (!looksLikeLabel) {
                out.d1.push(`${describe(el)} ${size}px tracking=${tracking.toFixed(2)}px`);
            }
        }

        // D3 - font families and weights actually rendered.
        if (el.children.length === 0 && (el.textContent ?? '').trim().length > 0) {
            const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
            const key = `${family}/${cs.fontWeight}`;
            if (!out.fonts.includes(key)) out.fonts.push(key);
        }

        // H1 - a counter that does not fit its own frame.
        if (el.getAttribute('data-slot') === 'badge' && el.scrollWidth > el.clientWidth + 1) {
            out.h1.push(describe(el));
        }

        // D4 - an atomic value broken across lines.
        const text = el.children.length === 0 ? (el.textContent ?? '').trim() : '';
        const atomic = /^(\+?\d[\d\s-]{7,}|\d[\d\s]*,\d{2}\s*(zł|PLN)|\d{11})$/.test(text);
        if (atomic) {
            const lineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
            // A padded field is tall because it is a field, not because the
            // value inside it wrapped.
            const inner = rect.height
                - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
            if (inner > lineHeight * 1.6) out.d4.push(`${describe(el)} h=${Math.round(inner)}`);
        }
    }

    // B1 - icon and text on one line share an axis.
    for (const el of all) {
        const svg = [...el.children].find((c) => c.tagName.toLowerCase() === 'svg');
        if (!svg) continue;
        const textNode = [...el.childNodes].find(
            (n) => n.nodeType === 3 && n.textContent.trim().length > 1,
        );
        const textEl = [...el.children].find(
            (c) => c.tagName.toLowerCase() !== 'svg' && (c.textContent ?? '').trim().length > 1,
        );
        // The rule is about the first line next to the icon. Measuring the whole
        // block would call every icon-plus-title-plus-description row misaligned
        // just because the description made the block taller.
        const firstLine = (node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            const rects = [...range.getClientRects()].filter((r) => r.height > 0);
            return rects[0] ?? null;
        };
        let textRect = null;
        if (textNode) textRect = firstLine(textNode);
        else if (textEl) textRect = firstLine(textEl) ?? textEl.getBoundingClientRect();
        if (!textRect || textRect.height === 0) continue;
        // A badge pinned over an icon is not "icon and text on one line"; it is
        // a layer above it, and its own box says so.
        if (textEl && getComputedStyle(textEl).position === 'absolute') continue;
        if (getComputedStyle(svg).position === 'absolute') continue;
        const iconRect = svg.getBoundingClientRect();
        // Only compare things that really sit side by side on one line.
        if (Math.abs(iconRect.top - textRect.top) > 40) continue;
        if (textRect.height > iconRect.height * 3) continue;
        const delta = Math.abs(
            (iconRect.top + iconRect.height / 2) - (textRect.top + textRect.height / 2),
        );
        if (delta > 2.5) out.b1.push(`${describe(el)} off by ${delta.toFixed(1)}px`);
    }

    // A8 - cards on the same grid row must be the same height.
    const cards = [...document.querySelectorAll('[data-slot=card]')];
    const rows = new Map();
    for (const card of cards) {
        const top = Math.round(card.getBoundingClientRect().top / 8) * 8;
        if (!rows.has(top)) rows.set(top, []);
        rows.get(top).push(card);
    }
    for (const [, group] of rows) {
        if (group.length < 2) continue;
        const heights = group.map((c) => Math.round(c.getBoundingClientRect().height));
        const spread = Math.max(...heights) - Math.min(...heights);
        if (spread > 8) out.a8.push(`${group.length} cards, spread ${spread}px: ${describe(group[0])}`);
    }

    for (const key of Object.keys(out)) {
        if (Array.isArray(out[key])) out[key] = [...new Set(out[key])].slice(0, 12);
    }
    return out;
}

/* -------------------------------------------------------------------- axe */

// axe-core is a transitive dependency of @axe-core/playwright, so pnpm keeps it
// in the store rather than at the root of node_modules.
const axePath = [
    path.join('node_modules', 'axe-core', 'axe.min.js'),
    path.join('node_modules', '.pnpm', 'axe-core@4.12.1', 'node_modules', 'axe-core', 'axe.min.js'),
].find(existsSync);
const axeSource = axePath ? readFileSync(axePath, 'utf8') : null;

async function runAxe(page) {
    if (!axeSource) return [{ id: 'axe-missing', impact: 'critical', nodes: 0, sample: '' }];
    await page.evaluate(axeSource);
    const report = await page.evaluate(async () => {
        const run = await window.axe.run(document, {
            resultTypes: ['violations'],
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        });
        return run.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.length,
            sample: v.nodes[0]?.target?.join(' ') ?? '',
        }));
    });
    return report.filter((v) => ['critical', 'serious'].includes(v.impact));
}

/* ----------------------------------------------------------------- driver */

async function auditRoute(context, route, { shots = true } = {}) {
    const page = await context.newPage();
    const consoleErrors = [];
    const failedRequests = [];
    page.on('console', (m) => {
        if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200));
    });
    page.on('requestfailed', (r) => {
        const err = r.failure()?.errorText ?? 'failed';
        if (!err.includes('ERR_ABORTED')) failedRequests.push(`${r.method()} ${r.url()} -> ${err}`);
    });
    page.on('response', (r) => {
        if (r.status() >= 400) failedRequests.push(`${r.request().method()} ${r.url()} -> HTTP ${r.status()}`);
    });

    const result = { route, status: null, byWidth: {}, consoleErrors, failedRequests };
    try {
        const response = await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 });
        result.status = response?.status() ?? null;
        result.finalUrl = new URL(page.url()).pathname;
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(600);
        result.title = (await page.locator('h1').first().textContent().catch(() => null))?.trim() ?? null;

        for (const width of WIDTHS) {
            await page.setViewportSize({ width, height: width < 500 ? 780 : 900 });
            await page.waitForTimeout(220);
            result.byWidth[width] = await page.evaluate(measure);
        }
        // L1 - axe, in both themes, because contrast is the rule that differs
        // between them and it is the one the rubric calls a BLAD.
        await page.setViewportSize({ width: 1440, height: 900 });
        result.axe = {};
        for (const scheme of ['light', 'dark']) {
            await page.emulateMedia({ colorScheme: scheme });
            await page.waitForTimeout(250);
            result.axe[scheme] = await runAxe(page);
        }
        // C1 - the withdrawn glow shows up in the dark theme, so the elevation
        // rules get a second reading there.
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.waitForTimeout(200);
        const dark = await page.evaluate(measure);
        result.dark = { c1: dark.c1, c2: dark.c2 };

        if (shots) {
            // The panel scrolls inside `main`, so `fullPage` captures the first
            // screen and calls it the whole page. A tall viewport is what
            // actually shows the rest of the view.
            const slug = route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';
            await page.setViewportSize({ width: 1440, height: 2000 });
            await page.waitForTimeout(400);
            await page.screenshot({ path: path.join(SHOTS, `${slug}-1440-dark.png`) });
            await page.emulateMedia({ colorScheme: 'light' });
            await page.waitForTimeout(250);
            await page.screenshot({ path: path.join(SHOTS, `${slug}-1440-light.png`) });
            await page.setViewportSize({ width: 390, height: 1800 });
            await page.waitForTimeout(400);
            await page.screenshot({ path: path.join(SHOTS, `${slug}-390-light.png`) });
            result.shots = slug;
        }
    } catch (error) {
        result.error = String(error).slice(0, 300);
    }
    await page.close();
    return result;
}

// Placeholders in the view list ({slug}, {id}) are resolved from the running
// app rather than hardcoded, so the sweep survives a reseed.
async function discover(context) {
    const page = await context.newPage();
    const ctx = {};
    await page.goto('/szkoly', { waitUntil: 'networkidle' }).catch(() => {});
    ctx.slug = await page.evaluate(() => {
        const link = [...document.querySelectorAll('a[href^="/szkoly/"]')]
            .map((a) => a.getAttribute('href'))
            .find((h) => /^\/szkoly\/[^/]+$/.test(h));
        return link ? link.split('/')[2] : null;
    });
    if (ctx.slug) {
        await page.goto(`/szkoly/${ctx.slug}/kursanci`, { waitUntil: 'networkidle' }).catch(() => {});
        ctx.studentId = await page.evaluate(() => {
            const link = [...document.querySelectorAll('a[href*="/kursanci/"]')]
                .map((a) => a.getAttribute('href'))
                .find((h) => /\/kursanci\/[0-9a-f-]{16,}/.test(h));
            return link ? link.match(/\/kursanci\/([0-9a-f-]{16,})/)[1] : null;
        });
        await page.goto(`/szkoly/${ctx.slug}/pracownicy`, { waitUntil: 'networkidle' }).catch(() => {});
        ctx.staffId = await page.evaluate(() => {
            const link = [...document.querySelectorAll('a[href*="/pracownicy/"]')]
                .map((a) => a.getAttribute('href'))
                .find((h) => /\/pracownicy\/[0-9a-f-]{16,}/.test(h));
            return link ? link.match(/\/pracownicy\/([0-9a-f-]{16,})/)[1] : null;
        });
    }
    await page.close();
    writeFileSync(path.join(OUT, 'context.json'), JSON.stringify(ctx, null, 2));
    return ctx;
}

function summarise(result) {
    const lines = [];
    const worst = {};
    for (const [width, m] of Object.entries(result.byWidth)) {
        if (m.a1) worst.a1 = [...(worst.a1 ?? []), `${width}px +${m.a1.overflowBy}px (${m.a1.widest[0] ?? '?'})`];
        for (const key of ['a3', 'a4', 'a8', 'b1', 'b3', 'b4', 'c1', 'c2', 'd1', 'd4', 'h1']) {
            if (m[key]?.length) {
                worst[key] = worst[key] ?? {};
                worst[key][width] = m[key];
            }
        }
    }
    lines.push(`${result.route}  [HTTP ${result.status}${result.finalUrl && result.finalUrl !== result.route ? ` -> ${result.finalUrl}` : ''}]`);
    if (result.error) lines.push(`   ERROR ${result.error}`);
    for (const [rule, data] of Object.entries(worst)) {
        if (rule === 'a1') { lines.push(`   A1 overflow: ${data.join('; ')}`); continue; }
        const widths = Object.keys(data).join(',');
        const sample = Object.values(data)[0].slice(0, 3);
        lines.push(`   ${rule.toUpperCase()} @${widths}: ${sample.join(' | ')}${Object.values(data)[0].length > 3 ? ` (+${Object.values(data)[0].length - 3})` : ''}`);
    }
    for (const [scheme, violations] of Object.entries(result.axe ?? {})) {
        if (violations.length) {
            lines.push(`   L1 axe ${scheme}: ${violations.map((v) => `${v.id}(${v.impact} x${v.nodes}) ${v.sample}`).join(' | ')}`);
        }
    }
    if (result.dark?.c1?.length) lines.push(`   C1 dark glow: ${result.dark.c1.slice(0, 2).join(' | ')}`);
    if (result.consoleErrors.length) lines.push(`   L6 console: ${[...new Set(result.consoleErrors)].slice(0, 3).join(' | ')}`);
    if (result.failedRequests.length) lines.push(`   L7 network: ${[...new Set(result.failedRequests)].slice(0, 3).join(' | ')}`);
    return lines.join('\n');
}

// Importing this file must not start a browser: the test only needs the pure
// route helpers above.
const invokedDirectly = process.argv[1]
    && pathToFileURL(process.argv[1]).href === import.meta.url;

if (invokedDirectly) {
const role = flag('role', 'owner');
const browser = await chromium.launch();
const context = await sessionFor(browser, role);

if (flag('discover')) {
    console.log(JSON.stringify(await discover(context), null, 2));
} else if (flag('probe')) {
    // Section M of the rubric: what a role actually sees. Reports the shape of
    // the answer (denial vs empty vs data) rather than screenshots, because the
    // question is whether the two differ at all.
    const ctxFile = path.join(OUT, 'context.json');
    const vars = existsSync(ctxFile) ? JSON.parse(readFileSync(ctxFile, 'utf8')) : {};
    const page = await context.newPage();
    for (const raw of String(flag('probe')).split(',').map((r) => r.trim()).filter(Boolean)) {
        const route = raw.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`);
        const response = await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => null);
        await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(400);
        const seen = await page.evaluate(() => {
            // `main`, not `body`: the sidebar would otherwise fill every excerpt
            // with navigation and hide the answer the probe is asking about.
            const text = (document.querySelector('main') ?? document.body).innerText;
            const money = text.match(/\d[\d\s]*(,\d{2})?\s*(zł|PLN)/g) ?? [];
            return {
                h1: document.querySelector('h1')?.textContent?.trim() ?? null,
                rows: document.querySelectorAll('tbody tr').length,
                denial: /nie masz (dostępu|uprawnie)|brak dostępu|brak uprawnie|403/i.test(text),
                notFound: /nie znaleziono|nie istnieje|404/i.test(text),
                emptyState: /nic tu nie ma|brak (danych|wyników|pozycji|zgłoszeń|kursantów)|niczego tu/i.test(text),
                moneyCount: money.length,
                moneySample: money.slice(0, 3),
                lead: text.replace(/\s+/g, ' ').slice(0, 320),
            };
        });
        console.log(JSON.stringify({
            route, status: response?.status() ?? null,
            finalUrl: new URL(page.url()).pathname, ...seen,
        }));
    }
    await page.close();
} else if (flag('slow')) {
    // Section G: what the screen says while it waits. Every API call is delayed
    // so the loading state is long enough to look at, which is the only way to
    // tell "nothing yet" apart from "broken".
    const ctxFile = path.join(OUT, 'context.json');
    const vars = existsSync(ctxFile) ? JSON.parse(readFileSync(ctxFile, 'utf8')) : {};
    const delay = Number(flag('delay', 3000));
    const page = await context.newPage();
    await page.route('**/api/**', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, delay));
        await route.continue();
    });
    for (const raw of String(flag('slow')).split(',').map((r) => r.trim()).filter(Boolean)) {
        const route = raw.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`);
        await page.setViewportSize({ width: 1440, height: 900 });
        const nav = page.goto(route, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
        await page.waitForTimeout(1200);
        const during = await page.evaluate(() => {
            const main = document.querySelector('main') ?? document.body;
            const spinners = main.querySelectorAll('[class*=animate-spin],[role=progressbar],[data-slot=skeleton],[class*=skeleton],[class*=animate-pulse]');
            return {
                text: main.innerText.replace(/\s+/g, ' ').trim().slice(0, 200),
                indicators: spinners.length,
                progressbar: main.querySelectorAll('[role=progressbar]').length,
                blocks: main.querySelectorAll('*').length,
            };
        });
        const slug = route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';
        await page.screenshot({ path: path.join(SHOTS, `loading-${slug}.png`) });
        await nav;
        await page.waitForTimeout(delay + 1500);
        const after = await page.evaluate(() => {
            const main = document.querySelector('main') ?? document.body;
            return { text: main.innerText.replace(/\s+/g, ' ').trim().slice(0, 120), blocks: main.querySelectorAll('*').length };
        });
        console.log(JSON.stringify({ route, during, after }));
    }
    await page.close();
} else if (flag('inspect')) {
    // Every sweep finding gets checked against the real DOM before it becomes a
    // note, so the lookup that does it lives here instead of in a throwaway.
    const page = await context.newPage();
    await page.goto(String(flag('route')), { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(600);
    const width = Number(flag('width', 1440));
    await page.setViewportSize({ width, height: width < 500 ? 780 : 900 });
    await page.waitForTimeout(300);
    console.log(JSON.stringify(await page.evaluate((selector) => {
        const matches = [...document.querySelectorAll(selector)];
        return { count: matches.length, items: matches.slice(0, 8).map((el) => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return {
                text: (el.textContent ?? '').trim().slice(0, 60),
                classes: el.className?.toString?.() ?? '',
                fontSize: cs.fontSize,
                letterSpacing: cs.letterSpacing,
                fontFamily: cs.fontFamily.split(',')[0],
                fontWeight: cs.fontWeight,
                color: cs.color,
                background: cs.backgroundColor,
                radius: cs.borderRadius,
                shadow: cs.boxShadow === 'none' ? null : cs.boxShadow,
                box: { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) },
                html: el.outerHTML.slice(0, 240),
            };
        }) };
    }, String(flag('inspect'))), null, 2));
    await page.close();
} else {
    const ctxFile = path.join(OUT, 'context.json');
    const vars = existsSync(ctxFile) ? JSON.parse(readFileSync(ctxFile, 'utf8')) : {};
    const routes = resolveRoutes(flag('routes', '/'), vars);
    const missing = unresolved(routes);
    if (missing.length) {
        console.log(`unresolved placeholders (run --discover first): ${missing.join(', ')}`);
    }

    const results = [];
    for (const route of routes) {
        const result = await auditRoute(context, route, { shots: !flag('no-shots') });
        results.push(result);
        console.log(summarise(result));
    }
    const stamp = String(flag('out', 'run'));
    writeFileSync(path.join(OUT, `${stamp}.json`), JSON.stringify(results, null, 2));
    console.log(`\n${results.length} routes -> ${path.join(OUT, `${stamp}.json`)}`);
}

await context.close();
await browser.close();
}
