#!/usr/bin/env node
// Forwards a LAN-facing port to a loopback-only one, so a phone reaches a service the container
// runtime published on 127.0.0.1 alone; the same port on every interface, bytes unchanged.
// Usage: node scripts/claude/lan-proxy.mjs [listenPort targetPort] (default 8000 -> 8000)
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
    // Already served on every interface, the state this bridge exists to produce,
    // so exiting non-zero would fail an otherwise healthy serve target.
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
