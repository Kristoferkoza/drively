# Local environment

Run `node scripts/claude/dev-env.mjs diagnose` before blaming the config. It reports
port conflicts, tells you whether the thing answering on a port is actually this
project, and never touches a process it did not start. Full guide:
[browser QA](browser-qa.md).

**Ports 3001 (web) and 8000 (backend) are fixed, not negotiable per run.** If
`serve web` dies with `EADDRINUSE: :::3001`, something else already holds the
port; another project's `next dev` is the usual answer, and `diagnose` will say
so rather than reporting the port as healthy. Find the owner with:

```powershell
Get-CimInstance Win32_Process -Filter "ProcessId = (Get-NetTCPConnection -LocalPort 3001 -State Listen).OwningProcess" | Select-Object ProcessId,CommandLine
```

Stop that server in its own terminal. Do not free the port by killing the PID
blind: on Windows with Podman the two ports are also used by container port forwards,
and [browser QA](browser-qa.md) documents the stale podman DNAT rules on
8000 that a kill does not fix.

**Start the mobile dev server with `pnpm --dir apps/mobile start`, not through
Nx, whenever you want to open the app on a phone.** Expo only renders the QR code
and the key menu when `process.stdout.isTTY` is true. Nx runs a target through a
pseudo-terminal when the platform supports one, and `PseudoTerminal.isSupported()`
is falsy here, so the target's output is piped and Expo drops to its headless
branch: it prints `Waiting on http://localhost:8081` and nothing to scan. The Nx
target is still the right one for CI-shaped, non-interactive use.

The project has no `expo-dev-client`, so that QR code targets Expo Go directly;
there is no launch target to switch. If the phone cannot reach the server after
scanning, the next thing to check is the Windows firewall on port 8081, not the
Expo config.

## Reaching the backend from a phone

Nothing to configure, and nothing to redo when you change network. The app takes
the API host from the address it downloaded its bundle from, so a new Wi-Fi means
a new Metro host and the API follows it. `DJANGO_ALLOWED_HOSTS` is `*` while
`DEBUG` is on, so a new address needs no entry either.

Two things make that work, and both start on their own:

- `pnpm nx serve backend` also runs `scripts/claude/lan-proxy.mjs`. Docker
  Desktop's `wslrelay` publishes port 8000 on `127.0.0.1` only, and neither
  `0.0.0.0:8000:8000` in compose nor `daemon.json` changes it, so the bridge
  takes the same port on every interface. Windows serves loopback from the more
  specific socket, so nothing that already worked changes. Where the runtime
  publishes correctly the bind fails with `EADDRINUSE` and the bridge exits 0.
- `pnpm --dir apps/mobile start` gives the phone a QR code (see above).

Pin an address by hand only for a case the derivation cannot see: a tunnel, a
staging host, or the Android emulator, which reaches this machine through
`10.0.2.2` rather than a LAN address. `EXPO_PUBLIC_API_URL` and
`EXPO_PUBLIC_WEB_URL` still win when set.
