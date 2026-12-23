// Real project workspaces and a Git fixture, all inside the test server's home.

import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { makeWorkspace, Things } from "@earendil-works/pi-roam/v1/server";
import { ids, type TestServer } from "@earendil-works/pi-roam/v1/testing";

/** Makes a project with an untracked file in an otherwise empty Git repository. */
export async function makeTestProject(server: TestServer, context: Context) {
	const folder = join(server.home, "repo");
	await mkdir(folder);
	execFileSync("git", ["init", "--quiet"], { cwd: folder, timeout: 5000 });
	await writeFile(join(folder, "untracked.txt"), "file\n");
	const things = await server.host.get(Things, {}, context);
	const pi = await things.pi({}, context);
	const { workspace } = await makeWorkspace(
		things,
		Project,
		{
			workspace: pi,
			name: "Signal test project",
			input: { folder, private: true, model: null },
			by: { kind: "plugin", plugin: ids.plugin("tavonai.projectsignals") },
		},
		context,
	);
	return { pi, workspace, folder };
}
