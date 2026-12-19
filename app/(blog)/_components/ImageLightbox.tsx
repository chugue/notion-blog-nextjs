'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

/** 본문 이미지 블록만 대상으로 한다(페이지 아이콘, 컬렉션 카드 커버 등은 제외). */
const IMAGE_SELECTOR = '.notion-asset-wrapper-image img';

interface LightboxImage {
    src: string;
    alt: string;
}

/**
 * 본문 사진을 클릭하면 크게 보여주는 팝업.
 * react-notion-x 렌더러를 건드리지 않도록 document 클릭 이벤트 위임으로 이미지 클릭을 잡는다.
 */
const ImageLightbox = () => {
    const [image, setImage] = useState<LightboxImage | null>(null);

    useEffect(() => {
        const handleClick = (event: MouseEvent) => {
            const target = event.target;
            if (!(target instanceof HTMLImageElement) || !target.matches(IMAGE_SELECTOR)) return;
            // 링크로 감싼 이미지는 원래 동작(이동)을 유지한다.
            if (target.closest('a')) return;

            const src = target.currentSrc || target.src;
            if (!src) return;
            event.preventDefault();
            setImage({ src, alt: target.alt === 'notion image' ? '' : target.alt });
        };

        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, []);

    return (
        <DialogPrimitive.Root
            open={image !== null}
            onOpenChange={(open) => !open && setImage(null)}
        >
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-[200] bg-black/85 backdrop-blur-sm" />
                <DialogPrimitive.Content
                    className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed inset-0 z-[201] flex flex-col items-center justify-center gap-3 p-4 duration-200 outline-none sm:p-10"
                    onClick={() => setImage(null)}
                    aria-describedby={undefined}
                >
                    <DialogPrimitive.Title className="sr-only">
                        {image?.alt || '이미지 크게 보기'}
                    </DialogPrimitive.Title>
                    {image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={image.src}
                            alt={image.alt}
                            data-testid="lightbox-image"
                            className="max-h-[calc(100svh-6rem)] max-w-full cursor-zoom-out rounded-lg object-contain shadow-2xl"
                        />
                    )}
                    {image?.alt && (
                        <p className="max-w-3xl text-center text-sm text-white/80">{image.alt}</p>
                    )}
                    <DialogPrimitive.Close
                        className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
                        aria-label="닫기"
                    >
                        <XIcon className="size-5" />
                    </DialogPrimitive.Close>
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
};

export default ImageLightbox;
