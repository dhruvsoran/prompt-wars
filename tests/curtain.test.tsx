// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WELCOME_KEY, WelcomeCurtain } from '../src/components/WelcomeCurtain';
import { useScrollReveal } from '../src/hooks/useScrollReveal';
import { renderHook } from '@testing-library/react';

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('WelcomeCurtain', () => {
  it('shows the brand once, opens, then removes itself', () => {
    vi.useFakeTimers();
    render(<WelcomeCurtain />);
    const curtain = screen.getByTestId('welcome-curtain');
    expect(curtain).toHaveAttribute('aria-hidden', 'true');
    expect(curtain).toHaveTextContent('PromptForgeby Prithv-E');
    expect(window.localStorage.getItem(WELCOME_KEY)).toBe('1');

    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(curtain).toHaveClass('curtain--open');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByTestId('welcome-curtain')).not.toBeInTheDocument();
  });

  it('does not show again on the next visit', () => {
    window.localStorage.setItem(WELCOME_KEY, '1');
    render(<WelcomeCurtain />);
    expect(screen.queryByTestId('welcome-curtain')).not.toBeInTheDocument();
  });

  it('is quick under reduced motion', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<WelcomeCurtain />);
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(screen.queryByTestId('welcome-curtain')).not.toBeInTheDocument();
  });

  it('never breaks the page when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => render(<WelcomeCurtain />)).not.toThrow();
    expect(screen.queryByTestId('welcome-curtain')).not.toBeInTheDocument();
  });

  it('still shows when saving the visit fails', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    render(<WelcomeCurtain />);
    expect(screen.getByTestId('welcome-curtain')).toBeInTheDocument();
  });
});

describe('useScrollReveal', () => {
  it('does nothing without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    renderHook(() => useScrollReveal());
    expect(document.documentElement).not.toHaveClass('reveal-ready');
  });

  it('reveals sections as they enter the viewport', () => {
    let callback: IntersectionObserverCallback = () => undefined;
    const observed: Element[] = [];
    class FakeObserver {
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe = (element: Element) => observed.push(element);
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const section = document.createElement('section');
    section.setAttribute('data-reveal', '');
    document.body.appendChild(section);

    const { unmount } = renderHook(() => useScrollReveal());
    expect(document.documentElement).toHaveClass('reveal-ready');
    expect(observed).toContain(section);
    callback([{ isIntersecting: true, target: section } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(section).toHaveClass('is-visible');

    unmount();
    expect(document.documentElement).not.toHaveClass('reveal-ready');
    section.remove();
  });
});
