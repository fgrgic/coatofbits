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
import { sha256 } from "./sha256.js";

const layers: Record<string, Record<string, string>> = data.layers;
const fonts: Record<string, Font> = data.fonts;

/** The names a design can use for each part. */
export const parts = {
	ornaments: Object.keys(layers.ornaments),
	shields: Object.keys(layers.shields),
	emblems: Object.keys(layers.emblems),
	patterns: fieldNames,
};

const normalize = (text: string) => text.replace(/^#/, "").toLowerCase();

/**
 * Picks a design for any text, such as a hex color or a repo name.
 * New artwork can change the result, so store the design to keep a crest.
 */
export function designFor(text: string) {
	const pick = (key: string, count: number) =>
		sha256(`${normalize(text)}/${key}`)[0] % count;
	const design = (["ornaments", "shields", "emblems"] as const).map(
		(key) => parts[key][pick(key, parts[key].length)],
	);
	const variant = pick("field", fieldNames.length * 2 - 1);
	design.push(fieldNames[Math.ceil(variant / 2)]);
	if (variant % 2) design.push("inverted");
	return design.join(" ");
}

/** Picks a hex color for any text. Pass it to `createPalette`. */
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

/**
 * Draws a 32×32 crest. A design reads "ornament shield emblem pattern",
 * optionally followed by "inverted".
 */
export function crest(design: string, palette: Palette): Image {
	const [o, s, e, p, inverted, ...extra] = design.split(/\s+/);
	const field = fields[fieldNames.indexOf(p)];
	if (
		!field ||
		extra.length ||
		(inverted !== undefined && inverted !== "inverted")
	)
		throw Error(`Invalid design: ${design}`);
	return colorize(
		compose(
			layer("ornaments", o),
			layer("shields", s),
			layer("emblems", e),
			field,
			!!inverted,
		),
		palette,
	);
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
