import { qsSnap } from "quanta-strike/snap.js";
import { crest } from "../coatofbits/src";
import { background } from "../coatofbits/src/art";
import { avatarPng, motd, paletteFile, roles } from "./export";
import { download, draw, png } from "./image";

function get<T extends HTMLElement = HTMLElement>(selector: string) {
	const element = document.querySelector<T>(selector);
	if (!element) throw Error(selector);
	return element;
}
const seed = get<HTMLInputElement>("#seed");
const undo = get<HTMLButtonElement>("#undo");
const previousSeeds: string[] = [];
const variant = get<HTMLSelectElement>("#variant");
const format = get<HTMLSelectElement>("#format");
const subtitle = get<HTMLInputElement>(".subtitle");
const avatar = get<HTMLCanvasElement>("#avatar");
const previews = get(".gridbox");
const mini = get<HTMLCanvasElement>("#mini");
const pickers = document.querySelectorAll<HTMLButtonElement>(".pickers button");
const strip = document.querySelectorAll<HTMLElement>(".strip i");
const swatches =
	document.querySelectorAll<HTMLButtonElement>(".swatches button");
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
seed.value =
	new URLSearchParams(location.search).get("seed")?.slice(0, 128) ?? random();
let icon = crest(seed.value);
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const transparent = get<HTMLInputElement>("#transparent");
const backgrounds = ["ink", "shadow", "accent"] as const;
let selected: (typeof backgrounds)[number] | undefined;
systemDark.onchange = updateBackground;
const root = document.documentElement;
qsSnap();
async function copy(button: HTMLElement, value: string) {
	try {
		await navigator.clipboard.writeText(value);
		button.dataset.copied = "true";
		setTimeout(() => {
			delete button.dataset.copied;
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
		active === "accent" ? icon.palette.ink : icon.palette.highlight,
	);
	pickers.forEach((button, i) => {
		button.style.backgroundColor = icon.palette[backgrounds[i]];
		button.setAttribute("aria-pressed", String(backgrounds[i] === active));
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
	const colors =
		role === "shadow"
			? { ...palette, ink: palette.shadow, shadow: palette.ink }
			: palette;
	const square = background(colors, pixels, role === "accent");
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
get(".wallpaper button").onclick = () => {
	const link = document.createElement("a");
	link.href = wallpaper.src;
	link.download = "wallpaper.png";
	link.click();
};
function updateTerminal() {
	mini.hidden = variant.selectedIndex !== 0;
	get("#name").textContent = seed.value;
	get("#detail").textContent = subtitle.value ? ` · ${subtitle.value}` : "";
	const result = motd(icon, seed.value, !mini.hidden, subtitle.value);
	get("#copy").onclick = (e) =>
		copy(e.currentTarget as HTMLElement, result.command);
	get("#motd").onclick = () => download("motd", result.raw);
}
function render() {
	icon = crest(seed.value);
	const colors = roles.map((role) => icon.palette[role]);
	for (const role of roles)
		root.style.setProperty(`--${role}`, icon.palette[role]);
	updateBackground();
	draw(avatar, icon.pixels, 32);
	swatches.forEach((b, i) => {
		b.style.background = colors[i];
		b.style.color = i < 2 ? colors[3] : colors[0];
		b.textContent = colors[i];
		b.setAttribute("aria-label", `copy ${colors[i]}`);
		b.onclick = () => {
			b.focus({ preventScroll: true });
			return copy(b, colors[i]);
		};
	});
	format.onchange = () => {
		const ext = format.value;
		if (!ext) return;
		if (Number(ext)) png("palette", colors, 4, Number(ext));
		else download(`palette.${ext}`, paletteFile(colors, ext));
		format.selectedIndex = 0;
	};
	if (!previews.hidden) {
		draw(mini, icon.pixels, 32);
		strip.forEach((block, i) => {
			block.style.background = colors[i];
		});
		updateTerminal();
	}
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
pickers.forEach((button, i) => {
	button.onclick = (event) => {
		if (event.detail > 0) button.blur();
		selected = backgrounds[i];
		updateBackground();
	};
});
seed.oninput = render;
variant.onchange = subtitle.oninput = updateTerminal;
get("#save").onclick = async () =>
	download(
		"avatar.png",
		await avatarPng(
			icon.pixels,
			transparent.checked ? "" : icon.palette[currentBackground()],
		),
	);
get("#dice").onclick = roll;
get(".art").onclick = roll;
document.onkeydown = (e) => {
	if (e.altKey || e.ctrlKey || e.metaKey) return;
	if (e.key === "Escape" && e.target instanceof HTMLElement) e.target.blur();
	if (
		e.target instanceof HTMLInputElement ||
		e.target instanceof HTMLSelectElement
	)
		return;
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
