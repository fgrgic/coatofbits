import { qsSnap } from "quanta-strike/snap.js";
import { crest, parts } from "../coatofbits/src";
import { track } from "./analytics";
import { badge } from "./badge";
import { copy, get } from "./dom";
import { roles } from "./export";
import { renderFigure, show, showUrl } from "./figure";
import { imageUrl } from "./image-url";
import { randomSeed } from "./random-seed";

const root = document.documentElement;
const dark = matchMedia("(prefers-color-scheme: dark)");
const seedInput = get<HTMLInputElement>("#seed");
seedInput.value = seedInput.placeholder = randomSeed();

for (const [kind, names] of Object.entries(parts))
	get(`#${kind}`).textContent = names.join(", ");

function render() {
	const seed = (
		seedInput.value.trim() ? seedInput.value : seedInput.placeholder
	).toWellFormed();
	const icon = crest(seed);
	for (const role of roles)
		root.style.setProperty(`--${role}`, icon.palette[role]);
	root.style.setProperty(
		"--background",
		dark.matches ? icon.palette.shadow : icon.palette.accent,
	);
	root.style.setProperty(
		"--foreground",
		dark.matches ? icon.palette.highlight : icon.palette.ink,
	);

	renderFigure("crest", icon.svg(1), seed);
	renderFigure("badge", badge(icon, seed, 1), seed);
	renderSet(seed, icon.design.emblem);
}

function renderSet(seed: string, emblem: string) {
	const shared = { palette: seed, emblem };
	// Leaves room for the suffix within the seed limit.
	const name = seed.slice(0, 120).toWellFormed();
	for (const image of document.querySelectorAll<HTMLImageElement>(
		"[data-suffix]",
	)) {
		const member = `${name}-${image.dataset.suffix}`;
		show(image, badge(crest(member, shared), member, 1), member);
	}
	const url = imageUrl("badge", "svg", `${name}-web`, shared);
	showUrl(get("#set-url"), url);
	get("#copy-set").onclick = () => copy(get("#copy-set"), url, "copy url");
}

seedInput.oninput = render;
get("#dice").onclick = () => {
	seedInput.value = randomSeed();
	render();
};
dark.onchange = render;
render();
qsSnap();
track();
