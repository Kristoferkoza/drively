#!/usr/bin/env node
// Forward a LAN-facing port to a loopback-only one, so a phone can reach a
// service the container runtime published to 127.0.0.1 alone.
//
// Why this exists: `apps/mobile/.env.example` documents testing on a physical
// phone against `http://<LAN-IP>:8000`, and on at least one Windows machine that
// address answers nothing. Docker Desktop's `wslrelay` binds the published
// backend port to 127.0.0.1 only, and neither `0.0.0.0:8000:8000` in compose nor
// a daemon.json setting changes it. Metro reaches the phone from the same
// machine because Node binds `::` by default, which is exactly what this does.
//
// It takes the SAME port on every interface, which Windows allows alongside the
// existing loopback binding: the more specific 127.0.0.1 socket keeps serving
// loopback, so nothing that worked before changes, and the wildcard catches the
// LAN traffic that previously reached nobody. Connecting on to 127.0.0.1
// therefore lands on the runtime's own socket rather than looping back here.
//
// `nx serve backend` starts it. On a machine where the runtime already publishes
// on all interfaces the bind fails with EADDRINUSE and it exits 0, because that
// is the state it wanted in the first place.
//
// Usage:
//   node scripts/claude/lan-proxy.mjs                 # *:8000 -> 127.0.0.1:8000
//   node scripts/claude/lan-proxy.mjs 9000 3001       # *:9000 -> 127.0.0.1:3001
//
// Stop it with Ctrl+C. It holds no state, forwards bytes unchanged and never
// reads or rewrites the traffic, so it is not a place secrets can leak into.
import net from "node:net";
import { fileURLToPath } from "node:url";

const TARGET_HOST = "127.0.0.1";

export function createProxy(targetPort, targetHost = TARGET_HOST) {
  return net.createServer((client) => {
    const upstream = net.connect(targetPort, targetHost);

    // Either half failing tears down the pair. Without this a refused upstream
    // leaves the phone holding a socket that will never answer, which reads on
    // the device as a hang rather than as a connection error.
    const drop = () => {
      client.destroy();
      upstream.destroy();
    };
    client.on("error", drop);
    upstream.on("error", drop);

    client.pipe(upstream);
    upstream.pipe(client);
  });
}

function main() {
  const listenPort = Number(process.argv[2] ?? 8000);
  const targetPort = Number(process.argv[3] ?? 8000);

  if (!Number.isInteger(listenPort) || !Number.isInteger(targetPort)) {
    console.error("ERROR: both ports must be integers");
    process.exit(1);
  }

  const server = createProxy(targetPort);
  server.on("error", (error) => {
    // Someone already serves this port on every interface, which is the state
    // this bridge exists to produce. On a machine whose container runtime
    // publishes correctly that is the runtime itself, so there is nothing to do
    // and nothing to complain about: exiting non-zero here would fail a serve
    // target that is otherwise perfectly healthy.
    if (error.code === "EADDRINUSE") {
      console.log(`lan-proxy: ${listenPort} already reachable on all interfaces, nothing to bridge`);
      process.exit(0);
    }
    console.error(`ERROR: cannot listen on ${listenPort}: ${error.message}`);
    process.exit(1);
  });
  server.listen(listenPort, () => {
    console.log(`lan-proxy: *:${listenPort} -> ${TARGET_HOST}:${targetPort}`);
    console.log(`Point the device at http://<this machine's LAN IP>:${listenPort}`);
    console.log("The target host must also allow that address (DJANGO_ALLOWED_HOSTS).");
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
