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
// Usage:
//   node scripts/claude/lan-proxy.mjs                 # 8010 -> 127.0.0.1:8000
//   node scripts/claude/lan-proxy.mjs 9000 3001       # 9000 -> 127.0.0.1:3001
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
  const listenPort = Number(process.argv[2] ?? 8010);
  const targetPort = Number(process.argv[3] ?? 8000);

  if (!Number.isInteger(listenPort) || !Number.isInteger(targetPort)) {
    console.error("ERROR: both ports must be integers");
    process.exit(1);
  }

  const server = createProxy(targetPort);
  server.on("error", (error) => {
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
