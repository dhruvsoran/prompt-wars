import { useId } from 'react';

/**
 * PromptForge mark: a prompt chevron and cursor on a green badge, with the
 * amber spark of the forge. Decorative; the brand name is always written next to it.
 */
export function Logo({ className = 'logo__mark' }: { className?: string }) {
  const gradientId = useId();
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34c27a" />
          <stop offset="1" stopColor="#14532d" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <path d="M8.5 10.5 14.5 16l-6 5.5" fill="none" stroke="#fbf8f1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="16.5" y="19.6" width="8" height="2.8" rx="1.4" fill="#fbf8f1" />
      <path
        className="logo__spark"
        d="M22.5 5.5c.4 2.1 1.4 3.1 3.5 3.5-2.1.4-3.1 1.4-3.5 3.5-.4-2.1-1.4-3.1-3.5-3.5 2.1-.4 3.1-1.4 3.5-3.5Z"
        fill="#ffd27a"
      />
    </svg>
  );
}
