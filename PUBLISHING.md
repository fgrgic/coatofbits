# Publishing

## Add a change

1. If artwork changed, run `bun run build`.
2. Run `bunx changeset` and commit the file it creates.
3. Merge the PR. CI opens or updates the "chore: new release" PR.

## Release

Merge the release PR, then run from the repo root:

```sh
git switch main
git pull
bun install
bun run lint && bun run typecheck && bun run test
npm login
bunx changeset publish
git push --tags
```

`changeset publish` builds the package, publishes it to npm and creates the git tag.

Check the result with `npm view coatofbits version`. Commit `bun.lock` if `bun install` updated the version in it.

## Add a GitHub release

This step is optional. It gives each version its own badge. Set `v` to the version you published, then run:

```sh
v=0.3.0
gh release create "coatofbits@$v" --verify-tag --title "v$v" --notes '!'"[coat of bits v$v](https://coatofbits.com/v0/badge/coat%20of%20bits%20v$v.svg?palette=coatofbits&emblem=cherry&scale=2)

See the [changelog](https://github.com/fgrgic/coatofbits/blob/main/packages/coatofbits/CHANGELOG.md)."
```
