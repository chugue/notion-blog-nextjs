import { getNotionPage, notion } from '@/infrastructure/database/external-api/notion-client';
import notionImageCacheQuery from '@/infrastructure/queries/notion-image-cache.query';
import { toSourceKey } from '@/shared/utils/notion-image-cache.utils';
import { after, NextRequest, NextResponse } from 'next/server';

// 바이트를 프록시하지 않고 로드 가능한 URL로 302 리다이렉트만 한다.
// 브라우저/이미지 옵티마이저가 S3·Storage 에서 직접 받으므로 함수 응답 크기 한도(4.5MB)와
// 비공식 recordMap이 주는 서명 없는 S3 URL(→403→502) 문제를 구조적으로 우회한다.

// 서명된 S3 URL은 1시간 만료(X-Amz-Expires=3600)다. 30분 캐시면 캐시된 리다이렉트가
// 항상 ≥30분의 서명 유효 마진을 남겨, 만료된 서명으로 리다이렉트되는 일이 없다.
const NOTION_REDIRECT_CACHE_CONTROL = 'public, max-age=1800';

// Storage 경로는 sourceKey 해시라 이미지가 교체되면 경로 자체가 바뀌므로 길게 캐시해도 안전하다.
const STORAGE_REDIRECT_CACHE_CONTROL = 'public, max-age=2592000';

const redirectTo = (url: string, cacheControl: string) =>
    NextResponse.redirect(url, {
        status: 302,
        headers: { 'Cache-Control': cacheControl },
    });

// 서명 없는 Notion S3 URL(prod-files-secure.s3 / secure.notion-static.com)은 그대로 302하면
// 403이 나므로 로드 불가로 본다. attachment: 같은 비 http(s)도 로드 불가.
const isLoadable = (u: string): boolean => {
    if (!/^https?:\/\//.test(u)) return false;

    const isNotionS3 = u.includes('prod-files-secure.s3') || u.includes('secure.notion-static.com');
    if (isNotionS3 && !u.includes('X-Amz-')) return false;

    return true;
};

const resolveNotionImageUrl = async (blockId: string): Promise<string | null> => {
    console.log('[notion-block-image] Resolving block:', blockId);

    // 공식 API가 서명 없는 S3 이미지 블록(502 원인)을 fresh signed URL로 해결한다.
    try {
        const officialBlock = await notion.blocks.retrieve({ block_id: blockId });
        if ('type' in officialBlock && officialBlock.type === 'image') {
            const image = officialBlock.image;
            console.log('[notion-block-image] Using official blocks.retrieve');
            return image.type === 'file' ? image.file.url : image.external.url;
        }
    } catch (error) {
        // 공식 API는 북마크 커버/페이지 커버를 해결하지 못한다 — recordMap fallback으로 넘어간다.
        console.log('[notion-block-image] official API miss, falling back:', error);
    }

    const recordMap = await getNotionPage(blockId);
    const block = recordMap.block[blockId]?.value;

    if (!block) {
        console.error('[notion-block-image] Block not found:', blockId);
        return null;
    }

    const signedUrl = recordMap.signed_urls?.[blockId];
    if (signedUrl) {
        console.log('[notion-block-image] Using signed_urls');
        return signedUrl;
    }

    if (block.type === 'image') {
        const candidate = block.format?.display_source ?? block.properties?.source?.[0]?.[0];
        if (candidate && isLoadable(candidate)) {
            console.log('[notion-block-image] Using image block source');
            return candidate;
        }
    }

    if (block.type === 'bookmark' && block.format?.bookmark_cover) {
        console.log('[notion-block-image] Using bookmark_cover');
        return block.format.bookmark_cover;
    }

    console.error('[notion-block-image] Image URL not found in block:', blockId);
    return null;
};

export async function GET(request: NextRequest) {
    // gif 파라미터는 프론트(unoptimized 분기) 전용 — 이 라우트는 분기하지 않는다.
    const blockId = request.nextUrl.searchParams.get('blockId');

    if (!blockId) {
        return NextResponse.json({ error: 'blockId is required' }, { status: 400 });
    }

    const cached = await notionImageCacheQuery.get(blockId);
    const cachedPublicUrl = cached ? notionImageCacheQuery.getPublicUrl(cached.storagePath) : null;

    if (cached && !cached.isStale && cachedPublicUrl) {
        return redirectTo(cachedPublicUrl, STORAGE_REDIRECT_CACHE_CONTROL);
    }

    try {
        const url = await resolveNotionImageUrl(blockId);

        if (!url) {
            return NextResponse.json({ error: 'Image URL not found' }, { status: 404 });
        }

        const isSameSource = cached?.isStale && toSourceKey(url) === cached.sourceKey;
        if (isSameSource && cachedPublicUrl) {
            after(() => notionImageCacheQuery.clearStale(blockId));
            return redirectTo(cachedPublicUrl, STORAGE_REDIRECT_CACHE_CONTROL);
        }

        if (notionImageCacheQuery.isEnabled()) {
            after(() =>
                notionImageCacheQuery.cacheFromUrl({
                    blockId,
                    sourceUrl: url,
                    previousStoragePath: cached?.storagePath,
                })
            );
        }

        return redirectTo(url, NOTION_REDIRECT_CACHE_CONTROL);
    } catch (error) {
        console.error('[notion-block-image] Error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
