// Stages the plugin as installed from Git: no test dependencies inside the plugin root.

import { copyFile, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function testSource() {
	const path = await mkdtemp(join(tmpdir(), "project-signals-"));
	const close = () => rm(path, { recursive: true, force: true });
	try {
		const files = (await readdir(new URL("../", import.meta.url))).filter(
			(name) =>
				/\.(?:tsx?|css)$/.test(name) || name === "plugin.json" || name === "package.json" || name === "README.md",
		);
		await Promise.all(files.map((name) => copyFile(new URL(`../${name}`, import.meta.url), join(path, name))));
		return { path, close };
	} catch (error) {
		await close();
		throw error;
	}
}
