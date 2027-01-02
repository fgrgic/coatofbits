import { qsSnap } from "quanta-strike/snap.js";
import { crest, parts } from "../coatofbits/src";
import { track } from "./analytics";
import { roles } from "./export";

const root = document.documentElement;
const { palette } = crest("my-repo");
const dark = matchMedia("(prefers-color-scheme: dark)");
function theme() {
	const [background, foreground] = dark.matches
		? [palette.shadow, palette.highlight]
		: [palette.accent, palette.ink];
	root.style.setProperty("--background", background);
	root.style.setProperty("--foreground", foreground);
}
for (const role of roles) root.style.setProperty(`--${role}`, palette[role]);
dark.onchange = theme;
theme();
for (const [kind, names] of Object.entries(parts)) {
	const list = document.getElementById(kind);
	if (list) list.textContent = names.join(", ");
}
// The bundler would treat these URLs as local files if they were in the HTML.
for (const image of document.querySelectorAll<HTMLImageElement>("[data-src]"))
	image.src = image.dataset.src ?? "";
qsSnap();
track();
