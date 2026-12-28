// Section-local positioning: follow the viewport, with a gentle proportional
// drift. The word reaches both ends regardless of a section's actual height.
const clamp = (value, lower, upper) => Math.min(upper, Math.max(lower, value));

export function sectionWordOffset(top, sectionHeight, wordHeight, viewportHeight, reduced = false) {
  const limit = Math.max(0, sectionHeight - wordHeight);
  if (reduced) return limit / 2;
  const progress = clamp((viewportHeight - top) / Math.max(1, sectionHeight + viewportHeight), 0, 1);
  // The visible anchor drifts upward by 28% of the viewport over the complete section.
  // Unlike a fixed scroll multiplier, tall sections never outrun their decorative word.
  const anchor = viewportHeight * (.64 - .28 * progress);
  return clamp(anchor - top - wordHeight / 2, 0, limit);
}

export function fittedWordSize({fontSize, wordWidth, wordHeight, sectionWidth, sectionHeight, viewportHeight, vertical}) {
  if (!wordWidth || !wordHeight || !fontSize || !sectionWidth || !sectionHeight) return fontSize;
  const width = vertical ? sectionWidth * .72 : sectionWidth * 1.04;
  const height = Math.min(sectionHeight, viewportHeight * (vertical ? .91 : .72));
  return Math.max(1, fontSize * Math.min(width / wordWidth, height / wordHeight));
}
