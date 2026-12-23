# Project Signals

Project Signals adds configurable Git indicators to project rows in Pi Roam’s Coding sidebar. A clean Git repository shows a branch icon by itself. A dirty repository shows the same icon beside its change symbols. Folders outside Git and unavailable status checks show nothing.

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

Status is checked when the row comes into view and when the window regains focus, not on a timer. Only people with **Use** permission on the project’s machine at that project can see a result. The plugin does not change repository files or the index, and sends only status counts to the browser, never filenames. The indicator stays just before the existing ⋯ menu button, including when the menu is open.

Click the Git indicator to see whether the working tree is clean or to see counts by change category. A Git status entry can count in more than one category. Git may group an untracked directory into one entry.

## Configure

Optional: put `tavonai.projectsignals.json` next to the Pi’s `pi.json` in its configuration folder. The plugin follows edits to the file while running. The defaults are equivalent to:

```jsonc
{
  "modules": ["git.status"],
  "git.status": {
    "format": "$conflicted$untracked$unstaged$staged$deleted$renamed",
    "details": ["conflicted", "untracked", "unstaged", "staged", "deleted", "renamed"],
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

Reorder or omit placeholders in `format`, override only the symbols you want to change, or set `"modules": []` to turn the indicator off. Omitting a symbol doesn't make a dirty repository clean. The `details` list sets the order and categories in the popover independently of `format`. Set `"details": []` to keep the indicator but disable the popover. The Pi’s own file takes precedence over a device policy file of the same name.

Pi Roam allows one sidebar row customization per kind. If another plugin customizes Coding project rows, only the first contribution in plugin order takes effect.

## Develop

```sh
npm ci --ignore-scripts
npm run check
npm test
```
