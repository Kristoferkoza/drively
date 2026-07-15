// Minimal YAML-subset frontmatter parser shared by the .claude validators.
// Supports `key: value`, inline comma lists and block lists:
//   paths:
//     - "apps/web/**"
// Values stay strings; block lists become arrays of strings.

export function parseFrontmatter(markdown) {
  const text = String(markdown ?? "");
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return { ok: false, error: "missing frontmatter block", data: {}, body: text };

  const data = {};
  const lines = match[1].split(/\r?\n/);
  let currentListKey = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim() || line.trim().startsWith("#")) continue;

    const listItem = line.match(/^\s+-\s+(.*)$/);
    if (listItem && currentListKey) {
      data[currentListKey].push(unquote(listItem[1].trim()));
      continue;
    }

    const pair = line.match(/^([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$/);
    if (!pair) return { ok: false, error: `unparseable frontmatter line ${index + 1}: ${line.trim()}`, data, body: "" };
    const [, key, rawValue] = pair;
    if (rawValue === "") {
      data[key] = [];
      currentListKey = key;
    } else {
      data[key] = unquote(rawValue.trim());
      currentListKey = null;
    }
  }
  return { ok: true, error: null, data, body: text.slice(match[0].length) };
}

function unquote(value) {
  const match = String(value).match(/^(['"])(.*)\1$/);
  return match ? match[2] : value;
}

export function splitCommaList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
