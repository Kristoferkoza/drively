#!/usr/bin/env node
/**
 * Build the web app, serve the production bundle and run Playwright against it.
 *
 * Why this exists: on this machine `next dev` does not hydrate and `next start`
 * refuses the `output: standalone` bundle, so a browser check took a manual
 * dance of build → copy static → pick a free port → export DRIVELY_WEB_URL.
 * Every one of those steps is a place to get it subtly wrong (a stale build
 * silently passing, a server left listening), so it lives in one script.
 *
 * Usage:
 *   node scripts/claude/web-e2e.mjs                      # all specs
 *   node scripts/claude/web-e2e.mjs e2e/foo.spec.ts      # one spec
 *   node scripts/claude/web-e2e.mjs --skip-build e2e/... # reuse last build
 *   node scripts/claude/web-e2e.mjs --serve-only         # serve on 3001, leave it up
 *   node scripts/claude/web-e2e.mjs --serve-only --port 3005
 *   node scripts/claude/web-e2e.mjs --marketplace e2e/... # rebuild with the flag on
 *   node scripts/claude/web-e2e.mjs --driver-zone e2e/...  # the other switched-off module
 *
 * `--serve-only` exists for the exploratory QA session, which drives the app
 * through Playwright MCP over many turns. The default random port cannot be
 * reached that way: `.mcp.json` allows 3001 and 8000 only, and Playwright's own
 * default baseURL is 3001 as well. So this mode pins the port, detaches the
 * server so it survives this process, and records its PID the same way
 * `dev-env.mjs` records the one it owns, `dev-env stop` then takes both down.
 *
 * The backend is expected to be up already (see .claude/rules/backend-django.md
 * on 8000); this script never starts or migrates it.
 */

