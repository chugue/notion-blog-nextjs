'use client';

import { Globe } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type IconSource = 'proxy' | 'direct' | 'fallback';

interface BookmarkIconProps {
    src: string;
    alt: string;
}

const getDirectUrl = (proxySrc: string): string | null =>
    new URLSearchParams(proxySrc.split('?')[1]).get('url');

const BookmarkIcon = ({ src, alt }: BookmarkIconProps) => {
    const imageRef = useRef<HTMLImageElement>(null);
    const [source, setSource] = useState<IconSource>('proxy');
    const directUrl = getDirectUrl(src);

    const handleError = () => {
        setSource((current) => (current === 'proxy' && directUrl ? 'direct' : 'fallback'));
    };

    // 하이드레이션 전에 실패한 이미지는 onError 가 다시 오지 않는다
    useEffect(() => {
        const image = imageRef.current;
        if (image?.complete && image.naturalWidth === 0) handleError();
    }, [source]);

    if (source === 'fallback') {
        return <Globe className="text-muted-foreground h-4 w-4" aria-hidden />;
    }

    return (
        // 봇을 막는 사이트는 서버 프록시에 403 을 주므로 브라우저 직접 요청을 한 번 더 시도한다.
        // next/image 를 쓰지 않는 이유: 옵티마이저가 ICO 를 거부한다.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            ref={imageRef}
            src={source === 'proxy' ? src : (directUrl ?? src)}
            alt={alt}
            referrerPolicy="no-referrer"
            className="h-4 w-4 rounded-sm object-contain"
            onError={handleError}
        />
    );
};

export default BookmarkIcon;
