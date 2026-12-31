import { Post } from '@/domain/entities/post.entity';
import { getDiContainer } from '@/shared/di/di-container';
import { notFound } from 'next/navigation';

const getPostDetailPage = async (id: string): Promise<Post> => {
  const postUseCase = getDiContainer().post.postUseCase;
  const result = await postUseCase.getPostById(id);

  if (!result) {
    notFound();
  }

  return {
    recordMap: result.recordMap,
    properties: result.properties,
    cachedImageUrls: result.cachedImageUrls,
  };
};

export default getPostDetailPage;
