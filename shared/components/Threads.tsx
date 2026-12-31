import Image from 'next/image';
import React from 'react';

// 아이콘이 흰색이라 라이트 모드에서는 반전해서 보이게 한다
const Threads = ({ className = 'h-4 w-4' }: { className?: string }) => {
  return (
    <Image src={'/icons/threads.svg'} alt="threads" width={20} height={20} className={`${className} invert dark:invert-0`} />
  );
};

export default Threads;
