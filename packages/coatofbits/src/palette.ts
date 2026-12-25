import { convertColor, hextimate, type ThemeDefinition } from "hextimator";
import type { Palette } from "./art.js";

/** Theme knobs picked per crest, so palettes differ even when accents are close. */
export type Variance = {
	lightness: number;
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

const varianceRanges: Record<keyof Variance, [number, number]> = {
	lightness: [0.6, 0.72],
	shadowHue: [150, 210],
	highlightHue: [10, 60],
	inkHue: [267, 327],
	inkLightness: [0.206, 0.266],
	inkChroma: [0.033, 0.063],
};

export function randomVariance(random = Math.random): Variance {
	const pick = ([min, max]: [number, number]) => min + random() * (max - min);
	return {
		lightness: pick(varianceRanges.lightness),
		shadowHue: pick(varianceRanges.shadowHue),
		highlightHue: pick(varianceRanges.highlightHue),
		inkHue: pick(varianceRanges.inkHue),
		inkLightness: pick(varianceRanges.inkLightness),
		inkChroma: pick(varianceRanges.inkChroma),
	};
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
			maxChroma: 0.18,
		},
		roles: { base: { generate: "accent" } },
		tokens: [
			{ name: "ink", value: inkFor(variance) },
			{
				name: "shadow",
				value: {
					from: "base",
					lightness: -0.23,
					hue: variance.shadowHue,
					chroma: -0.04,
				},
			},
			{ name: "accent", value: { from: "base" } },
			{
				name: "highlight",
				value: {
					from: "base",
					lightness: 0.24,
					hue: variance.highlightHue,
					chroma: -0.06,
				},
			},
		],
	};
}

/** Builds the four crest colors from a six-digit hex color. */
export function createPalette(
	color: string,
	variance: Variance = defaultVariance,
): Palette {
	if (!/^#?[0-9a-f]{6}$/i.test(color))
		throw Error("Color must be a six-digit hex value, such as 1b2cc1");
	const { ink, shadow, accent, highlight } = hextimate(
		`#${color.replace("#", "")}`,
		themeFor(variance),
	).format({
		as: "object",
		theme: "light",
		colors: "hex",
		excludeRoles: ["base"],
	}).light;
	return { ink, shadow, accent, highlight };
}
