import { watch } from "node:fs";
import { assets as dir, readArtwork } from "../scripts/artwork";
import type { Font, Palette } from "../src/art.js";
import { colorFor, createPalette, designFor } from "../src/index.js";

export type Assets = {
	items: { name: string; palette: Palette; design: string }[];
	fonts: Record<string, Font>;
	images: Record<string, [number, number][]>;
};

const root = import.meta.dir;
const bundle = await Bun.build({
	entrypoints: [`${root}/preview.ts`],
	target: "browser",
});
if (!bundle.success) throw new AggregateError(bundle.logs);
const items = ["coat-of-bits", "hextimator", "princess-fox", "mage-eagle"].map(
	(name) => ({
		name,
		palette: createPalette(colorFor(name)),
		design: designFor(name),
	}),
);
function assets(): Assets {
	const { layers, fonts } = readArtwork();
	const images: Assets["images"] = {};
	for (const [kind, files] of Object.entries(layers))
		for (const [name, pixels] of Object.entries(files))
			images[`${kind}/${name}`] = Array.from(pixels).flatMap((color, i) =>
				color === "." ? [] : [[i, Number(color)] as [number, number]],
			);
	return { items, fonts, images };
}
let revision = 0;
watch(dir, { recursive: true }, () => revision++);
const server = Bun.serve({
	hostname: "127.0.0.1",
	port: 0,
	async fetch(req) {
		const url = new URL(req.url);
		if (url.host !== server.url.host)
			return new Response(null, { status: 403 });
		switch (url.pathname) {
			case "/":
				return new Response(Bun.file(`${root}/index.html`), {
					headers: {
						"Content-Security-Policy":
							"default-src 'self'; img-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'",
					},
				});
			case "/preview.js":
				return new Response(bundle.outputs[0]);
			case "/revision":
				return Response.json(revision);
			case "/assets":
				try {
					return Response.json(assets(), {
						headers: { "Cache-Control": "no-store" },
					});
				} catch (e) {
					return new Response(String(e), { status: 500 });
				}
			default:
				return new Response(null, { status: 404 });
		}
	},
});
console.log("coat of bits preview", server.url.href);
if (!process.argv.includes("--no-open"))
	Bun.spawn([
		process.platform === "darwin"
			? "open"
			: process.platform === "win32"
				? "explorer"
				: "xdg-open",
		server.url.href,
	]);
