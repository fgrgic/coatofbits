import { qsSnap } from "quanta-strike/snap.js";
import { crest } from "../coatofbits/src";
import { background } from "../coatofbits/src/art";
import data from "../coatofbits/src/art.json";
import { track } from "./analytics";
import { badge } from "./badge";
import { copy, get } from "./dom";
import { avatarPng, motd, motdFile, paletteFile, roles } from "./export";
import { renderFigure } from "./figure";
import { download, draw, png } from "./image";
import { randomSeed } from "./random-seed";

const seed = get<HTMLInputElement>("#seed");
const undo = get<HTMLButtonElement>("#undo");
const previousSeeds: string[] = [];
const avatar = get<HTMLCanvasElement>("#avatar");
const mini = get<HTMLCanvasElement>("#mini");
const swatches = [get(".swatches"), get(".wallpaper-picker")].flatMap(
	(picker) =>
		roles.map((role) => {
			const button = document.createElement("button");
			button.type = "button";
			button.title = `Set ${role} background`;
			button.onclick = (event) => {
				if (event.detail > 0) button.blur();
				selected = role;
				updateBackground();
			};
			picker.append(button);
			return { button, role };
		}),
);
const sharedSeed = new URLSearchParams(location.search).get("seed");
seed.value = sharedSeed?.slice(0, 128) ?? randomSeed();
// Set here so it never shows while the page loads.
seed.placeholder = "type a name";
let icon = crest(seed.value);
const systemDark = matchMedia("(prefers-color-scheme: dark)");
let selected: (typeof roles)[number] | undefined;
systemDark.onchange = updateBackground;
const root = document.documentElement;
qsSnap();
function currentBackground() {
	return selected ?? (systemDark.matches ? "shadow" : "accent");
}
function updateBackground() {
	const active = currentBackground();
	root.style.setProperty("--background", icon.palette[active]);
	root.style.setProperty(
		"--foreground",
		active === "accent" || active === "highlight"
			? icon.palette.ink
			: icon.palette.highlight,
	);
	swatches.forEach(({ button, role }) => {
		button.setAttribute("aria-pressed", String(role === active));
	});
	if (wallVisible) updateWallpaper();
}
const portrait = matchMedia("(orientation: portrait)");
const wallpaper = get<HTMLImageElement>(".screen img");
const showSeed = get<HTMLInputElement>("#show-seed");
showSeed.onchange = updateWallpaper;
let wallVisible = false;
new IntersectionObserver(([entry]) => {
	wallVisible = entry.isIntersecting;
	if (wallVisible) updateWallpaper();
}).observe(get(".screen"));
portrait.onchange = () => {
	if (wallVisible) updateWallpaper();
};
function updateWallpaper() {
	const role = currentBackground();
	const { palette, pixels } = icon;
	const light = role === "accent" || role === "highlight";
	const colors =
		role === "highlight"
			? { ...palette, accent: palette.highlight, shadow: palette.accent }
			: role === "shadow"
				? { ...palette, ink: palette.shadow, shadow: palette.ink }
				: palette;
	const caption = showSeed.checked ? seed.value.trim() : "";
	const square = background(
		colors,
		pixels,
		light,
		caption || undefined,
		data.fonts["5x12"],
	);
	const [width, height] = portrait.matches ? [108, 192] : [192, 108];
	const crop = [];
	for (let y = 0; y < height; y++) {
		const start = (y + (200 - height) / 2) * 200 + (200 - width) / 2;
		crop.push(...square.slice(start, start + width));
	}
	const canvas = document.createElement("canvas");
	draw(canvas, crop, width, 20);
	wallpaper.src = canvas.toDataURL();
}
get(".wallpaper .primary").onclick = () => {
	const link = document.createElement("a");
	link.href = wallpaper.src;
	link.download = "wallpaper.png";
	link.click();
	track("wallpaper-png");
};
const snippet = get("#motd");
const copyButton = get("#copy-motd");
get("#copy").onclick = () =>
	copy(get("#command"), motd(icon, seed.value), "copy preview");
get("#download-motd").onclick = () => {
	download("coatofbits.ans", motdFile(icon, seed.value));
	track("shield-ansi");
};
copyButton.onclick = () =>
	copy(copyButton, snippet.textContent, "copy command");
