[![coat of bits](https://coatofbits.com/social.png)](https://coatofbits.com)

# coat of bits

Turn any text into a pixel art crest. Works in browsers, Node and Bun.

Try the [live generator at coatofbits.com](https://coatofbits.com).

```sh
npm install coatofbits
```

## Quick start

```ts
import { crest } from "coatofbits";

const seed = "princess-donut";
const avatar = await crest(seed).png(10);
```

This returns a transparent 320×320 PNG. The same seed gives the same crest within a release.

## Customize

Pick a base color or emblem. The seed fills in the rest.

```ts
const shield = crest(seed, { color: "#eb6039", emblem: "skull" });
```

Changing the color keeps the artwork and harmony. The accent may be lighter, darker or less saturated than the input.

## Wallpaper and terminal

```ts
const desktop = await shield.wallpaper({ name: "Princess Donut" }).png(10);
console.log(shield.terminal().join("\n"));
```

## Image URLs

Use a crest or badge without installing anything.

```md
![crest](https://coatofbits.com/v1/crest/princess-donut.png?scale=4)
![badge](https://coatofbits.com/v1/badge/my-repo-v0.1.svg?emblem=ghost&label=my-repo)
```

The seed is the file name. Crests come as `.png` or `.svg`, badges as `.svg`. Add `color`, `emblem`, `shield`, `ornament`, `pattern` or `inverted` to fix a part. Write colors without `#`. Crests also take `scale` from 1 to 16, and badges take `label`.

## More control

- Import `parts` to see valid names for `ornament`, `shield`, `emblem` and `pattern`. Set `inverted: true` to flip the pattern colors.
- Save `shield.design` and pass it back as options to keep your artwork across releases.
- Read `shield.palette`, `shield.harmony` or `shield.pixels`. For colors alone, import `createPalette` and call `createPalette("#eb6039")`.

## Contributing

See the [contributing guide](https://github.com/fgrgic/coatofbits/blob/main/CONTRIBUTING.md) for setup and artwork guidelines.

## License

[MIT](https://github.com/fgrgic/coatofbits/blob/main/LICENSE.md)
