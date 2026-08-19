// Drives the Android emulator for mobile QA: dump the screen, find an element by
// its text or content-description, tap it, type into it, screenshot, resize.
//
// Playwright does not reach a native screen, so the mobile half of `docs/qa/`
// has no browser to point at. `uiautomator dump` does reach it, and it returns a
// tree with text and pixel bounds rather than pixels alone, which is what makes
// an assertion possible at all: "the row says 99+ but renders 9…" needs both the
// label and the box it did not fit into.
//
// It is a file rather than an inline `node -e` because bash mangles the escaping
// in these XML regexes, and a mangled regex fails as an unterminated literal
// several calls after the mistake.
//
//   node scripts/claude/android-drive.mjs texts
//   node scripts/claude/android-drive.mjs find "Zaloguj się"
//   node scripts/claude/android-drive.mjs tap "Zaloguj się"
//   node scripts/claude/android-drive.mjs type "jan@przyklad.pl" "student@drively.com"
//   node scripts/claude/android-drive.mjs clear "Twoje hasło"
//   node scripts/claude/android-drive.mjs key 66
//   node scripts/claude/android-drive.mjs shot ekran.png
//   node scripts/claude/android-drive.mjs size 320        (dp; "reset" restores)
//   node scripts/claude/android-drive.mjs open "/profil/preferencje"
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// Setup lives in the memory note and in docs/qa/README.md, section "Mobile:
// różnice względem weba"; both point at %LOCALAPPDATA%\Android\Sdk because the
// SDK went in per-user, without admin.
const SDK = process.env.ANDROID_HOME
  || path.join(process.env.LOCALAPPDATA ?? "", "Android", "Sdk");
const ADB = process.platform === "win32"
  ? path.join(SDK, "platform-tools", "adb.exe")
  : path.join(SDK, "platform-tools", "adb");

const WORK_DIR = ".claude/runtime/android";
const UI_FILE = path.join(WORK_DIR, "ui.xml");

