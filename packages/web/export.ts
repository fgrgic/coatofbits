import type { crest } from "../coatofbits/src";
import { png } from "../coatofbits/src/png";

export const roles = ["ink", "shadow", "accent", "highlight"] as const;
const rgb = (hex: string) =>
	[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

function cleanSeed(name: string) {
	return Array.from(name)
		.filter((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127)
		.join("");
}

export function motdFile(icon: ReturnType<typeof crest>, name: string) {
	return `${icon.terminal().join("\n")}\n${cleanSeed(name)}\n\n`;
}

export function motd(icon: ReturnType<typeof crest>, name: string) {
	const seed = cleanSeed(name).replaceAll("'", "'\\''");
	const shield = icon.terminal().join("\\n").replaceAll("\x1b", "\\033");
	return `printf '${shield}\\n%s\\n\\n' '${seed}'`;
}

function ase(colors: string[]) {
	const bytes: number[] = [];
	const word = (n: number) => bytes.push(n >> 8, n & 255);
	const long = (n: number) => {
		word(n >>> 16);
		word(n);
	};
	bytes.push(65, 83, 69, 70);
	word(1);
	word(0);
	long(colors.length);
	colors.forEach((color, i) => {
		const name = roles[i];
		word(1);
		long(20 + 2 * (name.length + 1));
		word(name.length + 1);
		for (const c of name) word(c.charCodeAt(0));
		word(0);
		bytes.push(82, 71, 66, 32);
		for (const value of rgb(color)) {
			const buffer = new DataView(new ArrayBuffer(4));
			buffer.setFloat32(0, value / 255);
			bytes.push(...new Uint8Array(buffer.buffer));
		}
		word(2);
	});
	return new Uint8Array(bytes);
}

export function paletteFile(colors: string[], format: string) {
	const rows = colors.map((c) => rgb(c).join(" "));
	switch (format) {
		case "ase":
			return ase(colors);
		case "gpl":
			return [
				"GIMP Palette",
				"Name: Coat of Bits",
				"Columns: 4",
				"#",
				...rows.map((row, i) => `${row} ${roles[i]}`),
				"",
			].join("\n");
		case "pal":
			return ["JASC-PAL", "0100", "4", ...rows, ""].join("\r\n");
		case "txt":
			return colors.map((c) => `FF${c.slice(1).toUpperCase()}\r\n`).join("");
		default:
			return colors.map((c) => `${c.slice(1)}\n`).join("");
	}
}

export function avatarPng(pixels: string[], background: string) {
	return png(
		pixels.map((pixel) => pixel || background),
		16,
	);
}
