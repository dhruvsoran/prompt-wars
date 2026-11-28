// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { prefersReducedMotion, useCountUp } from '../src/hooks/useCountUp';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('prefersReducedMotion', () => {
  it('is false when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(prefersReducedMotion()).toBe(false);
  });

  it('reflects the user setting', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
    expect(prefersReducedMotion()).toBe(true);
  });
});

describe('useCountUp', () => {
  it('starts at the initial target', () => {
    const { result } = renderHook(() => useCountUp(42));
    expect(result.current).toBe(42);
  });

  it('animates towards a new target and lands exactly on it', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    const { result, rerender } = renderHook(({ target }) => useCountUp(target, 300), { initialProps: { target: 0 } });
    rerender({ target: 90 });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBeGreaterThan(0);
    expect(result.current).toBeLessThan(90);
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current).toBe(90);
  });

  it('jumps straight to the target when reduced motion is preferred', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { result, rerender } = renderHook(({ target }) => useCountUp(target), { initialProps: { target: 10 } });
    rerender({ target: 75 });
    expect(result.current).toBe(75);
  });
});
