/**
 * Routes the audit already knows are broken, and the queue row that owns each.
 *
 * Works like `tests/api_schema_baseline.py` on the backend: an audit that fails
 * on everything found on day one gets switched off within a week, so what is
 * known is written down, the gate refuses anything that is not, and an entry
 * that stops failing has to be deleted here.
 *
 * The key is `<visitor> <pattern>`, because a page can be healthy for the owner
 * and broken for the office, and those are two different defects.
 *
 * **Entries are removed, never added, without a queue row in the value.**
 */
export const KNOWN_ROUTE_FAILURES: Record<string, string> = {};

export const failureKey = (visitor: string, pattern: string) =>
  `${visitor} ${pattern}`;
