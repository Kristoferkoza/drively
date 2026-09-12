/**
 * Panel findings the sweep already knows about, and the queue row that owns each.
 *
 * Same contract as `route-audit/baseline.ts`: what is known is written down, the
 * gate refuses anything that is not, and an entry that stops failing has to be
 * deleted here.
 *
 * The key is `<visitor> <pattern>`, because the office and the owner see
 * different controls on the same address. The contrast sweep prefixes the theme,
 * because a colour that fails in the dark can be fine in the light.
 *
 * **Entries are removed, never added, without a queue row in the value.**
 */
export const KNOWN_PANEL_FINDINGS: Record<string, string> = {
  // QA-78: the instructor queue, reachable since the seed started producing
  // learners who are waiting for somebody in particular.
  "owner /szkoly/[slug]/kursanci/oczekujacy":
    "QA-78 learner name links 19 px tall",
  "owner /szkoly/[slug]/kursanci/oczekujacy/instruktorzy/[instructoruuid]":
    "QA-78 learner name links 19 px tall",
};

export const findingKey = (visitor: string, pattern: string) =>
  `${visitor} ${pattern}`;
