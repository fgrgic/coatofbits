import {
	background,
	colorize,
	compose,
	fieldNames,
	fields,
	roles,
} from "../src/art.js";
import { colorFor, designFor } from "../src/design.js";
import { createPalette, varianceFor } from "../src/palette.js";
import type { Assets } from "./server";

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "") => {
	const el = document.createElement(tag);
	el.textContent = text;
	return el;
};
function canvas(w = 32, h = w) {
	const c = node("canvas");
	c.width = w;
	c.height = h;
	const ctx = c.getContext("2d");
	if (!ctx) throw Error("Canvas unavailable");
	return ctx;
}
function dropdown(title: string) {
	const label = node("label", title);
	const select = node("select");
	label.append(select);
	$("controls").append(label);
	select.onchange = () => render();
	return select;
}
const seed = $("seed") as HTMLInputElement;
let palette: ReturnType<typeof createPalette>;
const shield = dropdown("Shield"),
	emblem = dropdown("Emblem"),
	ornament = dropdown("Ornament"),
	pattern = dropdown("Pattern"),
	font = dropdown("Font");
function options(el: HTMLSelectElement, list: string[], initial = list[0]) {
	if (!list.length)
		throw Error(
			`Missing artwork for ${el.parentElement?.firstChild?.textContent}`,
		);
	const previous = el.value;
	el.replaceChildren(...list.map((s) => new Option(s, s)));
	el.value = list.includes(previous) ? previous : initial;
}
let data: Assets;
let images: Record<string, Map<number, number>>;
let invert = false,
	showName = true,
	crop = 0;
