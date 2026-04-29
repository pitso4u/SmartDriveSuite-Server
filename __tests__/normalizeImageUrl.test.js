const { normalizeImageUrl } = require('../utils/normalizeImageUrl');

describe('normalizeImageUrl', () => {
  test('returns null for null/undefined/empty', () => {
    expect(normalizeImageUrl(null)).toBeNull();
    expect(normalizeImageUrl(undefined)).toBeNull();
    expect(normalizeImageUrl('')).toBeNull();
    expect(normalizeImageUrl('   ')).toBeNull();
  });

  test('keeps filename as-is', () => {
    expect(normalizeImageUrl('abc.png')).toBe('abc.png');
    expect(normalizeImageUrl('  abc.png  ')).toBe('abc.png');
  });

  test('strips /uploads and /api/uploads prefixes', () => {
    expect(normalizeImageUrl('/uploads/abc.png')).toBe('abc.png');
    expect(normalizeImageUrl('uploads/abc.png')).toBe('abc.png');
    expect(normalizeImageUrl('/api/uploads/abc.png')).toBe('abc.png');
    expect(normalizeImageUrl('api/uploads/abc.png')).toBe('abc.png');
  });

  test('converts full URLs to filename', () => {
    expect(normalizeImageUrl('http://localhost:3003/api/uploads/abc.png')).toBe('abc.png');
    expect(normalizeImageUrl('https://example.com/uploads/abc.png')).toBe('abc.png');
  });

  test('drops query/hash fragments', () => {
    expect(normalizeImageUrl('/api/uploads/abc.png?x=1')).toBe('abc.png');
    expect(normalizeImageUrl('http://localhost:3003/api/uploads/abc.png#section')).toBe('abc.png');
  });

  test('falls back to last path segment for arbitrary paths', () => {
    expect(normalizeImageUrl('src/Images/abc.png')).toBe('abc.png');
    expect(normalizeImageUrl('nested/path/to/abc.png')).toBe('abc.png');
    expect(normalizeImageUrl('nested\\path\\to\\abc.png')).toBe('abc.png');
  });
});



