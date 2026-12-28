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
