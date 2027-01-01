import { type CrestOptions, crest, parts } from "../coatofbits/src";

const choices = {
	emblem: parts.emblems,
	shield: parts.shields,
	ornament: parts.ornaments,
	pattern: parts.patterns,
	inverted: ["true", "false"],
};
const maxLength = 128;
const maxScale = 16;

class BadRequest extends Error {}

function optionsFrom(params: URLSearchParams): CrestOptions {
	const options: Record<string, string | boolean> = {};
	for (const [key, allowed] of Object.entries(choices)) {
		const value = params.get(key);
		if (value === null) continue;
		if (!allowed.includes(value))
			throw new BadRequest(`${key} must be one of: ${allowed.join(", ")}`);
		options[key] = key === "inverted" ? value === "true" : value;
	}
	const color = params.get("color");
	if (color !== null) {
		if (!/^#?[0-9a-f]{6}$/i.test(color))
			throw new BadRequest(
				"color must be a six-digit hex value, such as eb6039",
			);
		options.color = color;
	}
	return options;
}

function scaleFrom(params: URLSearchParams) {
	const scale = Number(params.get("scale") ?? 10);
	if (!Number.isInteger(scale) || scale < 1 || scale > maxScale)
		throw new BadRequest(`scale must be a whole number from 1 to ${maxScale}`);
	return scale;
}

function seedFrom(path: string) {
	let seed: string;
	try {
		seed = decodeURIComponent(path);
	} catch {
		throw new BadRequest("seed is not valid URL encoding");
	}
	if (seed.length > maxLength)
		throw new BadRequest(`seed can have up to ${maxLength} characters`);
	return seed;
}

function paths(pixels: string[]) {
	const shapes = new Map<string, string>();
	for (let i = 0; i < pixels.length; ) {
		const color = pixels[i];
		const start = i;
		do i++;
		while (i % 32 && pixels[i] === color);
		if (!color) continue;
		const run = `M${start % 32} ${Math.floor(start / 32)}h${i - start}v1h-${i - start}z`;
		shapes.set(color, (shapes.get(color) ?? "") + run);
	}
	return Array.from(
		shapes,
		([color, d]) => `<path fill="${color}" d="${d}"/>`,
	).join("");
}

function escapeXml(text: string) {
	return text
		.toWellFormed()
		.replace(/[\p{Cc}\uFFFE\uFFFF]/gu, "")
		.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
}

function crestSvg(icon: ReturnType<typeof crest>, scale: number) {
	const size = 32 * scale;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32" shape-rendering="crispEdges">${paths(icon.pixels)}</svg>`;
}

function badgeSvg(icon: ReturnType<typeof crest>, label: string) {
	const { ink, highlight } = icon.palette;
	const textWidth = Array.from(label).length * 7;
	const width = textWidth + 52;
	const text = escapeXml(label);
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="32" viewBox="0 0 ${width} 32" role="img" aria-label="${text}"><path fill="${ink}" d="M16 6h${width - 16}v20h-${width - 16}z"/><g shape-rendering="crispEdges">${paths(icon.pixels)}</g><text x="42" y="20" fill="${highlight}" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="12" textLength="${textWidth}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${text}</text></svg>`;
}

function respond(body: BodyInit, type: string, status = 200) {
	return new Response(body, {
		status,
		headers: {
			"Access-Control-Allow-Origin": "*",
			"Cache-Control": status === 200 ? "public, max-age=86400" : "no-store",
			"Content-Security-Policy": "default-src 'none'",
			"Content-Type": type,
			"X-Content-Type-Options": "nosniff",
		},
	});
}

export default {
	async fetch(request: Request) {
		const { pathname, searchParams } = new URL(request.url);
		const [, kind, path, format] =
			pathname.match(/^\/v1\/(crest|badge)\/(.+)\.(png|svg)$/) ?? [];
		if (!kind || (kind === "badge" && format === "png"))
			return respond("Not found", "text/plain; charset=utf-8", 404);
		try {
			const seed = seedFrom(path);
			const icon = crest(seed, optionsFrom(searchParams));
			if (kind === "badge") {
				const label = searchParams.get("label") ?? seed;
				if (label.length > maxLength)
					throw new BadRequest(`label can have up to ${maxLength} characters`);
				return respond(badgeSvg(icon, label), "image/svg+xml");
			}
			const scale = scaleFrom(searchParams);
			return format === "png"
				? respond(await icon.png(scale), "image/png")
				: respond(crestSvg(icon, scale), "image/svg+xml");
		} catch (error) {
			if (!(error instanceof BadRequest)) throw error;
			return respond(error.message, "text/plain; charset=utf-8", 400);
		}
	},
};
