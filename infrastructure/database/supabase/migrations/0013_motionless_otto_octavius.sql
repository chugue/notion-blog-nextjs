CREATE TABLE "notion_image_cache" (
	"block_id" text PRIMARY KEY NOT NULL,
	"storage_path" text NOT NULL,
	"source_key" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"is_stale" boolean DEFAULT false NOT NULL,
	"cached_at" timestamp DEFAULT now() NOT NULL
);
