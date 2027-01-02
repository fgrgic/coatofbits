import { type CrestOptions, crest, parts } from "../coatofbits/src";
import { badge } from "./badge";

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

function checkLength(name: string, text: string) {
	if (text.length > maxLength)
		throw new BadRequest(`${name} can have up to ${maxLength} characters`);
	return text;
}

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
	const palette = params.get("palette");
	if (palette !== null) options.palette = checkLength("palette", palette);
	return options;
}

function scaleFrom(params: URLSearchParams, fallback: number) {
	const scale = Number(params.get("scale") ?? fallback);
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
	return checkLength("seed", seed);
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
			pathname.match(/^\/v0\/(crest|badge)\/(.+)\.(png|svg)$/) ?? [];
		if (!kind || (kind === "badge" && format === "png"))
			return respond("Not found", "text/plain; charset=utf-8", 404);
		try {
			const seed = seedFrom(path);
			const icon = crest(seed, optionsFrom(searchParams));
			if (kind === "badge") {
				if (!seed.trim())
					throw new BadRequest("a badge needs at least one visible character");
				const scale = scaleFrom(searchParams, 2);
				return respond(badge(icon, seed, scale), "image/svg+xml");
			}
			const scale = scaleFrom(searchParams, 10);
			return format === "png"
				? respond(await icon.png(scale), "image/png")
				: respond(icon.svg(scale), "image/svg+xml");
		} catch (error) {
			if (!(error instanceof BadRequest)) throw error;
			return respond(error.message, "text/plain; charset=utf-8", 400);
		}
	},
};
