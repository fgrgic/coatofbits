import { expect, test } from "bun:test";
import { crest } from "../coatofbits/src";
import { imageUrl, markdown } from "./image-url";
import worker from "./worker";

const get = (path: string) =>
	worker.fetch(new Request(`https://coatofbits.com${path}`));

test("crest PNG matches the package", async () => {
	const response = await get("/v0/crest/my-repo-v0.1.png?scale=2");
	expect(response.headers.get("content-type")).toBe("image/png");
	expect(await response.bytes()).toEqual(await crest("my-repo-v0.1").png(2));
});

test("images start at scale 1", async () => {
	for (const path of [
		"crest/avalon.svg",
		"crest/avalon.png",
		"badge/avalon.svg",
	])
		expect(await (await get(`/v0/${path}`)).bytes(), path).toEqual(
			await (await get(`/v0/${path}?scale=1`)).bytes(),
		);
});

test("crest SVG draws every pixel", async () => {
	const svg = await (await get("/v0/crest/avalon.svg")).text();
	const pixels = Array<string>(1024).fill("");
	for (const [, color, d] of svg.matchAll(/fill="(.+?)" d="(.+?)"/g))
		for (const [, x, y, width] of d.matchAll(/M(\d+) (\d+)h(\d+)/g))
			pixels.fill(color, +y * 32 + +x, +y * 32 + +x + +width);
	expect(pixels).toEqual(crest("avalon").pixels);
});

test("options override parts of the crest", async () => {
	const response = await get(
		"/v0/crest/fgrgic/crown.png?scale=1&emblem=ghost&color=eb6039&palette=my-repo&inverted=false",
	);
	const expected = crest("fgrgic/crown", {
		emblem: "ghost",
		color: "#eb6039",
		palette: "my-repo",
		inverted: false,
	});
	expect(await response.bytes()).toEqual(await expected.png(1));
});

test("badges fit their text inside an ink outline", async () => {
	for (const seed of ["fgrgic/crown", "my-repo v0.1", "iii", "A~é"]) {
		const svg = await (
			await get(`/v0/badge/${encodeURIComponent(seed)}.svg?scale=1`)
		).text();
		const { pixels, palette } = crest(seed);
		const width = Number(svg.match(/width="(\d+)"/)?.[1]);
		const image = Array<string>(width * 32).fill("");
		for (const [, color, d] of svg.matchAll(/fill="(.+?)" d="(.+?)"/g))
			for (const [, x, y, run] of d.matchAll(/M(\d+) (\d+)h(\d+)/g))
				image.fill(color, +y * width + +x, +y * width + +x + +run);
		const at = (x: number, y: number) => image[y * width + x];
		for (let x = 32; x < width - 1; x++)
			expect([at(x, 8), at(x, 22)], seed).toEqual([palette.ink, palette.ink]);
		for (let y = 9; y < 22; y++)
			expect(at(width - 1, y), seed).toBe(palette.ink);
		expect([at(width - 1, 8), at(width - 1, 22)], seed).toEqual(["", ""]);
		const text: number[][] = [];
		for (let y = 9; y < 22; y++)
			for (let x = 16; x < width - 1; x++)
				if (at(x, y) === palette.ink && (x > 31 || !pixels[y * 32 + x]))
					text.push([x, y]);
		const columns = text.map(([x]) => x);
		const rows = text.map(([, y]) => y);
		const beside = pixels.flatMap((color, i) => {
			const y = Math.floor(i / 32);
			return color && y >= Math.min(...rows) && y <= Math.max(...rows)
				? [i % 32]
				: [];
		});
		expect(Math.min(...columns) - Math.max(...beside) - 1, seed).toBe(3);
		expect(width - 1 - Math.max(...columns) - 1, seed).toBe(4);
		expect(Math.max(...rows), seed).toBeLessThan(21);
	}
});

test("versions share a palette, emblem and pattern", () => {
	const fixed = {
		palette: "my-repo",
		emblem: "ghost",
		pattern: "chequy",
		inverted: false,
	};
	const [a, b] = ["v0.1", "v0.2"].map((v) => crest(`my-repo ${v}`, fixed));
	expect(a.palette).toEqual(crest("my-repo").palette);
	expect(b.palette).toEqual(a.palette);
	expect(b.design).not.toEqual(a.design);
});

test("bad input returns 400 and unknown paths return 404", async () => {
	for (const path of [
		"/v0/crest/a.png?scale=0",
		"/v0/crest/a.png?scale=17",
		"/v0/crest/a.png?scale=1.5",
		"/v0/crest/a.png?emblem=nope",
		"/v0/crest/a.png?color=red",
		"/v0/crest/a.png?inverted=1",
		"/v0/crest/%ff.png",
		`/v0/crest/${"a".repeat(129)}.png`,
		`/v0/crest/a.svg?palette=${"a".repeat(129)}`,
		"/v0/badge/%20.svg",
		"/v0/badge/a.svg?scale=0",
	])
		expect((await get(path)).status, path).toBe(400);
	for (const path of [
		"/nope",
		"/v1/crest/a.png",
		"/v0/crest/a",
		"/v0/badge/a.png",
	])
		expect((await get(path)).status, path).toBe(404);
});

test("built URLs return the crest for their seed", async () => {
	for (const seed of ["fgrgic/crown", "a (b) [c]?#&%", "Zoë 🦊", ".."]) {
		const url = imageUrl("crest", "svg", seed, {
			scale: "2",
			palette: "a & b",
			emblem: "ghost",
		});
		const expected = crest(seed, { palette: "a & b", emblem: "ghost" });
		const response = await worker.fetch(new Request(url));
		expect(await response.text(), seed).toBe(expected.svg(2));
		expect(url).not.toMatch(/[()\s]/);
	}
	expect(markdown("a [b]", "u")).toBe("![a \\[b\\]](u)");
});
