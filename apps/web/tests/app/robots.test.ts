import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import robots from '@/app/robots';

// QA-SEO-001. A bare "/strefa-kierowcy" disallow entry is a prefix rule, so it
// blocked the whole public content tree that sits under the same segment as
// the private, personalised routes. This mirrors the standard robots.txt
// matching a search engine actually applies (`Disallow: /foo` blocks `/foo`
// and everything under it; `$` anchors to the exact URL), rather than only
// checking the raw string list, which is exactly what let the prefix
// collision through unnoticed.
function isDisallowed(rules: string[], path: string): boolean {
    return rules.some((rule) => {
        if (rule.endsWith('$')) return path === rule.slice(0, -1);
        return path === rule || path.startsWith(rule);
    });
}

function disallowRules(): string[] {
    const { rules } = robots();
    const rule = Array.isArray(rules) ? rules[0] : rules;
    const disallow = rule.disallow;
    return Array.isArray(disallow) ? disallow : disallow ? [disallow] : [];
}

describe('robots', () => {
    it('disallows every personalised strefa-kierowcy route', () => {
        const rules = disallowRules();
        for (const path of [
            '/strefa-kierowcy',
            '/strefa-kierowcy/moderacja',
            '/strefa-kierowcy/moderacja/oczekujace',
            '/strefa-kierowcy/materialy/zapisane',
            '/strefa-kierowcy/materialy/przerobione',
            '/strefa-kierowcy/po-zdaniu/przypomnienia',
            '/strefa-kierowcy/po-zdaniu/okres-probny',
            '/strefa-kierowcy/aktualnosci/powiadomienia',
        ]) {
            assert.equal(isDisallowed(rules, path), true, path);
        }
    });

    it('allows every public strefa-kierowcy content route the sitemap advertises', () => {
        const rules = disallowRules();
        for (const path of [
            '/strefa-kierowcy/aktualnosci',
            '/strefa-kierowcy/aktualnosci/some-post-uuid',
            '/strefa-kierowcy/materialy',
            '/strefa-kierowcy/materialy/some-post-uuid',
            '/strefa-kierowcy/droga-do-prawa-jazdy',
            '/strefa-kierowcy/droga-do-prawa-jazdy/przed-kursem',
            '/strefa-kierowcy/egzamin',
            '/strefa-kierowcy/formalnosci',
            '/strefa-kierowcy/po-zdaniu',
            // Public even though its siblings under the same segment are not:
            // the probation calculator and the reminders are personal, this
            // page is a directory of public register entries.
            '/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach',
        ]) {
            assert.equal(isDisallowed(rules, path), false, path);
        }
    });
});
