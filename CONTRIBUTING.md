# Contributing to coat of bits

## Setup

Run these commands from the repository root with Bun.

```sh
bun install
bun run build
```

## Artwork

Run `bun run preview` to browse layers and patterns. The preview updates when you save files under `packages/coatofbits/assets/`.

Use lowercase kebab-case filenames. Save each layer as a non-interlaced 32×32 RGBA PNG with 8 bits per channel.

| Gray      | Role                           |
| --------- | ------------------------------ |
| `#000000` | Ink                            |
| `#555555` | Shadow and shield pattern area |
| `#aaaaaa` | Accent                         |
| `#ffffff` | Highlight                      |

After editing artwork, run `bun run build` to regenerate `packages/coatofbits/src/art.json`.

## Checks

```sh
bun run typecheck
bun run lint
bun run test
```
