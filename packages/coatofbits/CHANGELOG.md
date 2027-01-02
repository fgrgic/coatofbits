# coatofbits

## 0.3.0

### Minor Changes

- 149802d: Draw wallpaper captions in Quanta Strike and accept any text as `name`. Captions take up to five lines.
- 149802d: Add `svg()` export and a `palette` option that lets different seeds share their colors.

### Patch Changes

- 8b06571: add two new shields

## 0.2.1

### Patch Changes

- a44a453: add new emblem and ornament artwork
- 5c03901: update emblem-acorn artwork

## 0.2.0

### Minor Changes

- bdf6708: Removes the non-deterministic color variance. Everything becomes seeded.
- bcfe85c: Call `crest(seed, options)` to generate a crest. Use its `.png()`, `.wallpaper()` and `.terminal()` methods for output. Read `.design` and `.palette` for the selected artwork and colors.

  The seed now determines harmony even with a custom base color. Use short emblem and ornament names such as `skull` and `laurel`. The package exports `crest`, `createPalette` and `parts` at runtime.

## 0.1.3

### Patch Changes

- 27f4e93: Add more variance to palette generation by using harmonies (analogue, monochrome, complementary, etc.)
- cf10cc6: Replace dart, dynamite and tiara with acorn, bomb and gem. Refine flame, sickle, slingshot and thunder.

## 0.1.2

### Patch Changes

- 155a2c2: - add coffee, dart, egg, feather, potion, thunder, sickle, and slingshot emblems.
  - update swords ornament and key emblem

## 0.1.1

### Patch Changes

- ab373ee: Add chili and flame emblems and redraw the key emblem. Some texts now give a different crest.
