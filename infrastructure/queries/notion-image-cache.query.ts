import {
  notionImageCache,
  NotionImageCacheSelect,
} from '@/infrastructure/database/supabase/schema';
import { NOTION_IMAGE_BUCKET, storageClient } from '@/infrastructure/database/supabase/storage';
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
  isEnabled: (): boolean => storageClient !== null,

  get: async (blockId: string): Promise<NotionImageCacheSelect | null> => {
    if (!storageClient) return null;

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

  getPublicUrl: (storagePath: string): string | null => {
    if (!storageClient) return null;

    try {
      return storageClient.storage.from(NOTION_IMAGE_BUCKET).getPublicUrl(storagePath).data
        .publicUrl;
    } catch (error) {
      console.log('[notion-image-cache] public url failed:', error);
      return null;
    }
  },

  getFreshPublicUrls: async (blockIds: string[]): Promise<Record<string, string>> => {
    if (!storageClient || blockIds.length === 0) return {};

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
    if (!storageClient) return;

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
    if (!storageClient || blockIds.length === 0) return;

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
    if (!storageClient) return;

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

      const { error: uploadError } = await storageClient.storage
        .from(NOTION_IMAGE_BUCKET)
        .upload(storagePath, bytes, { contentType, upsert: true, cacheControl: '2592000' });
      if (uploadError) {
        console.log('[notion-image-cache] upload failed:', uploadError);
        return;
      }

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
        await storageClient.storage.from(NOTION_IMAGE_BUCKET).remove([previousStoragePath]);
      }
    } catch (error) {
      console.log('[notion-image-cache] cache failed:', error);
    }
  },
};

export default notionImageCacheQuery;
