import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { crc32, inflateSync } from "node:zlib";
import type { Font, Pixels } from "../src/art.js";

export const assets = join(import.meta.dir, "../assets");

const signature = Buffer.from("89504e470d0a1a0a", "hex");
function paeth(a: number, b: number, c: number) {
	const p = a + b - c;
	const x = Math.abs(p - a),
		y = Math.abs(p - b),
		z = Math.abs(p - c);
	return x <= y && x <= z ? a : y <= z ? b : c;
}

export function readLayer(file: Buffer, name: string): Pixels {
	const invalid = () =>
		Error(
			`${name} must be a non-interlaced 32×32 RGBA PNG (8 bits per channel)`,
		);
	if (
		!file.subarray(0, 8).equals(signature) ||
		file.subarray(12, 29).toString("hex") !==
			"4948445200000020000000200806000000"
	)
		throw invalid();
	const chunks: Buffer[] = [];
	for (let offset = 8; offset < file.length; ) {
		const length = file.readUInt32BE(offset);
		const end = offset + 8 + length;
		if (
			end + 4 > file.length ||
			crc32(file.subarray(offset + 4, end)) !== file.readUInt32BE(end)
		)
			throw invalid();
		if (file.toString("ascii", offset + 4, offset + 8) === "IDAT")
			chunks.push(file.subarray(offset + 8, end));
		offset = end + 4;
	}
	const raw = inflateSync(Buffer.concat(chunks), { maxOutputLength: 32 * 129 });
	if (raw.length !== 32 * 129) throw invalid();
	const pixels: Pixels = new Map();
	for (let row = 0; row < 32; row++) {
		const start = row * 129;
		const filter = raw[start];
		if (filter > 4) throw invalid();
		for (let i = start + 1; i <= start + 128; i++) {
			const a = i > start + 4 ? raw[i - 4] : 0,
				b = row ? raw[i - 129] : 0,
				c = row && i > start + 4 ? raw[i - 133] : 0;
			raw[i] += [0, a, b, Math.floor((a + b) / 2), paeth(a, b, c)][filter];
		}
		for (let x = 0; x < 32; x++) {
			const i = start + 1 + x * 4;
			const [r, g, b, a] = raw.subarray(i, i + 4);
			if (!a) continue;
			if (a !== 255 || r !== g || r !== b || r % 85)
				throw Error(`${name} invalid pixel at ${x}, ${row}`);
			pixels.set(row * 32 + x, r / 85);
		}
	}
	if (!pixels.size) throw Error(`${name} is empty`);
	return pixels;
}

export function glyphs(source: string): Font {
	const number = (field: string) =>
		Number(source.match(new RegExp(`${field} (\\d+)`))?.[1]);
	const ascent = number("FONT_ASCENT");
	const height = ascent + number("FONT_DESCENT");
	const width = number("DWIDTH");
	const letters: Record<string, number[][]> = {};
	for (const block of source.split("STARTCHAR ")) {
		const code = Number(block.match(/ENCODING (\d+)/)?.[1]);
		const letter = String.fromCharCode(code);
		if (!/^[ -~]$/.test(letter)) continue;
		const box = block.match(/BBX (\d+) (\d+) (-?\d+) (-?\d+)/);
		if (!box) continue;
		const [, w, h, left, bottom] = box.map(Number);
		const pixels: number[][] = [];
		const rows = block.split("BITMAP\n")[1].split("\n");
		for (let y = 0; y < h; y++) {
			const bits = Number.parseInt(rows[y], 16);
			for (let x = 0; x < w; x++)
				if (bits & (128 >> x)) pixels.push([x + left, y + ascent - h - bottom]);
		}
		letters[letter] = pixels;
	}
	if (!width || width > 8 || !height || Object.keys(letters).length !== 95)
		throw Error(
			"Expected a fixed-width BDF up to 8 pixels wide with every printable ASCII character",
		);
	return { width, height, letters };
}

/** Reads every layer and font from `assets/`. */
export function readArtwork() {
	const layers: Record<string, Record<string, string>> = {};
	for (const kind of ["ornaments", "shields", "emblems"]) {
		// Sorting with the extension fixes the order that seeded designs rely on.
		const files = readdirSync(join(assets, kind))
			.filter((file) => /^[a-z0-9-]+\.png$/.test(file))
			.sort();
		if (!files.length) throw Error(`No ${kind} available`);
		layers[kind] = {};
		for (const file of files) {
			const name = file.slice(0, -4);
			const pixels = readLayer(readFileSync(join(assets, kind, file)), name);
			if (kind === "shields" && !Array.from(pixels.values()).includes(1))
				throw Error(`${name} needs a #555555 field`);
			layers[kind][name] = Array.from(
				{ length: 1024 },
				(_, i) => pixels.get(i) ?? ".",
			).join("");
		}
	}
	const fonts: Record<string, Font> = {};
	for (const file of readdirSync(join(assets, "fonts")).sort())
		if (file.endsWith(".bdf"))
			fonts[file.slice(0, -4)] = glyphs(
				readFileSync(join(assets, "fonts", file), "utf8"),
			);
	return { layers, fonts };
}
