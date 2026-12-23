# Remote device (`device`)

The Remote device module shows a computer icon when a project’s default location is on a machine other than the one running Pi Roam. The icon has no text beside it. Click it to see the machine’s name and last known availability.

The indicator describes the project’s configured location, including inherited defaults. It does not show where individual sessions are running or whether a session is active. Projects on **This device**, projects without a known location, and projects on machines the reader can't see show no device icon.

## Configure

The module is enabled by default. In your [Project Signals config](../../README.md#configure), include `device` in `modules` to show it, or omit it to hide it. For example, `"modules": ["device", "git.status"]` puts it before the Git indicator. The module has no other settings.
