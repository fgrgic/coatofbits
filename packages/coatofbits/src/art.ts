export const roles = ["ink", "shadow", "accent", "highlight"] as const;
export type Palette = Record<(typeof roles)[number], string>;
/** Square image, row by row. Each pixel is a hex color, or "" when transparent. */
export type Image = string[];
export type Font = {
	width: number;
	height: number;
	letters: Record<string, number[][]>;
};

export const patterns: Record<string, (x: number, y: number) => boolean> = {
	Pale: (x) => x < 0,
	Fess: (_, y) => y < 0,
	Bend: (x, y) => x < y,
	"Bend sinister": (x, y) => x < -y,
	Quarterly: (x, y) => x < 0 !== y < 0,
	Gyronny: (x, y) => (x < 0 !== y < 0) !== Math.abs(x) < Math.abs(y),
	Paly: (x) => stripe(x),
	Barry: (_, y) => stripe(y),
	Bendy: (x, y) => stripe(x - y, 5),
	"Bendy sinister": (x, y) => stripe(x + y, 5),
	Chequy: (x, y) => stripe(x) !== stripe(y),
	Lozengy: (x, y) => stripe(x + y, 5) !== stripe(x - y, 5),
	Chevron: (x, y) => Math.abs(y - Math.abs(x) + 4) < 2,
	Chevronny: (x, y) => stripe(y - Math.abs(x)),
	Cross: (x, y) => Math.min(Math.abs(x), Math.abs(y)) < 2,
	Saltire: (x, y) => Math.abs(Math.abs(x) - Math.abs(y)) <= 2,
	"Per saltire": (x, y) => Math.abs(x) < Math.abs(y),
};
export const fields = ["Plain", ...Object.keys(patterns)];
export const fieldNames = fields.map((p) =>
	p.toLowerCase().replaceAll(" ", "-"),
);
function stripe(n: number, width = 4) {
	return Math.floor(n / width) % 2 === 0;
}

export type Pixels = Map<number, number>;

export function compose(
	ornament: Pixels,
	shield: Pixels,
	emblem: Pixels,
	pattern: string,
	inverted: boolean,
) {
	const result = new Map(ornament);
	const field = Array.from(shield).filter(([, color]) => color === 1);
	const xs = field.map(([i]) => i % 32);
	const ys = field.map(([i]) => Math.floor(i / 32));
	const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
	const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
	for (const [i, color] of shield) {
		if (color === 1 && pattern !== "Plain") {
			const accent =
				patterns[pattern]((i % 32) - cx, Math.floor(i / 32) - cy) !== inverted;
			result.set(i, accent ? 2 : 1);
		} else result.set(i, color);
	}
	for (const [i, color] of emblem) result.set(i, color);
	return result;
}

export function colorize(pixels: Pixels, palette: Palette): Image {
	if (roles.some((role) => !/^#[0-9a-f]{6}$/i.test(palette[role])))
		throw Error("Expected ink, shadow, accent and highlight colors");
	const icon = Array<string>(1024).fill("");
	for (const [i, color] of pixels) icon[i] = palette[roles[color]];
	return icon;
}
export function background(
	palette: Palette,
	icon: Image,
	accent: boolean,
	name?: string,
	font?: Font,
): Image {
	const bg = accent ? palette.accent : palette.ink;
	const fg = accent ? palette.ink : palette.highlight;
	const out = Array<string>(40000).fill(bg);
	const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
	for (let y = 0; y < 100; y++) {
		for (let x = 0; x < 100; x++) {
			const distance = Math.hypot(x - 99.5, y - 99.5) - 64;
			if (distance <= 0) continue;
			const quadrant = [0, 2, 3, 1][((y >> 2) & 1) * 2 + ((x >> 2) & 1)];
			const threshold = 4 * bayer[(y % 4) * 4 + (x % 4)] + quadrant;
			if (16 * (distance / 84) ** 2 <= threshold) continue;
			for (const row of [y, 199 - y]) {
				out[row * 200 + x] = palette.shadow;
				out[row * 200 + 199 - x] = palette.shadow;
			}
		}
	}
	const drawIcon = (top: number) => {
		icon.forEach((color, i) => {
			if (color) out[(top + Math.floor(i / 32)) * 200 + 84 + (i % 32)] = color;
		});
	};
	if (!font || name === undefined) {
		drawIcon(84);
		return out;
	}
	const { width, height, letters } = font;
	const limit = Math.floor(80 / width);
	const lines: string[] = [];
	let rest = Array.from(name, (ch) => (letters[ch] ? ch : "?")).join("");
	while (rest.length > limit) {
		const cut =
			Math.max(rest.lastIndexOf("-", limit - 1), rest.lastIndexOf(" ", limit)) +
				1 || limit;
		lines.push(rest.slice(0, cut).trim());
		rest = rest.slice(cut);
	}
	lines.push(rest.trim());
	// More lines would run off a landscape crop.
	if (lines.length > 5)
		lines.splice(4, Infinity, `${lines[4].slice(0, limit - 3)}...`);
	const top = Math.floor((200 - 35 - lines.length * height) / 2);
	drawIcon(top);
	lines.forEach((line, j) => {
		const left = Math.round(100 - (line.length * width) / 2);
		Array.from(line).forEach((ch, k) => {
			for (const [x, y] of letters[ch])
				out[(top + 35 + j * height + y) * 200 + left + k * width + x] = fg;
		});
	});
	return out;
}