const crops: [string, number, number][] = [
	["Square", 200, 200],
	["Desktop", 200, 112],
	["Ultrawide", 200, 86],
	["Mobile", 90, 200],
];
function draw(colors: string[]) {
	const size = Math.sqrt(colors.length);
	const ctx = canvas(size);
	colors.forEach((color, i) => {
		if (color) {
			ctx.fillStyle = color;
			ctx.fillRect(i % size, Math.floor(i / size), 1, 1);
		}
	});
	return ctx.canvas;
}
function crest(s: string, e: string, o: string, p: string) {
	const pixels = compose(
		images[`ornaments/${o}`],
		images[`shields/${s}`],
		images[`emblems/${e}`],
		p,
		invert,
	);
	return colorize(pixels, palette);
}
function wallpaper(icon: string[], accent: boolean) {
	const full = draw(
		background(
			palette,
			icon,
			accent,
			seed.value
				.toLowerCase()
				.replace(/[^a-z0-9-]+/g, "-")
				.slice(0, 100) || undefined,
			showName ? data.fonts[font.value] : undefined,
		),
	);
	const [, w, h] = crops[crop];
	const view = canvas(w, h);
	view.drawImage(full, (w - 200) / 2, (h - 200) / 2);
	return view.canvas;
}
function render() {
	$("colors").replaceChildren(
		...roles.map((role) => {
			const swatch = node("small", `${role} ${palette[role]}`);
			const chip = node("i");
			chip.style.background = palette[role];
			swatch.prepend(chip);
			return swatch;
		}),
	);
	$("invert").setAttribute("aria-pressed", String(invert));
	($("invert") as HTMLButtonElement).disabled = pattern.value === "Plain";
	$("crop").textContent = `Crop · ${crops[crop][0]}`;
	const s = shield.value,
		e = emblem.value,
		o = ornament.value,
		p = pattern.value;
	const icon = crest(s, e, o, p);
	$("native").replaceChildren(draw(icon));
	$("stage").replaceChildren();
	for (const [i, c] of [
		draw(icon),
		wallpaper(icon, false),
		wallpaper(icon, true),
	].entries()) {
		const fig = node("figure");
		fig.append(c, node("figcaption", ["Crest · 32 × 32", "Ink", "Accent"][i]));
		$("stage").append(fig);
	}
	const tile = (
		group: string,
		label: string,
		c: string[],
		selected: boolean,
		action: () => void,
	) => {
		const button = node("button", label);
		button.prepend(draw(c));
		button.setAttribute("aria-pressed", String(selected));
		button.onclick = () => {
			action();
			render();
		};
		$(group).append(button);
	};
	$("patterns").replaceChildren();
	for (const opt of pattern.options)
		tile(
			"patterns",
			opt.value,
			crest(s, e, o, opt.value),
			opt.value === p,
			() => {
				pattern.value = opt.value;
			},
		);
	$("layers").replaceChildren();
	for (const a of shield.options)
		for (const b of emblem.options)
			for (const d of ornament.options) {
				const names = [a.value, b.value, d.value];
				tile(
					"layers",
					names.join(" / "),
					crest(a.value, b.value, d.value, p),
					s === a.value && e === b.value && o === d.value,
					() => {
						shield.value = a.value;
						emblem.value = b.value;
						ornament.value = d.value;
					},
				);
			}
}
async function load() {
	const response = await fetch("/assets");
	if (!response.ok) throw Error(await response.text());
	const next: Assets = await response.json();
	const decoded: typeof images = {};
	for (const [key, pixels] of Object.entries(next.images))
		decoded[key] = new Map(pixels);
	const list = (dir: string) =>
		Object.keys(decoded)
			.filter((k) => k.startsWith(`${dir}/`) && !k.endsWith("-mask"))
			.map((k) => k.slice(dir.length + 1))
			.sort();
	options(shield, list("shields"));
	options(emblem, list("emblems"));
	options(ornament, list("ornaments"));
	options(pattern, fields, "Quarterly");
	const fonts = Object.keys(next.fonts).sort();
	options(font, fonts, fonts.includes("5x7") ? "5x7" : fonts[0]);
	const initial = !data;
	data = next;
	images = decoded;
	$("error").textContent = "";
	if (initial) selectDesign();
	seed.disabled = false;
	render();
	const combinations = shield.length * emblem.length * ornament.length;
	const designs = combinations * (1 + 2 * (fields.length - 1));
	$("status").textContent =
		`${combinations} layer combinations · ${designs.toLocaleString("en-US")} designs per palette · Live`;
}
function selectDesign() {
	$("error").textContent = "";
	const color = colorFor(seed.value);
	const variance = varianceFor(color);
	palette = createPalette(color, variance);
	$("harmony").textContent = `Harmony · ${variance.harmony}`;
	const [o, s, e, p, flip] = designFor(seed.value).split(/\s+/);
	const field = fields[fieldNames.indexOf(p)];
	if (
		!field ||
		!images[`ornaments/${o}`] ||
		!images[`shields/${s}`] ||
		!images[`emblems/${e}`]
	) {
		$("error").textContent =
			"Seed design unavailable. Showing the current layer selection.";
		return;
	}
	ornament.value = o;
	shield.value = s;
	emblem.value = e;
	pattern.value = field;
	invert = flip === "inverted";
}
let seedTimer: number;
seed.oninput = () => {
	window.clearTimeout(seedTimer);
	seedTimer = window.setTimeout(() => {
		selectDesign();
		render();
	}, 250);
};
$("shuffle").onclick = () => {
	for (const select of [shield, emblem, ornament])
		select.selectedIndex = Math.floor(Math.random() * select.length);
	const variant = Math.floor(Math.random() * (2 * pattern.length - 1));
	pattern.selectedIndex = Math.ceil(variant / 2);
	invert = variant % 2 === 1;
	render();
};
$("invert").onclick = () => {
	invert = !invert;
	render();
};
$("show-name").onclick = () => {
	showName = !showName;
	$("show-name").setAttribute("aria-pressed", String(showName));
	font.disabled = !showName;
	render();
};
$("crop").onclick = () => {
	crop = (crop + 1) % crops.length;
	render();
};
let revision = -1;
async function poll() {
	try {
		const current = await (
			await fetch("/revision", { cache: "no-store" })
		).json();
		if (current !== revision) {
			await load();
			revision = current;
		}
	} catch (e) {
		$("error").textContent = String(e);
		$("status").textContent = "Waiting for artwork";
	}
	setTimeout(poll, 1000);
}
poll();
