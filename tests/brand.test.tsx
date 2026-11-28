// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Hero } from '../src/components/Hero';
import { Logo } from '../src/components/Logo';
import { RotatingWord } from '../src/components/RotatingWord';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const activeWord = (container: HTMLElement) => container.querySelector('.rotator__word--on')?.textContent;

describe('Logo', () => {
  it('is decorative and uses a unique gradient per instance', () => {
    const { container } = render(
      <>
        <Logo />
        <Logo className="curtain__mark" />
      </>,
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(2);
    svgs.forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'));
    const ids = [...container.querySelectorAll('linearGradient')].map((gradient) => gradient.id);
    expect(new Set(ids).size).toBe(2);
    expect(svgs[1]).toHaveClass('curtain__mark');
  });
});

describe('RotatingWord', () => {
  it('cycles through the words and wraps around', () => {
    vi.useFakeTimers();
    const { container } = render(<RotatingWord words={['One', 'Two', 'Three']} intervalMs={1000} />);
    expect(activeWord(container)).toBe('One');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(activeWord(container)).toBe('Two');
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(activeWord(container)).toBe('One');
  });

  it('stays still when paused or when reduced motion is preferred', () => {
    vi.useFakeTimers();
    const paused = render(<RotatingWord words={['One', 'Two']} paused intervalMs={500} />);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(activeWord(paused.container)).toBe('One');
    paused.unmount();

    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const reduced = render(<RotatingWord words={['One', 'Two']} intervalMs={500} />);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(activeWord(reduced.container)).toBe('One');
  });

  it('is hidden from screen readers', () => {
    const { container } = render(<RotatingWord words={['One', 'Two']} />);
    expect(container.querySelector('.rotator')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Hero headline', () => {
  it('keeps a stable accessible name while the word rotates', () => {
    vi.useFakeTimers();
    render(<Hero />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveAccessibleName('Raw prompts in. Forged prompts out.');
    act(() => {
      vi.advanceTimersByTime(2300);
    });
    expect(heading).toHaveAccessibleName('Raw prompts in. Forged prompts out.');
  });

  it('pauses the headline and the preview with one control', async () => {
    const user = userEvent.setup();
    const { container } = render(<Hero />);
    await user.click(screen.getByRole('button', { name: 'Pause preview' }));
    expect(screen.getByRole('button', { name: 'Play preview' })).toHaveAttribute('aria-pressed', 'true');
    const word = activeWord(container);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(activeWord(container)).toBe(word);
  });
});
