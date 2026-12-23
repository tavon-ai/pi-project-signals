// Adds signals to Coding's existing project row without replacing its name, links, or menu.

import { defineFacet, Translations, type WorkspaceId, withAbortSignal } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { type MachineId, ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import type { LocationChoice } from "@earendil-works/pi-roam/v1/sessions";
import {
	CallSplitIcon,
	ComputerIcon,
	type Held,
	useAction,
	useHeld,
	useMessages,
	useThings,
} from "@earendil-works/pi-roam/v1/web";
import { CodingRailRows, type RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { useMachines } from "@earendil-works/pi-roam/v1/web/environments";
import { useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { messages } from "./messages.ts";
import {
	DEFAULT_MODULES,
	DisplayConfig,
	displaySignals,
	ProjectGit,
	type SignalsConfig,
	STATUS_NAMES,
	type StatusEntry,
} from "./own.ts";
import { SignalPopover } from "./signal-popover.tsx";
import styles from "./signals.module.css";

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
		<span ref={marker} className={styles.slot}>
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
	if (config.modules?.length === 0) return null;
	return <ProjectLocation workspace={workspace} config={config} />;
}

function ProjectLocation({ workspace, config }: { readonly workspace: WorkspaceId; readonly config: SignalsConfig }) {
	const defaults = useNearestDefaults(workspace);
	const location = defaults.kind === "ready" ? defaults.defaults?.location : undefined;
	if (location === undefined || location === null) return null;
	return [...new Set(config.modules ?? DEFAULT_MODULES)].map((module) => {
		if (module === "device") {
			return (
				<DeviceSignal
					key={module}
					workspace={workspace}
					machine={location.kind === "folder" ? location.location.machine : location.machine}
				/>
			);
		}
		return location.kind === "folder" && config["git.status"]?.format !== "" ? (
			<GitStatus
				key={location.location.machine}
				workspace={workspace}
				location={location.location}
				config={config}
			/>
		) : null;
	});
}

type DeviceSignalProps = { readonly workspace: WorkspaceId; readonly machine: MachineId };

function DeviceSignal({ workspace, machine }: DeviceSignalProps) {
	const local = useThings(workspace, { kind: ThisDevice });
	if (local.kind !== "ready" || local.rows[0]?.thing === machine) return null;
	return <RemoteDevice workspace={workspace} machine={machine} />;
}

function RemoteDevice({ workspace, machine }: DeviceSignalProps) {
	const { t } = useMessages(messages);
	const machines = useMachines(workspace);
	const device = machines.kind === "ready" ? machines.rows.find((row) => row.machine === machine) : undefined;
	if (device === undefined) return null;
	return (
		<SignalPopover
			kind="device"
			label={t("device", device.name)}
			icon={<ComputerIcon aria-hidden="true" />}
			title={device.name}
		>
			<p className={styles.detailNote}>{t(device.status === "ready" ? "deviceAvailable" : "deviceUnavailable")}</p>
		</SignalPopover>
	);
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
	const [status, setStatus] = useState<readonly StatusEntry[] | null>(null);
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
	if (status === null) return null;
	const names = status.map(({ name }) => name);
	const signals = displaySignals(config, names);
	// The format can hide symbols, but it doesn't change whether the repository is clean.
	const label = names.length === 0 ? t("clean") : t("summary", names.map((name) => t(name)).join(", "));
	const icon = (
		<>
			<CallSplitIcon aria-hidden="true" />
			{signals.map(({ glyph }) => glyph).join("")}
		</>
	);
	const order = config["git.status"]?.details ?? STATUS_NAMES;
	if (order.length === 0) {
		return (
			<span aria-label={label} className={styles.indicator} data-project-signals="" role="img" title={label}>
				{icon}
			</span>
		);
	}
	const entries = [...new Set(order)].flatMap((name) => status.filter((entry) => entry.name === name));
	return (
		<SignalPopover
			kind="git"
			label={label}
			icon={icon}
			title={t(names.length === 0 ? "clean" : entries.length === 0 ? "changed" : "title")}
		>
			{entries.length === 0 ? null : (
				<dl className={styles.counts}>
					{entries.map(({ name, count }) => (
						<div key={name}>
							<dt>{t(name)}</dt>
							<dd>{count}</dd>
						</div>
					))}
				</dl>
			)}
		</SignalPopover>
	);
}
