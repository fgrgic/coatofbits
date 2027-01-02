import type { crest } from "../coatofbits/src";
import data from "../coatofbits/src/art.json";
import { svg } from "../coatofbits/src/svg";

const font = data.fonts["6x9"];
const letters: Record<string, number[][]> = font.letters;
const plateTop = 8;
const plateHeight = 16;
const padding = 5;
const digitRows = letters["0"].map(([, y]) => y);
const digitTop = Math.min(...digitRows);
const digitHeight = Math.max(...digitRows) - digitTop + 1;
const textTop = plateTop + (plateHeight - digitHeight) / 2 - digitTop;

/** Draws a crest with its text on a plate. Needs at least one visible character. */
export function badge(
	{ pixels, palette }: ReturnType<typeof crest>,
	text: string,
	scale: number,
) {
	const ink = Array.from(text).flatMap((letter, i) =>
		(letters[letter] ?? letters["?"]).map(([x, y]) => [i * font.width + x, y]),
	);
	const columns = ink.map(([x]) => x);
	const crestEnd = Math.max(
		...pixels.flatMap((color, i) => {
			const y = Math.floor(i / 32);
			return color && y >= plateTop && y < plateTop + plateHeight
				? [(i % 32) + 1]
				: [];
		}),
	);
	const textLeft = crestEnd + padding - Math.min(...columns);
	const width = textLeft + Math.max(...columns) + 1 + padding;
	const image = Array<string>(width * 32).fill("");
	for (let y = plateTop; y < plateTop + plateHeight; y++) {
		const corner = y === plateTop || y === plateTop + plateHeight - 1;
		image.fill(palette.accent, y * width + 16, (y + 1) * width - +corner);
	}
	pixels.forEach((color, i) => {
		if (color) image[Math.floor(i / 32) * width + (i % 32)] = color;
	});
	for (const [x, y] of ink)
		image[(textTop + y) * width + textLeft + x] = palette.ink;
	return svg(image, scale, width);
}
