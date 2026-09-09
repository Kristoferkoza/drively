#!/usr/bin/env node
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs, serve } from "./web-e2e.mjs";
import { readState, stopOwnedWeb } from "./dev-env.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

let parsed = parseArgs([]);
check("no arguments means build, run everything, pick a free port",
  !parsed.skipBuild && !parsed.serveOnly && parsed.port === undefined && parsed.specs.length === 0);

// The first argument is at index 0 and `indexOf` returns -1 when the flag is
// absent, so a naive `index !== portIndex + 1` guard swallows exactly this spec.
parsed = parseArgs(["e2e/public-smoke.spec.ts"]);
check("keeps the first spec when --port is absent",
  parsed.specs.length === 1 && parsed.specs[0] === "e2e/public-smoke.spec.ts",
  JSON.stringify(parsed.specs));

parsed = parseArgs(["--skip-build", "e2e/a.spec.ts", "e2e/b.spec.ts"]);
check("flags never reach Playwright as spec paths",
  parsed.skipBuild && parsed.specs.length === 2, JSON.stringify(parsed.specs));

parsed = parseArgs(["--serve-only", "--port", "3001"]);
check("serve-only takes the pinned port", parsed.serveOnly && parsed.port === 3001);

parsed = parseArgs(["--marketplace", "e2e/a.spec.ts"]);
check("the marketplace lane is a flag, not a spec path",
  parsed.marketplace && parsed.specs.length === 1, JSON.stringify(parsed.specs));

check("the marketplace lane is off unless asked for", !parseArgs([]).marketplace);

// Playwright would report "no tests found" for a spec named 3001, which reads
// as a broken suite rather than a mis-parsed flag.
parsed = parseArgs(["--port", "3005", "e2e/a.spec.ts"]);
check("the port value is not mistaken for a spec",
  parsed.port === 3005 && parsed.specs.length === 1 && parsed.specs[0] === "e2e/a.spec.ts",
  JSON.stringify(parsed.specs));

for (const bad of ["nope", "0", "70000", "3001.5", ""]) {
  let threw = false;
  try { parseArgs(["--port", bad]); } catch { threw = true; }
  check(`rejects --port ${JSON.stringify(bad)}`, threw);
}

// --serve-only leaves a detached server behind on purpose, so the two things
// that must hold are that it really answers and that dev-env can find its PID.
// A server nobody owns up to would sit on 3001 until someone hunts it by hand.
const sandbox = mkdtempSync(path.join(tmpdir(), "drively-web-e2e-"));
const bundle = path.join(sandbox, "bundle");
let servedPid = null;
try {
  writeFileSync(path.join(sandbox, "package.json"), '{"type":"commonjs"}');
  const { mkdirSync } = await import("node:fs");
  mkdirSync(bundle, { recursive: true });
  writeFileSync(
    path.join(bundle, "server.js"),
    'require("node:http").createServer((_, r) => r.end("ok")).listen(process.env.PORT, process.env.HOSTNAME);',
  );

  const port = 39117;
  servedPid = await serve(`http://127.0.0.1:${port}`, port, {
    cwd: bundle,
    root: sandbox,
    readyPath: "/",
  });

  check("serve returns the pid of a server that answers", Number.isInteger(servedPid));
  check("serve registers the pid where dev-env stop looks for it",
    readState(sandbox).ownedWebPid === servedPid, JSON.stringify(readState(sandbox)));

  const response = await fetch(`http://127.0.0.1:${port}/`);
  check("the detached server outlives the call that started it", response.status === 200);

  // The server left behind here is exactly what the next `next build` trips
  // over: on Windows it holds a handle on the directory the build starts by
  // removing, and every build then dies with `EBUSY: rmdir`. buildWeb() calls
  // stopOwnedWeb before building, which only works because serve() registered
  // the pid under the key that function reads.
  stopOwnedWeb(sandbox, () => {});
  check("the pid serve registered is the one stopOwnedWeb clears",
    readState(sandbox).ownedWebPid === null, JSON.stringify(readState(sandbox)));
} finally {
  if (servedPid) { try { process.kill(servedPid); } catch { /* already gone */ } }
  // Killing the server is the part that matters: nothing may keep listening on
  // the port. Removing its directory is not, and cannot be made to hold. The
  // case under test is a server that outlives the call which started it, so the
  // process is still being reaped when we get here, and Windows keeps its cwd
  // and its log file locked until it is. Waiting that out would be a sleep
  // dressed up as cleanup; the temp directory is the OS's to reclaim.
  try {
    rmSync(sandbox, { recursive: true, force: true });
  } catch (error) {
    if (error.code !== "EPERM" && error.code !== "EBUSY") throw error;
  }
}

// A port nothing listens on must not leave a stale pid in the state file.
const deadSandbox = mkdtempSync(path.join(tmpdir(), "drively-web-e2e-dead-"));
try {
  const { mkdirSync } = await import("node:fs");
  const deadBundle = path.join(deadSandbox, "bundle");
  mkdirSync(deadBundle, { recursive: true });
  writeFileSync(path.join(deadBundle, "server.js"), "process.exit(0);");

  let threw = false;
  try {
    await serve("http://127.0.0.1:39118", 39118, {
      cwd: deadBundle, root: deadSandbox, readyPath: "/", timeoutMs: 3000,
    });
  } catch { threw = true; }
  check("a server that never answers is reported, not swallowed", threw);
  check("and leaves no pid behind for dev-env stop to chase",
    readState(deadSandbox).ownedWebPid === null, JSON.stringify(readState(deadSandbox)));
} finally {
  rmSync(deadSandbox, { recursive: true, force: true });
}

if (failed) {
  console.error(`${failed} web-e2e test(s) failed`);
  process.exit(1);
}
console.log("All web-e2e tests passed");
