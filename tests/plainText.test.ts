import { describe, expect, it } from 'vitest';
import { markdownToPlainText } from '../src/plainText';

describe('markdownToPlainText', () => {
  it('removes headings, bold, italics and code marks', () => {
    expect(markdownToPlainText('## Title\n**Bold** and *italic* and `code`')).toBe('Title\nBold and italic and code');
  });

  it('turns list markers into bullets', () => {
    expect(markdownToPlainText('* one\n- two\n  * three')).toBe('• one\n• two\n• three');
  });

  it('collapses extra blank lines and trims', () => {
    expect(markdownToPlainText('\n\na\r\n\r\n\r\n\r\nb\n\n')).toBe('a\n\nb');
  });

  it('leaves plain text and maths untouched', () => {
    expect(markdownToPlainText('2 * 3 = 6')).toBe('2 * 3 = 6');
    expect(markdownToPlainText('Hello world')).toBe('Hello world');
  });

  it('never produces HTML', () => {
    expect(markdownToPlainText('<script>alert(1)</script>')).toBe('<script>alert(1)</script>');
  });
});
