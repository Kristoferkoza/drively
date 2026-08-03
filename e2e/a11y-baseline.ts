/**
 * L26-DOST-01: what the critical routes still violate, and may only violate less.
 *
 * The list works exactly like `tests/api_schema_baseline.py` on the backend: a
 * scan that fails on everything found on day one gets switched off within a
 * week, and a scan that reports nothing is not a gate. So the known violations
 * are written down, the gate refuses anything that is not on the list, and an
 * entry that stops appearing has to be deleted here.
 *
 * The key is `<route id>/<theme>/<axe rule id>`, because the same rule can be
 * genuinely fixed in one theme while surviving in the other.
 *
 * Entries are removed, never added, unless the addition comes with a reason in
 * the pull request that says why the violation is acceptable for now.
 */
export const KNOWN_A11Y_VIOLATIONS = new Set<string>([]);

export const violationKey = (route: string, theme: string, ruleId: string) =>
  `${route}/${theme}/${ruleId}`;
