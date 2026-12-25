import { join } from "node:path";
import { readArtwork } from "./artwork";

await Bun.write(
	join(import.meta.dir, "../src/art.json"),
	`${JSON.stringify(readArtwork(), null, "\t")}\n`,
);
