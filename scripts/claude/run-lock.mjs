#!/usr/bin/env node
// Single-instance lease for the night loop. The lock file lives in the
// gitignored runtime directory and carries enough context to diagnose a crash.
//
// Semantics (conservative on purpose):
// - a second live runner is refused;
// - a lock whose PID is dead AND whose heartbeat is old is stale and may be
//   taken over (the stale file is preserved for diagnostics, never silently
//   deleted);
// - a lock with an old heartbeat but a LIVE PID is never stolen (PID hangs are
//   for the human); a dead PID with a fresh heartbeat is treated as a race and
//   also not stolen;
// - release deletes the lock only when it still belongs to this run.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const STALE_HEARTBEAT_MS = 15 * 60 * 1000;
export const HEARTBEAT_INTERVAL_MS = 60 * 1000;

export function lockPath(root) {
  return path.join(root, ".claude", "runtime", "night-loop.lock.json");
}

function writeAtomic(target, data) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temporary = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temporary, JSON.stringify(data, null, 2));
  fs.renameSync(temporary, target);
}

export function readLock(target, fsImpl = fs) {
  try {
    return JSON.parse(fsImpl.readFileSync(target, "utf8"));
  } catch {
    return null;
  }
}

export function defaultPidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM means the process exists but belongs to someone else.
    return error.code === "EPERM";
  }
}

export function classifyLock(lock, { now = Date.now(), pidAlive = defaultPidAlive } = {}) {
  if (!lock || !Number.isInteger(lock.pid)) return "corrupt";
  const heartbeatAt = Date.parse(lock.heartbeatAt ?? lock.startedAt ?? "");
  const heartbeatOld = !Number.isFinite(heartbeatAt) || now - heartbeatAt > STALE_HEARTBEAT_MS;
  const alive = pidAlive(lock.pid);
  if (alive) return heartbeatOld ? "suspicious-live" : "active";
  return heartbeatOld ? "stale" : "recently-dead";
}

export function acquireLock({
  root,
  runId,
  pid = process.pid,
  runnerVersion = "unknown",
  now = Date.now,
  pidAlive = defaultPidAlive,
  fsImpl = fs,
}) {
  const target = lockPath(root);
  const payload = () => ({
    pid,
    runId,
    repoPath: root,
    hostname: os.hostname(),
    runnerVersion,
    startedAt: new Date(now()).toISOString(),
    heartbeatAt: new Date(now()).toISOString(),
  });

  const tryCreate = () => {
    fsImpl.mkdirSync(path.dirname(target), { recursive: true });
    try {
      // 'wx' is the atomic mutual-exclusion primitive: exactly one process wins.
      fsImpl.writeFileSync(target, JSON.stringify(payload(), null, 2), { flag: "wx" });
      return true;
    } catch (error) {
      if (error.code === "EEXIST") return false;
      throw error;
    }
  };

  if (tryCreate()) return { ok: true, path: target };

  const existing = readLock(target, fsImpl);
  const verdict = classifyLock(existing, { now: now(), pidAlive });
  if (verdict === "active" || verdict === "recently-dead" || verdict === "suspicious-live") {
    return {
      ok: false,
      reason: verdict,
      existing,
      message: verdict === "active"
        ? `Inny night-loop (PID ${existing?.pid}, run ${existing?.runId}) jest aktywny; drugi start jest zablokowany.`
        : `Lock ${target} nie kwalifikuje się do bezpiecznego przejęcia (${verdict}); sprawdź go ręcznie.`,
    };
  }

  // corrupt or stale: preserve the old lock for diagnostics, then race for it.
  const preserved = `${target}.${verdict}-${new Date(now()).toISOString().replace(/[:.]/g, "-")}.json`;
  try {
    fsImpl.renameSync(target, preserved);
  } catch {
    // Someone else preserved/removed it first; fall through to the create race.
  }
  if (tryCreate()) return { ok: true, path: target, tookOver: verdict, preserved };
  return { ok: false, reason: "race-lost", message: "Inny proces przejął lock w trakcie odzyskiwania." };
}

export function heartbeat({ root, runId, now = Date.now, fsImpl = fs }) {
  const target = lockPath(root);
  const lock = readLock(target, fsImpl);
  if (!lock || lock.runId !== runId) return false;
  writeAtomic(target, { ...lock, heartbeatAt: new Date(now()).toISOString() });
  return true;
}

export function releaseLock({ root, runId, fsImpl = fs }) {
  const target = lockPath(root);
  const lock = readLock(target, fsImpl);
  if (!lock) return { released: false, reason: "missing" };
  if (lock.runId !== runId) return { released: false, reason: "foreign", lock };
  fsImpl.rmSync(target);
  return { released: true };
}
