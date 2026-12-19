// Notion 이미지 자체 저장소 캐시의 키 규칙.
//
// 저장소 키 = `${blockId}/${version}`.
// version은 블록이 가리키는 "원본 파일"의 식별자(서명 쿼리를 뗀 URL)의 해시다.
// - 서명(X-Amz-*)은 요청마다 바뀌지만 경로(파일 UUID/파일명)는 그대로라 같은 파일 → 같은 키.
// - Notion에서 이미지를 교체하면 source가 바뀌어 새 키 → 자연스럽게 캐시 미스 → 새 원본 저장.
// 그래서 별도 무효화 없이도 낡은 이미지가 서빙되지 않고, 리다이렉트를 길게 캐시해도 안전하다.

const BLOCK_ID_PATTERN = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
const VERSION_PATTERN = /^[0-9a-z]{1,16}$/;

// 서명/쿼리를 떼어 파일 자체만 남긴다. attachment:<uuid>:<name> 은 그대로 안정적이다.
const toStableSource = (url: string): string => url.split('?')[0].split('#')[0];

// FNV-1a 32bit — 클라이언트에서도 동기로 돌릴 수 있는 가벼운 해시(보안 용도 아님).
const fnv1a = (input: string): string => {
    let hash = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(36);
};

export const notionImageVersion = (sourceUrl: string): string => fnv1a(toStableSource(sourceUrl));

export const buildNotionBlockImageUrl = (
    blockId: string,
    sourceUrl: string,
    options: { gif?: boolean } = {}
): string => {
    const params = new URLSearchParams({ blockId, v: notionImageVersion(sourceUrl) });
    if (options.gif) params.set('gif', '1');

    return `/api/notion-block-image?${params.toString()}`;
};

// 라우트 입력 검증 — 저장소 경로에 들어가므로 형식이 맞을 때만 키를 만든다.
export const toNotionImageStorageKey = (blockId: string, version: string | null): string | null => {
    if (!version || !BLOCK_ID_PATTERN.test(blockId) || !VERSION_PATTERN.test(version)) {
        return null;
    }

    return `${blockId.replace(/-/g, '').toLowerCase()}/${version}`;
};
