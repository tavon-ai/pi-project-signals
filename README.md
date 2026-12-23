# Project Signals

Project Signals adds configurable Git indicators to project rows in Pi Roam’s Coding sidebar. Clean projects and folders outside Git show nothing.

## Install

In **Plugins → Add plugin**, paste the following source, review it and install:

```text
git:github.com/tavon-ai/pi-project-signals
```

Supports Pi Roam 1.10.0 and 1.11.0. Git must be available on the machine that hosts the project. No build or additional plugin is needed.

## What the symbols mean

| Symbol | Meaning |
| --- | --- |
| `=` | Merge conflicts |
| `?` | Untracked files |
| `!` | Unstaged changes |
| `+` | Staged changes |
| `✘` | Deleted files |
| `»` | Renamed files |

A row can show more than one symbol: a staged deletion shows `+✘`. A conflict shows `=` rather than being counted as an ordinary staged or unstaged change. The indicator describes the whole Git working tree that contains the project's configured folder. It ignores uncommitted changes inside submodules.

Status is checked when the row comes into view and when the window regains focus, not on a timer. Only people with **Use** permission on the project’s machine at that project can see a result. The plugin does not change repository files or the index, and sends only status flags to the browser. Coding's built-in row gives the indicator's space to the ⋯ menu button on desktop hover or keyboard focus.

## Configure

Optional: put `tavonai.projectsignals.json` next to the Pi’s `pi.json` in its configuration folder. The plugin follows edits to the file while running. The defaults are equivalent to:

```jsonc
{
  "modules": ["git.status"],
  "git.status": {
    "format": "$conflicted$untracked$unstaged$staged$deleted$renamed",
    "symbols": {
      "conflicted": "=",
      "untracked": "?",
      "unstaged": "!",
      "staged": "+",
      "deleted": "✘",
      "renamed": "»"
    }
  }
}
```

Reorder or omit placeholders in `format`, override only the symbols you want to change, or set `"modules": []` to turn the indicator off. The Pi’s own file takes precedence over a device policy file of the same name.

Pi Roam allows one sidebar row customization per kind. If another plugin customizes Coding project rows, only the first contribution in plugin order takes effect.

## Develop

```sh
npm ci --ignore-scripts
npm run check
npm test
```
