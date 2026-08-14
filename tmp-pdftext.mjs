import { readFileSync, writeFileSync } from 'node:fs';
import zlib from 'node:zlib';

const [, , inPath, outPath] = process.argv;
const buf = readFileSync(inPath);

// Collect all FlateDecode stream payloads and inflate them.
const chunks = [];
let i = 0;
while (true) {
  const s = buf.indexOf('stream', i);
  if (s === -1) break;
  let start = s + 6;
  if (buf[start] === 0x0d) start++;
  if (buf[start] === 0x0a) start++;
  const e = buf.indexOf('endstream', start);
  if (e === -1) break;
  const raw = buf.subarray(start, e);
  try {
    chunks.push(zlib.inflateSync(raw).toString('latin1'));
  } catch {
    // not a flate stream, ignore
  }
  i = e + 9;
}

const content = chunks.join('\n');

// Extract text-showing operators: (str) Tj  and  [ (a) -1 (b) ] TJ
const out = [];
const re = /\((?:\\.|[^\\()])*\)/g;
let m;
while ((m = re.exec(content)) !== null) {
  const s = m[0]
    .slice(1, -1)
    .replace(/\\([()\\])/g, '$1')
    .replace(/\\(\d{1,3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)));
  out.push(s);
}

// Dziennik Ustaw PDFs use a custom encoding for Polish glyphs; map the common ones.
const map = {
  'ą': 'ą', 'ć': 'ć', 'ę': 'ę', 'ł': 'ł', 'ń': 'ń',
  'ó': 'ó', 'ś': 'ś', 'ź': 'ź', 'ż': 'ż',
};
let text = out.join('\n');
for (const [k, v] of Object.entries(map)) text = text.split(k).join(v);

writeFileSync(outPath, text, 'utf8');
console.log('chars:', text.length, '-> ', outPath);
