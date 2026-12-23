// Data shared by the Project Signals facets: config and a project-scoped Git status check.

import {
	arr,
	int,
	method,
	nul,
	obj,
	oneOf,
	opt,
	Server,
	type Static,
	str,
	union,
	WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { MachineId } from "@earendil-works/pi-roam/v1/environments";
import { signalsPlugin } from "./plugin.ts";

/** The configurable Git status names and their default glyphs. */
export const DEFAULT_SYMBOLS = {
	conflicted: "=",
	untracked: "?",
	unstaged: "!",
	staged: "+",
	deleted: "✘",
	renamed: "»",
} as const;

export const STATUS_NAMES = ["conflicted", "untracked", "unstaged", "staged", "deleted", "renamed"] as const;
const StatusName = oneOf(...STATUS_NAMES);
export type StatusName = Static<typeof StatusName>;

const StatusEntry = obj({ name: StatusName, count: int({ min: 1 }) });
export type StatusEntry = Static<typeof StatusEntry>;

const symbol = opt(str({ max: 8 }));
const Symbols = obj({
	conflicted: symbol,
	untracked: symbol,
	unstaged: symbol,
	staged: symbol,
	deleted: symbol,
	renamed: symbol,
});

/** Modules in their default sidebar order. */
export const DEFAULT_MODULES = ["git.status", "device"] as const;

/** A module list and a Git format made of status placeholders. An empty symbol suppresses that signal. */
export const SignalsConfig = obj({
	modules: opt(arr(oneOf(...DEFAULT_MODULES), { max: DEFAULT_MODULES.length })),
	"git.status": opt(
		obj({
			format: opt(str({ max: 80, pattern: `^(?:\\$(?:${STATUS_NAMES.join("|")}))*$` })),
			symbols: opt(Symbols),
			details: opt(arr(StatusName, { max: STATUS_NAMES.length })),
		}),
	),
});
export type SignalsConfig = Static<typeof SignalsConfig>;

export const DisplayConfig = signalsPlugin.remote("display", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({}),
	state: { config: SignalsConfig },
});

export const ProjectGit = signalsPlugin.remote("project-git", {
	version: 2,
	params: { workspace: WorkspaceId, machine: MachineId },
	hostAddress: () => Server(),
	admission: obj({}),
	methods: { read: method(obj({}), union([arr(StatusEntry, { max: STATUS_NAMES.length }), nul()])) },
});

/** Applies the format and symbol overrides to a status result. */
export function displaySignals(config: SignalsConfig, status: readonly StatusName[]) {
	const git = config["git.status"];
	const order = git?.format === undefined ? STATUS_NAMES : git.format.split("$").slice(1);
	return order.flatMap((part) => {
		const name = status.find((value) => value === part);
		if (name === undefined) return [];
		const glyph = git?.symbols?.[name] ?? DEFAULT_SYMBOLS[name];
		return glyph === "" ? [] : [{ name, glyph }];
	});
}
