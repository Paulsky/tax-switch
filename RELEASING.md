# Building and releasing

Use Node.js 24 (see `.nvmrc`). With nvm installed, run `nvm use`, then `npm ci`.
Node selection is explicit; npm scripts work on Windows and Linux without PowerShell hooks.

## Build a plugin zip locally

```sh
npm run plugin-zip
```

Creates `tax-switch-for-woocommerce.zip` with one `tax-switch-for-woocommerce/` root directory,
ready to install in WordPress. No renaming or manual cleanup is needed.
This command rebuilds the production assets before packaging, including generated asset metadata.
The archive includes plugin code, assets, translations, `README.txt`, the license,
and the Playground blueprint.
Markdown, npm dependencies, release scripts, and Git files are excluded.
Documentation remains in the repository.

`npm run deploy` formats the project and creates the same archive. It does not publish a release.
A local zip is optional when GitHub Actions will build the release.

## Prepare a version

Use a new stable version in the form `X.Y.Z`:

```sh
npm run version:set -- 1.8.5
```

This updates `package.json`, both root version fields in `package-lock.json`,
the plugin header, the plugin version constant, and the `README.txt` stable tag.
It also updates both source `block.json` versions; the next build copies them into the archive.
It does not create a commit, tag, release, or changelog text.

Add the release changes to `CHANGELOG.md` and the `README.txt` changelog.
Use the existing `## [X.Y.Z] - YYYY-MM-DD` heading format in `CHANGELOG.md`.
Then validate and format the release:

```sh
npm ci
npm run format
npm run release-notes -- v1.8.5
npm run plugin-zip
```

The version check rejects mismatching tags, inconsistent versions, and missing changelog entries.
Inspect or install the local zip when testing the packaged plugin.

## Publish a GitHub release

Review and stage the intended changes, including the new workflow and scripts when first adding automation.
Check `git diff --cached`, then run each command only after the previous one succeeds:

```sh
git commit -m "Prepare release 1.8.5"
git push origin master
git tag v1.8.5
git push origin v1.8.5
```

Replace the example version and commit message with your release. The tag must point to the commit
containing the release changes, scripts, and workflow. A commit or branch push alone does not publish.

The **Release plugin** workflow validates versions and release notes, installs dependencies,
builds the zip, and checks PHP syntax including generated asset files. It creates a GitHub release
using the matching `CHANGELOG.md` section and attaches `tax-switch-for-woocommerce.zip`.
Check the run in **Actions** and download the installable zip from **Releases**.

GitHub Actions must be enabled. The built-in `GITHUB_TOKEN` supplies release permissions;
no extra secret is needed. Re-running the workflow replaces the zip on an existing release
without changing its release notes. Use a new version for changes to an already published release.

If a run fails, inspect its logs. A re-run uses the original tagged commit; a fix on `master`
is not included until the release tag points to that fix. Prefer a new version tag for a new release.

## Deploy to WordPress.org SVN

After the `release` job succeeds, the `deploy-wp-org` job unpacks `tax-switch-for-woocommerce.zip`
from the GitHub release and deploys it to WordPress.org SVN (`trunk` and `tags/X.Y.Z`) using
`10up/action-wordpress-plugin-deploy`. Existing WordPress.org SVN `assets/` are left untouched.

Configure these GitHub Actions secrets once (either as repository secrets or inside the `wordpress-org` environment):

- `SVN_USERNAME`: your WordPress.org username
- `SVN_PASSWORD`: your WordPress.org password

Optional: add yourself as a required reviewer on the `wordpress-org` environment in GitHub repository settings
if you want a one-click approval gate before SVN commits.

To deploy an already published GitHub release tag (or test with a dry run), open **Actions → Release plugin → Run workflow**,
enter the tag (for example `v1.8.5`), and optionally check **Dry run**.
