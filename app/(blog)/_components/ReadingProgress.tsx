'use client';

import { useEffect, useRef } from 'react';

/** 상단 메뉴 바로 아래에 붙는 읽기 진행 막대. 스크롤한 만큼 가로로 찬다. */
const ReadingProgress = () => {
    const barRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            const el = document.documentElement;
            const max = el.scrollHeight - el.clientHeight;
            const ratio = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0;
            if (barRef.current) barRef.current.style.transform = `scaleX(${ratio})`;
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (frame) cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <div
            ref={barRef}
            aria-hidden
            className="bg-primary fixed top-[var(--header-height)] left-0 z-99 h-[3px] w-full origin-left"
            // Tailwind v4의 scale-x-* 는 CSS `scale` 속성이라 transform과 곱해져 항상 0이 된다.
            // 그래서 초기값도 transform으로 준다.
            style={{ transform: 'scaleX(0)' }}
        />
    );
};

export default ReadingProgress;
