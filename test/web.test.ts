// The real Coding rail renders status on the existing project row.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import { BROWSER_SKIP, DESKTOP, openPage, owner, PHONE } from "@earendil-works/pi-roam/v1/testing";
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
		await page.open(`/w/${pi}?app=${CodingApp}`);
		const { browser } = page;
		const selector = JSON.stringify(`[data-coding-item="${workspace}"] [data-project-signals]`);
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
		await browser.evaluate(`window.dispatchEvent(new Event("focus"))`);
		await browser.wait(`document.querySelector(${selector})?.textContent === "+"`);
		await writeFile(
			join(page.server.dataDir, "tavonai.projectsignals.json"),
			'{"git.status":{"format":"$staged","symbols":{"staged":"S"}}}',
		);
		await browser.wait(`document.querySelector(${selector})?.textContent === "S"`);
		await browser.size(PHONE);
		await browser.click("[data-coding-rail-open]");
		await browser.wait(`document.querySelector(${selector})?.textContent === "S"`);
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		await page.close(context);
	}
});
