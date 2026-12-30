import { expect, test } from "bun:test";
import { crest } from "../coatofbits/src";
import { avatarPng, motd, motdFile, paletteFile, roles } from "./export";

const icon = crest("avalon");
test("MOTD prints only the shield and seed", () => {
	for (const [seed, expected] of [
		["tsar-pie", "tsar-pie"],
		["a'b\n\\%s", "a'b\\%s"],
	]) {
		const result = Bun.spawnSync(["/bin/sh", "-c", motd(icon, seed)]);
		expect(result.stdout.toString()).toBe(motdFile(icon, seed));
		expect(motdFile(icon, seed)).toBe(
			`${icon.terminal().join("\n")}\n${expected}\n\n`,
		);
	}
});
test("palette formats preserve four roles", () => {
	const colors = roles.map((role) => icon.palette[role]);
	const ase = paletteFile(colors, "ase") as Uint8Array;
	const data = new DataView(ase.buffer);
	expect(data.getUint32(8)).toBe(4);
	let offset = 12;
	for (const role of roles) {
		const length = data.getUint32(offset + 2);
		expect(data.getUint16(offset + 6)).toBe(role.length + 1);
		offset += 6 + length;
	}
	expect(offset).toBe(ase.length);
	for (const format of ["hex", "txt", "pal", "gpl"]) {
		expect(String(paletteFile(colors, format)).trim().split("\n")).toHaveLength(
			{ pal: 7, gpl: 8 }[format] ?? 4,
		);
	}
});

test("avatar transparency only affects the exported background", async () => {
	const original = icon.pixels.slice();
	for (const background of [
		"",
		icon.palette.ink,
		icon.palette.shadow,
		icon.palette.accent,
	]) {
		const bytes = Buffer.from(await avatarPng(icon.pixels, background));
		const offset = bytes.indexOf("tRNS");
		expect(offset).toBeGreaterThan(0);
		const alpha = bytes.subarray(
			offset + 4,
			offset + 4 + bytes.readUInt32BE(offset - 4),
		);
		expect(alpha.includes(0)).toBe(background === "");
		expect(icon.pixels).toEqual(original);
	}
});
