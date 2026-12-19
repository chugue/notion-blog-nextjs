import { collectImageBlockIds } from '@/shared/utils/notion-image-cache.utils';
import type { ExtendedRecordMap } from 'notion-types';

const createRecordMap = (block: Record<string, unknown>): ExtendedRecordMap =>
  ({
    block,
    collection: {},
    collection_view: {},
    notion_user: {},
    collection_query: {},
    signed_urls: {},
  }) as unknown as ExtendedRecordMap;

describe('Shared Utils - collectImageBlockIds', () => {
  it('type 이 image 인 블록 id 만 반환해야 한다', () => {
    // Given
    const recordMap = createRecordMap({
      'image-1': { value: { id: 'image-1', type: 'image' } },
      'text-1': { value: { id: 'text-1', type: 'text' } },
      'image-2': { value: { id: 'image-2', type: 'image' } },
    });

    // When
    const result = collectImageBlockIds(recordMap);

    // Then
    expect(result).toEqual(['image-1', 'image-2']);
  });

  it('value 가 없는 블록은 건너뛰어야 한다', () => {
    // Given
    const recordMap = createRecordMap({
      broken: {},
      empty: null,
      'image-1': { value: { id: 'image-1', type: 'image' } },
    });

    // When
    const result = collectImageBlockIds(recordMap);

    // Then
    expect(result).toEqual(['image-1']);
  });

  it('이미지 블록이 없으면 빈 배열을 반환해야 한다', () => {
    // Given
    const recordMap = createRecordMap({});

    // When
    const result = collectImageBlockIds(recordMap);

    // Then
    expect(result).toEqual([]);
  });
});
