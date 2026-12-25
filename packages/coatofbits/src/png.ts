import type { Image } from "./art.js";

const table = Uint32Array.from({ length: 256 }, (_, n) => {
	for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
	return n;
});
function crc32(bytes: Uint8Array) {
	let crc = -1;
	for (const byte of bytes) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8);
	return ~crc;
}

function chunk(type: string, data = new Uint8Array()) {
	const result = new Uint8Array(data.length + 12);
	const view = new DataView(result.buffer);
	view.setUint32(0, data.length);
	result.set(new TextEncoder().encode(type), 4);
	result.set(data, 8);
	view.setInt32(result.length - 4, crc32(result.subarray(4, -4)));
	return result;
}

/** Encodes an image as PNG. Each pixel becomes a `scale`×`scale` square. */
export async function png(image: Image, scale = 1) {
	if (!Number.isInteger(scale) || scale < 1)
		throw Error("Scale must be a positive whole number");
	const size = Math.sqrt(image.length);
	const width = size * scale;
	const palette = [...new Set(image)];
	const indices = new Map(palette.map((color, i) => [color, i]));
	const header = new Uint8Array(13);
	const view = new DataView(header.buffer);
	view.setUint32(0, width);
	view.setUint32(4, width);
	header[8] = 8;
	header[9] = 3;
	const raw = new Uint8Array(width * (width + 1));
	for (let y = 0; y < size; y++) {
		const start = y * scale * (width + 1);
		const row = raw.subarray(start, start + width + 1);
		for (let x = 0; x < size; x++)
			row.fill(
				indices.get(image[y * size + x]) ?? 0,
				1 + x * scale,
				1 + (x + 1) * scale,
			);
		for (let i = 1; i < scale; i++) raw.set(row, start + i * row.length);
	}
	const compressed = await new Response(
		new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate")),
	).arrayBuffer();
	const chunks = [
		Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
		chunk("IHDR", header),
		chunk(
			"PLTE",
			Uint8Array.from(
				palette.flatMap((color) =>
					[1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16) || 0),
				),
			),
		),
		chunk(
			"tRNS",
			Uint8Array.from(palette, (color) => (color ? 255 : 0)),
		),
		chunk("IDAT", new Uint8Array(compressed)),
		chunk("IEND"),
	];
	const file = new Uint8Array(chunks.reduce((sum, c) => sum + c.length, 0));
	let offset = 0;
	for (const part of chunks) {
		file.set(part, offset);
		offset += part.length;
	}
	return file;
}
