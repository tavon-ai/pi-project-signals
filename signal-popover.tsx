// An icon in the Coding rail that opens a compact panel on desktop or inside the phone drawer.

import { Popover } from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useCallback, useState } from "react";
import styles from "./signals.module.css";

/** Keeps the popover inside the drawer's focus boundary on phones. */
export function SignalPopover({
	kind,
	label,
	icon,
	title,
	children,
}: {
	readonly kind: "git" | "device";
	readonly label: string;
	readonly icon: ReactNode;
	readonly title: string;
	readonly children?: ReactNode;
}) {
	const [portal, setPortal] = useState<HTMLElement | null>(null);
	const locatePortal = useCallback((button: HTMLButtonElement | null) => {
		setPortal(button?.closest<HTMLElement>('[role="dialog"]') ?? null);
	}, []);
	return (
		<Popover.Root>
			<Popover.Trigger
				aria-label={label}
				className={`${styles.indicator} ${styles.trigger}`}
				data-base-ui-swipe-ignore=""
				data-project-device={kind === "device" ? "" : undefined}
				data-project-signals={kind === "git" ? "" : undefined}
				title={label}
				ref={locatePortal}
			>
				{icon}
			</Popover.Trigger>
			<Popover.Portal container={portal ?? undefined}>
				<Popover.Positioner align="end" sideOffset={4}>
					<Popover.Popup
						className={styles.details}
						data-base-ui-swipe-ignore=""
						data-project-signal-details={kind}
					>
						<Popover.Title className={styles.detailTitle}>{title}</Popover.Title>
						{children}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
