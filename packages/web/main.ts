import { qsSnap } from "quanta-strike/snap.js";
import { crest } from "../coatofbits/src";
import { background } from "../coatofbits/src/art";
import { track } from "./analytics";
import { avatarPng, motd, motdFile, paletteFile, roles } from "./export";
import { download, draw, png } from "./image";

function get<T extends HTMLElement = HTMLElement>(selector: string) {
	const element = document.querySelector<T>(selector);
	if (!element) throw Error(selector);
	return element;
}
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
const titles =
	"lord lady prince princess duke duchess king queen earl baron count countess sir dame knight squire mage jester wizard witch bard rogue ranger druid monk cleric paladin scout herald page regent tsar".split(
		" ",
	);
const foods =
	"apple peach pear plum mango kiwi grape melon fig lime lemon berry cherry olive pickle carrot onion bean potato corn taco pizza toast bagel muffin waffle cookie donut cake pie cheese noodle".split(
		" ",
	);
const animals =
	"fox wolf bear hare otter badger moose deer cat dog mouse rat panda koala tiger lion raven owl duck goose hawk swan frog toad newt snake shark whale squid crab moth bee".split(
		" ",
	);

function pick(words: string[]) {
	return words[Math.floor(Math.random() * words.length)];
}
function random() {
	return `${pick(titles)}-${pick(Math.random() < 0.5 ? foods : animals)}`;
}
const sharedSeed = new URLSearchParams(location.search).get("seed");
seed.value = sharedSeed?.slice(0, 128) ?? random();
// Set here so it never shows while the page loads.
seed.placeholder = "type a name";
let icon = crest(seed.value);
const systemDark = matchMedia("(prefers-color-scheme: dark)");
let selected: (typeof roles)[number] | undefined;
systemDark.onchange = updateBackground;
const root = document.documentElement;
qsSnap();
async function copy(label: HTMLElement, value: string, caption: string) {
	try {
		await navigator.clipboard.writeText(value);
		label.textContent = "copied";
		setTimeout(() => {
			label.textContent = caption;
		}, 1000);
	} catch {
		window.prompt("copy", value);
	}
}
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
	const square = background(colors, pixels, light);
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
}
function roll() {
	let next = random();
	while (next === seed.value) next = random();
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
