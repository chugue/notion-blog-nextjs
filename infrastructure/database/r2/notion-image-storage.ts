import type { S3Client } from '@aws-sdk/client-s3';

export interface NotionImageStorage {
  upload: (key: string, body: Uint8Array, contentType: string) => Promise<void>;
  remove: (key: string) => Promise<void>;
  getPublicUrl: (key: string) => string;
}

// 객체 키가 원본 sourceKey 해시라 내용이 바뀌면 키도 바뀐다 — immutable 로 길게 캐시해도 안전하다.
const OBJECT_CACHE_CONTROL = 'public, max-age=2592000, immutable';

// SDK 는 업로드·삭제 때만 동적 import 한다. 렌더 경로(getPublicUrl)는 SDK 없이 문자열만 만들고,
// jest ESM 모드가 SDK 의 CJS named export 를 못 읽어 정적 import 시 스위트가 깨진다.
const loadS3 = () => import('@aws-sdk/client-s3');

// R2 변수가 하나라도 없으면 null → 이미지 캐시가 꺼지고 기존 Notion 302 로만 동작한다.
const createNotionImageStorage = (): NotionImageStorage | null => {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const publicBaseUrl = process.env.R2_PUBLIC_URL?.replace(/\/+$/, '');
  const bucket = process.env.R2_BUCKET || 'notion-images';

  if (!accountId || !accessKeyId || !secretAccessKey || !publicBaseUrl) return null;

  let client: S3Client | null = null;
  const getClient = async (): Promise<S3Client> => {
    if (client) return client;

    const s3 = await loadS3();
    client = new s3.S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    });

    return client;
  };

  return {
    upload: async (key, body, contentType) => {
      const s3 = await loadS3();
      const command = new s3.PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: OBJECT_CACHE_CONTROL,
      });

      await (await getClient()).send(command);
    },

    remove: async (key) => {
      const s3 = await loadS3();

      await (await getClient()).send(new s3.DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },

    getPublicUrl: (key) => `${publicBaseUrl}/${key}`,
  };
};

export const notionImageStorage = createNotionImageStorage();
