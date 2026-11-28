// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyzePrompt } from '../shared/analyzer';
import { DEMO_SCENARIOS, ForgeDemo } from '../src/components/ForgeDemo';

/** Advances fake time in small steps so each state update can schedule the next timer. */
function advance(ms: number): void {
  for (let elapsed = 0; elapsed < ms; elapsed += 10) {
    act(() => {
      vi.advanceTimersByTime(10);
    });
  }
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('demo scenarios', () => {
  it('always show a real improvement to white-hot', () => {
    for (const scenario of DEMO_SCENARIOS) {
      expect(analyzePrompt(scenario.raw).overall).toBeLessThan(50);
      expect(analyzePrompt(scenario.forged).grade).toBe('Excellent');
    }
  });
});

describe('ForgeDemo', () => {
  it('describes the example for screen readers', () => {
    render(<ForgeDemo />);
    expect(screen.getByRole('figure')).toHaveAccessibleName(/scores \d+ out of 100\. The forged version scores \d+/);
  });

  it('types, forges and moves on to the next scenario', () => {
    vi.useFakeTimers();
    const { container } = render(<ForgeDemo />);
    const first = DEMO_SCENARIOS[0]!;
    advance(first.raw.length * 60 + 700);
    expect(container.querySelector('.demo__raw')).toHaveTextContent(first.raw);
    advance(1200);
    expect(container.querySelector('.demo__forged--on')).not.toBeNull();
    advance(5000);
    expect(screen.getByRole('figure')).toHaveAccessibleName(new RegExp(DEMO_SCENARIOS[1]!.raw.slice(0, 20)));
  });

  it('can be paused and resumed', () => {
    vi.useFakeTimers();
    const { container } = render(<ForgeDemo />);
    act(() => {
      screen.getByRole('button', { name: 'Pause preview' }).click();
    });
    const before = container.querySelector('.demo__raw')?.textContent;
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(container.querySelector('.demo__raw')?.textContent).toBe(before);
    expect(screen.getByRole('button', { name: 'Play preview' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('starts paused on the finished example when reduced motion is preferred', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { container } = render(<ForgeDemo />);
    expect(screen.getByRole('button', { name: 'Play preview' })).toBeInTheDocument();
    expect(container.querySelector('.demo__forged--on')).not.toBeNull();
    expect(container.querySelector('.demo__raw')).toHaveTextContent(DEMO_SCENARIOS[0]!.raw);
  });
});
