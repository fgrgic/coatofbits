# coat of bits

Turn any text into a pixel art crest. Works in browsers, Node and Bun.

```sh
npm install coatofbits
```

## Quick start

```ts
import { crest } from "coatofbits";

const avatar = await crest("fran").png(10);
```

This returns a transparent 320×320 PNG. The same seed gives the same crest within a release.

## Customize

Pick a base color or emblem. The seed fills in the rest.

```ts
const shield = crest("fran", { color: "#eb6039", emblem: "skull" });
```

Changing the color keeps the artwork and harmony. The accent may be lighter, darker or less saturated than the input.

## Wallpaper and terminal

```ts
const desktop = await shield.wallpaper({ name: "fran" }).png(10);
console.log(shield.terminal().join("\n"));
```

## More control

- Import `parts` to see valid names for `ornament`, `shield`, `emblem` and `pattern`. Set `inverted: true` to flip the pattern colors.
- Save `shield.design` and pass it back as options to keep your artwork across releases.
- Read `shield.palette`, `shield.harmony` or `shield.pixels`. For colors alone, import `createPalette` and call `createPalette("#eb6039")`.

## Contributing

See the [contributing guide](https://github.com/fgrgic/coatofbits/blob/main/CONTRIBUTING.md) for setup and artwork guidelines.

## License

[MIT](https://github.com/fgrgic/coatofbits/blob/main/LICENSE.md)
