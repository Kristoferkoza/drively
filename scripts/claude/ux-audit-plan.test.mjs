#!/usr/bin/env node
import {
  COST,
  LIMITS,
  areaOf,
  buildChunks,
  inventoryOverlays,
  pack,
  patternOf,
  placeOverlays,
  validatePlan,
} from "./ux-audit-plan.mjs";

let failed = 0;
function check(name, condition) {
  console.log(`${condition ? "PASS" : "FAIL"} ${name}`);
  if (!condition) failed += 1;
}

const DIALOG = "import { Dialog, DialogTitle } from '@/components/ui/dialog';";

// A card folder beside the list page whose dialog renders only on the detail page.
const files = new Map([
  ["app/(dashboard)/szkoly/[slug]/kursanci/page.tsx", "export default function Page() {}"],
  ["app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/page.tsx",
    "import { AssignCard } from '../components/AssignCard';"],
  ["app/(dashboard)/szkoly/[slug]/kursanci/components/AssignCard.tsx",
    "import { AssignDialog } from './AssignDialog';"],
  ["app/(dashboard)/szkoly/[slug]/kursanci/components/AssignDialog.tsx",
    `${DIALOG}\nimport { AssignForm } from './AssignForm';\n<DialogTitle>Przypisz instruktora</DialogTitle>`],
  ["app/(dashboard)/szkoly/[slug]/kursanci/components/AssignForm.tsx", DIALOG],
  ["components/date-picker/SingleDatePicker.tsx", "import { Popover } from '@/components/ui/popover';"],
  ["components/entity/EntityFormDialog.tsx", DIALOG],
  ["components/entity/index.ts", "export { EntityFormDialog } from './EntityFormDialog';"],
  ["app/(dashboard)/szkoly/[slug]/pojazdy/components/VehicleDialog.tsx",
    "import { EntityFormDialog } from '@/components/entity';\n<EntityFormDialog title=\"Nowy pojazd\" />"],
  ["app/(dashboard)/szkoly/[slug]/pojazdy/page.tsx", "import { VehicleDialog } from './components/VehicleDialog';"],
  ["components/SupportDialog.tsx", DIALOG],
  ["app/(dashboard)/layout.tsx", "import { SupportDialog } from '@/components/SupportDialog';"],
  // Switched off at depth one, live at depth two.
  ["components/Filters.tsx", "import { Sheet } from '@/components/ui/sheet';"],
  ["app/(public)/szkoly-jazdy/page.tsx", "import { Filters } from '@/components/Filters';"],
  ["components/entity/EntitySearch.tsx", "import { Filters } from '../Filters';"],
  ["app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/page.tsx", "import { EntitySearch } from '@/components/entity/EntitySearch';"],
  ["components/Orphan.tsx", DIALOG],
]);
const live = new Set(["/szkoly/[slug]/kursanci", "/szkoly/[slug]/kursanci/[courseuuid]", "/szkoly/[slug]/pojazdy",
  "/szkoly/[slug]/lekcje/nadchodzace"]);
const overlays = inventoryOverlays(files, (pattern) => live.has(pattern));
const byFile = (file) => overlays.find((o) => o.file === file);

check("route groups leave the address", patternOf("app/(dashboard)/szkoly/[slug]/page.tsx") === "/szkoly/[slug]");
check("the longest area rule wins", areaOf("/szkoly/[slug]/szkola/moj-grafik") === "lekcje" && areaOf("/szkoly/[slug]/szkola/dane") === "ustawienia-szkoly");
check("an exact rule does not swallow the pages below it", areaOf("/szkoly/[slug]") === "pulpit" && areaOf("/szkoly/[slug]/nowa-sekcja") === null);

{
  const assign = byFile("app/(dashboard)/szkoly/[slug]/kursanci/components/AssignDialog.tsx");
  check("a dialog belongs to the page that renders it, not to its folder",
    assign?.pages.length === 1 && assign.pages[0] === "/szkoly/[slug]/kursanci/[courseuuid]");
  check("a file only a dialog imports is a part of it",
    !byFile("app/(dashboard)/szkoly/[slug]/kursanci/components/AssignForm.tsx") &&
      assign?.parts.includes("app/(dashboard)/szkoly/[slug]/kursanci/components/AssignForm.tsx"));
  check("the title is read from the component", assign?.titles.includes("Przypisz instruktora"));
}
check("a form control is not a view", !byFile("components/date-picker/SingleDatePicker.tsx"));
{
  const vehicle = byFile("app/(dashboard)/szkoly/[slug]/pojazdy/components/VehicleDialog.tsx");
  check("a dialog built on the shared shell is found, with its title prop", vehicle?.titles.includes("Nowy pojazd") && !byFile("components/entity/EntityFormDialog.tsx"));
}
check("a switched-off page does not hide a live one further up",
  byFile("components/Filters.tsx")?.pages.join() === "/szkoly/[slug]/lekcje/nadchodzace");

{
  const { placed, errors } = placeOverlays(overlays, [...live]);
  check("a root layout overlay goes to the shell", placed.get("@powloka")?.some((o) => o.file === "components/SupportDialog.tsx"));
  check("an overlay nothing renders is an error", errors.some((e) => e.includes("components/Orphan.tsx")));
}
{
  const onlyDisabled = [{ file: "x.tsx", pages: [], layouts: [], disabledPages: ["/szkoly-jazdy"], parts: [], titles: [], triggers: [], kinds: ["sheet"] }];
  const { skipped, errors } = placeOverlays(onlyDisabled, [...live]);
  check("an overlay only on switched-off pages is skipped, not an error", skipped.length === 1 && errors.length === 0);
}

{
  const chunks = pack([10, 50, 70, 5], (n) => n, 60);
  check("packing never splits an item and gives an oversized one its own chunk",
    JSON.stringify(chunks) === JSON.stringify([[10, 50], [70], [5]]));
}

{
  const pages = ["/szkoly/[slug]/pojazdy", "/szkoly/[slug]/pojazdy/serwis", "/szkoly/[slug]/pojazdy/dostepnosc"];
  const placed = new Map([["/szkoly/[slug]/pojazdy", [byFile("app/(dashboard)/szkoly/[slug]/pojazdy/components/VehicleDialog.tsx")]]]);
  const first = buildChunks({ livePatterns: pages, placed, only: [{ area: "pojazdy" }] });
  const second = buildChunks({ livePatterns: pages, placed, only: [{ area: "pojazdy" }] });
  check("chunk ids are deterministic", JSON.stringify(first.map((c) => c.id)) === JSON.stringify(second.map((c) => c.id)));
  const full = first.find((c) => c.mode === "full");
  const delta = first.find((c) => c.mode === "delta");
  check("a full chunk carries the overlays and a delta chunk does not",
    full?.views.some((v) => v.overlays.length === 1) && delta?.views.every((v) => v.overlays.length === 0));
  check("the mutating lane runs after the read-only one in its area", first.indexOf(full) > first.indexOf(delta));
  const units = full.views.reduce((sum, v) => sum + COST.page + v.overlays.length * COST.overlay, 0);
  check("a full chunk stays inside its budget", units <= LIMITS.fullUnits);
}

{
  const errors = validatePlan({ livePatterns: ["/szkoly/[slug]/nowa-sekcja"], personas: new Set(["owner"]), placeErrors: [] });
  check("a route no area claims is an error", errors.some((e) => e.includes("/szkoly/[slug]/nowa-sekcja")));
  check("a persona missing from the seed is an error", errors.some((e) => e.includes("persona paperwork")));
}

if (failed) {
  console.log(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log("\nall checks passed");
