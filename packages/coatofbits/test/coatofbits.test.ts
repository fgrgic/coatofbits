import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
import { convertColor, parseColor } from "hextimator";
import { readArtwork } from "../scripts/artwork";
import { compose, patterns } from "../src/art.js";
import data from "../src/art.json";
import {
	colorFor,
	createPalette,
	crest,
	designFor,
	parts,
	png,
	terminal,
	varianceFor,
	wallpaper,
} from "../src/index.js";
import { randomVariance } from "../src/palette.js";
import { sha256 } from "../src/sha256.js";

test("each field has a distinct two-color design at shield size", () => {
	const designs = Object.values(patterns).map((pattern) =>
		Array.from({ length: 400 }, (_, i) =>
			Number(pattern((i % 20) - 9.5, Math.floor(i / 20) - 9.5)),
		).join(""),
	);
	expect(new Set(designs).size).toBe(designs.length);
	for (const design of designs) expect(design).toMatch(/01|10/);
});

test("captions fit the supplied bitmap font cells", () => {
	for (const [size, { width, height, letters }] of Object.entries(
		readArtwork().fonts,
	)) {
		expect(`${width}x${height}`).toBe(size);
		for (const ch of "abcdefghijklmnopqrstuvwxyz0123456789-") {
			expect(letters[ch].length).toBeGreaterThan(0);
			expect(
				letters[ch].every(
					([x, y]) => x >= 0 && x < width && y >= 0 && y < height,
				),
			).toBe(true);
		}
	}
});

test("only shield shadow pixels change with the field", () => {
	const ornament = new Map([
		[0, 1],
		[1, 1],
	]);
	const shield = new Map([
		[1, 0],
		[2, 2],
		[3, 1],
		[4, 1],
		[5, 1],
		[6, 3],
	]);
	const emblem = new Map([[5, 1]]);
	for (const [name, invert, expected] of [
		["Pale", false, [1, 0, 2, 2, 1, 1, 3]],
		["Pale", true, [1, 0, 2, 1, 2, 1, 3]],
		["Plain", true, [1, 0, 2, 1, 1, 1, 3]],
	] as const) {
		expect([
			...compose(ornament, shield, emblem, name, invert).values(),
		]).toEqual([...expected]);
	}
});

test("terminal crests use two background spaces per pixel", () => {
	const rows = terminal(crest(designFor("eb6039"), createPalette("eb6039")));
	expect(rows).toHaveLength(32);
	expect(rows.join("")).toContain("\x1b[48;2;");
	for (const row of rows) {
		expect(Bun.stripANSI(row)).toBe(" ".repeat(64));
		expect(row.endsWith("\x1b[0m")).toBe(true);
	}
});

test("every wallpaper uses only the four palette colors", () => {
	const palette = createPalette("c973ae");
	const icon = crest(designFor("c973ae"), palette);
	const colors = new Set(Object.values(palette));
	for (const background of ["ink", "accent"] as const) {
		for (const name of ["alchemist-llama", undefined]) {
			const pixels = wallpaper(icon, palette, { background, name });
			expect(pixels.every((color) => colors.has(color))).toBe(true);
			expect(pixels[0]).toBe(palette.shadow);
			const bg = palette[background];
			expect(pixels[100 * 200 + 40]).toBe(bg);
			expect(pixels[100 * 200 + 32]).toBe(bg);
			const firstTile = pixels.filter(
				(_, i) =>
					i % 200 >= 24 && i % 200 < 32 && i >= 88 * 200 && i < 96 * 200,
			);
			expect(firstTile.filter((c) => c === palette.shadow)).toHaveLength(1);
			expect(pixels[4 * 200 + 4]).toBe(palette.shadow);
			expect(pixels[4 * 200 + 5]).toBe(bg);
			expect(pixels[5 * 200 + 4]).toBe(bg);
		}
	}
});

test("the vignette reaches all four edges symmetrically", () => {
	const palette = createPalette("eb6039");
	const pixels = wallpaper([], palette);
	const at = (x: number, y: number) => pixels[y * 200 + x];
	expect(
		pixels.every(
			(color, i) =>
				color === at(199 - (i % 200), Math.floor(i / 200)) &&
				color === at(i % 200, 199 - Math.floor(i / 200)),
		),
	).toBe(true);
	expect(at(199, 96)).toBe(palette.shadow);
	expect(at(96, 199)).toBe(palette.shadow);
});

test("art.json matches the artwork in assets", () => {
	// Compares text, because key order decides which part a seed picks.
	expect(JSON.stringify(data)).toBe(JSON.stringify(readArtwork()));
});

