#!/usr/bin/env node
import { centerOf, findNode, parseNodes, pixelsForDp } from "./android-drive.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

// Shaped like a real dump: React Native mirrors a pressable's label into
// content-desc, so the same button appears twice, and the heading contains the
// button's label as a substring. Both traps cost a session when they hit.
const DUMP = `<?xml version="1.0" encoding="UTF-8"?>
<hierarchy rotation="0">
  <node class="android.view.View" text="Zaloguj się do swojego konta" content-desc="" clickable="false" bounds="[48,760][852,820]" />
  <node class="android.widget.EditText" text="jan@przyklad.pl" content-desc="" clickable="true" bounds="[48,900][852,1020]" />
  <node class="android.view.ViewGroup" text="" content-desc="Zaloguj się" clickable="true" bounds="[48,1480][852,1600]" />
  <node class="android.widget.TextView" text="Zaloguj się" content-desc="" clickable="false" bounds="[360,1520][540,1560]" />
  <node class="android.widget.TextView" text="99+" content-desc="" clickable="false" bounds="[740,1860][790,1900]" />
</hierarchy>`;

const nodes = parseNodes(DUMP);
check("reads every node of the dump", nodes.length === 5, `bylo ${nodes.length}`);
check("reads bounds as four numbers", Array.isArray(nodes[0].bounds) && nodes[0].bounds.length === 4);
check("reads the clickable flag", nodes[2].clickable === true && nodes[3].clickable === false);
check("reads content-desc when text is empty", nodes[2].desc === "Zaloguj się" && nodes[2].text === "");

// The substring heading comes first in the document, so a naive search finds the
// one element a tap does nothing on.
const exact = findNode(DUMP, "Zaloguj się");
check(
  "exact match beats the heading that merely contains it",
  exact !== null && exact.bounds[1] === 1480,
  `trafil w ${exact && exact.bounds}`,
);

const partial = findNode(DUMP, "swojego konta");
check("falls back to a substring when nothing matches exactly", partial !== null && partial.bounds[1] === 760);
check("returns null instead of guessing", findNode(DUMP, "Wyloguj") === null);

check("centres a box on its midpoint", String(centerOf(nodes[1])) === String([450, 960]));

// 320 dp at 420 dpi is 840 px, and the height has to follow the device's own
// ratio or `wm size` crops the screen instead of narrowing it.
check("converts dp to pixels at the device density", String(pixelsForDp(320, 420, [1080, 2400])) === String([840, 1867]));
check("keeps the aspect ratio of the physical screen", String(pixelsForDp(411, 420, [1080, 2400])) === String([1079, 2398]));

process.exit(failed === 0 ? 0 : 1);
