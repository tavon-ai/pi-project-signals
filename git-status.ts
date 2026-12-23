// Reads Git's two status columns and counts entries without sending filenames to the browser.

import { type Context, type FolderPath, withCancel } from "@earendil-works/pi-roam/v1";
import { type ExecutionEnv, placedFolder } from "@earendil-works/pi-roam/v1/server";
import type { StatusEntry, StatusName } from "./own.ts";

const CONFLICTS = new Set(["DD", "AU", "UD", "UA", "DU", "AA", "UU"]);

/** A porcelain v1 -z rename/copy consumes a second record, which is a path, not a status. */
export function gitCounts(output: string): StatusEntry[] {
	const counts = new Map<StatusName, number>();
	const count = (name: StatusName) => counts.set(name, (counts.get(name) ?? 0) + 1);
	const entries = output.split("\0");
	for (let i = 0; i < entries.length - 1; i++) {
		const code = entries[i].slice(0, 2);
		if (code === "??") {
			count("untracked");
			continue;
		}
		if (CONFLICTS.has(code)) {
			count("conflicted");
			continue;
		}
		const [index, worktree] = code;
		if (index !== " ") count("staged");
		if (worktree !== " ") count("unstaged");
		if (code.includes("D")) count("deleted");
		if (code.includes("R")) count("renamed");
		if (code.includes("R") || code.includes("C")) i++;
	}
	return Array.from(counts, ([name, count]) => ({ name, count }));
}

/** Finds the working tree for this folder. Nested project folders report the same repository-wide status. */
export async function workingTree(
	env: ExecutionEnv,
	folder: FolderPath,
	context: Context,
): Promise<FolderPath | undefined> {
	const root = await capture(env, folder, ["rev-parse", "--show-toplevel"], 64 * 1024, context);
	if (root?.code !== 0 || !root.stdout.endsWith("\n")) return undefined;
	const placed = await placedFolder(env, root.stdout.slice(0, -1), context);
	return placed.ok ? placed.value : undefined;
}

/** Reads one working tree, or returns null when Git cannot complete a status check. */
export async function readGitCounts(
	env: ExecutionEnv,
	root: FolderPath,
	context: Context,
): Promise<StatusEntry[] | null> {
	// Like Pi Roam's Git backend, disable the repo's external filters before Git hashes stat-dirty files.
	const config = await capture(
		env,
		root,
		["config", "--null", "--name-only", "--get-regexp", "^filter\\."],
		64 * 1024,
		context,
	);
	if (config === undefined || (config.code !== 0 && config.code !== 1)) return null;
	const names = new Set<string>();
	for (const key of config.stdout.split("\0")) {
		const name = /^filter\.(.+)\.[^.]+$/.exec(key)?.[1];
		if (name !== undefined) names.add(name);
	}
	const overrides = [...names].flatMap((name) => [
		"-c",
		`filter.${name}.clean=`,
		"-c",
		`filter.${name}.smudge=`,
		"-c",
		`filter.${name}.process=`,
		"-c",
		`filter.${name}.required=false`,
	]);
	const status = await capture(
		env,
		root,
		[
			...overrides,
			"status",
			"--porcelain=v1",
			"-z",
			"--untracked-files=normal",
			"--renames",
			"--ignore-submodules=dirty",
		],
		8 * 1024 * 1024,
		context,
	);
	return status?.code === 0 ? gitCounts(status.stdout) : null;
}

const GIT_ENV = {
	GIT_OPTIONAL_LOCKS: "0",
	GIT_NO_LAZY_FETCH: "1",
	GIT_TERMINAL_PROMPT: "0",
	GIT_CONFIG_NOSYSTEM: "1",
	GIT_PAGER: "cat",
	LC_ALL: "C",
};

async function capture(env: ExecutionEnv, cwd: FolderPath, args: readonly string[], limit: number, context: Context) {
	const run = withCancel(context);
	let stdout = "";
	const result = await env.exec(
		["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "diff.external=", ...args],
		{
			cwd,
			env: GIT_ENV,
			timeout: 15_000,
			onOutput: (text, _context, { stream }) => {
				if (stream !== "stdout") return;
				if (stdout.length + text.length > limit) run.cancel(new Error("Git status output exceeded its limit"));
				else stdout += text;
			},
		},
		run.context,
	);
	return result.ok && !run.context.abortSignal?.aborted ? { code: result.value.exitCode, stdout } : undefined;
}
