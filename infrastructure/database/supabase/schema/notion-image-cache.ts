import { boolean, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const notionImageCache = pgTable('notion_image_cache', {
  blockId: text('block_id').primaryKey(),
  storagePath: text('storage_path').notNull(),
  sourceKey: text('source_key').notNull(),
  contentType: text('content_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  isStale: boolean('is_stale').default(false).notNull(),
  cachedAt: timestamp('cached_at').defaultNow().notNull(),
});

export type NotionImageCacheSelect = typeof notionImageCache.$inferSelect;
export type NotionImageCacheInsert = typeof notionImageCache.$inferInsert;
