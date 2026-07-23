#!/usr/bin/env node
// Testy walidatora parytetu tokenów. Zwykły skrypt Node, niezerowy kod przy porażce.
import assert from "node:assert/strict";

import {
  oklchToHex,
  channelDelta,
  parseWebTokens,
  checkParity,
  loadSources,
} from "./validate-token-parity.mjs";

let failures = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (err) {
    failures++;
    console.error(`FAIL ${name}: ${err.message}`);
  }
}

// Bez tego testu konwersja może cicho dryfować, a wtedy każdy „rozjazd" jest
// artefaktem matematyki, nie realną różnicą tokenów.
test("oklchToHex converts brand blue-600 to #0E6CCA", () => {
  assert.equal(oklchToHex(0.5351, 0.1661, 254.4), "#0E6CCA");
});

test("oklchToHex converts pure white and clamps out-of-gamut to bounds", () => {
  assert.equal(oklchToHex(1, 0, 89.88), "#FFFFFF");
  assert.equal(oklchToHex(0, 0, 0), "#000000");
});

test("channelDelta reports the largest per-channel distance", () => {
  assert.equal(channelDelta("#000000", "#000000"), 0);
  assert.equal(channelDelta("#0E6CCA", "#0E6CCB"), 1);
  assert.equal(channelDelta("#FFFFFF", "#000000"), 255);
});

test("parseWebTokens resolves var() chains and dark overrides", () => {
  const css = `
    :root {
      --blue-600: oklch(0.5351 0.1661 254.4);
      --white: oklch(1 0 89.88);
      --surface: oklch(1 0 89.88);
      --primary: var(--blue-600);
      --card: var(--surface);
    }
    .dark {
      --surface: oklch(0.188 0.022 257);
      --card: var(--surface);
    }
  `;
  const web = parseWebTokens(css);
  assert.equal(web.light("primary"), "#0E6CCA");
  assert.equal(web.light("card"), "#FFFFFF");
  // dark --primary is inherited from :root (not redefined)
  assert.equal(web.dark("primary"), "#0E6CCA");
  // dark --card resolves to the dark surface override, not the :root one
  assert.notEqual(web.dark("card"), "#FFFFFF");
  assert.equal(web.dark("card"), web.dark("surface"));
});

// Bramka musi FAILOWAĆ, gdy ktoś zmieni brand blue po jednej stronie — inaczej
// jest tautologią. Symulujemy rozjazd, podmieniając mobile primary.
test("checkParity fails and names the token when brand blue drifts", () => {
  const { css, mobile } = loadSources();
  const drifted = {
    ...mobile,
    colors: { ...mobile.colors, primary: "#1177DD" },
  };
  const result = checkParity({ css, mobile: drifted });
  assert.ok(result.errors.length >= 1, "spodziewano się błędu rozjazdu");
  assert.ok(
    result.errors.some((e) => e.includes("primary") && e.includes("#1177DD")),
    `błąd powinien wskazać token i wartość, dostałem: ${JSON.stringify(result.errors)}`,
  );
});

// Nowy token po stronie mobile bez wpisu w mapie musi wymusić decyzję.
test("checkParity fails on an unmapped mobile token", () => {
  const { css, mobile } = loadSources();
  const extended = {
    ...mobile,
    colors: { ...mobile.colors, "brand-new": "#123456" },
  };
  const result = checkParity({ css, mobile: extended });
  assert.ok(
    result.errors.some((e) => e.includes("brand-new")),
    `nieznany token powinien failować: ${JSON.stringify(result.errors)}`,
  );
});

// Aktualne źródła muszą przechodzić: brand core zgodny, reszta udokumentowana.
test("checkParity passes on the current sources", () => {
  const result = checkParity(loadSources());
  assert.equal(result.errors.length, 0, `nieoczekiwane błędy: ${JSON.stringify(result.errors)}`);
  assert.ok(result.matched >= 15, `spodziewano się min. 15 dopasowań, było ${result.matched}`);
  assert.ok(result.divergences.every((d) => d.reason && d.reason.length > 10), "każdy wyjątek musi mieć powód");
});

if (failures) {
  console.error(`\n${failures} test(ów) nie przeszło`);
  process.exit(1);
}
console.log("\nAll token-parity tests passed");
