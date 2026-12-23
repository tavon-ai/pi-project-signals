// The real Coding rail renders status on the existing project row.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { CodingApp, Project } from "@earendil-works/pi-roam/v1/coding";
import { makeWorkspace, Things } from "@earendil-works/pi-roam/v1/server";
import { BROWSER_SKIP, DESKTOP, ids, openPage, owner, PHONE } from "@earendil-works/pi-roam/v1/testing";
import { RemoteBox } from "./device-fixture/server.ts";
import { makeTestProject } from "./projects.ts";
import { testSource } from "./source.ts";

it("shows live Git signals in the desktop sidebar and phone drawer", {
	skip: BROWSER_SKIP,
}, async (test) => {
	const source = await testSource();
	test.after(source.close);
	const page = await openPage({ plugins: [source.path], as: owner, viewport: DESKTOP }, context);
	try {
		const { pi, workspace, folder } = await makeTestProject(page.server, context);
		const untracked = join(folder, "untracked.txt");
		await rm(untracked);
		await page.open(`/w/${pi}?app=${CodingApp}`);
		const { browser } = page;
		const selector = JSON.stringify(`[data-coding-item="${workspace}"] [data-project-signals]`);
		await browser.wait(
			`document.querySelector(${selector})?.getAttribute("aria-label") === "Git repository · clean"`,
		);
		assert.equal(await browser.evaluate(`document.querySelector(${selector}).textContent`), "");
		assert.ok(await browser.evaluate(`document.querySelector(${selector}).querySelector("svg") !== null`));
		const indicator = `[data-coding-item="${workspace}"] [data-project-signals]`;
		const details = "[data-project-signal-details]";
		const device = JSON.stringify(`[data-coding-item="${workspace}"] [data-project-device]`);
		assert.equal(await browser.evaluate(`document.querySelector(${device}) === null`), true);
		await browser.click(indicator);
		await browser.wait(`document.querySelector('${details}')?.textContent === 'Git repository · clean'`);
		await browser.escape();
		await browser.wait(`document.querySelector('${details}') === null`);
		const more = `[data-coding-item="${workspace}"] [data-coding-more]`;
		await browser.click(more);
		await browser.wait(`document.querySelector("[data-coding-menu]") !== null`);
		assert.ok(
			await browser.evaluate(`(() => {
				const indicator = document.querySelector(${selector});
				const more = document.querySelector(${JSON.stringify(more)});
				return indicator.getBoundingClientRect().right <= more.getBoundingClientRect().left &&
					getComputedStyle(indicator.parentElement.parentElement).opacity === "1";
			})()`),
		);
		await browser.click(more);
		await browser.wait(`document.querySelector("[data-coding-menu]") === null`);
		await writeFile(untracked, "file\n");
		await browser.evaluate(`window.dispatchEvent(new Event("focus"))`);
		await browser.wait(`document.querySelector(${selector})?.textContent === "?"`);
		assert.equal(
			await browser.evaluate(`document.querySelector(${selector}).getAttribute("aria-label")`),
			"Git status: Untracked files",
		);
		assert.equal(
			await browser.evaluate(
				`document.querySelector('[data-coding-row="${workspace}"] [data-coding-row-name]').textContent`,
			),
			"Signal test project",
		);
		execFileSync("git", ["add", "--", "untracked.txt"], { cwd: folder, timeout: 5000 });
		await writeFile(join(folder, "another.txt"), "file\n");
		await browser.evaluate(`window.dispatchEvent(new Event("focus"))`);
		await browser.wait(`document.querySelector(${selector})?.textContent === "?+"`);
		await browser.click(indicator);
		await browser.wait(`document.querySelector('${details} dd') !== null`);
		assert.deepEqual(
			await browser.evaluate(
				`Array.from(document.querySelectorAll('${details} dl > div'), (entry) => entry.textContent)`,
			),
			["Untracked files1", "Staged changes1"],
		);
		await browser.click(indicator);
		await browser.wait(`document.querySelector('${details}') === null`);
		await writeFile(
			join(page.server.dataDir, "tavonai.projectsignals.json"),
			'{"modules":["device","git.status"],"git.status":{"format":"$staged","symbols":{"staged":"S"},"details":["staged"]}}',
		);
		await browser.wait(`document.querySelector(${selector})?.textContent === "S"`);
		await browser.size(PHONE);
		await browser.click("[data-coding-rail-open]");
		await browser.wait(`document.querySelector(${selector})?.textContent === "S"`);
		await browser.wait(
			`document.querySelector(${selector})?.closest('[role="dialog"]')?.getAnimations().length === 0`,
		);
		await browser.click(indicator);
		await browser.wait(`document.querySelector('${details} dd') !== null`);
		assert.deepEqual(
			await browser.evaluate(
				`Array.from(document.querySelectorAll('${details} dl > div'), (entry) => entry.textContent)`,
			),
			["Staged changes1"],
		);
		await browser.click(indicator);
		await browser.wait(`document.querySelector('${details}') === null`);
		await writeFile(join(page.server.dataDir, "tavonai.projectsignals.json"), '{"git.status":{"details":[]}}');
		await browser.wait(`document.querySelector(${selector})?.getAttribute("role") === "img"`);
		await rename(join(folder, ".git"), join(page.server.home, "saved-git"));
		await browser.evaluate(`window.dispatchEvent(new Event("focus"))`);
		await browser.wait(
			`document.querySelector(${selector}) === null && document.querySelector('[data-coding-row="${workspace}"]') !== null`,
		);
		assert.equal(await browser.evaluate(`document.querySelector(${device}) === null`), true);
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		await page.close(context);
	}
});