test("sha256 matches the native hash at every padding length", () => {
	for (let n = 0; n < 200; n++) {
		const text = "é".repeat(n % 7) + "a".repeat(n);
		const hex = sha256(text)
			.map((word) => word.toString(16).padStart(8, "0"))
			.join("");
		expect(hex).toBe(createHash("sha256").update(text).digest("hex"));
	}
});

test("any text gives a repeatable color and design", () => {
	for (const text of ["fgrgic/crown", "čaj ☕", "", "#EB6039"]) {
		const color = colorFor(text);
		expect(color).toMatch(/^#[0-9a-f]{6}$/);
		expect(colorFor(text)).toBe(color);
		expect(designFor(text)).toBe(designFor(text));
		const icon = crest(designFor(text), createPalette(color));
		expect(icon).toHaveLength(1024);
		const replay = createPalette(color, varianceFor(color));
		expect(crest(designFor(text), replay)).toEqual(icon);
	}
	expect(designFor("#EB6039")).toBe(designFor("eb6039"));
});

test("seeded palettes repeat and keep the four tones distinct", () => {
	expect(createPalette("000000")).not.toEqual(createPalette("ffffff"));
	const colors = [
		"000000",
		"ffffff",
		"888888",
		"ff0000",
		"00ff00",
		"0000ff",
		...Array.from({ length: 64 }, (_, i) => colorFor(String(i))),
	];
	for (const color of colors) {
		const palette = createPalette(color);
		expect(createPalette(`#${color.replace("#", "").toUpperCase()}`)).toEqual(
			palette,
		);
		const levels = [
			palette.ink,
			palette.shadow,
			palette.accent,
			palette.highlight,
		].map((hex) => convertColor(parseColor(hex), "oklch").l);
		for (let i = 1; i < levels.length; i++)
			expect(levels[i] - levels[i - 1]).toBeGreaterThan(0.14);
	}
});

test("harmony changes the supporting colors while keeping accent and ink", () => {
	const palettes = [0.1, 0.3, 0.5, 0.7, 0.9].map((roll) => {
		const picks = [roll];
		return createPalette(
			"eb6039",
			randomVariance(() => picks.shift() ?? 0.5),
		);
	});
	expect(new Set(palettes.map((p) => p.shadow)).size).toBe(5);
	expect(new Set(palettes.map((p) => p.accent)).size).toBe(1);
	expect(new Set(palettes.map((p) => p.ink)).size).toBe(1);
});

test("invalid input gives a clear error", () => {
	const palette = createPalette("eb6039");
	const [o, s, e] = [parts.ornaments[0], parts.shields[0], parts.emblems[0]];
	for (const [design, message] of [
		["", "Invalid design"],
		[`${o} ${s} ${e} nope`, "Invalid design"],
		[`${o} ${s} ${e} pale upside-down`, "Invalid design"],
		[`${o} ${s} ${e} pale inverted extra`, "Invalid design"],
		[`toString ${s} ${e} pale`, "Unknown artwork"],
	])
		expect(() => crest(design, palette)).toThrow(message);
	expect(() => wallpaper([], palette, { name: "Not Valid" })).toThrow("name");
	expect(() => createPalette("red")).toThrow("six-digit hex");
});

test("PNG files keep every color and transparent pixel", async () => {
	const icon = crest(designFor("eb6039"), createPalette("eb6039"));
	for (const scale of [1, 10]) {
		const file = Buffer.from(await png(icon, scale));
		const chunks = new Map<string, Buffer>();
		for (let at = 8; at < file.length; ) {
			const length = file.readUInt32BE(at);
			chunks.set(
				file.toString("ascii", at + 4, at + 8),
				file.subarray(at + 8, at + 8 + length),
			);
			at += length + 12;
		}
		const [colors, alpha, body] = ["PLTE", "tRNS", "IDAT"].map(
			(type) => chunks.get(type) ?? Buffer.alloc(0),
		);
		const raw = inflateSync(body);
		const width = 32 * scale;
		expect(raw).toHaveLength(width * (width + 1));
		const decoded = Array.from({ length: width * width }, (_, i) => {
			const index = raw[Math.floor(i / width) * (width + 1) + 1 + (i % width)];
			return alpha[index]
				? `#${colors.toString("hex", index * 3, index * 3 + 3)}`
				: "";
		});
		expect(decoded).toEqual(
			decoded.map(
				(_, i) =>
					icon[
						Math.floor(i / width / scale) * 32 + Math.floor((i % width) / scale)
					],
			),
		);
	}
});
