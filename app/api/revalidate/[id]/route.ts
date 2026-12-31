import notionImageCacheQuery from '@/infrastructure/queries/notion-image-cache.query';
import notionRecordMapQuery from '@/infrastructure/queries/notion-record-map.query';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

// Notion 편집 웹훅이 호출하는 무효화 엔드포인트.
// 영속 캐시 행을 지우면 다음 요청이 최신 recordMap을 Notion에서 다시 페치해 저장한다.
export const GET = async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;

  await markPostImagesStale(id);
  await notionRecordMapQuery.delete(id);
  revalidateTag(`post-${id}`, { expire: 0 });

  return NextResponse.json({ success: true });
};

// 블록 id 목록은 캐시된 recordMap 에서만 얻을 수 있으므로 recordMap 행 삭제보다 먼저 호출해야 한다.
const markPostImagesStale = async (id: string): Promise<void> => {
  const recordMap = await notionRecordMapQuery.get(id);
  if (!recordMap) return;

  await notionImageCacheQuery.markStaleByBlockIds(Object.keys(recordMap.block));
};
