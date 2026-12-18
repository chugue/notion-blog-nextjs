'use client';

import LoadingSpinner from '@/shared/components/LoadingSpinner';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/card';
import { MainPageChartData } from '@/shared/types/main-page-chartdata';
import { cn } from '@/shared/utils/tailwind-cn';
import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import React from 'react';

import { chartConfig } from './visit-chart-config';

// recharts는 무거워서 첫 화면 번들에서 분리해 지연 로딩한다
const VisitChart = dynamic(() => import('./VisitChart'), {
  ssr: false,
  loading: () => <div className="h-[150px] w-full" />,
});

export function VisitStats({ className }: { className?: string }) {
  const { data: siteMetrics, isLoading } = useQuery({
    queryKey: ['site-metrics-client'],
    queryFn: async () => {
      const res = await fetch('/api/site-metrics').then((res) => res.json());
      if (!res.success) return [];

      return res.data as MainPageChartData[];
    },
    staleTime: 5 * 60 * 1000, // 5분
  });

  const total = React.useMemo(
    () => ({
      daily: siteMetrics?.[siteMetrics.length - 1]?.daily,
      total: siteMetrics?.[siteMetrics.length - 1]?.total,
    }),
    [siteMetrics]
  );

  return (
    <Card className={cn('items-center justify-center p-0', className)}>
      <CardContent className="flex w-full flex-col gap-0">
        {isLoading ? (
          <div className="flex h-[250px] items-center justify-center">
            <LoadingSpinner />
          </div>
        ) : (
          <>
            <CardHeader className="flex w-full flex-col items-center justify-center">
              <div className="flex h-[100px] w-full flex-row items-center gap-10">
                <div className="order-1 flex flex-1 flex-col items-center justify-between gap-4">
                  <span className="text-muted-foreground text-md whitespace-nowrap">
                    {chartConfig.daily.label}
                  </span>
                  <span className="text-lg leading-none font-bold sm:text-3xl">
                    {total.daily?.toLocaleString()}
                  </span>
                </div>
                <span className="order-2 h-[80%] items-center border-l-1 border-gray-600" />

                <div className="order-3 flex flex-1 flex-col items-center justify-center gap-4">
                  <span className="text-muted-foreground text-md whitespace-nowrap">
                    {chartConfig.total.label}
                  </span>
                  <span className="text-lg leading-none font-bold sm:text-3xl">
                    {total.total?.toLocaleString()}
                  </span>
                </div>
              </div>
            </CardHeader>
            <VisitChart data={siteMetrics ?? []} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
