import {
    buildNotionBlockImageUrl,
    notionImageVersion,
    toNotionImageStorageKey,
} from '@/shared/utils/notion-image-key';

const BLOCK_ID = '1a2b3c4d-1234-5678-9abc-def012345678';

describe('notion-image-key', () => {
    it('서명 쿼리만 다른 같은 파일은 같은 버전을 갖는다', () => {
        const base =
            'https://prod-files-secure.s3.us-west-2.amazonaws.com/space/file-uuid/demo.gif';
        expect(notionImageVersion(`${base}?X-Amz-Signature=aaa`)).toBe(
            notionImageVersion(`${base}?X-Amz-Signature=bbb`)
        );
    });

    it('다른 파일이면 버전이 달라진다', () => {
        expect(notionImageVersion('attachment:uuid-a:a.png')).not.toBe(
            notionImageVersion('attachment:uuid-b:a.png')
        );
    });

    it('프록시 URL에 blockId, v, gif를 담는다', () => {
        const url = new URL(
            buildNotionBlockImageUrl(BLOCK_ID, 'attachment:uuid:a.gif', { gif: true }),
            'http://localhost'
        );
        expect(url.pathname).toBe('/api/notion-block-image');
        expect(url.searchParams.get('blockId')).toBe(BLOCK_ID);
        expect(url.searchParams.get('v')).toBe(notionImageVersion('attachment:uuid:a.gif'));
        expect(url.searchParams.get('gif')).toBe('1');
    });

    it('검증된 입력만 저장소 키로 만든다', () => {
        expect(toNotionImageStorageKey(BLOCK_ID, 'abc123')).toBe(
            '1a2b3c4d123456789abcdef012345678/abc123'
        );
        expect(toNotionImageStorageKey(BLOCK_ID, null)).toBeNull();
        expect(toNotionImageStorageKey('../etc/passwd', 'abc')).toBeNull();
        expect(toNotionImageStorageKey(BLOCK_ID, '../x')).toBeNull();
    });
});