const adbRaw = (args) =>
  execFileSync(ADB, args, { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
const adb = (args) => adbRaw(args).toString("utf8").trim();

/** Every node of the dump, with its label and pixel bounds. */
export function parseNodes(xml) {
  return [...xml.matchAll(/<node\b[^>]*>/g)].map((match) => {
    const tag = match[0];
    const attr = (name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "";
    const bounds = tag.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    return {
      text: attr("text"),
      desc: attr("content-desc"),
      cls: attr("class"),
      clickable: attr("clickable") === "true",
      bounds: bounds ? bounds.slice(1).map(Number) : null,
    };
  });
}

// React Native mirrors a pressable's label into content-desc as well as text, so
// the same button shows up twice. An exact match is tried first and across both
// attributes, because "Zaloguj się" is also the substring of a heading that says
// "Zaloguj się do swojego konta", and tapping the heading does nothing at all.
export function findNode(xml, needle) {
  const candidates = parseNodes(xml).filter((node) => node.bounds);
  const label = (node) => node.text || node.desc;
  return (
    candidates.find((node) => label(node) === needle)
    ?? candidates.find((node) => label(node).includes(needle))
    ?? null
  );
}

export function centerOf(node) {
  return [
    Math.round((node.bounds[0] + node.bounds[2]) / 2),
    Math.round((node.bounds[1] + node.bounds[3]) / 2),
  ];
}

/** Physical pixels for a dp width, keeping the device's own aspect ratio. */
export function pixelsForDp(dp, density, physical) {
  const width = Math.round((dp * density) / 160);
  return [width, Math.round(width * (physical[1] / physical[0]))];
}

function dump() {
  mkdirSync(WORK_DIR, { recursive: true });
  // MSYS_NO_PATHCONV keeps Git Bash from rewriting /sdcard/ui.xml into a Windows
  // path, which makes adb look for the file on the host and report it missing.
  adb(["shell", "uiautomator", "dump", "/sdcard/ui.xml"]);
  const xml = adbRaw(["exec-out", "cat", "/sdcard/ui.xml"]).toString("utf8");
  writeFileSync(UI_FILE, xml, "utf8");
  return xml;
}

function requireNode(xml, needle) {
  const node = findNode(xml, needle);
  if (!node) {
    console.error(`nie znaleziono na ekranie: ${needle}`);
    process.exit(1);
  }
  return node;
}

function tapNode(xml, needle) {
  const [x, y] = centerOf(requireNode(xml, needle));
  adb(["shell", "input", "tap", String(x), String(y)]);
  return [x, y];
}

function screenGeometry() {
  const size = adb(["shell", "wm", "size"]).match(/(\d+)x(\d+)/);
  const density = adb(["shell", "wm", "density"]).match(/(\d+)\s*$/);
  return {
    physical: size ? [Number(size[1]), Number(size[2])] : [1080, 2400],
    density: density ? Number(density[1]) : 420,
  };
}

function run(argv) {
  const [command, ...rest] = argv;

  switch (command) {
    case "texts": {
      const labels = parseNodes(dump())
        .map((node) => node.text || (node.desc ? `[${node.desc}]` : ""))
        .filter(Boolean);
      console.log(JSON.stringify(labels));
      return;
    }
    case "find": {
      const node = requireNode(dump(), rest[0]);
      console.log(
        `${centerOf(node).join(" ")}  (${node.cls}, klikalny=${node.clickable})`,
      );
      return;
    }
    case "tap": {
      const [x, y] = tapNode(dump(), rest[0]);
      console.log(`tap ${rest[0]} @ ${x},${y}`);
      return;
    }
    case "type": {
      tapNode(dump(), rest[0]);
      // `input text` splits on spaces and drops anything outside ASCII; %s is the
      // documented escape. Polish text has to go through the clipboard instead,
      // which is why no narrative should depend on typing diacritics.
      adb(["shell", "input", "text", rest[1].replace(/ /g, "%s")]);
      console.log(`type ${rest[0]}: ${rest[1].length} znakow`);
      return;
    }
    case "clear": {
      tapNode(dump(), rest[0]);
      adb(["shell", "input", "keyevent", "KEYCODE_MOVE_END"]);
      for (let i = 0; i < 80; i += 1) adb(["shell", "input", "keyevent", "67"]);
      console.log(`clear ${rest[0]}`);
      return;
    }
    case "key": {
      adb(["shell", "input", "keyevent", rest[0]]);
      console.log(`key ${rest[0]}`);
      return;
    }
    case "shot": {
      mkdirSync(WORK_DIR, { recursive: true });
      const target = path.join(WORK_DIR, rest[0] ?? "ekran.png");
      writeFileSync(target, adbRaw(["exec-out", "screencap", "-p"]));
      console.log(target);
      return;
    }
    case "size": {
      if (rest[0] === "reset") {
        adb(["shell", "wm", "size", "reset"]);
        console.log("reset");
        return;
      }
      const { physical, density } = screenGeometry();
      const [width, height] = pixelsForDp(Number(rest[0]), density, physical);
      adb(["shell", "wm", "size", `${width}x${height}`]);
      console.log(`${rest[0]} dp = ${width}x${height} px @ ${density} dpi`);
      return;
    }
    case "open": {
      // Expo Go reaches a route through the `--/` separator; a cold start after
      // force-stop is the only reliable way to pick up a changed module-level
      // constant, because fast refresh re-renders without re-evaluating it.
      adb(["shell", "am", "force-stop", "host.exp.exponent"]);
      const route = rest[0] ?? "";
      adb([
        "shell", "am", "start", "-a", "android.intent.action.VIEW",
        "-d", `exp://10.0.2.2:8081${route ? `/--${route}` : ""}`,
      ]);
      console.log(`open ${route || "/"}`);
      return;
    }
    default:
      console.error(
        "komendy: texts | find | tap | type | clear | key | shot | size | open",
      );
      process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  run(process.argv.slice(2));
}
