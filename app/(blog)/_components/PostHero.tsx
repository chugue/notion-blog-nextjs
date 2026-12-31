import { toImageProxyUrl } from '@/shared/utils/notion-image-utils';
import { toTagInfo } from '@/presentation/utils/to-tag-Info';
import { formatDate } from '@/shared/utils/format-date';
import { CalendarDays, User } from 'lucide-react';
import Image from 'next/image';
import ColoredBadge from './ColoredBadge';

interface PostHeroProps {
    title: string;
    coverImage?: string;
    tags: string[];
    author?: string;
    date?: string;
}

/**
 * 글 상세 상단 풀폭 헤더.
 * 커버를 작게 받아 크게 흐려서 배경으로 깔고, 가운데에 원래 커버와 제목·태그·날짜를 둔다.
 * 커버가 어두운 글도 배경에 색이 돌도록 첫 태그 색을 함께 섞는다.
 */
const PostHero = ({ title, coverImage, tags, author, date }: PostHeroProps) => {
    const cover = coverImage ? toImageProxyUrl(coverImage) : '/images/no-image-dark.png';
    const tint = tags[0] ? toTagInfo(tags[0]).color : '#808080';

    return (
        <section
            data-testid="post-hero"
            className="relative isolate overflow-hidden"
            style={{ '--hero-tint': tint } as React.CSSProperties}
        >
            {/* 흐린 커버 배경: 작은 크기로 받아서 블러만 걸면 되므로 가볍다 */}
            <div aria-hidden className="absolute -inset-20 -z-10">
                <Image
                    src={cover}
                    alt=""
                    fill
                    sizes="96px"
                    className="scale-110 object-cover opacity-70 blur-3xl saturate-150"
                />
            </div>
            <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_50%_35%,color-mix(in_srgb,var(--hero-tint)_35%,transparent),transparent)]"
            />
            <div
                aria-hidden
                className="from-background/10 via-background/40 to-background absolute inset-0 -z-10 bg-gradient-to-b"
            />

            <div className="container mx-auto flex flex-col items-center justify-center gap-6 px-4 pt-10 pb-16 sm:gap-7 sm:pt-14 md:min-h-[calc(100svh-var(--header-height))] md:pb-24">
                <div className="relative aspect-video w-full max-w-[640px] overflow-hidden rounded-2xl shadow-[0_30px_80px_rgba(0,0,0,0.55)] ring-1 ring-white/10">
                    <Image
                        src={cover}
                        alt={title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 640px"
                        preload
                        fetchPriority="high"
                    />
                </div>

                <h1 className="max-w-4xl text-center text-3xl leading-tight font-bold text-foreground break-keep dark:text-white dark:drop-shadow-[0_2px_16px_rgba(0,0,0,0.5)] sm:text-4xl lg:text-5xl">
                    {title}
                </h1>

                <div className="flex flex-wrap justify-center gap-2">
                    {tags.map((tag) => (
                        <ColoredBadge key={tag} tag={tag} />
                    ))}
                </div>

                <div className="flex items-center justify-center gap-4 text-foreground/80 text-base sm:text-lg dark:text-white/80">
                    {author && (
                        <div className="flex items-center gap-1">
                            <User className="h-4 w-4" />
                            <span>{author}</span>
                        </div>
                    )}
                    {date && (
                        <div className="flex items-center gap-1">
                            <CalendarDays className="h-4 w-4" />
                            <span>{formatDate(date)}</span>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};

export default PostHero;
