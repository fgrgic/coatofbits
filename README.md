# coat of bits

Pixel art crests from any text or color. Get the crest, a matching wallpaper and a shield for your terminal.

Runs in browsers, Node and Bun.

## Use

```ts
import {
	colorFor,
	createPalette,
	crest,
	designFor,
	png,
	terminal,
	wallpaper,
} from "coatofbits";

const palette = createPalette(colorFor("my-server"));
const design = designFor("my-server");
const image = crest(design, palette);

const file = await png(image, 10); // 320×320, transparent
const desktop = await png(wallpaper(image, palette, { name: "my-server" }), 20);
console.log(terminal(image).join("\n"));
```

1. `createPalette` also takes your own hex color, such as `eb6039`. Each hex color picks one of five repeatable color harmonies. Pass `defaultVariance` as the second argument for the original fixed settings.
2. A design is plain text: `ornament-swords shield-1 emblem-skull chevron inverted`. `parts` lists every name you can use.
3. Images are arrays of hex colors, row by row. An empty string is transparent.
4. A wallpaper is 200×200 before scaling. Set `background` to `"ink"` or `"accent"`. Names use a-z, digits and hyphens.
5. The terminal needs 24-bit color and 64 columns.

New artwork can change the design a text gives. Store the design to keep a crest.

## Develop

```sh
bun install
bun run build
bun run test
bun run typecheck
bun run lint
```

## Artwork

Run `bun run preview` to see every layer and pattern. The page updates when you save a file under `packages/coatofbits/assets/`.

Draw layers as non-interlaced 32×32 RGBA PNGs with 8 bits per channel and lowercase kebab-case filenames. Use four grays: `#000000` ink, `#555555` shadow, `#aaaaaa` accent and `#ffffff` highlight. On shields, `#555555` marks the area the pattern fills.

Run `bun run build` after changing artwork. It updates `src/art.json`, which the package reads.

## License

[MIT](LICENSE.md)
