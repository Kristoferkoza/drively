#!/usr/bin/env node
import { COMPOSE, DOC, SETTINGS, WEB_CONFIG, validateEnvDocs, webNames } from "./validate-env-docs.mjs";

// Stand-ins shaped like the real files, small enough to change one fact at a time.
const BASE = {
  [SETTINGS]: `env = environ.Env(
    DJANGO_LOG_LEVEL=(str, "INFO"),
)
SECRET_KEY = env("DJANGO_SECRET_KEY")
SECURE_SSL_REDIRECT = env("DJANGO_SECURE_SSL_REDIRECT", default=True)
`,
  [COMPOSE]: `services:
  backend:
    environment:
      DJANGO_SECRET_KEY: \${DJANGO_SECRET_KEY:?set a signing key}
      DJANGO_SECURE_SSL_REDIRECT: \${DJANGO_SECURE_SSL_REDIRECT:-false}
    ports:
      - "\${BACKEND_PUBLISH_PORT:-8000}:8000"
`,
  [WEB_CONFIG]: `const patterns = { pathname: '/**' };
const media = process.env.NEXT_PUBLIC_API_URL;
`,
  [DOC]: `| Variable | Default | Purpose |
| --- | --- | --- |
| \`DJANGO_LOG_LEVEL\` | \`INFO\` | Level. |
| \`DJANGO_SECRET_KEY\` | dev key | Signing. |
| \`DJANGO_SECURE_SSL_REDIRECT\` | \`True\` | Redirect. |
| \`BACKEND_PUBLISH_PORT\` | \`8000\` | Port. |
| \`NEXT_PUBLIC_API_URL\` | client | Media. |
| \`NEXT_PUBLIC_APP_ORIGIN\` | public pages | Origin. |

### Variables it refuses to start without

Compose marks these required: \`DJANGO_SECRET_KEY\`.

Later prose may name \`ANYTHING_ELSE\` without making it required.
`,
};

const WEB_SOURCE = [
  `// Each flag is read as a literal \`process.env.NEXT_PUBLIC_X\`.
export const origin = () => process.env.NEXT_PUBLIC_APP_ORIGIN;
const mode = process.env.NODE_ENV;
`,
];

const run = (overrides = {}, webTexts = WEB_SOURCE) =>
  validateEnvDocs({ read: (file) => overrides[file] ?? BASE[file], webTexts });

let failed = 0;
function check(name, condition, detail = "") {
  if (condition) console.log(`PASS ${name}`);
  else {
    failed += 1;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
  }
}

const clean = run();
check("documented variables and a matching required list report nothing", clean.errors.length === 0, JSON.stringify(clean));

const undocumented = run({ [SETTINGS]: `${BASE[SETTINGS]}KEY = env("NEW_SETTING")\n` });
check(
  "a variable settings.py reads without a table row is named",
  undocumented.errors.length === 1 && undocumented.errors[0].startsWith("NEW_SETTING") && undocumented.errors[0].includes(SETTINGS),
  JSON.stringify(undocumented.errors),
);

const newRequired = run({ [COMPOSE]: `${BASE[COMPOSE]}      DJANGO_LOG_LEVEL: \${DJANGO_LOG_LEVEL:?a level}\n` });
check(
  "a variable compose requires but the list leaves out is named",
  newRequired.errors.length === 1 && newRequired.errors[0].includes("DJANGO_LOG_LEVEL is required"),
  JSON.stringify(newRequired.errors),
);

const staleRequired = run({
  [DOC]: BASE[DOC].replace("required: `DJANGO_SECRET_KEY`.", "required: `DJANGO_SECRET_KEY`, `BACKEND_PUBLISH_PORT`."),
});
check(
  "a listed variable compose does not require is named",
  staleRequired.errors.length === 1 && staleRequired.errors[0].includes("BACKEND_PUBLISH_PORT is listed"),
  JSON.stringify(staleRequired.errors),
);

const webRead = run({}, [...WEB_SOURCE, "export const x = process.env.NEXT_PUBLIC_UNDOCUMENTED;\n"]);
check(
  "a web read without a row is named",
  webRead.errors.length === 1 && webRead.errors[0].startsWith("NEXT_PUBLIC_UNDOCUMENTED"),
  JSON.stringify(webRead.errors),
);

const names = webNames([BASE[WEB_CONFIG], ...WEB_SOURCE]);
check("a comment line spelling process.env is not a read", !names.has("NEXT_PUBLIC_X"), [...names].join());
check("a glob such as '/**' in code does not hide the read after it", names.has("NEXT_PUBLIC_API_URL"), [...names].join());
check("a variable the runtime sets is not a deployment setting", !names.has("NODE_ENV"), [...names].join());

let threw = "";
try {
  run({ [COMPOSE]: "services: {}\n" });
} catch (error) {
  threw = error.message;
}
check("a source the patterns no longer match stops the check", threw.includes("stopped matching"), threw);

if (failed) {
  console.error(`${failed} validate-env-docs test(s) failed`);
  process.exit(1);
}
console.log("All validate-env-docs tests passed");
