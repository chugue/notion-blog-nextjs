'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { CodeBlock } from 'notion-types';
import { getBlockTitle } from 'notion-utils';
import { useRef, useState } from 'react';
import { useHighlightedCode } from './HighlightedCodeContext';

gsap.registerPlugin(ScrollTrigger);

const COPIED_LABEL_MS = 2000;

const CustomCodeBlock = ({ block }: { block: CodeBlock }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const highlightedHtml = useHighlightedCode(block.id);
    const [isCopied, setIsCopied] = useState(false);

    const code = getBlockTitle(block, {} as never) || '';
    const language = (() => {
        const lang = block.properties?.language?.[0]?.[0];
        if (!lang || lang === 'plain_text' || lang === 'plain text') {
            return 'plaintext';
        }
        return lang;
    })();

    useGSAP(
        () => {
            if (containerRef.current) {
                gsap.fromTo(
                    containerRef.current,
                    { opacity: 0, y: 50 },
                    { y: 0, opacity: 1, duration: 1.5, ease: 'power4.out' }
                );
            }
        },
        { scope: containerRef }
    );

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), COPIED_LABEL_MS);
        } catch (error) {
            console.error('코드 복사 중 오류 발생:', error);
        }
    };

    return (
        <div ref={containerRef} className="code-block w-full opacity-0">
            <div className="code-block-header">
                <div className="code-block-language">{language}</div>
                <button type="button" className="code-block-copy" onClick={handleCopy}>
                    {isCopied ? 'Copied' : 'Copy'}
                </button>
            </div>

            {highlightedHtml ? (
                <div
                    className="shiki-code-block w-full overflow-x-auto"
                    dangerouslySetInnerHTML={{ __html: highlightedHtml }}
                />
            ) : (
                <pre className="code-block-fallback">
                    <code>{code}</code>
                </pre>
            )}
        </div>
    );
};

export default CustomCodeBlock;
