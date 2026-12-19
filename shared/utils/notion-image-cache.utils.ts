import { createHash } from 'node:crypto';
import type { ExtendedRecordMap } from 'notion-types';

export const MAX_CACHEABLE_BYTES = 50 * 1024 * 1024;

const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
};

// Notion 서명 URL 은 요청마다 쿼리(서명·만료)가 바뀌므로 origin+pathname 만 원본 식별자로 쓴다.
export const toSourceKey = (url: string): string => {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return url;
  }
};

export const extensionFromContentType = (contentType: string): string => {
  const mimeType = contentType.split(';')[0].trim().toLowerCase();
  return EXTENSION_BY_CONTENT_TYPE[mimeType] ?? 'bin';
};

// 원본이 바뀌면 경로도 바뀌어야 CDN 캐시(cacheControl 30일)에 옛 이미지가 남지 않는다.
export const buildStoragePath = (
  blockId: string,
  sourceKey: string,
  contentType: string
): string => {
  const sourceHash = createHash('sha1').update(sourceKey).digest('hex').slice(0, 12);
  return `${blockId}/${sourceHash}.${extensionFromContentType(contentType)}`;
};

export const collectImageBlockIds = (recordMap: ExtendedRecordMap): string[] =>
  Object.entries(recordMap.block ?? {})
    .filter(([, block]) => block?.value?.type === 'image')
    .map(([blockId]) => blockId);
