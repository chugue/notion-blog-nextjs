import { NOTION_IMAGE_BUCKET, storageClient } from '@/infrastructure/database/supabase/storage';
import { fetchImageWithRetry } from '@/shared/utils/notion-image-utils';

// Notion 이미지(GIF 포함) 원본을 Supabase Storage 공개 버킷에 보관하는 read-through 캐시.
//
// 예전 시도(38e1257)는 저장소 바이트를 Vercel 함수가 직접 내려줘서 큰 GIF(수십 MB)가
// 함수 응답 한도/시간에 걸렸다. 여기서는 바이트를 함수로 흘리지 않는다:
// - 히트: 공개 Storage URL로 302 → 브라우저/이미지 옵티마이저가 Supabase CDN에서 직접 받는다.
// - 미스: 지금처럼 Notion 서명 URL로 302하고, 응답 뒤(after)에서 원본을 받아 업로드한다.
// 저장소 장애/미설정(service-role 키 없음)은 절대 렌더를 막지 않는다 → 기존 Notion 경로로 폴백.

// Supabase 기본(무료) 업로드 한도 50MB. 더 큰 파일은 저장하지 않고 계속 Notion에서 받는다.
const MAX_BYTES = Number(process.env.NOTION_IMAGE_CACHE_MAX_BYTES ?? 50 * 1024 * 1024);

// 웜 람다에서 같은 키의 HEAD/중복 업로드를 줄이기 위한 프로세스 메모리.
const KNOWN_KEYS_LIMIT = 2000;
const knownKeys = new Set<string>();
const inFlight = new Set<string>();

const remember = (key: string) => {
    if (knownKeys.size >= KNOWN_KEYS_LIMIT) {
        const oldest = knownKeys.values().next().value;
        if (oldest) knownKeys.delete(oldest);
    }
    knownKeys.add(key);
};

const isAlreadyExists = (message: string) => /exists|duplicate/i.test(message);
const isBucketMissing = (message: string) => /bucket not found/i.test(message);

const upload = (key: string, body: ArrayBuffer, contentType: string) =>
    storageClient!.storage
        .from(NOTION_IMAGE_BUCKET)
        .upload(key, body, { contentType, upsert: false, cacheControl: '31536000' });

const notionImageStoreQuery = {
    isEnabled: (): boolean => storageClient !== null,

    publicUrl: (key: string): string | null => {
        if (!storageClient) return null;

        return storageClient.storage.from(NOTION_IMAGE_BUCKET).getPublicUrl(key).data.publicUrl;
    },

    // 공개 URL에 HEAD — 저장돼 있으면 true. 실패는 미스로 본다.
    exists: async (key: string): Promise<boolean> => {
        if (knownKeys.has(key)) return true;

        const url = notionImageStoreQuery.publicUrl(key);
        if (!url) return false;

        try {
            const response = await fetch(url, { method: 'HEAD', cache: 'no-store' });
            if (response.ok) remember(key);

            return response.ok;
        } catch (error) {
            console.log('[notion-image-store] exists check failed (treat as miss):', error);
            return false;
        }
    },

    // 원본을 받아 저장한다. 응답 이후(after)에 호출되는 베스트 에포트 작업.
    save: async (key: string, sourceUrl: string): Promise<void> => {
        if (!storageClient || inFlight.has(key) || knownKeys.has(key)) return;
        inFlight.add(key);

        try {
            const response = await fetchImageWithRetry(sourceUrl, {
                logPrefix: '[notion-image-store]',
            });
            if (!response.ok) {
                console.log('[notion-image-store] source fetch failed:', response.status);
                return;
            }

            const declaredLength = Number(response.headers.get('Content-Length') ?? 0);
            if (declaredLength > MAX_BYTES) {
                console.log('[notion-image-store] skip, too large:', key, declaredLength);
                return;
            }

            const body = await response.arrayBuffer();
            if (body.byteLength > MAX_BYTES) {
                console.log('[notion-image-store] skip, too large:', key, body.byteLength);
                return;
            }

            const contentType = response.headers.get('Content-Type') || 'application/octet-stream';
            if (!contentType.startsWith('image/') && !contentType.startsWith('video/')) {
                console.log('[notion-image-store] skip, not an image:', key, contentType);
                return;
            }

            let { error } = await upload(key, body, contentType);

            // 버킷이 아직 없으면 공개 버킷으로 한 번 만들고 재시도한다.
            if (error && isBucketMissing(error.message)) {
                await storageClient.storage.createBucket(NOTION_IMAGE_BUCKET, { public: true });
                ({ error } = await upload(key, body, contentType));
            }

            if (error) {
                // 동시 요청이 먼저 올린 경우(already exists)는 정상 — 다음 HEAD가 확인한다.
                if (!isAlreadyExists(error.message)) {
                    console.log('[notion-image-store] upload failed (non-fatal):', error.message);
                }
                return;
            }

            remember(key);
            console.log('[notion-image-store] stored:', key, body.byteLength);
        } catch (error) {
            console.log('[notion-image-store] save failed (non-fatal):', error);
        } finally {
            inFlight.delete(key);
        }
    },
};

export default notionImageStoreQuery;
