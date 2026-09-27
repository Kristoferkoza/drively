#!/usr/bin/env node
// Language-convention guard (CLAUDE.md, "Language split") for the text just written, never the
// whole file, since the convention is forward-only. Advisory: a heuristic will misfire, so it
// always exits 0 and speaks through additionalContext.

const CODE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".css", ".scss"]);
const POLISH_LETTER = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
// Diacritics alone miss `it('ma tekst 12 px')`, so a second signal is function words and verb
// stems with no English homograph (no `to`, `do`, `a`, `on`).
const POLISH_WORDS = new RegExp(
  "\\b(?:" + [
    "zwraca", "zwracaj", "tworzy", "pokazuje", "wyswietla", "ustawia", "dodaje", "usuwa",
    "blokuje", "pozwala", "odrzuca", "zapisuje", "sprawdza", "liczy", "filtruje", "ignoruje",
    "aktualizuje", "przekazuje", "renderuje", "powinien", "powinna", "powinno", "kiedy",
    "gdy", "jesli", "jezeli", "przy", "dla", "bez", "oraz", "albo", "lub", "jako", "wtedy",
    "kazdy", "kazda", "zaden", "brak", "jest", "nie", "ma", "moze", "musi", "tylko", "takze",
    "wszystkie", "wszystkich", "suma", "liczba", "nowa", "nowy", "stan", "przed", "poza",
  ].join("|") + ")\\b",
  "i",
);

// One Polish product noun in an English sentence is fine; two signals make it a Polish
// sentence, which removed every false positive over 2691 files.
const COMMENT_SIGNAL_THRESHOLD = 2;
// A test name is prose end to end and is usually short, so `it('ma tekst 12
// px')` must still trip on its single signal.
const TEST_NAME_SIGNAL_THRESHOLD = 1;

function polishSignals(text) {
  // Stems are listed unaccented so one entry covers both spellings. URLs and
  // paths drop out first: a slash is a word boundary, so `/ma/` in a link would
  // otherwise read as the Polish `ma`.
  const stripped = text
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, " ")
    .replace(/\S*\/\S*/g, " ")
    // A parenthetical names a Polish artifact and the currency is a unit,
    // so neither counts toward the sentence's language.
    .replace(/\([^)]*\)/g, " ")
    // The list of Polish names often wraps, leaving the parenthesis open.
    .replace(/\([^)]*$/, " ")
    .replace(/\bz[łl]\w*/gi, " ");
  const folded = stripped
    .replace(/[ąĄ]/g, "a").replace(/[ćĆ]/g, "c").replace(/[ęĘ]/g, "e").replace(/[łŁ]/g, "l")
    .replace(/[ńŃ]/g, "n").replace(/[óÓ]/g, "o").replace(/[śŚ]/g, "s").replace(/[źżŹŻ]/g, "z");
  const accented = stripped.split(/\s+/).filter((word) => POLISH_LETTER.test(word)).length;
  const functionWords = folded.match(new RegExp(POLISH_WORDS.source, "gi"))?.length ?? 0;
  return accented + functionWords;
}
// CLAUDE.md is explicit that an English comment quoting a Polish label is
// correct, so any quoted span disarms the comment rule.
const QUOTE = /["'`„”]/;
const MAX_REPORTED = 6;

function extensionOf(filePath) {
  const match = /\.[a-z0-9]+$/i.exec(filePath);
  return match ? match[0].toLowerCase() : "";
}

// Returns the prose part of a comment on this line, or null when the line
// carries no comment. Deliberately line-based: block comments are matched by
// their continuation marker rather than by tracking open/close state.
export function commentText(line, extension) {
  if (extension === ".py") {
    const hash = line.indexOf("#");
    if (hash < 0) return null;
    const before = line.slice(0, hash);
    // A `#` inside an unterminated string literal is data, not a comment.
    if ((before.match(/"/g)?.length ?? 0) % 2 || (before.match(/'/g)?.length ?? 0) % 2) return null;
    return line.slice(hash + 1);
  }
  const trimmed = line.trim();
  if (trimmed.startsWith("//")) return trimmed.slice(2);
  if (trimmed.startsWith("/*")) return trimmed.slice(2);
  if (trimmed.startsWith("*")) return trimmed.slice(1);
  // Trailing comment. The required whitespace before `//` keeps `https://` out.
  const trailing = /\S\s+\/\/(.*)$/.exec(line);
  return trailing ? trailing[1] : null;
}

export function findViolations(filePath, text) {
  const extension = extensionOf(String(filePath ?? ""));
  if (!CODE_EXTENSIONS.has(extension)) return [];

  const violations = [];
  const lines = String(text ?? "").split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    const number = index + 1;

    const comment = commentText(line, extension);
    if (comment !== null && !QUOTE.test(comment) && polishSignals(comment) >= COMMENT_SIGNAL_THRESHOLD) {
      violations.push({ line: number, kind: "comment", text: line.trim() });
    }

    for (const match of line.matchAll(/\b(?:it|test|describe)\s*\(\s*(['"`])([^'"`]*)\1/g)) {
      if (polishSignals(match[2]) >= TEST_NAME_SIGNAL_THRESHOLD) {
        violations.push({ line: number, kind: "test-name", text: match[2] });
      }
    }
  }
  return violations;
}

function report(filePath, violations) {
  const shown = violations.slice(0, MAX_REPORTED);
  const lines = [
    `Language convention (CLAUDE.md "Language split"): ${violations.length} suspected Polish artifact(s) in ${filePath}.`,
    "Comments, docstrings and test names are English in every app and file type, even when the surrounding UI copy is Polish.",
  ];
  for (const violation of shown) {
    const label = violation.kind === "comment" ? "comment" : "test name";
    lines.push(`  line ${violation.line} (${label}): ${violation.text.slice(0, 120)}`);
  }
  if (violations.length > shown.length) lines.push(`  ... and ${violations.length - shown.length} more`);
  lines.push("Rewrite them in English before finishing. An English comment quoting a Polish label is correct and is not reported.");
  return lines.join("\n");
}

async function readStdin() {
  let data = "";
  for await (const chunk of process.stdin) data += chunk;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

async function main() {
  const input = await readStdin();
  if (!["Edit", "Write"].includes(String(input?.tool_name ?? ""))) return;

  const toolInput = input?.tool_input ?? {};
  const filePath = toolInput.file_path ?? "";
  // Edit reports the replacement, Write the whole new file. Either way this is
  // text this session authored, which is exactly the forward-only scope.
  const written = toolInput.new_string ?? toolInput.content ?? "";
  const violations = findViolations(filePath, written);
  if (!violations.length) return;

  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: report(filePath, violations),
    },
  }));
}

if (process.argv[1] && process.argv[1].endsWith("language-guard.mjs")) {
  await main();
  process.exit(0);
}
