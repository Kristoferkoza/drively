#!/usr/bin/env node
import { execFileSync } from "node:child_process";

const input = await readStdin();
const toolName = String(input?.tool_name ?? "");
const command = String(input?.tool_input?.command ?? "").trim();
const hookCwd = typeof input?.cwd === "string" && input.cwd.trim() ? input.cwd : process.cwd();

if (!command || !["Bash", "PowerShell"].includes(toolName)) process.exit(0);

const lower = command.toLowerCase();
const compact = lower.replace(/\s+/g, " ").trim();

function respond(decision, reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: decision,
      permissionDecisionReason: reason
    }
  }));
  process.exit(0);
}
function deny(reason) { respond("deny", reason); }
function allow(reason) { respond("allow", reason); }

function currentBranch() {
  if (process.env.DRIVELY_GUARD_CURRENT_BRANCH) return process.env.DRIVELY_GUARD_CURRENT_BRANCH;
  try {
    return execFileSync("git", ["branch", "--show-current"], {
      cwd: hookCwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
  } catch {
    return "";
  }
}
function isClaudeBranch(branch) { return /^claude\/[a-z0-9][a-z0-9._\/-]*$/i.test(branch); }
function isSensitivePath(value) {
  const v = String(value).replace(/\\/g, "/").toLowerCase();
  if (/(^|\/)\.env(?:\.[a-z0-9_-]+)*$/.test(v) && !/\.env\.(example|template|sample|schema)$/.test(v)) return true;
  return /(^|\/)(?:id_rsa|id_ed25519|credentials\.json|service-account[^/]*\.json)$/.test(v) || /\.(?:pem|p12|pfx)$/.test(v);
}
function gitLines(args) {
  try {
    return execFileSync("git", args, {
      cwd: hookCwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  } catch { return []; }
}
function sensitiveTrackedFiles() { return gitLines(["ls-files"]).filter(isSensitivePath); }
function sensitiveStagedFiles() { return gitLines(["diff", "--cached", "--name-only", "--diff-filter=ACMR"]).filter(isSensitivePath); }
function hasCompoundShellSyntax(value) { return /(?:&&|\|\||[;|]|\r|\n)/.test(value); }

// Secret files: examples/templates remain readable; real environment files and keys do not.
const envMatches = [...command.matchAll(/(?:^|[\s"'`=:(])([^\s"'`]*[\\/]?\.env(?:\.[a-z0-9_-]+)*)/gi)];
for (const match of envMatches) {
  const p = match[1].toLowerCase();
  if (!/\.env\.(example|template|sample|schema)$/.test(p)) {
    deny("Reading or writing real .env files is forbidden. Use .env.example or documentation instead.");
  }
}
if (/(?:id_rsa|id_ed25519|credentials\.json|service-account[^\s]*\.json|\.(?:pem|p12|pfx))(?:\s|$|["'])/i.test(command)) {
  deny("Access to private keys or credential files is forbidden.");
}

// Commands that fetch code and immediately execute it are never permitted.
if (/(?:curl|wget|invoke-webrequest|\biwr\b|invoke-restmethod|\birm\b).*(?:\|\s*(?:sh|bash|zsh|pwsh|powershell)|invoke-expression|\biex\b)/i.test(command)) {
  deny("Piping downloaded content into a shell is forbidden. Audit and install manually from a pinned source.");
}

const hardDeny = [
  [/\bgit\s+(?:merge|rebase|pull|cherry-pick)(?:\s|$)/i, "Merge, rebase, pull and cherry-pick are forbidden for Claude."],
  [/\bgit\s+commit\b[^\r\n]*(?:--amend|-c\s+head|-c\s+@)/i, "Rewriting a commit is forbidden."],
  [/\bgit\s+(?:switch|checkout)\b[^\r\n]*(?:--discard-changes|(?:^|\s)-f(?:\s|$))/i, "Discarding work while switching branches is forbidden."],
  [/\bgit\s+branch\b[^\r\n]*(?:--delete|(?:^|\s)-[dD](?:\s|$))/i, "Deleting local branches is forbidden for Claude."],
  [/\bgit\s+add\b[^\r\n]*(?:--force|(?:^|\s)-f(?:\s|$))/i, "Force-adding ignored files is forbidden."],
  [/\bgit\s+reset\b[^\r\n]*--hard/i, "git reset --hard is forbidden."],
  [/\bgit\s+clean\b/i, "git clean is forbidden."],
  [/\bgit\s+restore\b/i, "git restore is forbidden because it can discard work."],
  [/\bgit\s+checkout\b[^\r\n]*\s--\s/i, "Destructive git checkout paths are forbidden."],
  [/\bgh\s+api\b/i, "Raw gh api calls are forbidden; use read-only gh pr commands or an approved action."],
  [/\bgh\s+pr\s+(?:merge|close|reopen|ready)\b/i, "Claude may not merge or change PR lifecycle state."],
  [/\b(?:eas\s+(?:build|submit|update)|expo\s+publish|npx\s+expo\s+publish|vercel\b|netlify\b|fly\s+deploy|railway\s+up|gh\s+release\s+create)\b/i, "Deployment, release and publishing commands are forbidden."],
  [/\b(?:npm|pnpm|yarn)\s+publish\b|\btwine\s+upload\b|\b(?:podman|docker)\s+push\b/i, "Package and image publishing is forbidden."],
  [/\b(?:podman|docker)\s+system\s+prune\b|\b(?:podman|docker)\s+volume\s+(?:rm|prune)\b/i, "Destructive container cleanup is forbidden."],
  [/\b(?:podman|docker)\s+compose\s+down\b[^\r\n]*(?:-v|--volumes)\b/i, "Removing Compose volumes is forbidden."],
  [/\bmanage\.py\s+flush\b|\bmanage\.py\s+migrate\b[^\r\n]*\bzero\b|\bdropdb\b|\b(?:drop\s+(?:database|schema|table)|truncate\s+table)\b/i, "Destructive database operations are forbidden."],
  [/\brm\b[^\r\n]*(?:-rf|-fr)\b|\bremove-item\b[^\r\n]*(?:-recurse[^\r\n]*-force|-force[^\r\n]*-recurse)|\brmdir\b[^\r\n]*\/s[^\r\n]*\/q/i, "Recursive forced deletion is forbidden."],
  [/\bdel\b[^\r\n]*\/s\b/i, "Recursive cmd deletion is forbidden."],
  [/\bgit\s+worktree\s+remove\b/i, "Direct worktree removal is forbidden; use node scripts/claude/cleanup-agent-worktrees.mjs."],
  [/\bgit\s+update-ref\b[^\r\n]*\s-d\b|\bgit\s+reflog\s+expire\b|\bgit\s+gc\b[^\r\n]*--prune/i, "History-destroying Git maintenance is forbidden."],
  [/\bpodman\s+machine\s+(?:rm|remove|reset|stop)\b|\bwsl(?:\.exe)?\s+--(?:shutdown|unregister|terminate)\b/i, "Stopping or resetting the container VM/WSL kills foreign workloads; leave it to the human."],
  [/\bnetsh\s+interface\s+portproxy\s+(?:add|delete|set|reset)\b/i, "Machine-wide portproxy configuration is a human decision."],
  [/\btaskkill\b[^\r\n]*\/im\b|\bstop-process\b[^\r\n]*-name\b|\bsc(?:\.exe)?\s+stop\b|\bstop-service\b/i, "Killing processes by name or stopping services can hit foreign workloads; target only PIDs you own."],
];
for (const [pattern, reason] of hardDeny) if (pattern.test(command)) deny(reason);

// Push policy: no force, no deletion, no protected target, only claude/* branches.
if (/\bgit\s+push\b/i.test(command)) {
  if (/(?:--force(?:-with-lease|-if-includes)?|(?:^|\s)-f(?:\s|$)|--delete|(?:^|\s)-d(?:\s|$)|--mirror|--all|--prune|--tags|(?:^|\s)\+\S+|(?:^|\s):\S+)/i.test(command)) {
    deny("Force-push and remote branch deletion are forbidden.");
  }
  if (/(?:^|[\s:/])(?:main|master)(?:$|[\s])/i.test(command) || /head:refs\/heads\/(?:main|master)\b/i.test(command)) {
    deny("Pushing to main or master is forbidden.");
  }
  if (hasCompoundShellSyntax(command)) deny("Autonomous Git mutations must be a single command, not a compound shell expression.");
  const branch = currentBranch();
  if (!isClaudeBranch(branch)) deny(`Push is allowed only from claude/* branches; current branch is '${branch || "unknown"}'.`);
  const trackedSecrets = sensitiveTrackedFiles();
  if (trackedSecrets.length) deny(`Push blocked because sensitive files are tracked: ${trackedSecrets.join(", ")}`);
  const explicitTargets = [...command.matchAll(/(?:^|\s)(?:head:)?(?:refs\/heads\/)?([a-z0-9._\/-]+)(?=\s|$)/gi)].map(m => m[1]);
  const suspiciousTarget = explicitTargets.find(t => t.includes("/") && !t.startsWith("claude/") && !["origin", "upstream"].includes(t));
  if (suspiciousTarget) deny(`Push target '${suspiciousTarget}' is outside claude/*.`);
  allow(`N3 policy: push from ${branch} is allowed; merge and protected branches remain blocked.`);
}

// Safe autonomous branch and commit operations.
const single = !hasCompoundShellSyntax(command);
if (single && /^git\s+(?:switch\s+-c|checkout\s+-b|branch)\s+claude\/[a-z0-9._\/-]+(?:\s|$)/i.test(compact)) {
  allow("Creating a claude/* branch is allowed by the N3 policy.");
}
if (single && /^git\s+(?:switch|checkout)\s+claude\/[a-z0-9._\/-]+(?:\s|$)/i.test(compact)) {
  allow("Switching to a claude/* branch is allowed by the N3 policy.");
}
// Bramki bezpieczeństwa biegną niezależnie od kształtu komendy; `single`
// warunkuje wyłącznie skrót `allow`. Wcześniej cały blok stał pod `single`, więc
// `git add x` na main było blokowane, a `git add x && git status` omijało
// sprawdzenie gałęzi i lądowało w zwykłej ścieżce uprawnień — forma
// bezpieczniejsza blokowana, ryzykowniejsza przepuszczana. Komenda złożona nadal
// nie dostaje skrótu i musi przejść normalny system uprawnień, ale nigdy już nie
// pomija bramki `claude/*`. Wzorzec `\bgit` jest spójny z listą hardDeny powyżej.
if (/\bgit\s+(?:add|commit)\b/i.test(command)) {
  const branch = currentBranch();
  if (!isClaudeBranch(branch)) deny(`Git mutations are allowed only on claude/*; current branch is '${branch || "unknown"}'.`);
  if (/\bgit\s+commit\b/i.test(command)) {
    const stagedSecrets = sensitiveStagedFiles();
    if (stagedSecrets.length) deny(`Commit blocked because sensitive files are staged: ${stagedSecrets.join(", ")}`);
  }
  if (single) allow(`N3 policy: local Git mutation on ${branch} is allowed.`);
}
if (/\bgh\s+pr\s+(?:create|edit|comment)\b/i.test(command)) {
  const branch = currentBranch();
  if (!isClaudeBranch(branch)) deny(`PR mutation is allowed only from claude/*; current branch is '${branch || "unknown"}'.`);
  const baseMatch = command.match(/(?:^|\s)--base(?:=|\s+)([^\s"']+)/i);
  if (baseMatch) {
    const base = baseMatch[1].replace(/^refs\/heads\//i, "");
    if (!/^(?:main|master|claude\/[a-z0-9][a-z0-9._\/-]*)$/i.test(base)) {
      deny(`PR base '${base}' is not an approved protected or claude/* branch.`);
    }
  }
  if (single) allow(`N3 policy: PR creation or metadata update from ${branch} is allowed.`);
}

process.exit(0);

async function readStdin() {
  let body = "";
  for await (const chunk of process.stdin) body += chunk;
  if (!body.trim()) return {};
  try { return JSON.parse(body); } catch { return {}; }
}
