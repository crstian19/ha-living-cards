import { expect, test } from 'bun:test';
import path from 'node:path';

const root = path.resolve(import.meta.dir, '../..');

// The release changes package.json and this line of dist/ on its own, without a build.
// If they stop matching, the release pull request fails the check of the bundle.
test('the bundle says its version on a line that the release can update', async () => {
  const { version } = await Bun.file(path.join(root, 'package.json')).json();
  const [first] = (await Bun.file(path.join(root, 'dist/ha-living-cards.js')).text()).split('\n');
  expect(first).toBe(`console.info('Living Cards ${version}'); // x-releaser-pleaser-version`);
});
