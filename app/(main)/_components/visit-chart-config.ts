import type { ChartConfig } from '@/shared/components/ui/chart';

export const chartConfig = {
  daily: {
    label: '금일 방문자수',
    color: 'var(--chart-1)',
  },
  total: {
    label: '누적 방문자수',
    color: 'var(--chart-2)',
  },
} as ChartConfig;
