# Git status (`git.status`)

The Git status module adds a branch icon to Git projects in Pi Roam’s Coding sidebar. A clean working tree shows the icon alone. A dirty working tree shows it alongside change symbols. Folders outside Git and failed checks show no Git indicator.

## What the symbols mean

| Symbol | Meaning |
| --- | --- |
| `=` | Merge conflicts |
| `?` | Untracked files |
| `!` | Unstaged changes |
| `+` | Staged changes |
| `✘` | Deleted files |
| `»` | Renamed files |

A row can show more than one symbol: a staged deletion shows `+✘`. A conflict shows `=` rather than being counted as an ordinary staged or unstaged change. Click the branch icon to see whether the working tree is clean or to see counts by category. One Git status entry can count in several categories, and Git may group an untracked directory into one entry.

## Configure

Add a `git.status` section to your [Project Signals config](../../README.md#configure). These are the defaults:

```jsonc
{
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

- **`format`** sets which symbols appear and in what order. Omitting a symbol doesn't make a dirty repository clean. An empty `format` hides the Git indicator entirely.
- **`symbols`** overrides the default glyphs. Set an individual glyph to `""` to hide it.
- **`details`** sets the categories and order in the popover independently of `format`. Use `[]` to keep the indicator but disable the popover.

## How status is checked

Git must be installed on the project’s machine. The module checks the whole working tree containing the configured project folder and ignores uncommitted changes inside submodules. It checks when the row comes into view or the window regains focus, not on a timer.

Only people with **Use** permission on the project’s machine at that project can see a result. The module does not change repository files or the index, and sends only counts to the browser, never filenames.
