// The default format and the user-visible formatting overrides.

import assert from "node:assert/strict";
import { it } from "node:test";
import { checkValue } from "@earendil-works/pi-roam/v1";
import { displaySignals, SignalsConfig } from "../own.ts";

it("renders enabled signals in format order, not Git's output order", () => {
	assert.deepEqual(displaySignals({}, ["staged", "untracked", "conflicted"]), [
		{ name: "conflicted", glyph: "=" },
		{ name: "untracked", glyph: "?" },
		{ name: "staged", glyph: "+" },
	]);
});

it("supports custom symbols, ordering, and omission", () => {
	const config = { "git.status": { format: "$staged$untracked$deleted", symbols: { untracked: "", staged: "S" } } };
	assert.deepEqual(displaySignals(config, ["staged", "untracked", "unstaged"]), [{ name: "staged", glyph: "S" }]);
});

it("rejects unknown modules and placeholders at the config boundary", () => {
	assert.notEqual(checkValue(SignalsConfig, { modules: ["ci.status"] }), undefined);
	assert.notEqual(checkValue(SignalsConfig, { "git.status": { format: "$other" } }), undefined);
	assert.notEqual(checkValue(SignalsConfig, { "git.status": { details: ["other"] } }), undefined);
});
