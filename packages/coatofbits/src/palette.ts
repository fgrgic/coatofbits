import { convertColor, hextimate, type ThemeDefinition } from "hextimator";
import type { Palette } from "./art.js";
import { sha256 } from "./sha256.js";

/** Theme knobs picked per crest, so palettes differ even when accents are close. */
export type Variance = {
	lightness: number;
	maxChroma?: number;
	shadowHue: number;
	highlightHue: number;
	inkHue: number;
	inkLightness: number;
	inkChroma: number;
};

export const defaultVariance: Variance = {
	lightness: 0.66,
	shadowHue: 180,
	highlightHue: 25,
	inkHue: 297.36,
	inkLightness: 0.2363,
	inkChroma: 0.0478,
};

function harmonyFor(roll: number) {
	if (roll < 0.1) return { name: "Triadic", shadow: 120, highlight: -120 };
	if (roll < 0.2)
		return { name: "Split complementary", shadow: 150, highlight: -150 };
	if (roll < 0.35) return { name: "Complementary", shadow: 180, highlight: 25 };
	if (roll < 0.6) return { name: "Monochromatic", shadow: 0, highlight: 0 };
	return { name: "Analogous", shadow: 25, highlight: -25 };
}

export function randomVariance(random = Math.random) {
	const pick = (min: number, max: number) => min + random() * (max - min);
	const harmony = harmonyFor(random());
	const drift = harmony.shadow === 0 ? 0 : 10;
	return {
		harmony: harmony.name,
		lightness: pick(0.65, 0.72),
		maxChroma: pick(0.1, 0.18),
		shadowHue: harmony.shadow + pick(-drift, drift),
		highlightHue: harmony.highlight + pick(-drift, drift),
		inkHue: pick(267, 327),
		inkLightness: pick(0.206, 0.266),
		inkChroma: pick(0.033, 0.063),
	};
}

export function varianceFor(color: string) {
	const hex = color.replace("#", "").toLowerCase();
	const seed = sha256(`${hex}/palette`);
	let index = 0;
	return randomVariance(() => seed[index++ % seed.length] / 2 ** 32);
}

/** A dark purple that drifts a little from pick to pick. */
function inkFor(variance: Variance) {
	const rgb = convertColor(
		{
			space: "oklch",
			l: variance.inkLightness,
			c: variance.inkChroma,
			h: variance.inkHue,
			alpha: 1,
		},
		"srgb",
	);
	const part = (value: number) =>
		Math.min(255, Math.max(0, Math.round(value)))
			.toString(16)
			.padStart(2, "0");
	return `#${part(rgb.r)}${part(rgb.g)}${part(rgb.b)}`;
}

function themeFor(variance: Variance): ThemeDefinition {
	return {
		style: {
			minContrastRatio: 1,
			baseLightness: variance.lightness,
			maxChroma: variance.maxChroma ?? 0.18,
		},
		roles: { base: { generate: "accent" } },
		tokens: [
			{ name: "ink", value: inkFor(variance) },
			{
				name: "shadow",
				value: {
					from: "base",
					lightness: -0.23,
					chroma: -0.04,
					hue: variance.shadowHue,
				},
			},
			{ name: "accent", value: { from: "base" } },
			{
				name: "highlight",
				value: {
					from: "base",
					lightness: 0.24,
					chroma: -0.06,
					hue: variance.highlightHue,
				},
			},
		],
	};
}

/** Builds the four crest colors from a six-digit hex color. */
export function createPalette(color: string, variance?: Variance): Palette {
	if (!/^#?[0-9a-f]{6}$/i.test(color))
		throw Error("Color must be a six-digit hex value, such as 1b2cc1");
	const hex = `#${color.replace("#", "")}`;
	const { ink, shadow, accent, highlight } = hextimate(
		hex,
		themeFor(variance ?? varianceFor(hex)),
	).format({
		as: "object",
		theme: "light",
		colors: "hex",
		excludeRoles: ["base"],
	}).light;
	return { ink, shadow, accent, highlight };
}
