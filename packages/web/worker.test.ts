import { expect, test } from "bun:test";
import { crest } from "../coatofbits/src";
import worker from "./worker";

const get = (path: string) =>
	worker.fetch(new Request(`https://coatofbits.com${path}`));

test("crest PNG matches the package", async () => {
	const response = await get("/v0/crest/my-repo-v0.1.png?scale=2");
	expect(response.headers.get("content-type")).toBe("image/png");
	expect(await response.bytes()).toEqual(await crest("my-repo-v0.1").png(2));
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

test("badges center their text beside the crest", async () => {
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
		const filled = pixels.flatMap((color, i) =>
			color && i >= 8 * 32 && i < 24 * 32 ? [i % 32] : [],
		);
		const crestEnd = Math.max(...filled) + 1;
		const text = image.flatMap((color, i) =>
			color === palette.ink && i % width >= Math.max(crestEnd, 32)
				? [i % width]
				: [],
		);
		expect(Math.min(...text) - crestEnd, seed).toBe(5);
		expect(width - Math.max(...text) - 1, seed).toBe(5);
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
