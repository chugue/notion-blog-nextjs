import Image from 'next/image';
import React from 'react';

const Threads = ({ className = 'h-4 w-4' }: { className?: string }) => {
  return (
    <Image src={'/icons/threads.svg'} alt="threads" width={20} height={20} className={className} />
  );
};

export default Threads;
