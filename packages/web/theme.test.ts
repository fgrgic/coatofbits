import { expect, test } from "bun:test";
import { roles } from "./export";

test("page styles only use crest colors and the selected foreground and background", async () => {
	const css = await Bun.file(`${import.meta.dir}/site.css`).text();
	const tokens = Array.from(
		css.matchAll(/var\(--([a-z-]+)\)/g),
		(match) => match[1],
	);
	const allowed = new Set([
		...roles,
		"foreground",
		"background",
		"qs-px",
		"qs-zoom",
		"cell",
	]);
	expect(tokens.filter((token) => !allowed.has(token))).toEqual([]);
	expect(css).not.toMatch(/#[a-f0-9]{3,8}\b|light-dark\(|color-mix\(/i);
});
