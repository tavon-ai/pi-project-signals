// Adds signals to Coding's existing project row without replacing its name, links, or menu.

import { defineFacet, Translations, type WorkspaceId, withAbortSignal } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import type { LocationChoice } from "@earendil-works/pi-roam/v1/sessions";
import { type Held, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { CodingRailRows, type RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { messages } from "./messages.ts";
import { DisplayConfig, displaySignals, ProjectGit, type SignalsConfig, type StatusName } from "./own.ts";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	self.contribute(CodingRailRows, [{ kind: Project.name, line: ProjectSignals }]);
});

/** Request status only while a project row is on screen, also when the phone drawer or desktop rail opens. */
function ProjectSignals({ row }: { readonly row: RailRow }) {
	const marker = useRef<HTMLSpanElement>(null);
	const [visible, setVisible] = useState(false);
	useEffect(() => {
		const element = marker.current;
		if (element === null) return;
		const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting === true));
		observer.observe(element);
		return () => observer.disconnect();
	}, []);
	return (
		<span ref={marker} style={{ display: "inline-block" }}>
			{visible && row.kind === "workspace" && row.presence.kind === "present" ? (
				<VisibleSignals workspace={row.workspace} />
			) : null}
		</span>
	);
}

function VisibleSignals({ workspace }: { readonly workspace: WorkspaceId }) {
	const display = useHeld(DisplayConfig, {}, ["config"]);
	if (display.kind !== "ready") return null;
	const config = display.held.data.config;
	if (config.modules?.includes("git.status") === false || config["git.status"]?.format === "") return null;
	return <ProjectLocation workspace={workspace} config={config} />;
}

function ProjectLocation({ workspace, config }: { readonly workspace: WorkspaceId; readonly config: SignalsConfig }) {
	const defaults = useNearestDefaults(workspace);
	const location = defaults.kind === "ready" ? defaults.defaults?.location : undefined;
	return location?.kind === "folder" ? (
		<GitStatus key={location.location.machine} workspace={workspace} location={location.location} config={config} />
	) : null;
}

function GitStatus({
	workspace,
	location,
	config,
}: {
	readonly workspace: WorkspaceId;
	readonly location: Extract<LocationChoice, { kind: "folder" }>["location"];
	readonly config: SignalsConfig;
}) {
	const status = useHeld(ProjectGit, { workspace, machine: location.machine }, []);
	return status.kind === "ready" ? <GitSignals key={location.folder} git={status.held.plain} config={config} /> : null;
}

function GitSignals({
	git,
	config,
}: {
	readonly git: Held<typeof ProjectGit>["plain"];
	readonly config: SignalsConfig;
}) {
	const { t } = useMessages(messages);
	const action = useAction(git);
	const [status, setStatus] = useState<readonly StatusName[] | null>(null);
	const refresh = useEffectEvent(async (read: typeof git.read, signal: AbortSignal) => {
		const result = await action.overlap((ctx) => read({}, withAbortSignal(signal, ctx)));
		if (!signal.aborted) setStatus(result.kind === "done" ? result.value : null);
	});
	useEffect(() => {
		let check: AbortController | undefined;
		const recheck = () => {
			if (document.visibilityState === "hidden") return;
			check?.abort();
			check = new AbortController();
			void refresh(git.read, check.signal);
		};
		recheck();
		window.addEventListener("focus", recheck);
		return () => {
			window.removeEventListener("focus", recheck);
			check?.abort();
		};
	}, [git]);
	const signals = status === null ? [] : displaySignals(config, status);
	if (signals.length === 0) return null;
	const label = t("summary", [...new Set(signals.map(({ name }) => t(name)))].join(", "));
	return (
		<span aria-label={label} data-project-signals="" role="img" title={label}>
			{signals.map(({ glyph }) => glyph).join("")}
		</span>
	);
}