for (const option of get("#downloads").querySelectorAll("button")) {
	option.onclick = () => {
		const colors = roles.map((role) => icon.palette[role]);
		const ext = option.value;
		if (ext === "copy") return copy(option, colors.join("\n"), "copy palette");
		if (Number(ext)) png("palette", colors, 4, Number(ext));
		else download(`palette.${ext}`, paletteFile(colors, ext));
	};
}
function render() {
	const url = new URL(location.href);
	if (
		url.searchParams.has("seed") &&
		url.searchParams.get("seed") !== seed.value
	) {
		url.searchParams.delete("seed");
		history.replaceState(history.state, "", url);
	}
	icon = crest(seed.value);
	for (const role of roles)
		root.style.setProperty(`--${role}`, icon.palette[role]);
	updateBackground();
	draw(avatar, icon.pixels, 32);
	swatches.forEach(({ button, role }) => {
		const color = icon.palette[role];
		button.style.background = color;
		button.style.color =
			role === "ink" || role === "shadow"
				? icon.palette.highlight
				: icon.palette.ink;
		button.textContent = color;
		button.setAttribute("aria-label", `${button.title} ${color}`);
	});
	draw(mini, icon.pixels, 32);
	get("#name").textContent = seed.value;
	const name = seed.value.toWellFormed();
	get(".badge").hidden = !name.trim();
	if (name.trim()) renderFigure("badge", badge(icon, name, 1), name);
}
function roll() {
	let next = randomSeed();
	while (next === seed.value) next = randomSeed();
	previousSeeds.push(seed.value);
	if (previousSeeds.length > 50) previousSeeds.shift();
	undo.disabled = false;
	seed.value = next;
	render();
}
undo.onclick = (event) => {
	const previous = previousSeeds.pop();
	if (previous === undefined) return;
	if (event.detail > 0) undo.blur();
	seed.value = previous;
	undo.disabled = previousSeeds.length === 0;
	render();
};
seed.oninput = render;
function typeSeed() {
	const name = seed.value;
	const typing = new AbortController();
	let length = 0;
	let timer: ReturnType<typeof setTimeout>;
	function type() {
		seed.value = name.slice(0, ++length);
		if (length < name.length) timer = setTimeout(type, 60);
		else typing.abort();
	}
	// Any interaction needs the full seed in place before its handler runs.
	function finish() {
		clearTimeout(timer);
		seed.value = name;
		typing.abort();
	}
	for (const event of ["pointerdown", "keydown", "focusin", "click"])
		window.addEventListener(event, finish, {
			capture: true,
			signal: typing.signal,
		});
	type();
}
const exportToggle = get("#export-toggle");
const shieldOptions = get("#shield-options");
const choices = shieldOptions.querySelectorAll("button");
function showOptions(open: boolean) {
	shieldOptions.hidden = !open;
	exportToggle.setAttribute("aria-expanded", String(open));
}
exportToggle.onclick = () => showOptions(shieldOptions.hidden);
function dismissOptions(event: Event) {
	if (shieldOptions.hidden || !(event.target instanceof Node)) return;
	if (
		!shieldOptions.contains(event.target) &&
		!exportToggle.contains(event.target)
	)
		showOptions(false);
}
document.addEventListener("pointerdown", dismissOptions);
document.addEventListener("focusin", dismissOptions);
const save = get("#save");
for (const choice of choices) {
	choice.onclick = () => {
		for (const item of choices)
			item.setAttribute("aria-pressed", String(item === choice));
		showOptions(false);
		save.focus({ preventScroll: true });
	};
}
save.onclick = async () => {
	const choice = get<HTMLButtonElement>(
		'#shield-options [aria-pressed="true"]',
	);
	const color =
		choice.value === "transparent" ? "" : icon.palette[currentBackground()];
	download("avatar.png", await avatarPng(icon.pixels, color));
	track("shield-png");
};
get("#dice").onclick = roll;
get(".art").onclick = roll;
document.onkeydown = (e) => {
	if (e.altKey || e.ctrlKey || e.metaKey) return;
	if (e.key === "Escape" && !shieldOptions.hidden) {
		showOptions(false);
		exportToggle.focus({ preventScroll: true });
		return;
	}
	if (e.key === "Escape" && e.target instanceof HTMLElement) e.target.blur();
	if (e.target instanceof HTMLInputElement) return;
	if (e.key === "/") {
		e.preventDefault();
		seed.select();
	}
	if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
		e.preventDefault();
		if (!e.repeat) roll();
	}
};
render();
if (
	sharedSeed === null &&
	!matchMedia("(prefers-reduced-motion: reduce)").matches
)
	typeSeed();
get('nav a[href^="https://github.com/"]').onclick = () => track("github");
track();