it("shows an icon only for projects on another device", { skip: BROWSER_SKIP }, async (test) => {
	const source = await testSource();
	test.after(source.close);
	const fixture = fileURLToPath(new URL("./device-fixture", import.meta.url));
	const page = await openPage({ plugins: [source.path, fixture], as: owner, viewport: DESKTOP }, context);
	try {
		const { pi, workspace } = await makeTestProject(page.server, context);
		const config = join(page.server.dataDir, "tavonai.projectsignals.json");
		await writeFile(config, '{"modules":["device"]}');
		const things = await page.server.host.get(Things, {}, context);
		const by = { kind: "plugin", plugin: ids.plugin("tavonai.projectsignals-fixture") } as const;
		const box = await things.make({ kind: RemoteBox.name, workspace: pi, name: "Build box", input: {}, by }, context);
		const remote = await makeWorkspace(
			things,
			Project,
			{
				workspace: pi,
				name: "Remote project",
				input: { machine: ids.thing(box.thing, RemoteBox), folder: "/build", model: null },
				by,
			},
			context,
		);
		await page.open(`/w/${pi}?app=${CodingApp}`);
		const { browser } = page;
		const icon = `[data-coding-item="${remote.workspace}"] [data-project-device]`;
		await browser.wait(`document.querySelector('${icon}')?.title === "Project device: Build box"`);
		assert.equal(await browser.evaluate(`document.querySelector('${icon}').textContent`), "");
		assert.equal(await browser.evaluate(`document.querySelector('${icon} svg') !== null`), true);
		assert.equal(
			await browser.evaluate(
				`document.querySelector('[data-coding-item="${workspace}"] [data-project-device]') === null`,
			),
			true,
		);
		const panel = '[data-project-signal-details="device"]';
		await browser.click(icon);
		await browser.wait(`document.querySelector('${panel}')?.textContent === "Build boxAvailable"`);
		await browser.escape();
		await browser.wait(`document.querySelector('${panel}') === null`);
		await browser.size(PHONE);
		await browser.click("[data-coding-rail-open]");
		await browser.wait(`document.querySelector('${icon}')?.closest('[role="dialog"]')?.getAnimations().length === 0`);
		await browser.click(icon);
		await browser.wait(`document.querySelector('${panel}')?.textContent === "Build boxAvailable"`);
		await browser.click(icon);
		await browser.wait(`document.querySelector('${panel}') === null`);
		await writeFile(config, '{"modules":[]}');
		await browser.wait(`document.querySelector('${icon}') === null`);
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		await page.close(context);
	}
});
