#!/usr/bin/env node
import { readsAsPolish, titlesIn, validateTestTitles } from "./validate-test-title-language.mjs";

let failed = 0;
function check(name, condition) {
  console.log(`${condition ? "PASS" : "FAIL"} ${name}`);
  if (!condition) failed += 1;
}

// the word list: a diacritic settles it, otherwise the function words vote
check("a diacritic makes a title Polish", readsAsPolish("kursant demo loguje się"));
check("Polish function words outvote an English-free title", readsAsPolish("kursant demo loguje sie i widzi strone glowna"));
check("an English title with a quoted Polish label passes", !readsAsPolish('shows the "Zapisz" label after saving'));
check("an English title quoting a Polish label with diacritics passes", !readsAsPolish('hides "Umów kolejną jazdę" for a suspended course'));
check("an English title passes", !readsAsPolish("keeps the theory score and calls a cancelled exam cancelled"));
check("a title with no words from either list is not Polish", !readsAsPolish("renders"));

// the title reader: every call form, template holes blanked, variables skipped
const SOURCE = [
  "import { test } from '@playwright/test';",
  "test.describe(\"skan dostępności\", () => {",
  "  test(`strona główna @ ${viewport.name}`, async () => {});",
  "  it.skip('parses the amount', () => {});",
  "  it('renders the list', () => {});",
  "  test(dynamicName, async () => {});",
  "});",
  "describe('another suite', () => {});",
].join("\n");
const found = [...titlesIn(SOURCE)];
check("reads test.describe, test, it.skip, it and describe titles", found.length === 5);
check("keeps the 1-based line of each title", found[0].line === 2 && found[1].line === 3 && found[4].line === 8);
check("blanks a template hole instead of reading it as a word", found[1].title === "strona główna @  ");
check("skips a title held in a variable", !found.some((entry) => entry.title === "dynamicName"));

// the walk over injected files
const result = validateTestTitles({
  files: ["e2e/a.spec.ts", "apps/web/tests/b.test.ts"],
  read: (file) => (file === "e2e/a.spec.ts" ? SOURCE : "it('shows the total', () => {});\ntest('sumuje kwoty i pokazuje razem', () => {});"),
});
check("reports each Polish title with its file and line", result.offenders.length === 3 && result.offenders[2].file === "apps/web/tests/b.test.ts" && result.offenders[2].line === 2);
check("counts the files and the titles it read", result.files === 2 && result.titles === 7);
check("an English-only file reports nothing", validateTestTitles({ files: ["x.ts"], read: () => "it('adds the row', () => {});" }).offenders.length === 0);

if (failed) process.exit(1);
