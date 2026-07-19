#!/usr/bin/env node
// Redacts secrets from diagnostic text before it is persisted to runtime logs.
// Applied to every stdout/stderr/event payload written to a report or log.
const REDACTED = "[REDACTED]";

const PATTERNS = [
  // GitHub tokens (classic, fine-grained, app/oauth/server-to-server)
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  // Anthropic / OpenAI-style API keys
  /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g,
  /\bsk-[A-Za-z0-9_-]{24,}\b/g,
  // AWS access keys
  /\bAKIA[0-9A-Z]{16}\b/g,
  // JWT-looking triples
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b/g,
  // Private key blocks
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
];

const HEADER_PATTERNS = [
  // Authorization: Bearer/Basic/token ...
  [/(authorization["']?\s*[:=]\s*["']?(?:bearer|basic|token)\s+)[^\s"',;]+/gi, `$1${REDACTED}`],
  // Cookie / Set-Cookie headers: redact values, keep names
  [/((?:set-)?cookie["']?\s*[:=]\s*["']?)([^"'\r\n]{1,2000})/gi, `$1${REDACTED}`],
  // KEY=value / "KEY": "value" for secret-looking names
  [/((?:[A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|PASSWD|API_KEY|APIKEY|PRIVATE_KEY|CREDENTIAL|ACCESS_KEY)[A-Z0-9_]*)["']?\s*[:=]\s*["']?)[^\s"',;&]+/gi, `$1${REDACTED}`],
  // form bodies: password=..., token=...
  [/\b((?:password|passwd|token|secret|api_key|apikey)=)[^\s&"']+/gi, `$1${REDACTED}`],
];

export function sanitizeText(input) {
  let text = String(input ?? "");
  for (const pattern of PATTERNS) text = text.replace(pattern, REDACTED);
  for (const [pattern, replacement] of HEADER_PATTERNS) text = text.replace(pattern, replacement);
  return text;
}

// Playwright storage state and similar structures: cookie values and origin
// localStorage values are secrets by definition.
export function sanitizeValue(value) {
  if (typeof value === "string") return sanitizeText(value);
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") {
    const output = {};
    for (const [key, entry] of Object.entries(value)) {
      if (/^(value|token|secret|password|passwd|apikey|api_key|credential|cookie|authorization|access_token|refresh_token|session|sessionid)$/i.test(key)) {
        output[key] = REDACTED;
      } else {
        output[key] = sanitizeValue(entry);
      }
    }
    return output;
  }
  return value;
}
