// The plugin runs as a standalone source on a real Pi, with live project and machine permissions.

import assert from "node:assert/strict";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context, idOf, until } from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { OneThing } from "@earendil-works/pi-roam/v1/server";
import { owner, person, refused, testServer } from "@earendil-works/pi-roam/v1/testing";
import { DisplayConfig, ProjectGit } from "../own.ts";
import { makeTestProject } from "./projects.ts";
import { testSource } from "./source.ts";

it("returns only status counts and refuses a project reader without machine Use", async (test) => {
	const source = await testSource();
	const server = await testServer({ plugins: [source.path] }, context).catch(async (error: unknown) => {
		await source.close();
		throw error;
	});
	test.after(async () => {
		try {
			await server.close(context);
		} finally {
			await source.close();
		}
	});
	const { workspace } = await makeTestProject(server, context);
	const device = await server.host.get(OneThing, { kind: ThisDevice.name }, context);
	const thing = await until(device.thing, (id) => id !== "", context);
	assert.ok(thing !== "", "This device is registered");
	const machine = idOf(ThisDevice, { thing, kind: ThisDevice.name });
	assert.ok(machine);
	const signedIn = await server.client(await owner(server, context), context);
	const config = await signedIn.get(DisplayConfig, {}, context);
	assert.deepEqual(config.config.value, {});
	const status = await signedIn.get(ProjectGit, { workspace, machine }, context);
	assert.deepEqual(await status.read({}, context), [{ name: "untracked", count: 1 }]);

	const reader = await person(server, { name: "Reader", in: [workspace], role: "viewer" }, context);
	const guest = await server.client(reader, context);
	await refused(guest.get(ProjectGit, { workspace, machine }, context), "forbidden");
	assert.deepEqual(server.errors, []);
});
