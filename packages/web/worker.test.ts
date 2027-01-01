import { expect, test } from "bun:test";
import { crest } from "../coatofbits/src";
import worker from "./worker";

const get = (path: string) =>
	worker.fetch(new Request(`https://coatofbits.com${path}`));

test("crest PNG matches the package", async () => {
	const response = await get("/v1/crest/my-repo-v0.1.png?scale=2");
	expect(response.headers.get("content-type")).toBe("image/png");
	expect(await response.bytes()).toEqual(await crest("my-repo-v0.1").png(2));
});

test("crest SVG draws every pixel", async () => {
	const svg = await (await get("/v1/crest/avalon.svg")).text();
	const pixels = Array<string>(1024).fill("");
	for (const [, color, d] of svg.matchAll(/fill="(.+?)" d="(.+?)"/g))
		for (const [, x, y, width] of d.matchAll(/M(\d+) (\d+)h(\d+)/g))
			pixels.fill(color, +y * 32 + +x, +y * 32 + +x + +width);
	expect(pixels).toEqual(crest("avalon").pixels);
});

test("options override parts of the crest", async () => {
	const response = await get(
		"/v1/crest/fgrgic/crown.png?scale=1&emblem=ghost&color=eb6039&inverted=false",
	);
	const expected = crest("fgrgic/crown", {
		emblem: "ghost",
		color: "#eb6039",
		inverted: false,
	});
	expect(await response.bytes()).toEqual(await expected.png(1));
});

test("badge labels default to the seed and are escaped", async () => {
	expect(await (await get("/v1/badge/fgrgic/crown.svg")).text()).toContain(
		">fgrgic/crown</text>",
	);
	const label = encodeURIComponent('<b a="1">&\u0000');
	const svg = await (await get(`/v1/badge/crown.svg?label=${label}`)).text();
	expect(svg).toContain(">&#60;b a=&#34;1&#34;&#62;&#38;</text>");
});

test("bad input returns 400 and unknown paths return 404", async () => {
	for (const path of [
		"/v1/crest/a.png?scale=0",
		"/v1/crest/a.png?scale=17",
		"/v1/crest/a.png?scale=1.5",
		"/v1/crest/a.png?emblem=nope",
		"/v1/crest/a.png?color=red",
		"/v1/crest/a.png?inverted=1",
		"/v1/crest/%ff.png",
		`/v1/crest/${"a".repeat(129)}.png`,
		`/v1/badge/a.svg?label=${"a".repeat(129)}`,
	])
		expect((await get(path)).status, path).toBe(400);
	for (const path of ["/nope", "/v1/crest/a", "/v1/badge/a.png"])
		expect((await get(path)).status, path).toBe(404);
});
