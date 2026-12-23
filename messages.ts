// Words for the project signals and their popovers.

import { signalsPlugin } from "./plugin.ts";

export const messages = signalsPlugin.messages({
	en: {
		device: (name: string) => `Project device: ${name}`,
		deviceAvailable: "Available",
		deviceUnavailable: "Unavailable",
		clean: "Git repository · clean",
		title: "Git status",
		changed: "The working tree has changes.",
		summary: (details: string) => `Git status: ${details}`,
		conflicted: "Merge conflicts",
		untracked: "Untracked files",
		unstaged: "Unstaged changes",
		staged: "Staged changes",
		deleted: "Deleted files",
		renamed: "Renamed files",
	},
	de: {
		device: (name: string) => `Projektgerät: ${name}`,
		deviceAvailable: "Verfügbar",
		deviceUnavailable: "Nicht verfügbar",
		clean: "Git-Repository · keine Änderungen",
		title: "Git-Status",
		changed: "Der Arbeitsbaum enthält Änderungen.",
		summary: (details: string) => `Git-Status: ${details}`,
		conflicted: "Merge-Konflikte",
		untracked: "Nicht verfolgte Dateien",
		unstaged: "Nicht vorgemerkte Änderungen",
		staged: "Vorgemerkte Änderungen",
		deleted: "Gelöschte Dateien",
		renamed: "Umbenannte Dateien",
	},
});
