# Project Signals

Project Signals is a configurable Pi Roam plugin that adds small indicators to project rows in the Coding sidebar. Its first two modules are enabled by default:

- [**Git status** (`git.status`)](docs/git-status/README.md): A branch icon marks a Git working tree. A clean tree shows the icon alone; a dirty tree adds change symbols. The module guide explains what each symbol means and how to customize it.
- [**Remote device** (`device`)](docs/device/README.md): A computer icon marks projects configured to use another machine. Click it for the machine’s name and last known availability.

[Configure](#configure) which modules appear and in what order. The existing project names and ⋯ menus stay unchanged.

## Install

In **Plugins → Add plugin**, paste the following source, review it and install:

```text
git:github.com/tavon-ai/pi-project-signals
```

Supports Pi Roam 1.10.0 and 1.11.0. The Git status module needs Git on the machine that hosts the project. No build or additional plugin is needed.

## Configure

Optional: put `tavonai.projectsignals.json` next to the Pi’s `pi.json` in its configuration folder. The plugin follows edits to the file while running. The default module order is:

```json
{
  "modules": ["git.status", "device"]
}
```

Use `modules` to choose which indicators are shown and in what order. For example, `"modules": ["device"]` shows just the device; `"modules": []` hides both. See each module's guide for its settings. The Pi’s own file takes precedence over a device policy file of the same name.

Pi Roam allows one sidebar row customization per kind. If another plugin customizes Coding project rows, only the first contribution in plugin order takes effect.

## Develop

```sh
npm ci --ignore-scripts
npm run check
npm test
```
