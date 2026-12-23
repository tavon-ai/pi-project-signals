// Provides a remote device that accepts a project folder without any external connection.

import { constant, contribute, defineFacet, type FolderPath, obj, plugin } from "@earendil-works/pi-roam/v1";
import { Machine, plainFetch } from "@earendil-works/pi-roam/v1/environments";
import { type ExecutionEnv, thingServer } from "@earendil-works/pi-roam/v1/server";
import { MachineHosts } from "@earendil-works/pi-roam/v1/server/environments";

const fixture = plugin("tavonai.projectsignals-fixture");

export const RemoteBox = fixture.thing("box", {
	implements: Machine,
	version: 1,
	ticks: {},
	input: obj({}),
});

export default defineFacet((host) => {
	thingServer(host, RemoteBox, { implement: () => ({ status: constant("ready" as const) }) });
	contribute(host, fixture.id("hosts"), (self) => {
		self.contribute(
			MachineHosts,
			self.writable({
				kind: RemoteBox.name,
				connect: async () => ({
					host: {
						// Project creation only places a folder; the test does not run Git on this box.
						env: {
							canonicalPath: async (path: string) => ({ ok: true, value: path }),
							fileInfo: async () => ({ ok: true, value: { kind: "directory" } }),
						} as unknown as ExecutionEnv,
						home: "/home/box" as FolderPath,
						hidden: [],
						platform: "posix",
						uploads: "/home/box/uploads",
						fetch: plainFetch,
					},
					close: () => {},
				}),
			}),
		);
	});
});
