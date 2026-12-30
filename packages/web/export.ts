import type { crest } from "../coatofbits/src";
import { png } from "../coatofbits/src/png";

export const roles = ["ink", "shadow", "accent", "highlight"] as const;
const rgb = (hex: string) =>
	[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

export function motd(
	icon: ReturnType<typeof crest>,
	name: string,
	shield: boolean,
	subtitle: string,
) {
	const clean = (s: string) =>
		Array.from(s)
			.filter((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127)
			.join("");
	const quote = (s: string) => `'${s.replaceAll("'", "'\\''")}'`;
	const strip = `${roles
		.map((role) => `\x1b[48;2;${rgb(icon.palette[role]).join(";")}m  `)
		.join("")}\x1b[0m`;
	const prefix = `${(shield ? `${icon.terminal().join("\n")}\n` : "") + strip} `;
	const sub = clean(subtitle);
	const separator = sub ? "\x1b[2m · " : "";
	const reset = sub ? "\x1b[0m" : "";
	const args = [clean(name), ...(sub ? [sub] : [])];
	const format = (
		prefix +
		"%s" +
		separator +
		(sub ? "%s" : "") +
		reset +
		"\n\n"
	)
		.replaceAll("\x1b", "\\033")
		.replaceAll("\n", "\\n");
	return {
		raw: `${prefix + args[0] + separator + sub + reset}\n\n`,
		command: `printf '${format}' ${args.map(quote).join(" ")} | sudo tee /etc/motd >/dev/null`,
	};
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
