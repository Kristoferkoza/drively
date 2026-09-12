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
 *
 * Empty on purpose: every finding this sweep ever recorded has been closed, so
 * the gate now refuses anything at all. An entry appearing here again means a
 * new queue row was opened for it first.
 */
export const KNOWN_PANEL_FINDINGS: Record<string, string> = {};

export const findingKey = (visitor: string, pattern: string) =>
  `${visitor} ${pattern}`;
