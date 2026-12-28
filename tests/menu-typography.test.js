import test from 'node:test';
import assert from 'node:assert/strict';
import { fitMenuSizes } from '../src/menu-typography.js';

const rows = (width, compact) => {
  const ratios = compact ? [2.6, 6.0, 5.9, 5.3, 5.2, 5.5, 5.1] : [2.6, 12, 9, 8.7, 5.2, 5.5, 5.1];
  return ratios.map((ratio, i) => ({
    widthLimit: width * .985 / ratio,
    lines: compact && i >= 1 && i <= 3 ? 2 : 1,
    lineHeight: .98, padding: 6, minHeight: 44,
  }));
};
const used = (items, sizes, gap) => sizes.reduce((sum, size, i) =>
  sum + Math.max(items[i].minHeight, size * items[i].lines * items[i].lineHeight + items[i].padding), (items.length - 1) * gap);

for (const [width, height, compact] of [[296, 485, true], [366, 640, true], [1368, 710, false]]) {
  test('maximizes menu scale at ' + width + ' x ' + height, () => {
    const items = rows(width, compact), gap = 5;
    const sizes = fitMenuSizes({items, availableHeight: height, gap});
    assert.equal(sizes.length, 7);
    assert.ok(sizes.every((size, i) => size > 28 && size <= items[i].widthLimit));
    assert.ok(used(items, sizes, gap) <= height);
    assert.ok(height - used(items, sizes, gap) < 1);
  });
}
test('short screens can scroll instead of shrinking below readable size', () => {
  const items = rows(296, true);
  const sizes = fitMenuSizes({items, availableHeight: 180, gap: 5});
  assert.ok(sizes.every(size => size === 24));
  assert.ok(used(items, sizes, 5) > 180);
});

test('decorative dividers fit alongside all seven links without shrinking them unnecessarily', () => {
  const items = rows(366, true), gap = 1, availableHeight = 640;
  const dividerHeights = Array(6).fill(13);
  const sizes = fitMenuSizes({items, availableHeight, gap, dividerHeights});
  const actual = used(items, sizes, gap) + dividerHeights.reduce((sum, h) => sum + h + gap, 0);
  assert.ok(sizes.every(size => size > 40));
  assert.ok(actual <= availableHeight);
  assert.ok(availableHeight - actual < 1);
});
