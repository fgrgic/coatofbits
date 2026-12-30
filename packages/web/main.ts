import { qsSnap } from "quanta-strike/snap.js";
import { crest } from "../coatofbits/src";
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
const caption = get<HTMLInputElement>("#caption");
const variant = get<HTMLSelectElement>("#variant");
const format = get<HTMLSelectElement>("#format");
const subtitle = get<HTMLInputElement>(".subtitle");
const avatar = get<HTMLCanvasElement>("#avatar");
const previews = get(".gridbox");
const mini = get<HTMLCanvasElement>("#mini");
const pickers = document.querySelectorAll<HTMLButtonElement>(".pickers button");
const walls = document.querySelectorAll<HTMLButtonElement>(".walls button");
const strip = document.querySelectorAll<HTMLElement>(".strip i");
const swatches =
	document.querySelectorAll<HTMLButtonElement>(".swatches button");
const random = () => {
	const pick = (words: string) => {
		const list = words.split(" ");
		return list[Math.floor(Math.random() * list.length)];
	};
	return (
		pick(
			"ash oak raven mist wolf fox flint storm rose moon iron silver gold dawn ice ember",
		) +
		pick(
			"wood gate keep vale hill watch hollow ridge stone fall crest ford haven helm",
		)
	);
};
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
}
function updateWalls() {
	const allowed = /^[a-z0-9-]+$/.test(seed.value);
	caption.disabled = !allowed;
	caption.title = allowed ? "" : "a-z, 0-9, -";
	walls.forEach((button, i) => {
		const background = i ? "accent" : "ink";
		const name = caption.checked && allowed ? seed.value : undefined;
		const wallpaper = icon.wallpaper({ background, name });

		draw(
			get<HTMLCanvasElement>(
				i
					? ".walls button:last-child canvas"
					: ".walls button:first-child canvas",
			),
			wallpaper.pixels,
			200,
		);
		button.onclick = async () =>
			download(`wallpaper-${background}.png`, await wallpaper.png(10));
	});
}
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
		updateWalls();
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
caption.onchange = updateWalls;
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
