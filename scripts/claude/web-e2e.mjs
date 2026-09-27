#!/usr/bin/env node
/**
 * Builds the web app, serves the production bundle and runs Playwright against it (`next dev`
 * does not hydrate here). `--serve-only` pins port 3001 for MCP sessions and records the PID for
 * `dev-env stop`. Options: [spec...] [--skip-build] [--serve-only [--port N]] [--marketplace] [--driver-zone]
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
    // NEXT_PUBLIC_API_URL stays unset, so media is same-origin through /media/*:
    // Next 16 refuses to optimize images from a private IP.
};

// Next bakes NEXT_PUBLIC_ variables into the bundle, so a flagged-off surface needs a rebuild
// with the flag on; these lanes do that.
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
        // The port value follows its flag and is excluded by index,
        // or Playwright would read "3001" as a spec path.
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
    // A `--serve-only` server left running holds a handle on the build output on Windows,
    // and `next build` dies with `EBUSY`; its PID is in the state file, so stop it first.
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

// Detached, so it outlives this process; the PID goes into the state file `dev-env.mjs`
// writes, so `dev-env stop` stays the one way down.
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
    // The child has its own descriptor; keeping ours open leaks a handle
    // and on Windows locks the log file.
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
