// Reads the optional config file and follows the last valid display config across edits.

import { allow, constant, deny, type FacetHost, type PiRoamPrincipal } from "@earendil-works/pi-roam/v1";
import { configFile, defineConfigFile, type LayerRead } from "@earendil-works/pi-roam/v1/server";
import { DisplayConfig, SignalsConfig } from "./own.ts";

export const SignalsFile = defineConfigFile({
	name: "tavonai.projectsignals.json",
	format: "jsonc",
	schema: SignalsConfig,
	display: { "/modules": "value", "/git.status": "value" },
	reporters: [],
});

const DEFAULTS = {};
const PERSON = allow({});
const NOT_PERSON = deny("Project Signals is only available to signed-in people");

/** Serves the display settings shared by all project rows. */
export function serveDisplayConfig(host: FacetHost<PiRoamPrincipal>): void {
	host.serve(
		DisplayConfig,
		(_params, _principal, _admitted, self) => {
			const state = self.follow(configFile(self, SignalsFile).attach);
			return {
				config: self.derive(
					[state],
					([{ layers }]) => layerConfig(layers.pi) ?? layerConfig(layers.admin) ?? DEFAULTS,
				),
			};
		},
		{ admit: (_params, principal) => constant(principal.kind === "person" ? PERSON : NOT_PERSON) },
	);
}

function layerConfig(layer: LayerRead<SignalsConfig>): SignalsConfig | undefined {
	switch (layer.kind) {
		case "absent":
			return undefined;
		case "read":
			return layer.value;
		case "unreadable":
			return layer.held?.value;
	}
}
