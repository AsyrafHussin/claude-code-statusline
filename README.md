# Claude Code Status Line

A clean, informative status line for [Claude Code](https://docs.anthropic.com/en/docs/claude-code), in two forms:

- **`statusline.sh`:** a status line in pure Bash. No dependencies beyond `jq` and `git`.
- **`mod/statusline-band`:** a [Claude Code mod](#mod-panel-above-the-prompt) that draws a panel above the prompt, with Clawd, rate limits and their pace, cost, git, action buttons, git switches and a Spotify card.

## Preview

The mod:

![Claude Code Status Line Preview](preview.png)

Minimized, each card shrinks to one line:

![Claude Code Status Line Preview, minimized](preview-minimized.png)

## What It Shows

### Line 1 - Project Info

| Segment | Description |
|---------|-------------|
| **Project** | Current folder name (bold yellow) |
| **Branch** | Git branch with status (magenta) |
| **Git Status** | Uncommitted files and lines, unpushed commits and lines, behind, stashes, time since the last commit |
| **Model** | Current Claude model (cyan) |
| **Duration** | Session duration (e.g., `20m22s`) |
| **Date/Time** | Current date and time with AM/PM |

### Line 2 - Usage Metrics

| Segment | Description |
|---------|-------------|
| **ctx** | Context window usage with token count (e.g., `5% (128k/1.0m)`) |
| **session** | 5-hour session rate limit with reset countdown and local reset time |
| **weekly** | 7-day all-models rate limit with reset countdown and local reset time; `! out ~7h` when the pace so far would use it up before the reset |

All percentages are color-coded: **green** (< 50%), **yellow** (50-79%), **red** (80%+).

## Requirements

- [Claude Code](https://docs.anthropic.com/en/docs/claude-code)
- [jq](https://jqlang.github.io/jq/) - JSON processor
- `git` - for branch/status info

## Installation

### Quick Install

```bash
git clone https://github.com/AsyrafHussin/claude-code-statusline.git
cd claude-code-statusline
./install.sh
```

### Manual Install

1. Copy the script:

```bash
cp statusline.sh ~/.claude/statusline-command.sh
chmod +x ~/.claude/statusline-command.sh
```

2. Add to `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "bash ~/.claude/statusline-command.sh"
  }
}
```

3. Restart Claude Code.

### Windows

The status line is a Bash script, so on Windows it runs through **Git Bash** (bundled with [Git for Windows](https://git-scm.com/download/win)). Two things differ from macOS/Linux:

1. **Dependencies must be reachable by Git Bash.** Install `jq` and Git, then make sure Git Bash's `bin` folder is on your PATH so `bash` resolves:

   ```powershell
   winget install jqlang.jq
   winget install Git.Git
   # Add Git Bash to PATH (so `bash` is found), then open a NEW terminal:
   [Environment]::SetEnvironmentVariable(
     "Path",
     [Environment]::GetEnvironmentVariable("Path","User") + ";C:\Program Files\Git\bin",
     "User")
   ```

2. **Use a forward-slash (Unix-style) path in the command.** Claude Code runs the status line via `sh`, which treats backslashes as escapes — a `C:\...` path silently breaks. Use `/c/Users/...` instead.

#### Quick Install (PowerShell)

```powershell
git clone https://github.com/AsyrafHussin/claude-code-statusline.git
cd claude-code-statusline
./install.ps1
```

#### Manual Install (Windows)

1. Copy the script to `%USERPROFILE%\.claude\statusline-command.sh`.
2. Add to `~/.claude/settings.json` (note the `/c/Users/<you>/...` path):

   ```json
   {
     "statusLine": {
       "type": "command",
       "command": "bash /c/Users/<you>/.claude/statusline-command.sh"
     }
   }
   ```

3. Restart Claude Code.

> **Tip:** If `jq` isn't picked up by the status line hook, copy `jq.exe` into a folder already on Git Bash's PATH (e.g. `%USERPROFILE%\bin`).

## Git Status Indicators

| Status | Color | Meaning |
|--------|-------|---------|
| `synced` | Green | Clean and up to date with remote |
| `3 files +92 -47` | Yellow | 3 files with uncommitted changes, and their lines |
| `↑3 commits +518` | Yellow | 3 commits not pushed to remote, and their lines |
| `↓2 behind` | Red | Remote has 2 commits you haven't pulled |
| `≡1 stash` | Cyan | Stashed changes waiting |
| `no upstream` | Yellow | No remote tracking branch |
| `committed 2h ago` | Dim | Time since the last commit |

## Mod: Panel Above the Prompt

`mod/statusline-band` is a [Claude Code mod](https://code.claude.com/docs/en/plugins/mods/overview) that shows the same information as a panel above the prompt, with Clawd, the Claude Code mascot, beside it. It needs Claude Code v2.1.287 or later.

```
              ╭─ ◆ claude-code-statusline ─ main ─ ✦ Opus 5.5 · high · Ultra ───────────── $7.01 2.1m session $12.09/h · $9.06 4.3m today · $84.30 41m 30d ─╮
   ▐▛███▜▌    │                                                                                                                                              │
  ▝▜ A H ▛▘   │  ◑ 47% 5h · reset 1h1m (11:09 AM)   │   ● 94% 7d · reset 1d9h (Sat 8:00 PM) ▲ out ~8h   │   ctx ━━━━━━━━ 24% 238k/1.0m                       │
    ▘▘ ▝▝     │                                                                                                                                              │
              ╰─ ✎ 2 files +57 −16 · ↑ 3 commits +518 · committed 2h ago ─────────────── in 1.2m (99% cache) · out 4k · session 34m · 10:08 AM · minimize ─╯
               push · find bugs · run tests · summarize · quick commit                                  spotify on · lyrics on · commit auto · push ask

              ╭─ Spotify · playing ─ Kerosene — The Warning · Kerosene ─────────────────────────────────────────────────────────────────────────────────────╮
   (Beatbot)  │  ◀◀ ❚❚ ▶▶   search    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  2:47 / 3:26              shuffle · repeat · vol − 84% +   │
              ╰─ last: CHOKE — The Warning · 8m ago ──────────────────────────────────────────────────────────────────────────────────────────── minimize ─╯
```

| Part | Description |
|------|-------------|
| **Top edge** | Repo name (with the subfolder dimmed when you're in one), branch, model with its effort and your Claude plan (Ultra, Max, Pro...); cost on the right |
| **5h / 7d** | Rate limits as filling rings, with the reset countdown and the local reset time; `▲ out ~8h` when the pace would use it up before the reset, taking the faster of the whole window's pace and the last few hours' |
| **ctx** | Context usage as a bar, with tokens used out of the window |
| **Cost** | Session cost and hourly rate, plus today's and the last 30 days' spend across sessions; each with its tokens (read and written, cache included), counted from when the mod was installed |
| **Bottom edge** | On the left: running subagents, uncommitted files and lines, unpushed commits and their lines, commits behind, stashes, time since the last commit. On the right: the last reply's input (with the cached share) and output tokens, the session length, the time and `minimize` |
| **Card** | A near-black card behind the frame, with empty rows around the stats |
| **Actions** | A row under the card that sends a prompt as if you typed it: `push` (commit and push), `find bugs`, `run tests`, `summarize`. `quick commit` has Haiku write a message from the diff, shows it for you to commit, commit and push, or type your own, then commits itself without a turn of the main model. Click one, or focus the band (ctrl+x tab), move to it and press Enter |
| **Git switches** | `commit auto · push ask` on the right of the actions, kept per repo or folder. On `ask`, Claude's `git add` or `commit`, or `push`, waits for your OK; on `auto` Claude also does it on its own, committing each finished change and pushing right after, without a prompt, but only in its plain form, naming its repo with `-C`: `git -C '/abs/path' add …`, `commit -m '…'`, `push [remote] [branch]`, joined by `&&`. Any other shape asks: a step without `-C`, a force push, an `rm`, `fetch` or `merge` joined to it, `commit --no-edit`, a heredoc, `$(…)`, a `cd`, a wrapper like `env`, or an alias that commits or pushes. Nothing is allowed in plan mode. When a step asks, a line under the dialog says what it takes with it (`↑ 3 commits +518 −20 to origin/main`). The system prompt also tells Claude the plain form and where each switch stands. Click `commit` or `push` to flip it. In a folder that is no repo, the switches are the folder's, and stand for every repo inside it, new ones too. A repo goes by its own switches first, then those of the repo it is a worktree of, then the nearest folder's, and asks when there are none; so a repo you set to `ask` stays on `ask` in a folder on `auto`. |
| **Spotify** | Off until you click `spotify` beside the git switches (`spotify off`, then `on`, kept across sessions); while it is off nothing asks Spotify anything. When on and Spotify runs (macOS), a card framed in Spotify green under the band, with Beatbot, a little Spotify mascot, dancing under Clawd while a track plays and asleep with Z's after 10 paused minutes: the state and the track, ◀◀ ❚❚ ▶▶, `search`, progress with the time, shuffle, repeat and volume − +, and the track heard before it. With `lyrics on`, the line being sung and the next one, in time with the song, from LRCLIB (lrclib.net): the track's name, artist, album and length go there once per track. `search` (or `/spotify-search`) opens a pane: type, then pick one of up to 10 tracks to play it. The playing playlist is not shown: Spotify gives it only through its Web API, which needs a sign-in |
| **Minimize** | `minimize` on the bottom edge of either card shrinks it to one line from the band's left edge, without Clawd or Beatbot; `expand` brings it back. Each card remembers its choice across sessions |
| **Clawd** | Stands and blinks when idle, runs while Claude works (the border turns orange); sweats while a rate limit is at 95% or more (the border turns red), falls asleep after 10 quiet minutes, and cheers when your commits are pushed |

Hover over a rate limit for its pace: across the window, over the last 3 hours, and when it would run out. Click the `30d` label on the top right, or run `/usage-history`, to open a pane with each of the last 30 days' cost and tokens. Running subagents show on the bottom left as `↻ 2 agents`, and the last reply's input shows how much came from the cache.

### Settings

Each is a row in `/config`, or set them in `~/.claude/settings.json`:

```json
{
  "pluginConfigs": {
    "statusline-band": {
      "options": { "initials": "AH", "cardColor": "#0a0a0a", "padRows": 1, "historyDays": 30, "noAttribution": true, "spotifyClientId": "…" }
    }
  }
}
```

| Setting | Default | What it does |
|---------|---------|--------------|
| `initials` | empty | Up to two letters on Clawd's shirt |
| `cardColor` | `#0a0a0a` | Background of the band; empty (`""`) for none, so it takes the terminal's own |
| `padRows` | `1` | Empty rows above and below the stats, 0 to 2 |
| `historyDays` | `30` | Days the rolling cost and the history pane cover, 7 to 62 |
| `noAttribution` | `false` | Leave Co-Authored-By, Claude-Session and the Claude Code footer out of commits and pull requests |
| `gitStrict` | `true` | On: with a git switch on auto, only plain commands naming their repo with `-C` run without a prompt. Off: any git command but a force push runs without a prompt while the repo's switch is on auto |
| `spotify` | `true` | While Spotify runs, show what it plays under the band, with Beatbot dancing, a progress bar and controls (macOS) |
| `plan` | empty | Your Claude plan as shown, such as `Ultra`; empty reads it from Claude Code's own `~/.claude.json` (updated when Claude Code starts or signs in) |
| `spotifyClientId` | empty | Client ID of your own app at developer.spotify.com/dashboard, for searching Spotify |
| `spotifyClientSecret` | empty | Client secret of that app. `/config` leaves secret settings out, so keep it in the macOS Keychain instead: `security add-generic-password -U -s statusline-band-spotify -a client-secret -w` (it asks for the secret, hidden) |

### Tests

The pure logic (pace, dates, the 30-day sums, formatting, settings, the git command checks, Spotify parsing and pixels) lives in `hooks/logic.ts`, with tests beside it in `hooks/logic.test.ts`. The band's widths live in `hooks/layout.ts`, and `hooks/layout.test.ts` holds every card edge to its card's width, and the Spotify controls to the room they have, across terminal widths:

```bash
claude plugin test mod/statusline-band
```

It never fetches or reaches the network: `behind` counts against the remote as of your own last fetch or pull. It also toasts once when a rate limit passes 80% and 95%, and once when its pace would use it up before the reset, and shows a `compact` button when context passes 80%.

### Install the mod

Install it as a plugin from this repo's marketplace:

```
/plugin marketplace add AsyrafHussin/claude-code-statusline
/plugin install statusline-band@claude-code-statusline
```

Then set your initials and the rest in `/config` (see Settings above). Remove `statusLine` from `~/.claude/settings.json` if you no longer want the Bash version as well.

To work on the mod itself, load it from a clone instead: `claude --plugin-dir ./mod/statusline-band` for one session, or its folder under `CLAUDE_CODE_PLUGIN_DIRS` in the `env` block of `~/.claude/settings.json` for every session. Edits then reload as you save.

## Customization

Edit `~/.claude/statusline-command.sh` to customize colors, segments, or layout. The script receives a JSON payload from Claude Code via stdin with fields like:

- `model.display_name` - Current model
- `context_window.used_percentage` - Context usage
- `rate_limits.five_hour.used_percentage` - Session rate limit
- `rate_limits.seven_day.used_percentage` - Weekly rate limit
- `cost.total_duration_ms` - Session duration

See the [Claude Code statusline docs](https://docs.anthropic.com/en/docs/claude-code/statusline) for all available fields.

## License

[MIT](LICENSE)
