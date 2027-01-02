[![coat of bits](https://coatofbits.com/social.png)](https://coatofbits.com)

# coat of bits

![coatofbits](https://coatofbits.com/v0/badge/coat%20of%20bits.svg?palette=coatofbits&emblem=cherry&scale=2)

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

Use `palette` to share colors between seeds:

```ts
crest("my-repo v0.1", { palette: "my-repo" });
crest("my-repo v0.2", { palette: "my-repo" });
```

Use `.svg(10)` in place of `.png(10)` for an SVG string.

## Wallpaper and terminal

```ts
const desktop = await shield.wallpaper({ name: "Princess Donut" }).png(10);
console.log(shield.terminal().join("\n"));
```

## Image URLs

Use a crest or README badge without installing anything.

```md
![crest](https://coatofbits.com/v0/crest/princess-donut.png?scale=4)
![my-repo v0.1](https://coatofbits.com/v0/badge/my-repo%20v0.1.svg?palette=my-repo&emblem=ghost&scale=2)
```

- Put any text before `.svg`. Write a space as `%20`.
- Use `scale` to change the size, from 1 to 16.
- Reuse `palette` and `emblem` to make a matching set, such as one badge per release.

See the [API page](https://coatofbits.com/api) for every option. Crests may change while the API is `v0`.

## More control

- Import `parts` to see valid names for `ornament`, `shield`, `emblem` and `pattern`. Set `inverted: true` to flip the pattern colors.
- Save `shield.design` and pass it back as options to keep your artwork across releases.
- Read `shield.palette`, `shield.harmony` or `shield.pixels`. For colors alone, import `createPalette` and call `createPalette("#eb6039")`.

## Contributing

See the [contributing guide](https://github.com/fgrgic/coatofbits/blob/main/CONTRIBUTING.md) for setup and artwork guidelines.

## License

[MIT](https://github.com/fgrgic/coatofbits/blob/main/LICENSE.md). Wallpaper captions use [Quanta Strike](https://dithernaut.com) under the [SIL Open Font License](https://github.com/fgrgic/coatofbits/blob/main/packages/coatofbits/OFL.txt).
