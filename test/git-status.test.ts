// Git status columns, conflicts, and NUL-delimited paths.

import assert from "node:assert/strict";
import { it } from "node:test";
import { gitCounts } from "../git-status.ts";

it("distinguishes staged, unstaged, and untracked changes", () => {
	assert.deepEqual(gitCounts("M  staged\0 M local\0?? new\nfile\0MM both\0"), [
		{ name: "staged", count: 2 },
		{ name: "unstaged", count: 2 },
		{ name: "untracked", count: 1 },
	]);
});

it("reports deletion on either side", () => {
	assert.deepEqual(gitCounts("D  removed\0 D removed-too\0"), [
		{ name: "staged", count: 1 },
		{ name: "deleted", count: 2 },
		{ name: "unstaged", count: 1 },
	]);
});

it("skips a rename or copy's second path even when it starts like a status code", () => {
	assert.deepEqual(gitCounts("R  renamed\0?? old name\0C  copy\0UU old name\0"), [
		{ name: "staged", count: 2 },
		{ name: "renamed", count: 1 },
	]);
});

it("reports every unmerged code as a conflict, not a regular change", () => {
	assert.deepEqual(gitCounts("DD a\0AU b\0UD c\0UA d\0DU e\0AA f\0UU g\0"), [{ name: "conflicted", count: 7 }]);
});

it("returns no signals for a clean tree", () => {
	assert.deepEqual(gitCounts(""), []);
});
