import type { Image } from "./art.js";

/** Encodes an image as SVG. Each pixel becomes a `scale`×`scale` square. */
export function svg(image: Image, scale = 1, width = Math.sqrt(image.length)) {
	if (!Number.isInteger(scale) || scale < 1)
		throw Error("Scale must be a positive whole number");
	const height = image.length / width;
	const shapes = new Map<string, string>();
	for (let i = 0; i < image.length; ) {
		const color = image[i];
		const start = i;
		do i++;
		while (i % width && image[i] === color);
		if (!color) continue;
		const run = `M${start % width} ${Math.floor(start / width)}h${i - start}v1h-${i - start}z`;
		shapes.set(color, (shapes.get(color) ?? "") + run);
	}
	const paths = Array.from(
		shapes,
		([color, d]) => `<path fill="${color}" d="${d}"/>`,
	).join("");
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${paths}</svg>`;
}
