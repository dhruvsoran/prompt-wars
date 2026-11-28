// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WelcomeCurtain } from '../src/components/WelcomeCurtain';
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
  it('shows the brand, opens, then removes itself', () => {
    vi.useFakeTimers();
    render(<WelcomeCurtain />);
    const curtain = screen.getByTestId('welcome-curtain');
    expect(curtain).toHaveAttribute('aria-hidden', 'true');
    expect(curtain).toHaveTextContent('PromptForgeby Prithv-E');

    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(curtain).toHaveClass('curtain--open');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByTestId('welcome-curtain')).not.toBeInTheDocument();
  });

  it('shows again on every page load', () => {
    vi.useFakeTimers();
    const first = render(<WelcomeCurtain />);
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    first.unmount();
    render(<WelcomeCurtain />);
    expect(screen.getByTestId('welcome-curtain')).toBeInTheDocument();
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
