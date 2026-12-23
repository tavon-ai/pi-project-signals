// Checks only the configured project folder, and only for a person with Use on its machine at that project.

import {
	allow,
	callerKeyOf,
	constant,
	defineFacet,
	deny,
	type FolderPath,
	Workspace,
} from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { Machine } from "@earendil-works/pi-roam/v1/environments";
import { ConfigFiles, callerOfPrincipal, type ExecutionEnv, givesTo, Things } from "@earendil-works/pi-roam/v1/server";
import {
	MachineConnections,
	machineAccess,
	machineAnswer,
	reachMachine,
} from "@earendil-works/pi-roam/v1/server/environments";
import { nearestDefaults } from "@earendil-works/pi-roam/v1/server/sessions";
import { SignalsFile, serveDisplayConfig } from "./display-config.ts";
import { readGitCounts, workingTree } from "./git-status.ts";
import { ProjectGit, type StatusEntry } from "./own.ts";

const ALLOWED = allow({});
const DENIED = deny("Project Signals requires access to the project and Use on its machine");

type Scan = Promise<StatusEntry[] | null>;

export default defineFacet((host, facet) => {
	facet.contribute(ConfigFiles, [SignalsFile]);
	serveDisplayConfig(host);
	// Share a status scan when several visible projects use the same tree. No status is kept after it settles.
	const scans = new WeakMap<ExecutionEnv, Map<FolderPath, Scan>>();
	host.serve(
		ProjectGit,
		({ workspace, machine }, principal, _admitted, self) => {
			const things = self.get(Things, {});
			const connections = self.registry(MachineConnections);
			const caller = callerOfPrincipal(principal);
			const callerKey = callerKeyOf(caller);
			return {
				read: async (_args, ctx) => {
					const place = await ctx.get(Workspace, { workspace });
					try {
						if (place.info.value.kind !== Project.name) return null;
					} finally {
						place.release();
					}
					const location = (await nearestDefaults(workspace, ctx)).location;
					if (location?.kind !== "folder" || location.location.machine !== machine) return null;
					const on = await reachMachine(things, connections.value, workspace, machine, ctx);
					if (on === undefined) return null;
					const root = await workingTree(on.env, location.location.folder, ctx);
					if (root === undefined) return null;
					let byRoot = scans.get(on.env);
					if (byRoot === undefined) {
						byRoot = new Map();
						scans.set(on.env, byRoot);
					}
					let scan = byRoot.get(root);
					if (scan === undefined) {
						const pending = byRoot;
						scan = readGitCounts(on.env, root, ctx).finally(() => pending.delete(root));
						byRoot.set(root, scan);
					}
					const counts = await scan;
					// A check already in flight must not disclose a result after the place or machine was taken away.
					const project = await things.answerOf({ workspace, thing: workspace, callerKey }, ctx);
					const access = machineAccess(caller, await machineAnswer(things, workspace, machine, caller, ctx));
					return project !== null && access === "use" ? counts : null;
				},
			};
		},
		{
			admit: ({ workspace, machine }, principal, self) => {
				if (principal.kind !== "person") return constant(DENIED);
				const caller = callerOfPrincipal(principal);
				return self.derive([givesTo(self, workspace, caller)], ([given]) => {
					if (!Object.hasOwn(given, workspace) || !Object.hasOwn(given, machine)) return DENIED;
					const answer = given[machine];
					return answer?.implements === Machine.name && machineAccess(caller, answer) === "use" ? ALLOWED : DENIED;
				});
			},
		},
	);
});
