import {
  notionImageCache,
  NotionImageCacheSelect,
} from '@/infrastructure/database/supabase/schema';
import { notionImageStorage } from '@/infrastructure/database/r2/notion-image-storage';
import {
  buildStoragePath,
  MAX_CACHEABLE_BYTES,
  toSourceKey,
} from '@/shared/utils/notion-image-cache.utils';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '../database/drizzle/drizzle';

interface CacheFromUrlParams {
  blockId: string;
  sourceUrl: string;
  previousStoragePath?: string;
}

// 이미지 캐시는 보조 레이어다. 어떤 실패도 throw 하지 않아 호출 측은 Notion 폴백으로 계속 진행한다.
const notionImageCacheQuery = {
  isEnabled: (): boolean => notionImageStorage !== null,

  get: async (blockId: string): Promise<NotionImageCacheSelect | null> => {
    if (!notionImageStorage) return null;

    try {
      const row = await db.query.notionImageCache.findFirst({
        where: eq(notionImageCache.blockId, blockId),
      });

      return row ?? null;
    } catch (error) {
      console.log('[notion-image-cache] read failed:', error);
      return null;
    }
  },

  getPublicUrl: (storagePath: string): string | null =>
    notionImageStorage?.getPublicUrl(storagePath) ?? null,

  getFreshPublicUrls: async (blockIds: string[]): Promise<Record<string, string>> => {
    if (!notionImageStorage || blockIds.length === 0) return {};

    try {
      const rows = await db
        .select({
          blockId: notionImageCache.blockId,
          storagePath: notionImageCache.storagePath,
        })
        .from(notionImageCache)
        .where(
          and(inArray(notionImageCache.blockId, blockIds), eq(notionImageCache.isStale, false))
        );

      const publicUrlByBlockId: Record<string, string> = {};
      for (const row of rows) {
        const publicUrl = notionImageCacheQuery.getPublicUrl(row.storagePath);
        if (publicUrl) publicUrlByBlockId[row.blockId] = publicUrl;
      }

      return publicUrlByBlockId;
    } catch (error) {
      console.log('[notion-image-cache] fresh urls read failed:', error);
      return {};
    }
  },

  clearStale: async (blockId: string): Promise<void> => {
    if (!notionImageStorage) return;

    try {
      await db
        .update(notionImageCache)
        .set({ isStale: false })
        .where(eq(notionImageCache.blockId, blockId));
    } catch (error) {
      console.log('[notion-image-cache] clear stale failed:', error);
    }
  },

  markStaleByBlockIds: async (blockIds: string[]): Promise<void> => {
    if (!notionImageStorage || blockIds.length === 0) return;

    try {
      await db
        .update(notionImageCache)
        .set({ isStale: true })
        .where(inArray(notionImageCache.blockId, blockIds));
    } catch (error) {
      console.log('[notion-image-cache] mark stale failed:', error);
    }
  },

  cacheFromUrl: async ({
    blockId,
    sourceUrl,
    previousStoragePath,
  }: CacheFromUrlParams): Promise<void> => {
    if (!notionImageStorage) return;

    try {
      const response = await fetch(sourceUrl);
      if (!response.ok) return;

      const contentType = response.headers.get('content-type') ?? 'image/png';
      const declaredLength = Number(response.headers.get('content-length'));
      if (declaredLength > MAX_CACHEABLE_BYTES) return;

      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > MAX_CACHEABLE_BYTES) return;

      const sourceKey = toSourceKey(sourceUrl);
      const storagePath = buildStoragePath(blockId, sourceKey, contentType);

      await notionImageStorage.upload(storagePath, new Uint8Array(bytes), contentType);

      const row = {
        storagePath,
        sourceKey,
        contentType,
        sizeBytes: bytes.byteLength,
        isStale: false,
        cachedAt: new Date(),
      };
      await db
        .insert(notionImageCache)
        .values({ blockId, ...row })
        .onConflictDoUpdate({ target: notionImageCache.blockId, set: row });

      if (previousStoragePath && previousStoragePath !== storagePath) {
        await notionImageStorage.remove(previousStoragePath);
      }
    } catch (error) {
      console.log('[notion-image-cache] cache failed:', error);
    }
  },
};

export default notionImageCacheQuery;
