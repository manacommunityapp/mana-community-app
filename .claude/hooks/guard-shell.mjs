// PreToolUse hook for the Bash and PowerShell tools.
// Exit code 2 blocks the command and shows the message to Claude.
let input = "";
for await (const chunk of process.stdin) input += chunk;
const command = JSON.parse(input).tool_input?.command ?? "";

// Drop text that is only data (heredocs, here-strings, quoted phrases), so a commit
// message that mentions "git stash pop" is not mistaken for the command itself.
const code = command
  .replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2\b/g, "")
  .replace(/@(['"])\r?\n[\s\S]*?\n\1@/g, '""')
  .replace(/"((?:[^"\\]|\\.)*)"|'([^']*)'/g, (_, double, single) => {
    const text = double ?? single;
    return text === "" || /\s/.test(text) ? '""' : text;
  });

const START = String.raw`(?:^|[\n;&|({]|\b(?:then|do|else)\s)\s*`;
const GIT = String.raw`git(?:\.exe)?(?:\s+-[Cc]\s+\S+)*\s+`;
const argsOf = (subcommand) =>
  [...code.matchAll(new RegExp(`${START}${GIT}${subcommand}(?![\\w-])([^\\n;&|)}]*)`, "g"))].map((m) => m[1].trim());

const problems = [];

// Every worktree shares one stash stack, so these can take or drop another session's work.
for (const args of argsOf("stash")) {
  if (/^pop\b/.test(args)) {
    problems.push("git stash pop can take another session's stash. Find yours with git stash list, then run git stash apply <sha>.");
  } else if (/^clear\b/.test(args)) {
    problems.push("git stash clear deletes every session's stashes. Drop only your own entry: git stash drop stash@{n}.");
  } else if (/^drop\b/.test(args) && !/stash@\{\d+|\s\d+\b/.test(args)) {
    problems.push("Name the entry to drop, after checking git stash list: git stash drop stash@{n}.");
  } else if ((args === "" || /^(push|save|-)/.test(args)) && !/(^|\s)(-[a-z]*m|--message)\b/.test(args)) {
    problems.push('Tag the stash so you can find it again: git stash push -u -m "<unique tag>".');
  }
}

// The repository is public and .gitignore is what keeps env files and test sign-ins out of it.
if (argsOf("add").some((args) => /(^|\s)(-[a-zA-Z]*f[a-zA-Z]*|--force)(\s|$)/.test(args))) {
  problems.push("git add --force can publish ignored files (.env, load-test sign-ins) to a public repository.");
}

if (problems.length > 0) {
  console.error(`Blocked by .claude/hooks/guard-shell.mjs: ${problems.join(" ")}`);
  process.exit(2);
}