import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { closeSync, cpSync, existsSync, mkdirSync, openSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import {
    RUNTIME_DIR,
    WEB_PORT,
    readState,
    stopOwnedWeb,
    writeState,
} from './dev-env.mjs';

const repoRoot = path.resolve(import.meta.dirname, '..', '..');
const webRoot = path.join(repoRoot, 'apps', 'web');
const standaloneRoot = path.join(
    webRoot,
    '.next',
    'standalone',
    'apps',
    'web',
);

const API_URL = process.env.DRIVELY_API_URL ?? 'http://127.0.0.1:8000';
const serverEnv = {
    ...process.env,
    INTERNAL_API_URL: API_URL,
    PUBLIC_API_URL: API_URL,
    // NEXT_PUBLIC_API_URL is deliberately NOT set. With it, media resolves to an
    // absolute http://127.0.0.1:8000/... URL and Next 16 refuses to optimize
    // images fetched from a private IP, so every school cover answered HTTP 400
    // and every browser check reported a wall of failed requests that had
    // nothing to do with the change under test. Left unset, media stays
    // same-origin through the /media/* rewrite, which is what next.config.ts
    // says the local setup is meant to do.
};

// The pilot builds its two optional modules off, and Next bakes a NEXT_PUBLIC_
// variable into the bundle, so a surface behind such a flag cannot be reached by
// setting the variable on an existing build. These lanes rebuild with one on, for
// the specs that check what the flag would put back.
export function parseArgs(argv) {
    const portIndex = argv.indexOf('--port');
    const rawPort = portIndex >= 0 ? argv[portIndex + 1] : undefined;

    let port;
    if (rawPort !== undefined) {
        port = Number(rawPort);
        if (!Number.isInteger(port) || port < 1 || port > 65535) {
            throw new Error(`--port "${rawPort}" nie jest numerem portu`);
        }
    }

    return {
        skipBuild: argv.includes('--skip-build'),
        serveOnly: argv.includes('--serve-only'),
        marketplace: argv.includes('--marketplace'),
        driverZone: argv.includes('--driver-zone'),
        port,
        // The port value is a bare argument sitting right after its flag, so
        // without excluding it by index Playwright would receive "3001" as a
        // spec path and fail with an unreadable "no tests found". Comparing on
        // index rather than value matters twice: `--port` absent puts the guard
        // at -1 (never matching argv[0]), and a spec that happens to be named
        // like the port stays in the list.
        specs: argv.filter(
            (arg, index) =>
                !arg.startsWith('--') &&
                !(portIndex >= 0 && index === portIndex + 1),
        ),
    };
}

function run(command, commandArgs, options = {}) {
    const result = spawnSync(command, commandArgs, {
        stdio: 'inherit',
        shell: process.platform === 'win32',
        ...options,
    });
    if (result.status !== 0) {
        throw new Error(`${command} ${commandArgs.join(' ')} failed`);
    }
}

async function findFreePort() {
    return new Promise((resolve, reject) => {
        const probe = createServer();
        probe.unref();
        probe.on('error', reject);
        probe.listen(0, '127.0.0.1', () => {
            const { port } = probe.address();
            probe.close(() => resolve(port));
        });
    });
}

async function waitForServer(url, timeoutMs = 120_000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        try {
            const response = await fetch(url, { redirect: 'manual' });
            if (response.status > 0) return;
        } catch {
            // Not listening yet.
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error(`Server at ${url} did not answer within ${timeoutMs}ms`);
}

function buildWeb() {
    // `--serve-only` leaves a detached server running inside the build output
    // (`.next/standalone/apps/web`), by design. On Windows that server holds a
    // handle on the directory `next build` starts by removing, so every later
    // build dies with `EBUSY: rmdir` until someone runs `dev-env.mjs stop`.
    // Nobody did, and four PRs in a row shipped with "browser QA not performed"
    // written into their risks. The PID is already in the state file, so the
    // build can simply ask.
    stopOwnedWeb(repoRoot, (message) => console.log(`[web-e2e] ${message}`));
    console.log('[web-e2e] building the production bundle');
    run('pnpm', ['build'], { cwd: webRoot, env: serverEnv });
}

function prepareStandalone() {
    // `output: standalone` emits server.js without the static assets, so the
    // page would render unstyled and the client bundle would 404.
    const staticSource = path.join(webRoot, '.next', 'static');
    const publicSource = path.join(webRoot, 'public');
    cpSync(staticSource, path.join(standaloneRoot, '.next', 'static'), {
        recursive: true,
    });
    if (existsSync(publicSource)) {
        cpSync(publicSource, path.join(standaloneRoot, 'public'), {
            recursive: true,
        });
    }
}

// Detached, so the session that started it can move on to the next command and
// the server outlives this process. The PID goes into the same state file
// `dev-env.mjs` writes, so `dev-env stop` is still the one way to take the
// environment down and there is no second mechanism to remember.
export async function serve(
    baseUrl,
    port,
    {
        cwd = standaloneRoot,
        root = repoRoot,
        readyPath = '/logowanie',
        timeoutMs = 120_000,
    } = {},
) {
    const logDir = path.join(root, RUNTIME_DIR, 'logs');
    mkdirSync(logDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const logFile = path.join(logDir, `web-standalone-${stamp}.log`);
    const out = openSync(logFile, 'a');

    const server = spawn(process.execPath, ['server.js'], {
        cwd,
        env: { ...serverEnv, PORT: String(port), HOSTNAME: '127.0.0.1' },
        detached: true,
        stdio: ['ignore', out, out],
    });
    server.unref();
    // The child holds its own duplicate of the descriptor, so this process must
    // let go of it. Keeping it open leaks a handle for the lifetime of the
    // caller and, on Windows, locks the log file against any later cleanup of
    // the directory holding it.
    closeSync(out);

    const state = readState(root);
    writeState(
        {
            ...state,
            ownedWebPid: server.pid,
            ownedWebLog: logFile,
            startedAt: new Date().toISOString(),
        },
        root,
    );

    try {
        await waitForServer(`${baseUrl}${readyPath}`, timeoutMs);
    } catch (error) {
        // A server that never answered must not stay registered: dev-env stop
        // would report killing something that is not serving, and the next run
        // would find 3001 held by a process nobody owns up to.
        server.kill();
        writeState({ ...readState(root), ownedWebPid: null, ownedWebLog: null }, root);
        throw error;
    }

    console.log(`[web-e2e] PID ${server.pid}, log ${logFile}`);
    console.log('[web-e2e] serwer zostaje w tle, zatrzymuje go dev-env.mjs stop');
    return server.pid;
}

async function main() {
    const {
        skipBuild,
        serveOnly,
        marketplace,
        driverZone,
        port: portOverride,
        specs,
    } = parseArgs(process.argv.slice(2));

    if (marketplace) {
        serverEnv.NEXT_PUBLIC_FEATURE_MARKETPLACE = '1';
        console.log('[web-e2e] marketplace flag on for this build');
    }

    if (driverZone) {
        serverEnv.NEXT_PUBLIC_FEATURE_DRIVER_ZONE = '1';
        console.log('[web-e2e] driver zone flag on for this build');
    }

    if (!skipBuild) buildWeb();
    if (!existsSync(path.join(standaloneRoot, 'server.js'))) {
        throw new Error(
            'No standalone build found, run without --skip-build first.',
        );
    }
    prepareStandalone();

    const port =
        portOverride ?? (serveOnly ? WEB_PORT : await findFreePort());
    const baseUrl = `http://127.0.0.1:${port}`;
    console.log(`[web-e2e] serving ${baseUrl}`);

    if (serveOnly) {
        await serve(baseUrl, port);
        process.exit(0);
    }

    const server = spawn(process.execPath, ['server.js'], {
        cwd: standaloneRoot,
        env: { ...serverEnv, PORT: String(port), HOSTNAME: '127.0.0.1' },
        stdio: 'inherit',
    });

    let exitCode = 1;
    try {
        await waitForServer(`${baseUrl}/logowanie`);
        console.log('[web-e2e] running Playwright');
        const playwright = spawnSync(
            'pnpm',
            ['exec', 'playwright', 'test', ...specs, '--reporter=list'],
            {
                cwd: repoRoot,
                stdio: 'inherit',
                shell: process.platform === 'win32',
                env: { ...process.env, DRIVELY_WEB_URL: baseUrl },
            },
        );
        exitCode = playwright.status ?? 1;
    } finally {
        server.kill();
    }

    process.exit(exitCode);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main().catch((error) => {
        console.error(`[web-e2e] ${error.message}`);
        process.exit(1);
    });
}
