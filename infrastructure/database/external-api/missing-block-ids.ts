import { ExtendedRecordMap } from 'notion-types';
import { getPageContentBlockIds } from 'notion-utils';

export const getMissingBlockIds = (recordMap: ExtendedRecordMap, rootId: string): string[] =>
    getPageContentBlockIds(recordMap, rootId).filter((blockId) => !recordMap.block[blockId]?.value);
