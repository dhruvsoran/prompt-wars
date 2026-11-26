import '@testing-library/jest-dom/vitest';

// jsdom has no canvas; axe-core probes it for icon detection. Return null quietly.
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => null;
}
