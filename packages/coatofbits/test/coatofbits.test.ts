import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
import { convertColor, parseColor } from "hextimator";
import { readArtwork } from "../scripts/artwork";
import { compose, patterns } from "../src/art.js";
import data from "../src/art.json";
import { colorFor, wallpaper } from "../src/design.js";
import { createPalette, crest, parts } from "../src/index.js";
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
	const rows = crest("eb6039").terminal();
	expect(rows).toHaveLength(32);
	expect(rows.join("")).toContain("\x1b[48;2;");
	for (const row of rows) {
		expect(Bun.stripANSI(row)).toBe(" ".repeat(64));
		expect(row.endsWith("\x1b[0m")).toBe(true);
	}
});

test("every wallpaper uses only the four palette colors", () => {
	const icon = crest("c973ae");
	const { palette } = icon;
	const colors = new Set(Object.values(palette));
	for (const background of ["ink", "accent"] as const) {
		for (const name of ["alchemist-llama", undefined]) {
			const pixels = icon.wallpaper({ background, name }).pixels;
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

test("captions accept any text and stay inside a landscape crop", () => {
	const icon = crest("seed");
	const draw = (name?: string) => icon.wallpaper({ name }).pixels;
	expect(draw("Zoë 🦊")).toEqual(draw("Zo? ?"));
	expect(draw("Princess Donut")).not.toEqual(draw("princess donut"));
	const plain = draw();
	for (const name of ["a".repeat(128), "W ".repeat(64), "ab-".repeat(42)]) {
		const pixels = draw(name);
		expect(pixels).toHaveLength(40000);
		expect(pixels.slice(0, 46 * 200)).toEqual(plain.slice(0, 46 * 200));
		expect(pixels.slice(154 * 200)).toEqual(plain.slice(154 * 200));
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

test("a seed reproduces the artwork, harmony and pixels across color overrides", async () => {
	const harmonies = new Set<string>();
	for (const seed of [
		"fgrgic/crown",
		"čaj",
		"",
		"#EB6039",
		"fran",
		"my-seed",
	]) {
		const original = crest(seed);
		const orange = crest(seed, { color: "#eb6039" });
		const replay = crest(seed, { color: "eb6039" });
		expect(orange.design).toEqual(original.design);
		expect(orange.harmony).toBe(original.harmony);
		expect(orange.palette.ink).toBe(original.palette.ink);
		expect(orange.palette.accent).not.toBe(original.palette.accent);
		expect(orange.pixels).toHaveLength(1024);
		expect(replay.pixels).toEqual(orange.pixels);
		expect(await replay.png()).toEqual(await orange.png());
		harmonies.add(orange.harmony);
	}
	expect(harmonies.size).toBeGreaterThan(1);
	expect(crest("#EB6039").pixels).toEqual(crest("eb6039").pixels);
});

test("part overrides preserve other choices and wallpaper exports as PNG", async () => {
	const original = crest("fran");
	const custom = crest("fran", { emblem: "skull" });
	expect(parts.emblems).toContain("skull");
	expect(custom.design).toEqual({ ...original.design, emblem: "skull" });
	expect(custom.palette).toEqual(original.palette);
	const design = {
		shield: parts.shields[0],
		ornament: parts.ornaments[0],
		emblem: "skull",
		pattern: "chevron",
		inverted: false,
	};
	expect(crest("fran", design).design).toEqual(design);
	const file = await custom.wallpaper({ name: "fran" }).png(2);
	expect(new DataView(file.buffer).getUint32(16)).toBe(400);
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
	for (const options of [
		{ shield: "toString" },
		{ emblem: "nope" },
		{ ornament: "nope" },
	])
		expect(() => crest("seed", options)).toThrow("Unknown artwork");
	expect(() => crest("seed", { pattern: "nope" })).toThrow("Unknown pattern");
	expect(() => crest("seed", { color: "red" })).toThrow("six-digit hex");
	expect(() => createPalette("red")).toThrow("six-digit hex");
});

test("PNG files keep every color and transparent pixel", async () => {
	const icon = crest("eb6039");
	for (const scale of [1, 10]) {
		const file = Buffer.from(await icon.png(scale));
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
					icon.pixels[
						Math.floor(i / width / scale) * 32 + Math.floor((i % width) / scale)
					],
			),
		);
	}
});
