/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';

const mockAfter = jest.fn((task: () => unknown) => {
    void task();
});

// jest.setup.js가 next/server를 전역 목으로 대체하므로(redirect/after 없음) 여기서 필요한 만큼 재정의한다.
class MockNextRequest {
    nextUrl: URL;
    constructor(input: string) {
        this.nextUrl = new URL(input);
    }
}

const mockResponse = (status: number, headers: Record<string, string>) => ({
    status,
    headers: new Headers(headers),
});

jest.unstable_mockModule('next/server', () => ({
    NextRequest: MockNextRequest,
    NextResponse: {
        json: (_body: unknown, init?: { status?: number }) => mockResponse(init?.status ?? 200, {}),
        redirect: (url: string, init?: { status?: number; headers?: Record<string, string> }) =>
            mockResponse(init?.status ?? 307, { ...(init?.headers ?? {}), location: url }),
    },
    after: (task: () => unknown) => mockAfter(task),
}));

const mockStore = {
    isEnabled: jest.fn(() => true),
    exists: jest.fn(async (_key: string) => false),
    publicUrl: jest.fn(
        (key: string) => `https://proj.supabase.co/storage/v1/object/public/notion-images/${key}`
    ),
    save: jest.fn(async (_key: string, _url: string) => {}),
};

jest.unstable_mockModule('@/infrastructure/queries/notion-image-store.query', () => ({
    __esModule: true,
    default: mockStore,
}));

const mockBlocksRetrieve = jest.fn<(args: { block_id: string }) => Promise<unknown>>();

jest.unstable_mockModule('@/infrastructure/database/external-api/notion-client', () => ({
    notion: { blocks: { retrieve: (args: { block_id: string }) => mockBlocksRetrieve(args) } },
    getNotionPage: jest.fn(),
}));

const { GET } = await import('@/app/api/notion-block-image/route');

const BLOCK_ID = '1a2b3c4d-1234-5678-9abc-def012345678';
const SIGNED = 'https://prod-files-secure.s3.us-west-2.amazonaws.com/s/f/a.gif?X-Amz-Signature=x';

const request = (query: string) =>
    new MockNextRequest(
        `http://localhost:3000/api/notion-block-image?${query}`
    ) as unknown as Parameters<typeof GET>[0];

describe('GET /api/notion-block-image (자체 저장소 캐시)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockStore.isEnabled.mockReturnValue(true);
        mockStore.exists.mockResolvedValue(false);
        mockBlocksRetrieve.mockResolvedValue({
            type: 'image',
            image: { type: 'file', file: { url: SIGNED } },
        });
    });

    it('저장소에 있으면 Notion을 부르지 않고 저장소 URL로 302한다', async () => {
        mockStore.exists.mockResolvedValue(true);

        const response = await GET(request(`blockId=${BLOCK_ID}&v=abc`));

        expect(response.status).toBe(302);
        expect(response.headers.get('location')).toContain('/notion-images/');
        expect(mockBlocksRetrieve).not.toHaveBeenCalled();
    });

    it('미스면 Notion URL로 302하고 응답 뒤 원본을 저장한다', async () => {
        const response = await GET(request(`blockId=${BLOCK_ID}&v=abc`));

        expect(response.status).toBe(302);
        expect(response.headers.get('location')).toBe(SIGNED);
        expect(mockStore.save).toHaveBeenCalledWith('1a2b3c4d123456789abcdef012345678/abc', SIGNED);
    });

    it('v가 없으면 저장소를 쓰지 않는다(기존 동작)', async () => {
        const response = await GET(request(`blockId=${BLOCK_ID}`));

        expect(response.headers.get('location')).toBe(SIGNED);
        expect(mockStore.exists).not.toHaveBeenCalled();
        expect(mockStore.save).not.toHaveBeenCalled();
    });

    it('저장소가 비활성이면 기존 동작으로 폴백한다', async () => {
        mockStore.isEnabled.mockReturnValue(false);

        const response = await GET(request(`blockId=${BLOCK_ID}&v=abc`));

        expect(response.headers.get('location')).toBe(SIGNED);
        expect(mockStore.save).not.toHaveBeenCalled();
    });
});
