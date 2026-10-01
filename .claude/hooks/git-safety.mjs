// Structural git and gh rules a permission pattern cannot express: where a push lands, how a PR
// merges, and the git config that would switch the pre-push guard off. Text rules (attribution,
// em dash, language) stay in pr-policy-guard.mjs, which calls this module.
import { spawnSync } from "node:child_process";

const CLAUDE_BRANCH = /^claude\/[A-Za-z0-9._/-]+$/;
const PROTECTED_BRANCH = /^(main|master)$/;
const REPOSITORY = "kristoferkoza/drively";
// Keys that make git run another program, or that disable the pre-push hook.
const DANGEROUS_CONFIG = /^(core\.hookspath|core\.sshcommand|core\.fsmonitor|core\.gitproxy|credential\.helper|alias\.|uploadpack\.|receivepack\.)/i;
const WRAPPERS = new Set(["time", "nohup", "command", "builtin", "noglob", "exec", "nice", "stdbuf"]);
const SHELLS = new Set(["bash", "sh", "zsh", "pwsh", "powershell", "powershell.exe", "pwsh.exe"]);
const INTERPRETERS = new Set(["node", "python", "python3", "py", "deno", "bun"]);
// A script that hands git push or gh pr merge to a child process, as a command string or as an
// argument list. A script that only writes those words into a file does not match.
const SPAWNED_PUBLISHING = [
  /\b(execSync|exec|spawnSync|spawn|execFileSync|execFile|system|run|call|check_call|check_output|Popen)\s*\(\s*[`'"][^`'"\n]*(\bgh\s+pr\s+merge\b|\bgit\b[^`'"\n]*\bpush\b|hooksPath)/i,
  /\b(execFileSync|execFile|spawnSync|spawn|run|call|check_call|check_output|Popen)\s*\(\s*\[?\s*[`'"](git|gh)[`'"]\s*,\s*\[?\s*[`'"](push|pr|config)[`'"]/i,
];
const GIT_BOOLEAN_GLOBALS = new Set(["--no-pager", "-P", "-p", "--paginate", "--bare", "--no-replace-objects", "--literal-pathspecs", "--glob-pathspecs", "--noglob-pathspecs", "--icase-pathspecs", "--no-optional-locks", "--no-lazy-fetch"]);
const GIT_VALUE_GLOBALS = new Set(["-C", "--git-dir", "--work-tree", "--namespace", "--exec-path", "--config-env", "--super-prefix"]);

// Finds the index of the parenthesis that closes the one at `open`, skipping quoted text.
function closingParen(text, open) {
  let depth = 0;
  let quote = null;
  for (let index = open; index < text.length; index++) {
    const character = text[index];
    if (quote) {
      if (character === quote) quote = null;
      continue;
    }
    if (character === "'" || character === '"') quote = character;
    else if (character === "(") depth++;
    else if (character === ")" && --depth === 0) return index;
  }
  return text.length;
}

// Splits a shell command into simple commands. Quotes group; `&&`, `||`, `;`, `|`, `&` and
// newlines separate; `2>&1` is a redirection, not a separator; a heredoc body is cut out and
// kept with the command that opened it; `$(...)` and backticks become commands of their own.
export function splitCommands(command, { powershell = false } = {}) {
  const segments = [];
  const lines = String(command ?? "").split("\n");
  const kept = [];
  const heredocs = [];
  for (let index = 0; index < lines.length; index++) {
    const opener = lines[index];
    kept.push(opener);
    for (const match of opener.matchAll(/<<(-?)\s*(['"]?)([A-Za-z_][\w-]*)\2/g)) {
      const body = [];
      while (index + 1 < lines.length) {
        const line = lines[++index];
        if ((match[1] ? line.trim() : line) === match[3]) break;
        body.push(line);
      }
      const target = opener.match(/>\s*("?)([^\s"<>|;&]+)\1/)?.[2];
      heredocs.push({ marker: match[3], body: body.join("\n"), target });
    }
  }
  // A trailing backslash (a backtick in PowerShell) continues the command on the next line.
  const text = kept.join("\n").replace(powershell ? /`\r?\n/g : /\\\r?\n/g, " ");

  let tokens = [];
  let raw = "";
  let token = "";
  let started = false;
  let quote = null;
  let writes = [];
  const pushToken = () => {
    if (started || token) tokens.push(token);
    token = "";
    started = false;
  };
  const pushSegment = () => {
    pushToken();
    if (tokens.length) segments.push({ tokens, raw: raw.trim(), heredocs: [], writes });
    tokens = [];
    raw = "";
    writes = [];
  };

  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    const next = text[index + 1];
    if (quote) {
      if (character === quote) quote = null;
      else if (quote === '"' && character === "\\" && next !== undefined) token += text[++index];
      else token += character;
      if (quote === '"' && character === "$" && next === "(") {
        const end = closingParen(text, index + 1);
        segments.push(...splitCommands(text.slice(index + 2, end), { powershell }));
      }
      raw += character;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      started = true;
      raw += character;
      continue;
    }
    if (character === "$" && next === "(") {
      const end = closingParen(text, index + 1);
      segments.push(...splitCommands(text.slice(index + 2, end), { powershell }));
      token += text.slice(index, end + 1);
      raw += text.slice(index, end + 1);
      index = end;
      continue;
    }
    if ((character === "\\" && !powershell) || (character === "`" && powershell)) {
      if (next !== undefined) {
        token += next;
        raw += character + next;
        index++;
      }
      continue;
    }
    if (character === "`") {
      const end = text.indexOf("`", index + 1);
      const stop = end === -1 ? text.length : end;
      segments.push(...splitCommands(text.slice(index + 1, stop), { powershell }));
      token += text.slice(index, stop + 1);
      raw += text.slice(index, stop + 1);
      index = stop;
      continue;
    }
    if (character === ">") {
      // `2>&1` duplicates a descriptor and `>/dev/null` discards; any other target is a file write.
      let look = index + 1;
      while (text[look] === ">" || text[look] === "|") look++;
      if (text[look] !== "&") {
        while (text[look] === " ") look++;
        const target = text.slice(look).match(/^(["']?)([^\s"'<>|;&]*)\1/)?.[2] ?? "";
        if (!/^(\/dev\/null|nul|\$null)$/i.test(target)) writes.push(target);
      }
    }
    const redirection = character === "&" && (text[index - 1] === ">" || next === ">");
    if (!redirection && (character === "\n" || character === ";" || character === "|" || character === "&")) {
      pushSegment();
      if ((character === "&" || character === "|") && next === character) index++;
      continue;
    }
    if (/\s/.test(character)) {
      pushToken();
      raw += character;
      continue;
    }
    token += character;
    raw += character;
  }
  pushSegment();

  for (const heredoc of heredocs) {
    const owner = segments.find((segment) => segment.raw.includes(`<<`) && segment.raw.includes(heredoc.marker));
    if (owner) owner.heredocs.push(heredoc);
  }
  return Object.assign(segments, { heredocs });
}

// The words of a simple command: environment assignments, redirections and wrappers removed.
export function commandWords(tokens) {
  const words = [];
  let skipNext = false;
  for (const token of tokens) {
    if (skipNext) {
      skipNext = false;
      continue;
    }
    if (/^\d*(>>?|<<?<?|&>>?|>&|<&)$/.test(token)) {
      skipNext = !token.startsWith("<<");
      continue;
    }
    if (/^\d*(>>?|&>>?|<)\S+$/.test(token) || /^\d*>&\d+$/.test(token) || /^<<-?\S+$/.test(token)) continue;
    words.push(token);
  }
  while (words.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0])) words.shift();
  while (words.length && WRAPPERS.has(words[0])) {
    words.shift();
    if (words[0] && /^-n$/.test(words[0])) words.splice(0, 2);
  }
  if (words[0] === "timeout") words.splice(0, words[1]?.startsWith("-") ? 3 : 2);
  if (words[0] === "env") {
    words.shift();
    while (words.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]) || words[0].startsWith("-"))) words.shift();
  }
  return words;
}

function programName(word = "") {
  return word.replace(/\\/g, "/").split("/").pop().replace(/\.exe$/i, "").toLowerCase();
}

// Reads git's global options so `git -C x -c k=v push` is seen as a push.
export function parseGit(words) {
  if (programName(words[0]) !== "git") return null;
  const configs = [];
  let directory = null;
  let index = 1;
  while (index < words.length && words[index].startsWith("-")) {
    const word = words[index];
    const [name, inline] = word.includes("=") && word.startsWith("--") ? [word.slice(0, word.indexOf("=")), word.slice(word.indexOf("=") + 1)] : [word, undefined];
    if (name === "-c") {
      configs.push(words[index + 1] ?? "");
      index += 2;
    } else if (GIT_VALUE_GLOBALS.has(name)) {
      const value = inline ?? words[index + 1];
      if (name === "-C") directory = value;
      index += inline === undefined ? 2 : 1;
    } else if (GIT_BOOLEAN_GLOBALS.has(name)) index++;
    else break;
  }
  return { configs, directory, subcommand: words[index], args: words.slice(index + 1) };
}

function shortFlags(arg) {
  return /^-[A-Za-z]{2,}$/.test(arg) ? [...arg.slice(1)].map((letter) => `-${letter}`) : [arg];
}

function branchName(ref) {
  return ref.replace(/^refs\/heads\//, "");
}

const PUSH_VALUE_OPTIONS = new Set(["-o", "--push-option", "--repo", "--receive-pack", "--exec", "--recurse-submodules"]);

function checkPush(args, context, directory) {
  const problems = [];
  const positionals = [];
  let deleting = false;
  let dryRun = false;
  for (let index = 0; index < args.length; index++) {
    for (const arg of shortFlags(args[index])) {
      const name = arg.split("=")[0];
      if (!arg.startsWith("-") || arg === "-") {
        positionals.push(arg);
        continue;
      }
      if (["-f", "--force", "--force-with-lease", "--force-if-includes"].includes(name)) problems.push(`git push ${name} rewrites the remote history; push a new commit instead`);
      else if (["--mirror", "--all", "--tags", "--prune"].includes(name)) problems.push(`git push ${name} touches refs outside claude/*`);
      else if (name === "--no-verify") problems.push("git push --no-verify skips the pre-push guard");
      else if (["--receive-pack", "--exec", "--repo"].includes(name)) problems.push(`git push ${name} is not used in this repository`);
      else if (name === "-d" || name === "--delete") deleting = true;
      else if (name === "-n" || name === "--dry-run") dryRun = true;
      if (PUSH_VALUE_OPTIONS.has(name) && !arg.includes("=")) index++;
    }
  }
  if (dryRun) return [];
  const [remote, ...refspecs] = positionals;
  if (remote && remote !== "origin") problems.push(`git push to "${remote}": only origin is a destination`);

  const current = () => context.currentBranch(directory);
  if (!refspecs.length) {
    const branch = current();
    if (branch && !CLAUDE_BRANCH.test(branch)) problems.push(`git push from "${branch}": only claude/* branches are pushed`);
    return problems;
  }
  for (const refspec of refspecs) {
    if (refspec.startsWith("+")) {
      problems.push(`git push ${refspec}: a leading + forces the update`);
      continue;
    }
    let destination = refspec.includes(":") ? refspec.slice(refspec.indexOf(":") + 1) : refspec;
    if (destination === "HEAD" || destination === "@") destination = current() ?? "";
    if (destination.startsWith("refs/") && !destination.startsWith("refs/heads/")) {
      problems.push(`git push ${refspec}: only branches under claude/* are pushed`);
      continue;
    }
    destination = branchName(destination);
    if (!destination || /\$/.test(destination)) continue;
    if (!CLAUDE_BRANCH.test(destination)) {
      problems.push(`git push ${deleting ? "--delete " : ""}${refspec}: the destination must be a claude/* branch, never ${destination}`);
    }
  }
  return problems;
}

function checkGit(git, context) {
  const problems = [];
  for (const entry of git.configs) {
    if (DANGEROUS_CONFIG.test(entry)) problems.push(`git -c ${entry.split("=")[0]} makes git run another program or skip the pre-push guard`);
  }
  const { subcommand, args } = git;
  const branch = () => context.currentBranch(git.directory);
  if (subcommand === "push") problems.push(...checkPush(args, context, git.directory));
  else if (subcommand === "config") {
    const positionals = args.filter((arg) => !arg.startsWith("-"));
    const key = positionals[0];
    const reads = args.some((arg) => ["--get", "--get-all", "--get-regexp", "--list", "-l"].includes(arg));
    const writes = !reads && (positionals.length > 1 || args.some((arg) => /^--(unset|unset-all|add|replace-all|remove-section|rename-section)$/.test(arg)));
    if (writes && key && DANGEROUS_CONFIG.test(key)) problems.push(`git config ${key} is changed only by the owner`);
  } else if (["fetch", "pull", "clone", "ls-remote"].includes(subcommand)) {
    if (args.some((arg) => /^--(upload-pack|exec)\b/.test(arg))) problems.push(`git ${subcommand} --upload-pack runs a program`);
  } else if (subcommand === "reset" && args.includes("--soft")) {
    const name = branch();
    if (name && !CLAUDE_BRANCH.test(name)) problems.push(`git reset --soft on "${name}": history is folded only on a claude/* branch`);
  } else if (subcommand === "merge" && !args.includes("--abort")) {
    const name = branch();
    if (name && PROTECTED_BRANCH.test(name) && !args.includes("--ff-only")) {
      problems.push(`git merge on ${name}: main is updated only by gh pr merge, locally only with --ff-only`);
    }
  } else if (["filter-branch", "filter-repo", "replace"].includes(subcommand)) {
    problems.push(`git ${subcommand} rewrites history`);
  }
  return problems;
}

function checkMerge(args, context) {
  const problems = [];
  const flags = new Set();
  const positionals = [];
  let subject = null;
  let repository = null;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    const [name, inline] = arg.startsWith("--") && arg.includes("=") ? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)] : [arg, undefined];
    if (!arg.startsWith("-")) positionals.push(arg);
    else if (["-t", "--subject", "-b", "--body", "-F", "--body-file", "-R", "--repo", "--match-head-commit", "-A", "--author-email"].includes(name)) {
      const value = inline ?? args[++index] ?? "";
      if (name === "-t" || name === "--subject") subject = value;
      if (name === "-R" || name === "--repo") repository = value;
    } else if (inline !== "false") flags.add(name);
  }
  if (!flags.has("--squash") && !flags.has("-s")) problems.push("gh pr merge needs --squash: main takes one commit per PR");
  for (const forbidden of ["--merge", "-m", "--rebase", "-r", "--admin", "--auto", "--delete-branch", "-d"]) {
    if (flags.has(forbidden)) problems.push(`gh pr merge ${forbidden} is not allowed here`);
  }
  if (!subject || !subject.trim()) problems.push('gh pr merge needs --subject "<English subject> (#N)", or git log gets the default text');
  if (repository && repository.toLowerCase().replace(/^https:\/\/github\.com\//, "") !== REPOSITORY) {
    problems.push(`gh pr merge --repo ${repository}: only ${REPOSITORY} is merged from here`);
  }
  const target = positionals[0];
  const head = target ? context.prHead(target) : context.currentBranch(null);
  if (head && !CLAUDE_BRANCH.test(head)) problems.push(`gh pr merge: the head branch is "${head}", and only claude/* pull requests are merged by an agent`);
  return problems;
}

function checkGh(words) {
  const [, group, action] = words;
  if (group === "auth" && action === "token") return ["gh auth token prints the GitHub credential"];
  if (group === "repo" && ["delete", "edit", "archive", "rename"].includes(action)) return [`gh repo ${action} changes the repository itself`];
  if (group === "secret" || group === "variable") return [`gh ${group} manages repository secrets`];
  if (group === "release" && action !== "list" && action !== "view") return [`gh release ${action} is a release, which agents never make`];
  return [];
}

function scriptArgument(words, flags) {
  const index = words.findIndex((word, position) => position > 0 && flags.includes(word));
  return index === -1 ? null : words[index + 1] ?? "";
}

// Every structural problem in the command, as reasons a human can act on.
export function checkCommandSafety(command, context, { powershell = false, depth = 0 } = {}) {
  const problems = [];
  const segments = splitCommands(command, { powershell });
  for (const segment of segments) {
    const words = commandWords(segment.tokens);
    if (!words.length) continue;
    const program = programName(words[0]);
    const git = parseGit(words);
    if (git) problems.push(...checkGit(git, context));
    else if (program === "gh" && words[1] === "pr" && words[2] === "merge") problems.push(...checkMerge(words.slice(3), context));
    else if (program === "gh") problems.push(...checkGh(words));
    else if (SHELLS.has(program) && depth < 3) {
      const script = scriptArgument(words, ["-c", "-Command", "-command", "-c:"]);
      if (script) problems.push(...checkCommandSafety(script, context, { powershell: program.startsWith("p"), depth: depth + 1 }));
    } else if (program === "eval" && depth < 3) problems.push(...checkCommandSafety(words.slice(1).join(" "), context, { powershell, depth: depth + 1 }));
    else if (INTERPRETERS.has(program)) {
      const script = scriptArgument(words, ["-e", "--eval", "-p", "--print", "-c"]) ?? segment.heredocs.map((heredoc) => heredoc.body).join("\n");
      if (script && SPAWNED_PUBLISHING.some((pattern) => pattern.test(script))) {
        problems.push(`${program} spawning git push or gh pr merge: run it as a plain command, so the guard can read it`);
      }
    }
  }
  return [...new Set(problems)];
}

// The read-only subagents keep Bash for git history and searches; this list is what makes
// "read-only" hold, since a subagent's permissionMode is ignored while the session is in auto mode.
export const READ_ONLY_AGENTS = new Set(["drively-scout", "drively-planner", "drively-reviewer", "drively-security-reviewer", "drively-ux-skeptic"]);
const READ_ONLY_PROGRAMS = new Set([
  "cat", "head", "tail", "wc", "ls", "pwd", "echo", "printf", "grep", "egrep", "fgrep", "rg", "sort", "uniq", "cut", "tr",
  "diff", "comm", "basename", "dirname", "realpath", "stat", "file", "du", "date", "jq", "true", "false", "test", "[", "cd",
  "which", "type", "nl", "column", "od", "xxd", "sha256sum", "md5sum", "tree", "awk", "sed", "find", "sleep", "read", "export", "[[",
]);
const READ_ONLY_GIT = new Set([
  "status", "diff", "log", "show", "grep", "ls-files", "ls-tree", "rev-parse", "merge-base", "blame", "cat-file", "for-each-ref",
  "rev-list", "describe", "shortlog", "ls-remote", "check-ignore", "name-rev", "range-diff", "show-ref", "symbolic-ref", "fetch",
]);
const READ_ONLY_GH = /^(pr (view|diff|list|checks|status)|issue (view|list)|repo view|run (list|view)|search \S+)$/;
const READ_ONLY_POWERSHELL = new Set([
  "get-childitem", "gci", "ls", "dir", "get-content", "gc", "cat", "type", "select-string", "sls", "test-path", "measure-object",
  "get-item", "gi", "resolve-path", "sort-object", "select-object", "where-object", "format-table", "format-list", "out-string",
  "write-output", "echo", "get-location", "split-path", "join-path",
]);
// Repository validators read; the flags that rewrite a baseline or apply a fix do not.
const READ_ONLY_SCRIPT = /^(\.\/)?scripts\/claude\/(validate-[\w-]+|required-checks|check-pr-content)\.mjs$/;
const WRITING_FLAG = /^--(write|update)-baseline$|^--(apply|fix|write|run)$/;

const SHELL_KEYWORDS = new Set(["do", "then", "else", "elif", "{", "!", "time"]);
const SHELL_HEADERS = new Set(["for", "done", "fi", "esac", "}", "case", "in", "select", "function"]);
const TEMPORARY = /^(\/tmp\/|\$\{?(TEMP|TMP|TMPDIR)\}?[\\/])/i;

function readOnlyProblem(segment, powershell) {
  let words = commandWords(segment.tokens);
  // Loop and branch syntax: the header carries no command, the body's first word follows the keyword.
  while (words.length && SHELL_KEYWORDS.has(words[0])) words = words.slice(1);
  if (["while", "until", "if"].includes(words[0])) words = words.slice(1);
  while (words.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0])) words = words.slice(1);
  if (!words.length || SHELL_HEADERS.has(words[0]) || words[0].startsWith("(")) return null;
  if (programName(words[0]) === "xargs") {
    words = words.slice(1);
    while (words.length && words[0].startsWith("-")) words = words.slice(/^-[nIdLPs]$/.test(words[0]) ? 2 : 1);
    if (!words.length) return null;
  }
  const program = programName(words[0]);
  const show = segment.raw.slice(0, 80);
  if (segment.writes.some((target) => !TEMPORARY.test(target))) return `writes a file outside the temporary directory: ${show}`;
  if (powershell && READ_ONLY_POWERSHELL.has(program)) return null;
  const git = parseGit(words);
  if (git) {
    const { subcommand, args } = git;
    const reads =
      (READ_ONLY_GIT.has(subcommand) && !args.some((arg) => /^--output\b/.test(arg)) && !(subcommand === "diff" && args.includes("--no-index"))) ||
      (subcommand === "branch" &&
        (args.length === 0 || args.some((arg) => /^(--show-current|--list|-l|-a|--all|-r|--remotes|-v|-vv|--contains|--merged|--no-merged)$/.test(arg))) &&
        !args.some((arg) => /^(-[dDmMcCfu]|--(delete|move|copy|force|set-upstream-to|unset-upstream|edit-description))/.test(arg))) ||
      (subcommand === "worktree" && args[0] === "list") ||
      (subcommand === "remote" && args.every((arg) => arg === "-v" || arg === "show")) ||
      (subcommand === "config" && args.some((arg) => ["--get", "--get-all", "--get-regexp", "--list", "-l"].includes(arg))) ||
      (subcommand === "stash" && ["list", "show"].includes(args[0]));
    return reads ? null : `git ${subcommand} changes the repository: ${show}`;
  }
  if (program === "gh") return READ_ONLY_GH.test(words.slice(1, 3).join(" ")) ? null : `gh ${words.slice(1, 3).join(" ")} is not a read: ${show}`;
  if (program === "node") {
    return READ_ONLY_SCRIPT.test(words[1] ?? "") && !words.some((word) => WRITING_FLAG.test(word)) ? null : `node runs only the repository validators here: ${show}`;
  }
  if (program === "podman") return ["ps", "logs", "inspect", "images"].includes(words[1]) ? null : `podman ${words[1] ?? ""} is not a read: ${show}`;
  if (program === "pnpm") {
    const tool = words.slice(1).join(" ");
    const checks = /^exec (prettier --check|eslint(?!.*--fix))\b/.test(tool) || /^nx (show|graph --file)\b/.test(tool);
    return checks ? null : `pnpm ${words.slice(1, 3).join(" ")} is not a read: ${show}`;
  }
  if (program === "sed" && words.some((word) => /^-[A-Za-z]*i/.test(word) || word.startsWith("--in-place"))) return `sed -i edits a file: ${show}`;
  if (program === "find" && words.some((word) => /^-(exec|execdir|delete|ok|okdir|fprint|fprint0|fprintf|fls)$/.test(word))) return `find ${show} runs or deletes`;
  if (program === "awk" && /\bsystem\s*\(|print[^|]*>/.test(segment.raw)) return `awk writes or runs: ${show}`;
  return READ_ONLY_PROGRAMS.has(program) ? null : `${program} is not on the read-only list: ${show}`;
}

// What a read-only subagent may not run: anything that writes a file, changes git state or the
// remote, or runs a program outside the list above.
export function checkReadOnlyAgent(command, { powershell = false } = {}) {
  const problems = [];
  for (const segment of splitCommands(command, { powershell })) {
    const problem = readOnlyProblem(segment, powershell);
    if (problem) problems.push(`read-only agent: ${problem}`);
  }
  return [...new Set(problems)];
}

function run(program, args, cwd) {
  const result = spawnSync(program, args, { cwd, encoding: "utf8", timeout: 5_000, windowsHide: true });
  return result.status === 0 ? result.stdout.trim() : null;
}

// Looks branch and PR data up lazily, so a command that needs neither pays for neither.
export function liveContext(cwd) {
  const branches = new Map();
  return {
    currentBranch(directory) {
      if (directory && /[$`]/.test(directory)) return null;
      const where = directory ? (/^([A-Za-z]:|\/)/.test(directory) ? directory : `${cwd}/${directory}`) : cwd;
      if (!branches.has(where)) branches.set(where, run("git", ["branch", "--show-current"], where) || null);
      return branches.get(where);
    },
    prHead(target) {
      if (/[$`]/.test(target)) return null;
      return run("gh", ["pr", "view", target, "--json", "headRefName", "--jq", ".headRefName"], cwd);
    },
  };
}
