import {
	background,
	colorize,
	compose,
	type Font,
	fieldNames,
	fields,
	type Image,
	type Palette,
	type Pixels,
} from "./art.js";
import data from "./art.json";
import { createPalette, varianceFor } from "./palette.js";
import { png } from "./png.js";
import { sha256 } from "./sha256.js";
import { svg } from "./svg.js";
import { terminal } from "./terminal.js";

const layers: Record<string, Record<string, string>> = data.layers;
const fonts: Record<string, Font> = data.fonts;

/** The names a design can use for each part. */
export const parts = {
	ornaments: Object.keys(layers.ornaments).map((name) =>
		name.replace(/^ornament-/, ""),
	),
	shields: Object.keys(layers.shields),
	emblems: Object.keys(layers.emblems).map((name) =>
		name.replace(/^emblem-/, ""),
	),
	patterns: fieldNames,
};

const normalize = (text: string) => text.replace(/^#/, "").toLowerCase();

export type Design = {
	ornament: string;
	shield: string;
	emblem: string;
	pattern: string;
	inverted: boolean;
};

export type CrestOptions = Partial<Design> & {
	/** Base color as a six-digit hex value. */
	color?: string;
	/** Text that picks the colors, so different seeds can share them. */
	palette?: string;
};

export function designFor(text: string, options: CrestOptions = {}): Design {
	const pick = (key: string, count: number) =>
		sha256(`${normalize(text)}/${key}`)[0] % count;
	const variant = pick("field", fieldNames.length * 2 - 1);
	const pattern = options.pattern ?? fieldNames[Math.ceil(variant / 2)];
	return {
		ornament:
			options.ornament ??
			parts.ornaments[pick("ornaments", parts.ornaments.length)],
		shield:
			options.shield ?? parts.shields[pick("shields", parts.shields.length)],
		emblem:
			options.emblem ?? parts.emblems[pick("emblems", parts.emblems.length)],
		pattern,
		inverted: pattern !== "plain" && (options.inverted ?? variant % 2 === 1),
	};
}

export function colorFor(text: string) {
	const color = sha256(`${normalize(text)}/color`)[0] >>> 8;
	return `#${color.toString(16).padStart(6, "0")}`;
}

function layer(kind: string, name: string): Pixels {
	if (!Object.hasOwn(layers[kind], name))
		throw Error(`Unknown artwork: ${name}`);
	const pixels: Pixels = new Map();
	Array.from(layers[kind][name]).forEach((color, i) => {
		if (color !== ".") pixels.set(i, Number(color));
	});
	return pixels;
}

function image(pixels: Image) {
	return {
		pixels,
		png: (scale?: number) => png(pixels, scale),
		svg: (scale?: number) => svg(pixels, scale),
	};
}

/** Generates a 32×32 crest. The seed picks every part you leave out. */
export function crest(seed: string, options: CrestOptions = {}) {
	const design = designFor(seed, options);
	const field = fields[fieldNames.indexOf(design.pattern)];
	if (!field) throw Error(`Unknown pattern: ${design.pattern}`);
	const source = options.palette ?? seed;
	const variance = varianceFor(source);
	const palette = createPalette(options.color ?? colorFor(source), variance);
	const pixels = colorize(
		compose(
			layer("ornaments", `ornament-${design.ornament}`),
			layer("shields", design.shield),
			layer("emblems", `emblem-${design.emblem}`),
			field,
			design.inverted,
		),
		palette,
	);
	return {
		...image(pixels),
		design,
		palette,
		harmony: variance.harmony,
		terminal: () => terminal(pixels),
		wallpaper: (options?: WallpaperOptions) =>
			image(wallpaper(pixels, palette, options)),
	};
}

export type WallpaperOptions = {
	background?: "ink" | "accent";
	/** Caption under the crest: a-z, digits and hyphens. */
	name?: string;
};

/** Draws a 200×200 wallpaper around a crest. */
export function wallpaper(
	icon: Image,
	palette: Palette,
	{ background: role = "ink", name }: WallpaperOptions = {},
): Image {
	if (name !== undefined && !/^[a-z0-9-]*$/.test(name))
		throw Error("A wallpaper name can use a-z, digits and hyphens");
	return background(palette, icon, role === "accent", name, fonts["5x7"]);
}
