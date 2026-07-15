#!/usr/bin/env node
import { sanitizeText, sanitizeValue } from "./sanitize-secrets.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}
const gone = (text, needle) => !text.includes(needle) && text.includes("[REDACTED]");

// GitHub tokens
let out = sanitizeText("push failed: token ghp_AbCdEf0123456789AbCdEf0123456789AbCd rejected");
check("classic GitHub token", gone(out, "ghp_AbCdEf"));
out = sanitizeText("using github_pat_11ABCDEFG0123456789_abcdefghijKLMNOPQRSTUVWXYZ012345");
check("fine-grained GitHub token", gone(out, "github_pat_11ABCDEFG"));

// API keys
out = sanitizeText("ANTHROPIC key sk-ant-api03-abcdefghijklmnopqrstuvwx-yz0123456789");
check("anthropic key", gone(out, "sk-ant-api03"));
out = sanitizeText("openai sk-abcdefghijklmnopqrstuvwxyz0123456789");
check("generic sk- key", gone(out, "sk-abcdefghijk"));
out = sanitizeText("aws AKIAIOSFODNN7EXAMPLE in env");
check("aws access key", gone(out, "AKIAIOSFODNN7EXAMPLE"));

// Authorization headers
out = sanitizeText('curl -H "Authorization: Bearer abc.def.klucz-tajny-123"');
check("bearer header", gone(out, "klucz-tajny-123") && out.toLowerCase().includes("authorization: bearer"));
out = sanitizeText("authorization=Basic dXNlcjpwYXNz");
check("basic header", gone(out, "dXNlcjpwYXNz"));

// Cookies
out = sanitizeText("Set-Cookie: sessionid=s3cr3tvalue; Path=/; HttpOnly");
check("set-cookie value", gone(out, "s3cr3tvalue"));
out = sanitizeText('cookie: csrftoken=abc123; sessionid=def456');
check("cookie header", gone(out, "def456"));

// Env values
out = sanitizeText("DJANGO_SECRET_KEY=super-tajne-haslo-x9 exported");
check("env secret key", gone(out, "super-tajne-haslo-x9"));
out = sanitizeText('"POSTGRES_PASSWORD": "bardzotajne"');
check("json env password", gone(out, "bardzotajne"));
check("env name survives", out.includes("POSTGRES_PASSWORD"));

// Login form data
out = sanitizeText("body: email=student@drively.com&password=StrongPass123!");
check("form password", gone(out, "StrongPass123!"));
check("email survives", out.includes("student@drively.com"));

// JWT
out = sanitizeText("jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.abcDEF123-_x");
check("jwt", gone(out, "eyJhbGciOiJIUzI1NiJ9"));

// Private key block
out = sanitizeText("-----BEGIN RSA PRIVATE KEY-----\nMIIEow...\n-----END RSA PRIVATE KEY-----");
check("private key block", gone(out, "MIIEow"));

// Storage state structure
const storageState = {
  cookies: [{ name: "sessionid", value: "topsecret", domain: "localhost" }],
  origins: [{ origin: "http://localhost:3001", localStorage: [{ name: "access_token", value: "sekret-jwt" }] }],
};
const sanitized = sanitizeValue(storageState);
check("storage state cookie value", sanitized.cookies[0].value === "[REDACTED]" && sanitized.cookies[0].name === "sessionid");
check("storage state localStorage value", sanitized.origins[0].localStorage[0].value === "[REDACTED]");

// Plain text stays intact
out = sanitizeText("PASS: 42 testy przeszły; branch claude/x pushed");
check("innocent text unchanged", out === "PASS: 42 testy przeszły; branch claude/x pushed");

if (failed) {
  console.error(`${failed} sanitize test(s) failed`);
  process.exit(1);
}
console.log("All sanitize tests passed");
