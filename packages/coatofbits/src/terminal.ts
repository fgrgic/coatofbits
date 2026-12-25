import type { Image } from "./art.js";

/** Renders an image as terminal lines, two columns per pixel, in 24-bit color. */
export function terminal(image: Image) {
	const size = Math.sqrt(image.length);
	const rgb = (hex: string) =>
		[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(";");
	return Array.from({ length: size }, (_, y) => {
		let row = "";
		let previous: string | undefined;
		for (const color of image.slice(y * size, (y + 1) * size)) {
			if (color !== previous) {
				row += color ? `\x1b[48;2;${rgb(color)}m` : "\x1b[49m";
				previous = color;
			}
			row += "  ";
		}
		return `${row}\x1b[0m`;
	});
}
