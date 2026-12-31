import { ExtendedRecordMap } from 'notion-types';
import { getMissingBlockIds } from '@/infrastructure/database/external-api/missing-block-ids';

const createRecordMap = (blocks: Record<string, { content?: string[] } | null>): ExtendedRecordMap =>
  ({
    block: Object.fromEntries(
      Object.entries(blocks).map(([id, block]) => [
        id,
        block ? { role: 'reader', value: { id, type: 'text', ...block } } : { role: 'none' },
      ])
    ),
  }) as unknown as ExtendedRecordMap;

describe('getMissingBlockIds', () => {
  it('should return nothing when every content block is present', () => {
    const recordMap = createRecordMap({ root: { content: ['a', 'b'] }, a: {}, b: {} });

    expect(getMissingBlockIds(recordMap, 'root')).toEqual([]);
  });

  it('should return content blocks that are absent from the record map', () => {
    const recordMap = createRecordMap({ root: { content: ['a', 'b'] }, a: {} });

    expect(getMissingBlockIds(recordMap, 'root')).toEqual(['b']);
  });

  it('should find missing blocks nested under present ones', () => {
    const recordMap = createRecordMap({ root: { content: ['a'] }, a: { content: ['deep'] } });

    expect(getMissingBlockIds(recordMap, 'root')).toEqual(['deep']);
  });

  it('should treat a record without a value as missing', () => {
    const recordMap = createRecordMap({ root: { content: ['a'] }, a: null });

    expect(getMissingBlockIds(recordMap, 'root')).toEqual(['a']);
  });
});
