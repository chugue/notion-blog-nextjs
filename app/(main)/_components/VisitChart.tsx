'use client';

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/shared/components/ui/chart';
import { MainPageChartData } from '@/shared/types/main-page-chartdata';

import { chartConfig } from './visit-chart-config';

export default function VisitChart({ data }: { data: MainPageChartData[] }) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-[150px] w-full">
      <AreaChart
        accessibilityLayer
        data={data}
        margin={{
          left: 10,
          right: 10,
        }}
      >
        <defs>
          <linearGradient id="fillDaily" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.8} />
            <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.1} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          padding={{ left: 0, right: 0 }}
          minTickGap={32}
          width={100}
          tickFormatter={(value) => {
            const date = new Date(value);
            return date.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            });
          }}
        />
        <YAxis
          dataKey="daily"
          width={0}
          tickMargin={8}
          // dataMax이 차트 높이의 70% 위치에 오도록 상단을 dataMax / 0.7으로 설정
          domain={[
            0,
            (dataMax: number) =>
              // 소수점 3자리로 반올림해 정밀도 유지
              Number((dataMax / 0.7).toFixed(3)),
          ]}
          tickFormatter={(v) => v.toLocaleString()}
          allowDecimals={false}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              className="w-fit"
              nameKey="views"
              labelFormatter={(value) => {
                return new Date(value).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });
              }}
            />
          }
        />
        <Area
          dataKey="daily"
          type="monotone"
          fill="url(#fillDaily)"
          fillOpacity={0.4}
          stroke="var(--color-primary)"
          strokeWidth={2}
          // @ts-expect-error dot 타입 정의 추가 필요
          dot={(props) => {
            const { index } = props;
            const isLastPoint = index === (data?.length || 0) - 1;

            if (!isLastPoint) return null;

            return (
              <g key={index}>
                {/* 첫 번째 레이더 원 */}
                <circle
                  cx={props.cx}
                  cy={props.cy}
                  r={3}
                  fill="var(--color-primary)"
                  opacity={0.6}
                >
                  <animate
                    attributeName="r"
                    values="3;15"
                    dur="3s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    values="0.6;0"
                    dur="3s"
                    repeatCount="indefinite"
                  />
                </circle>
                {/* 두 번째 레이더 원 (시차) */}
                <circle
                  cx={props.cx}
                  cy={props.cy}
                  r={3}
                  fill="var(--color-primary)"
                  opacity={0.6}
                >
                  <animate
                    attributeName="r"
                    values="3;15"
                    dur="3s"
                    begin="2s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    values="0.6;0"
                    dur="3s"
                    begin="2s"
                    repeatCount="indefinite"
                  />
                </circle>
                {/* 메인 점 */}
                <circle cx={props.cx} cy={props.cy} r={5} fill="var(--color-primary)" />
              </g>
            );
          }}
        />
      </AreaChart>
    </ChartContainer>
  );
}
