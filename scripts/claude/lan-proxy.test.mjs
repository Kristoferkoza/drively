#!/usr/bin/env node
import net from "node:net";

import { createProxy } from "./lan-proxy.mjs";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed += 1;
}

const listen = (server) =>
  new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));

// Bytes must survive the hop unchanged in both directions: the proxy carries
// HTTP it must not interpret, including the Host header Django checks.
const echo = net.createServer((socket) => socket.pipe(socket));
const echoPort = await listen(echo);
const proxy = createProxy(echoPort);
const proxyPort = await listen(proxy);

const roundTrip = (payload) =>
  new Promise((resolve, reject) => {
    const client = net.connect(proxyPort, "127.0.0.1");
    const chunks = [];
    client.on("data", (chunk) => {
      chunks.push(chunk);
      if (Buffer.concat(chunks).length >= Buffer.byteLength(payload)) {
        client.end();
        resolve(Buffer.concat(chunks).toString());
      }
    });
    client.on("error", reject);
    client.write(payload);
  });

check("forwards bytes unchanged", (await roundTrip("GET / HTTP/1.1\r\nHost: 192.168.0.1:8010\r\n\r\n")) === "GET / HTTP/1.1\r\nHost: 192.168.0.1:8010\r\n\r\n");

// A dead upstream must close the client socket rather than leave it hanging;
// on a phone a hang is indistinguishable from a slow network.
const deadUpstream = net.createServer();
const deadPort = await listen(deadUpstream);
await new Promise((resolve) => deadUpstream.close(resolve));

const brokenProxy = createProxy(deadPort);
const brokenPort = await listen(brokenProxy);
const closedFast = await new Promise((resolve) => {
  const client = net.connect(brokenPort, "127.0.0.1");
  const timer = setTimeout(() => resolve(false), 3000);
  const done = () => {
    clearTimeout(timer);
    resolve(true);
  };
  client.on("close", done);
  client.on("error", done);
});
check("closes the client when the upstream refuses", closedFast);

echo.close();
proxy.close();
brokenProxy.close();

if (failed) {
  console.error(`${failed} lan-proxy test(s) failed`);
  process.exit(1);
}
console.log("All lan-proxy tests passed");
