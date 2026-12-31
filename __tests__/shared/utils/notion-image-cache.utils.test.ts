import {
  buildStoragePath,
  extensionFromContentType,
  MAX_CACHEABLE_BYTES,
  toSourceKey,
} from '@/shared/utils/notion-image-cache.utils';

describe('Shared Utils - Notion Image Cache', () => {
  describe('toSourceKey', () => {
    it('쿼리스트링과 해시를 제거한 origin+pathname 을 반환해야 한다', () => {
      // Given
      const url =
        'https://prod-files-secure.s3.us-west-2.amazonaws.com/ws/file/image.png?X-Amz-Signature=abc#frag';

      // When
      const result = toSourceKey(url);

      // Then
      expect(result).toBe('https://prod-files-secure.s3.us-west-2.amazonaws.com/ws/file/image.png');
    });

    it('서명만 다른 두 URL 은 같은 키를 가져야 한다', () => {
      // Given
      const first = 'https://example.com/a.gif?sig=1&exp=100';
      const second = 'https://example.com/a.gif?sig=2&exp=200';

      // When & Then
      expect(toSourceKey(first)).toBe(toSourceKey(second));
    });

    it('파싱할 수 없는 문자열은 원문을 반환해야 한다', () => {
      // Given
      const invalidUrl = 'not a url';

      // When
      const result = toSourceKey(invalidUrl);

      // Then
      expect(result).toBe('not a url');
    });
  });

  describe('extensionFromContentType', () => {
    it.each([
      ['image/png', 'png'],
      ['image/jpeg', 'jpg'],
      ['image/gif', 'gif'],
      ['image/webp', 'webp'],
      ['image/svg+xml', 'svg'],
      ['image/avif', 'avif'],
    ])('%s 는 %s 로 변환해야 한다', (contentType, expected) => {
      expect(extensionFromContentType(contentType)).toBe(expected);
    });

    it('파라미터와 대소문자를 무시해야 한다', () => {
      expect(extensionFromContentType('Image/PNG; charset=utf-8')).toBe('png');
    });

    it('알 수 없는 타입은 bin 을 반환해야 한다', () => {
      expect(extensionFromContentType('application/octet-stream')).toBe('bin');
      expect(extensionFromContentType('')).toBe('bin');
    });
  });

  describe('buildStoragePath', () => {
    it('blockId/sha1 앞 12자.확장자 형식이어야 한다', () => {
      // Given
      const sourceKey = 'https://example.com/a.gif';

      // When
      const result = buildStoragePath('block-1', sourceKey, 'image/gif');

      // Then
      expect(result).toMatch(/^block-1\/[0-9a-f]{12}\.gif$/);
    });

    it('같은 입력은 같은 경로, 다른 원본은 다른 경로를 만들어야 한다', () => {
      // Given
      const first = buildStoragePath('block-1', 'https://example.com/a.png', 'image/png');
      const same = buildStoragePath('block-1', 'https://example.com/a.png', 'image/png');
      const other = buildStoragePath('block-1', 'https://example.com/b.png', 'image/png');

      // When & Then
      expect(first).toBe(same);
      expect(first).not.toBe(other);
    });
  });

  describe('MAX_CACHEABLE_BYTES', () => {
    it('50MB 여야 한다', () => {
      expect(MAX_CACHEABLE_BYTES).toBe(52428800);
    });
  });
});
