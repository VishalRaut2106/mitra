# Contributing to Mitra

Thank you for contributing to Mitra! Please follow this guide so your pull request passes CI and is easy to review.

## Requirements

- [Node.js 22.13+](https://nodejs.org) and Git
- *(Optional, only if building the bundled Windows Whisper server from source)* CMake and Visual Studio Build Tools (`npm run whisper`)

## Local setup

```bash
git clone https://github.com/VishalRaut2106/mitra.git
cd mitra
npm ci
npm start            # launch Mitra in development
```

## Required checks before opening a PR

```bash
npm run test:ci                    # cross-platform test suite enforced in CI
node scripts/check-lockfile.js     # verifies package.json / package-lock.json integrity
npm run pack                       # builds unpacked app and verifies ASAR contents
```

Additional optional checks:

```bash
npm run audit:deps                 # dependency tree & npm audit verification
npm run smoke                      # smoke-test launching Electron app
```

## Important guidelines

1. **Do not bump the app version in feature/fix PRs.**
   Leave `"version"` unchanged in `package.json` and `package-lock.json`. Merging a bumped version to `main` automatically triggers [`.github/workflows/release.yml`](.github/workflows/release.yml) to build and publish a release.
2. **Keep translations complete.**
   Every string passed to `tr(...)` or UI metadata tested by `test/i18n.test.js` must have matching entries in `ko`, `zh-Hans`, and `zh-Hant` in `app/i18n.js` with identical `{placeholder}` tokens.
3. **Keep `app/` and `assets/` clean.**
   `scripts/verify-sources.js` verifies every file packaged in `app.asar` against `app/` and `assets/`. Do not leave temporary scripts, logs, or secrets inside those directories.
4. **Never commit secrets or personal credentials.**
   Keep API keys, local preference files, and personal logs out of commits.
5. **Match your commit email to your GitHub account.**
   To appear on the repository Contributors list once your PR merges to `main`, make sure `git config user.email` is a verified email on your GitHub account (or use your GitHub `@users.noreply.github.com` email).
