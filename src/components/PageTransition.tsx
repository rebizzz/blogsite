'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export function PageTransition({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div key={pathname} className="page-transition">
      {children}
    </div>
  );
}
