'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ExtendedRecordMap } from 'notion-types';
import { NotionRenderer } from 'react-notion-x';
import { useTheme } from 'next-themes';

const AboutPageContent = ({ recordMap }: { recordMap: ExtendedRecordMap }) => {
  const { resolvedTheme } = useTheme();

  return (
    <div className="flex">
      <NotionRenderer
        recordMap={recordMap}
        fullPage={false}
        darkMode={resolvedTheme !== 'light'}
        previewImages={true}
        mapPageUrl={() => '#'}
        components={{
          nextImage: Image,
          nextLink: Link,
        }}
      />
    </div>
  );
};

export default AboutPageContent;
