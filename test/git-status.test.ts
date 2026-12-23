// Git status columns, conflicts, and NUL-delimited paths.

import assert from "node:assert/strict";
import { it } from "node:test";
import { gitFlags } from "../git-status.ts";

it("distinguishes staged, unstaged, and untracked changes", () => {
	assert.deepEqual(gitFlags("M  staged\0 M local\0?? new\nfile\0MM both\0"), ["staged", "unstaged", "untracked"]);
});

it("reports deletion on either side", () => {
	assert.deepEqual(gitFlags("D  removed\0"), ["staged", "deleted"]);
	assert.deepEqual(gitFlags(" D removed\0"), ["unstaged", "deleted"]);
});

it("skips a rename or copy's second path even when it starts like a status code", () => {
	assert.deepEqual(gitFlags("R  renamed\0?? old name\0C  copy\0UU old name\0"), ["staged", "renamed"]);
});

it("reports every unmerged code as a conflict, not a regular change", () => {
	assert.deepEqual(gitFlags("DD a\0AU b\0UD c\0UA d\0DU e\0AA f\0UU g\0"), ["conflicted"]);
});

it("returns no signals for a clean tree", () => {
	assert.deepEqual(gitFlags(""), []);
});
