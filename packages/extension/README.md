## Commands

To build the production code, run

```bash
pnpm install --frozen-lockfile
pnpm run build-release
```

## Operating system & environment

The published builds come from GitHub Actions (`extension-publish.yml`), with this environment. Others are likely to work as well.

Node.js 24 (`devEngines` in the root `package.json`)
pnpm (the `packageManager` version in the root `package.json`)
Ubuntu (GitHub Actions `ubuntu-latest`)

## Extension store info (for Chrome and Firefox extension stores)

### Short description (forced < 132 characters by Chrome Web Store)

[The short extension description is in the "description" field of the manifest.json file](/packages/extension/public/manifest.json)

### Long description (recommended < 250 characters by Firefox Add-ons)

```
KurssiKone seamlessly integrates with Sisu (the Finnish student information system) used by Aalto University.

Features:
- Course reviews by students
- Custom timeline view
- Past exams for courses
```

### Screenshots

Screenshots are in Chrome mandatory size of 1,280 x 800 px. Firefox would reccomend 2400 x 1800px.

![Example 1](../../example_1.jpg)

![Example 2](../../example_2.jpg)

![Example 3](../../example_3.jpg)
