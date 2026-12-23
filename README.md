# Project Signals

Project Signals is a configurable Pi Roam plugin that adds small indicators to project rows in the Coding sidebar. Its first two modules are enabled by default:

- **Git status (`git.status`)**: A branch icon marks a Git working tree. A clean tree shows the icon alone; a dirty tree adds change symbols. Click the icon for a breakdown. Folders outside Git and failed checks show no Git indicator.
- **Remote device (`device`)**: A computer icon marks projects whose default location is on a machine other than the one running Pi Roam. Click it for the machine’s name and last known availability. It doesn't track individual sessions. Local projects and machines the reader can't see show no device icon.

[Configure](#configure) which modules appear and in what order. The existing project names and ⋯ menus stay unchanged.

## Install

In **Plugins → Add plugin**, paste the following source, review it and install:

```text
git:github.com/tavon-ai/pi-project-signals
```

Supports Pi Roam 1.10.0 and 1.11.0. The Git status module needs Git on the machine that hosts the project. No build or additional plugin is needed.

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
  "modules": ["git.status", "device"],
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

Use `modules` to choose which indicators are shown and in what order. For example, `"modules": ["device"]` shows just the device; `"modules": []` hides both. For Git, reorder or omit placeholders in `format` and override only the symbols you want to change. Omitting a symbol doesn't make a dirty repository clean. The `details` list sets the order and categories in the popover independently of `format`. Set `"details": []` to keep the indicator but disable the popover. The Pi’s own file takes precedence over a device policy file of the same name.

Pi Roam allows one sidebar row customization per kind. If another plugin customizes Coding project rows, only the first contribution in plugin order takes effect.

## Develop

```sh
npm ci --ignore-scripts
npm run check
npm test
```
