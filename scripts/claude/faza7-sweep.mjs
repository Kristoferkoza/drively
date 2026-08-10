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
    manager: 'manager@drively.com',
    student: 'student@drively.com',
    instructor: 'instructor@drively.com',
    'instructor-new': 'instructor-new@drively.com',
    'instructor-two-schools': 'instructor-two-schools@drively.com',
    office: 'school-office@drively.com',
    'office-docs': 'office-docs@drively.com',
    'office-pricing': 'office-pricing@drively.com',
    'payments-staff': 'payments-staff@drively.com',
    candidate: 'candidate@drively.com',
    passed: 'passed@drively.com',
    new: 'new@drively.com',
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

/**
 * Rules J1 and J6 as data, not as code buried in the page.
 *
 * `measure` is serialised by page.evaluate, so anything it closes over arrives
 * undefined and the rule quietly matches nothing. Passing these in as an
 * argument keeps one source of truth and, more to the point, makes them
 * testable: a language rule that is subtly wrong either floods every route or
 * reports nothing, and both failures look like success from the outside.
 */
export const LANGUAGE = {
    // Multi-word implementation vocabulary, matched literally.
    jargon: [
        'backend', 'endpoint', 'serializer', 'payload', 'entitlement',
        'settlement', 'provider', 'undefined', 'NaN', 'localStorage',
        'Internal Server Error', 'Bad Request', 'Unauthorized', 'Forbidden',
        'stack trace', 'traceback', 'Traceback', 'ZodError', 'fetch failed',
        'Too small', 'Too big', 'Invalid input', 'must contain', 'at least',
    ],
    // Standalone words need a boundary: `null` inside "annullowany" is not
    // jargon and `API` inside "kAPItal" is not either.
    jargonWord: '\\b(null|API|UUID|JSON|HTTP|token|boolean|enum|schema|timestamp|nullable)\\b',
    httpCode: '\\b(?:HTTP|status|kod)\\s*[:=]?\\s*(?:4\\d{2}|5\\d{2})\\b',
    // Two hits in one text node, because a lone "OK" or "PDF" is a loanword,
    // not a language slip.
    english: '\\b(the|and|are|was|were|this|that|with|from|your|please|should|expected|received|invalid|required|characters?|string|value|field|failed|loading|submit|cancel|delete|save|page|user|error)\\b',
    // Polish words whose diacritic-free spelling is not a Polish word at all.
    // A word that is valid either way (jazdy, kursanci, zadania) is not here.
    noDiacritics: '\\b(wiecej|zglos|zgloszenie|zgloszenia|prosze|dziekujemy|blad|bledy|bledow|nastepny|nastepna|platnosc|platnosci|szkola|szkole|wiadomosc|wiadomosci|dostepnosc|niedostepny|uzytkownik|uzytkownicy|haslo|imie|miesiac|tydzien|sroda|piatek|pazdziernik|wrzesien|kwiecien|sierpien|grudzien|styczen|wlasciciel|jezyk|recznie|obowiazkowe|swiadectwo|zaswiadczenie|potwierdzenie|nastepnie)\\b',
    // Polish numeral agreement. A count glued to a noun by a template picks one
    // form and keeps it, which reads as broken Polish at every count but the
    // one the author had in mind. Only the two unambiguous shapes are matched:
    // "1 <genitive plural>" is always wrong, and 2/3/4 take the nominative
    // plural, never the genitive in -ow.
    numeral: '(?:^|[^\\d])1\\s+([a-ząćęłńóśźż]+(?:ów|ach|ami|ych|ich|om))\\b|(?:^|[^\\d1])([234])\\s+([a-ząćęłńóśźż]+ów)\\b',
};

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
function measure(lang) {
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
        a5: [], b2: [], b5: [], b6: [], c3: [], d2: [], d5: [],
        e1: [], i1: [], j1: [], j6: [], k1: [], k5: [], l5: [],
    };

    const JARGON = lang.jargon;
    const JARGON_WORD = new RegExp(lang.jargonWord, 'i');
    const HTTP_CODE = new RegExp(lang.httpCode, 'i');
    const EN = new RegExp(lang.english, 'gi');
    const NO_DIACRITICS = new RegExp(lang.noDiacritics, 'i');
    const NUMERAL = new RegExp(lang.numeral, 'i');
    const CONTROL = 'button,a,[role=button],[role=tab],[role=switch],[role=checkbox],input[type=checkbox],input[type=radio],summary';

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

        // A5 - an action that hangs off the edge is unreachable, not just ugly.
        // A button sitting past the fold of a table that scrolls in its own
        // frame is reachable by scrolling that frame, which rule A2 allows, so
        // only a button with no scrollable ancestor counts here.
        if (el.matches('[data-slot=button]') && rect.width > 0
            && (rect.right > doc.clientWidth + 1 || rect.left < -1)) {
            let scrollable = false;
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                if (['auto', 'scroll'].includes(getComputedStyle(p).overflowX)) { scrollable = true; break; }
            }
            if (!scrollable) out.a5.push(`${describe(el)} x=${Math.round(rect.left)}..${Math.round(rect.right)} of ${doc.clientWidth}`);
        }

        // B5/B6 - the section marker. It is a ::before bar, so it is clipped by
        // the card's own radius only while the card keeps overflow hidden.
        if (el.matches('[data-slot=card]')) {
            const bar = getComputedStyle(el, '::before');
            if (bar.content !== 'none' && parseFloat(bar.width) > 0 && parseFloat(bar.width) < 8) {
                out.b6.push(describe(el));
                if (cs.overflow !== 'hidden') out.b5.push(`${describe(el)} overflow=${cs.overflow}`);
            }
        }

        // C3 - a hand-drawn surface inside a card. Nested [data-slot=card] is
        // neutralised by card.tsx itself, so the real offender is the div that
        // grows its own border and radius next to it.
        if (!el.matches('[data-slot]') && el.closest('[data-slot=card]')
            && maxR >= 8 && maxR < 100 && cs.borderStyle !== 'none'
            && !el.closest(LIFTED) && el.children.length > 0) {
            out.c3.push(`${describe(el)} radius=${maxR}px border=${cs.borderStyle}`);
        }

        // D2 - numbers compared down a column need a fixed digit width.
        if (el.matches('td') && /\d/.test(el.textContent ?? '')
            && !cs.fontVariantNumeric.includes('tabular-nums')) {
            out.d2.push(describe(el));
        }

        // E1 - a status badge carries a glyph as well as a tone, because colour
        // alone is not a signal anyone can read.
        if (el.matches('[data-slot=badge]') && !el.querySelector('svg')) {
            out.e1.push(describe(el));
        }

        // L5 - a touch target below 44 px is a miss on a phone. Measured only
        // at phone widths; a mouse pointer does not need the floor. A link
        // inside a line of prose is excluded: it is as tall as the line it sits
        // in by definition, and padding it to 44 px would break the paragraph.
        const proseLink = el.tagName === 'A' && !el.matches('[data-slot=button]') && rect.height <= 26;
        if (doc.clientWidth <= 480 && el.matches(CONTROL) && !proseLink
            && cs.display !== 'inline' && rect.width > 0
            && (rect.width < 44 || rect.height < 44)) {
            out.l5.push(`${describe(el)} ${Math.round(rect.width)}x${Math.round(rect.height)}`);
        }

        // J1/J6 - what the words say. Leaf nodes only: taking a parent's text
        // would report the same sentence once per ancestor.
        if (el.children.length === 0) {
            const words = (el.textContent ?? '').trim();
            if (words.length > 2 && !el.closest('code,pre,[data-slot=chart]')) {
                const hit = JARGON.find((term) => words.includes(term));
                if (hit) out.j1.push(`"${words.slice(0, 80)}" <- ${hit}`);
                else if (JARGON_WORD.test(words)) out.j1.push(`"${words.slice(0, 80)}" <- ${words.match(JARGON_WORD)[0]}`);
                else if (HTTP_CODE.test(words)) out.j1.push(`"${words.slice(0, 80)}" <- kod HTTP`);
                const count = words.match(NUMERAL);
                if (count) out.j6.push(`"${words.slice(0, 80)}" <- odmiana liczebnika: ${count[0].trim()}`);
                if (words.length > 10 && !/^[\d\s.,:/-]+$/.test(words)) {
                    const english = [...new Set((words.match(EN) ?? []).map((w) => w.toLowerCase()))];
                    if (english.length >= 2) out.j6.push(`"${words.slice(0, 80)}" <- ${english.join(',')}`);
                    else if (NO_DIACRITICS.test(words) && !words.includes('/')) {
                        out.j6.push(`"${words.slice(0, 80)}" <- brak diakrytyki: ${words.match(NO_DIACRITICS)[0]}`);
                    }
                }
            }
        }
    }

    // B2 - a control and its label sit on one line.
    for (const box of document.querySelectorAll('input[type=checkbox],input[type=radio],[role=checkbox],[role=switch]')) {
        const id = box.getAttribute('id');
        const label = (id && document.querySelector(`label[for="${CSS.escape(id)}"]`))
            ?? box.closest('label')
            ?? (box.parentElement?.querySelector('label'));
        if (!label) continue;
        const a = box.getBoundingClientRect();
        const b = label.getBoundingClientRect();
        if (a.height === 0 || b.height === 0) continue;
        if (Math.abs(a.top - b.top) > 40) continue;
        const delta = Math.abs((a.top + a.height / 2) - (b.top + Math.min(b.height, 24) / 2));
        if (delta > 3) out.b2.push(`${describe(box)} vs "${(label.textContent ?? '').trim().slice(0, 40)}" off by ${delta.toFixed(1)}px`);
    }

    // D5 - the outline of the page. A jump from h1 to h3 leaves a screen reader
    // announcing a level that has no parent.
    const headings = [...(document.querySelector('main') ?? document.body).querySelectorAll('h1,h2,h3,h4,h5,h6')]
        .filter((h) => (h.textContent ?? '').trim().length > 0 && !h.closest('.sr-only'));
    if (headings.length && Number(headings[0].tagName[1]) !== 1) {
        out.d5.push(`pierwszy nagłówek to ${headings[0].tagName}: "${(headings[0].textContent ?? '').trim().slice(0, 40)}"`);
    }
    for (let i = 1; i < headings.length; i += 1) {
        const prev = Number(headings[i - 1].tagName[1]);
        const now = Number(headings[i].tagName[1]);
        if (now - prev > 1) out.d5.push(`${headings[i - 1].tagName} -> ${headings[i].tagName} przy "${(headings[i].textContent ?? '').trim().slice(0, 40)}"`);
    }

    // I1 - a chart that does not say what it shows.
    for (const chart of document.querySelectorAll('[data-slot=chart]')) {
        const labelled = chart.getAttribute('aria-label')
            || chart.closest('figure')?.querySelector('figcaption')
            || chart.closest('[data-slot=card]')?.querySelector('[data-slot=card-title]');
        if (!labelled) out.i1.push(describe(chart));
    }

    // K1 - the navigation says where you are.
    const navs = [...document.querySelectorAll('nav')];
    if (navs.length && !document.querySelector('nav [aria-current]')) {
        out.k1.push(`${navs.length} nav bez aria-current`);
    }

    // K5 - a decorative glyph beside the page title.
    const h1 = document.querySelector('main h1') ?? document.querySelector('h1');
    if (h1) {
        const glyph = h1.querySelector('svg')
            || (h1.previousElementSibling?.tagName?.toLowerCase() === 'svg' ? h1.previousElementSibling : null)
            || h1.parentElement?.querySelector(':scope > svg');
        if (glyph) out.k5.push(`h1 "${(h1.textContent ?? '').trim().slice(0, 40)}" z glifem`);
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

    // B6 asks for at most one marker per view, so a single hit is the rule
    // being kept, not broken. Reporting it would bury the real case in noise.
    if (out.b6.length <= 1) out.b6 = [];

    for (const key of Object.keys(out)) {
        if (Array.isArray(out[key])) out[key] = [...new Set(out[key])].slice(0, 25);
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
            result.byWidth[width] = await page.evaluate(measure, LANGUAGE);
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
        const dark = await page.evaluate(measure, LANGUAGE);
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
async function discover(context, role = 'owner') {
    const page = await context.newPage();
    const file = path.join(OUT, 'context.json');
    // Merged, not overwritten: the identifiers live behind different roles
    // (a course belongs to the student, a school slug to the panel), so
    // discovery runs several times and each pass only knows its own share.
    const ctx = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};

    // Pulls the first href on the current page that matches, and returns the
    // capture group. A route list built from guesses audits 404 pages.
    const grab = async (pattern, group = 1) => page.evaluate(([source, index]) => {
        const re = new RegExp(source);
        const hit = [...document.querySelectorAll('a[href]')]
            .map((a) => a.getAttribute('href'))
            .find((href) => re.test(href));
        return hit ? (hit.match(re)[index] ?? null) : null;
    }, [pattern, group]);
    const visit = async (route) => {
        await page.goto(route, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(300);
    };

    if (role === 'owner') {
        await visit('/szkoly');
        ctx.slug = await grab('^/szkoly/([^/]+)$');
        if (ctx.slug) {
            await visit(`/szkoly/${ctx.slug}/kursanci`);
            ctx.studentId = await grab('/kursanci/([0-9a-f-]{16,})');
            await visit(`/szkoly/${ctx.slug}/pracownicy`);
            ctx.staffId = await grab('/pracownicy/([0-9a-f-]{16,})');
            await visit(`/szkoly/${ctx.slug}/lekcje/przeszle`);
            ctx.lessonId = await grab('/lekcje/([0-9a-f-]{16,})');
            await visit(`/szkoly/${ctx.slug}/kursanci/egzaminy`);
            ctx.examId = await grab('/egzamin/([0-9a-f-]{16,})');
            await visit(`/szkoly/${ctx.slug}/szkola/oddzialy`);
            ctx.branchId = await grab('/oddzialy/([0-9a-f-]{16,})');
            await visit(`/szkoly/${ctx.slug}/kursanci/oczekujacy`);
            ctx.pendingInstructorId = await grab('/instruktorzy/([0-9a-f-]{16,})');
        }
    }
    if (role === 'student') {
        await visit('/moje-kursy');
        ctx.courseId = await grab('/moje-kursy/([0-9a-f-]{16,})');
        await visit('/teoria');
        ctx.categoryId = await grab('/teoria/kategorie/([^/?#]+)');
        await visit('/strefa-kierowcy/materialy');
        ctx.materialId = await grab('/materialy/([0-9a-f-]{16,})');
        await visit('/strefa-kierowcy/aktualnosci');
        ctx.newsId = await grab('/aktualnosci/([0-9a-f-]{16,})');
        await visit('/strefa-kierowcy/praca');
        ctx.jobId = await grab('/praca/([0-9a-f-]{16,})');
        await visit('/profil/platnosci');
        ctx.sessionId = await grab('/platnosci/([0-9a-f-]{16,})');
        await visit('/wyszukiwarka/szkoly');
        ctx.schoolUuid = await grab('/wyszukiwarka/szkoly/([0-9a-f-]{16,})');
        ctx.courseOfferId = await grab('/wyszukiwarka/kursy/([0-9a-f-]{16,})');
    }
    if (role === 'anon') {
        await visit('/szkoly-jazdy');
        ctx.miasto = await grab('^/szkoly-jazdy/([^/]+)$');
        if (ctx.miasto) {
            await visit(`/szkoly-jazdy/${ctx.miasto}`);
            ctx.szkola = await grab(`^/szkoly-jazdy/${ctx.miasto}/([^/]+)$`);
            if (ctx.szkola) {
                await visit(`/szkoly-jazdy/${ctx.miasto}/${ctx.szkola}`);
                ctx.publicCourseId = await grab('/kursy/([0-9a-f-]{16,})');
            }
        }
    }

    await page.close();
    writeFileSync(file, JSON.stringify(ctx, null, 2));
    return ctx;
}

function summarise(result) {
    const lines = [];
    const worst = {};
    for (const [width, m] of Object.entries(result.byWidth)) {
        if (m.a1) worst.a1 = [...(worst.a1 ?? []), `${width}px +${m.a1.overflowBy}px (${m.a1.widest[0] ?? '?'})`];
        for (const key of ['a3', 'a4', 'a5', 'a8', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6',
            'c1', 'c2', 'c3', 'd1', 'd2', 'd4', 'd5', 'e1', 'h1', 'i1', 'j1', 'j6', 'k1', 'k5', 'l5']) {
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
    console.log(JSON.stringify(await discover(context, role), null, 2));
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
                // The product words a denial as "poza Twoim zakresem" plus the
                // name of the missing permission, not as "brak dostępu". A
                // pattern written from the developer's vocabulary instead of
                // the product's counted two denials where there were sixteen.
                denial: /poza twoim zakresem|poproś właściciela o uprawnienie|nie masz (dostępu|uprawnie)|brak dostępu|brak uprawnie|403/i.test(text),
                notFound: /nie znaleziono strony|nie znaleziono|nie istnieje|404/i.test(text),
                crash: /nie udało się załadować|nieoczekiwany błąd|coś poszło nie tak|identyfikator błędu/i.test(text),
                emptyState: /nic tu nie ma|brak (danych|wyników|pozycji|zgłoszeń|kursantów)|niczego tu|nie ma jeszcze/i.test(text),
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
} else if (flag('print')) {
    // Block E of the view list: what actually comes out of Ctrl+P. Two things
    // decide it and neither is visible on screen - whether the panel chrome is
    // still in the printed flow, and whether the sheet is wider than the paper.
    const ctxFile = path.join(OUT, 'context.json');
    const vars = existsSync(ctxFile) ? JSON.parse(readFileSync(ctxFile, 'utf8')) : {};
    const page = await context.newPage();
    for (const raw of String(flag('print')).split(',').map((r) => r.trim()).filter(Boolean)) {
        const route = raw.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`);
        // A4 at 96 dpi is 794 CSS px and Chrome's default margin leaves 718 for
        // content. The old 1240 was labelled "A4 at 150 dpi" and was simply a
        // number: nothing in the print pipeline uses it, so every overflow it
        // reported was measured against a sheet that does not exist.
        await page.setViewportSize({ width: 718, height: 1123 });
        const response = await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => null);
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await page.emulateMedia({ media: 'print' });
        await page.waitForTimeout(500);
        const seen = await page.evaluate(() => {
            const doc = document.documentElement;
            const visible = (sel) => [...document.querySelectorAll(sel)]
                .filter((el) => {
                    const cs = getComputedStyle(el);
                    return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
                }).length;
            // Overflow is a question about the sheet, so it is asked of the printed
            // document and of painted text only.
            //
            // `document.scrollWidth` cannot answer it. Print isolation hides the
            // panel with `body * { visibility: hidden }` (lib/print/isolation.ts),
            // and a visibility-hidden box still takes its space, so the document
            // scroll width includes the sidebar and the module tabs. That is how
            // this sweep reported "5 px wider than the sheet" on two documents
            // whose text ends 8 px inside it: the 5 px was a grid gap in an empty
            // box, and the wider number was a nav tab nobody prints. Owner refuted
            // it from the print preview on 2026-08-08, and he was right.
            const printRoot =
                document.querySelector(
                    '[data-enrollment-documentation-card-root], [data-exam-sheet-root], [data-certificate-root], [data-contract-root], [data-theory-schedule-root], [data-authority-report-document], .lesson-documentation-print-page-document',
                ) ?? null;

            const farthestTextRight = (root) => {
                if (!root) return null;
                let farthest = 0;
                const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
                while (walker.nextNode()) {
                    const node = walker.currentNode;
                    if (!node.textContent?.trim()) continue;
                    const range = document.createRange();
                    range.selectNodeContents(node);
                    const right = range.getBoundingClientRect().right;
                    if (right > farthest) farthest = right;
                }
                return Math.round(farthest);
            };

            const textRight = farthestTextRight(printRoot);
            return {
                printRoot: printRoot
                    ? [...printRoot.attributes].map((a) => a.name).find((n) => n.startsWith('data-')) ?? printRoot.className
                    : null,
                sheetWidth: doc.clientWidth,
                textRight,
                overflowX:
                    textRight === null ? null : Math.max(0, textRight - doc.clientWidth),
                chrome: { nav: visible('nav'), sidebar: visible('[data-slot=sidebar]'), buttons: visible('[data-slot=button]') },
                heightPx: doc.scrollHeight,
                // J5: a working-layout notice is what keeps the document from
                // claiming an official form it does not follow.
                notice: /układ roboczy|nie jest (urzędowym|oficjalnym)|robocz[ay]/i.test(document.body.innerText),
                // Not a document at all, so the chrome counts below say nothing
                // about printing. A print route that bails out renders the panel
                // 404, and the panel has no print rules, so every measurement
                // fires at once - which is how this sweep once reported that a
                // certificate "prints the panel" for a student who has none.
                // Nobody prints a page reading "not found", and the print link
                // only exists once the document does, so the state is
                // unreachable. Judge such a route on the screen, not on paper.
                notADocument:
                    /nie znaleziono strony|poza twoim zakresem|nie udało się załadować/i.test(
                        document.body.innerText,
                    ),
                lead: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200),
            };
        });
        await page.emulateMedia({ media: 'screen' });
        const { notADocument, ...measured } = seen;
        console.log(JSON.stringify(notADocument
            ? { route, status: response?.status() ?? null, skipped: 'not a document on this state - judge it on screen', lead: measured.lead }
            : { route, status: response?.status() ?? null, ...measured }));
    }
    await page.close();
} else if (flag('forms')) {
    // Section J4 and the 407 uncustomised `.min()` calls behind finding 55.
    // Submitting an empty form is the cheapest question a validator can be
    // asked, and the answer is the copy the user actually reads.
    const ctxFile = path.join(OUT, 'context.json');
    const vars = existsSync(ctxFile) ? JSON.parse(readFileSync(ctxFile, 'utf8')) : {};
    const page = await context.newPage();
    for (const raw of String(flag('forms')).split(',').map((r) => r.trim()).filter(Boolean)) {
        const route = raw.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`);
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(500);

        const triggers = await page.locator('[data-slot=dialog-trigger],[data-slot=sheet-trigger]').all();
        const surfaces = [{ name: 'strona', open: async () => {} }];
        for (let i = 0; i < Math.min(triggers.length, 6); i += 1) {
            const label = (await triggers[i].textContent().catch(() => ''))?.trim().slice(0, 40) || `trigger ${i}`;
            surfaces.push({
                name: label,
                open: async () => {
                    await page.locator('[data-slot=dialog-trigger],[data-slot=sheet-trigger]').nth(i).click({ timeout: 5000 });
                    await page.waitForTimeout(700);
                },
            });
        }

        for (const surface of surfaces) {
            await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
            await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});
            await page.waitForTimeout(400);
            try { await surface.open(); } catch { continue; }
            const scope = surface.name === 'strona' ? page.locator('main') : page.locator('[role=dialog]').last();
            if (await scope.count() === 0) continue;
            const submit = scope.locator('button[type=submit],[data-slot=button][type=submit]').first();
            if (await submit.count() === 0) continue;
            const before = await scope.evaluate((el) => [...el.querySelectorAll('input,textarea,select')]
                .map((f) => `${f.getAttribute('name') ?? f.getAttribute('id') ?? f.type}=${'value' in f ? String(f.value).slice(0, 24) : ''}`)).catch(() => []);
            await submit.click({ timeout: 5000 }).catch(() => {});
            await page.waitForTimeout(900);
            const after = await scope.evaluate((el) => {
                const messages = [...el.querySelectorAll('[data-slot=form-message],[role=alert],[aria-live],.text-destructive,[data-slot=field-error]')]
                    .map((m) => (m.textContent ?? '').trim())
                    .filter((t) => t.length > 0);
                const fields = [...el.querySelectorAll('input,textarea,select')]
                    .map((f) => `${f.getAttribute('name') ?? f.getAttribute('id') ?? f.type}=${'value' in f ? String(f.value).slice(0, 24) : ''}`);
                const invalid = el.querySelectorAll('[aria-invalid=true]').length;
                return { messages: [...new Set(messages)], fields, invalid };
            }).catch(() => ({ messages: [], fields: [], invalid: 0 }));
            console.log(JSON.stringify({
                route, surface: surface.name,
                messages: after.messages.slice(0, 12),
                invalidFields: after.invalid,
                fieldsCleared: before.length > 0 && before.join('|') !== after.fields.join('|'),
            }));
        }
    }
    await page.close();
} else if (flag('keyboard')) {
    // Rules L2 and L3. Walking Tab is the only way to see the order the DOM
    // really offers, and the only way to catch a control the mouse can reach
    // and the keyboard cannot.
    const ctxFile = path.join(OUT, 'context.json');
    const vars = existsSync(ctxFile) ? JSON.parse(readFileSync(ctxFile, 'utf8')) : {};
    const page = await context.newPage();
    for (const raw of String(flag('keyboard')).split(',').map((r) => r.trim()).filter(Boolean)) {
        const route = raw.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`);
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(500);
        const order = [];
        const noRing = [];
        let previous = null;
        let backwards = 0;
        for (let i = 0; i < 60; i += 1) {
            await page.keyboard.press('Tab');
            const stop = await page.evaluate(() => {
                const el = document.activeElement;
                if (!el || el === document.body) return null;
                const cs = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                return {
                    tag: el.tagName.toLowerCase(),
                    name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40),
                    y: Math.round(r.top),
                    x: Math.round(r.left),
                    right: Math.round(r.right),
                    inMain: !!el.closest('main'),
                    ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0,
                    shadow: cs.boxShadow !== 'none',
                    offscreen: r.width === 0 && r.height === 0,
                };
            });
            if (!stop) break;
            order.push(`${stop.tag}:${stop.name}`);
            if (!stop.ring && !stop.shadow && !stop.offscreen) noRing.push(`${stop.tag}:${stop.name}`);
            // Going up the page only counts as a break in tab order when the two
            // stops share a column. Comparing `y` alone called every move from one
            // column to the next a jump backwards, which is how this sweep once
            // reported the breadcrumb (top of the content) as a defect for sitting
            // above the last item of the sidebar.
            const sameColumn =
                previous &&
                stop.x < previous.right &&
                stop.right > previous.x;
            if (stop.inMain && sameColumn && stop.y < previous.y - 40) {
                backwards += 1;
            }
            if (stop.inMain) previous = stop;
        }
        console.log(JSON.stringify({
            route, stops: order.length, backwardsJumps: backwards,
            withoutFocusRing: [...new Set(noRing)].slice(0, 10),
            first: order.slice(0, 6), last: order.slice(-4),
        }));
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
