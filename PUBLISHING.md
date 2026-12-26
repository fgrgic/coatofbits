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
