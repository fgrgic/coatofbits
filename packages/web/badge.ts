import type { crest } from "../coatofbits/src";
import { svg } from "../coatofbits/src/svg";
import font from "./quanta-strike-10.json";

const letters: Record<string, string[]> = font.letters;
const plateTop = 8;
const plateHeight = 15;
const paddingLeft = 3;
const paddingRight = 4;
const digitRows = letters["0"].map((row) => row.includes("#"));
const digitTop = digitRows.indexOf(true);
const digitHeight = digitRows.lastIndexOf(true) - digitTop + 1;
const textTop = plateTop + (plateHeight - digitHeight) / 2 - digitTop;

/** Draws a crest with its text on a plate. Needs at least one visible character. */
export function badge(
	{ pixels, palette }: ReturnType<typeof crest>,
	text: string,
	scale: number,
) {
	const ink: number[][] = [];
	let cursor = 0;
	for (const letter of text) {
		const rows = letters[letter] ?? letters["?"];
		rows.forEach((row, y) => {
			for (let x = 0; x < row.length; x++)
				if (row[x] === "#") ink.push([cursor + x, y]);
		});
		cursor += rows[0].length;
	}
	const columns = ink.map(([x]) => x);
	const textRows = ink.map(([, y]) => textTop + y);
	const firstRow = Math.min(...textRows);
	const lastRow = Math.max(...textRows);
	const crestEnd = Math.max(
		...pixels.flatMap((color, i) => {
			const y = Math.floor(i / 32);
			return color && y >= firstRow && y <= lastRow ? [(i % 32) + 1] : [];
		}),
	);
	const textLeft = crestEnd + paddingLeft - Math.min(...columns);
	const width = textLeft + Math.max(...columns) + 1 + paddingRight + 1;
	const image = Array<string>(width * 32).fill("");
	for (let y = plateTop; y < plateTop + plateHeight; y++) {
		const edge = y === plateTop || y === plateTop + plateHeight - 1;
		const end = (y + 1) * width - 1;
		image.fill(edge ? palette.ink : palette.accent, y * width + 16, end);
		if (!edge) image[end] = palette.ink;
	}
	pixels.forEach((color, i) => {
		if (color) image[Math.floor(i / 32) * width + (i % 32)] = color;
	});
	for (const [x, y] of ink)
		image[(textTop + y) * width + textLeft + x] = palette.ink;
	return svg(image, scale, width);
}
