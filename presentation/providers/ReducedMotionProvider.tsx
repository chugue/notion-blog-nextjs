'use client';

import { MotionConfig } from 'framer-motion';
import { gsap } from 'gsap';
import { useEffect } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
// 동작 줄이기 설정 시 GSAP 트윈을 사실상 즉시 끝내서 최종 상태(opacity: 1 등)만 보이게 한다
const REDUCED_TIME_SCALE = 1000;

export function ReducedMotionProvider({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        const media = window.matchMedia(REDUCED_MOTION_QUERY);
        const apply = () => {
            gsap.globalTimeline.timeScale(media.matches ? REDUCED_TIME_SCALE : 1);
        };

        apply();
        media.addEventListener('change', apply);
        return () => media.removeEventListener('change', apply);
    }, []);

    // framer-motion은 OS 설정을 따라 transform/레이아웃 애니메이션을 끈다
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
