import React, { useMemo } from 'react';
import { Users } from 'lucide-react';
import { usePrefs } from '../../../i18n/PrefsContext';

export interface AgePoint {
  label: string;
  percentage: number;
}

interface VisitorsByAgeChartProps {
  data?: AgePoint[];
}

export const VisitorsByAgeChart: React.FC<VisitorsByAgeChartProps> = React.memo(({ data = [] }) => {
  const { locale } = usePrefs();
  const isAr = locale === 'ar';
  const gradId = React.useId().replace(/:/g, '');

  const points = data;

  const maxY = useMemo(() => {
    if (!points || points.length === 0) return 25;
    const maxVal = Math.max(...points.map((p) => p.percentage), 10);
    return Math.ceil(maxVal / 5) * 5 || 25;
  }, [points]);

  const peakPct = useMemo(() => {
    if (!points.length) return 0;
    return Math.max(...points.map((p) => p.percentage));
  }, [points]);

  const yTicks = useMemo(() => {
    const step = maxY / 5;
    return [maxY, Math.round(step * 4), Math.round(step * 3), Math.round(step * 2), Math.round(step), 0];
  }, [maxY]);

  const chartHeight = 150;
  const chartWidth = 460;
  const barWidth = 26;
  const peakGrad = `agePeakGrad-${gradId}`;
  const normGrad = `ageNormGrad-${gradId}`;

  return (
    <div
      className="u-card p-4 sm:p-5 rounded-[1.25rem] shadow-xs flex flex-col justify-between h-full min-h-[280px] w-full"
      style={{ fontFamily: 'var(--font-ui)' }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="u-icon-brand w-8 h-8 rounded-xl flex items-center justify-center">
          <Users className="w-4 h-4" strokeWidth={1.75} />
        </div>
        <div>
          <h3 className="text-sm font-black leading-tight" style={{ color: 'var(--text)' }}>
            {isAr ? 'الزوار حسب الفئة العمرية' : 'Visitors by Age'}
          </h3>
          <p className="text-[11px] font-bold" style={{ color: 'var(--muted)' }}>
            {isAr ? 'من أي فئات عمرية يأتي زوار متجرك؟' : 'Which age groups are your visitors from?'}
          </p>
        </div>
      </div>

      {points.length === 0 ? (
        <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
          <div className="u-icon-brand w-10 h-10 rounded-2xl flex items-center justify-center mb-2.5">
            <Users className="w-5 h-5" style={{ color: 'var(--muted)' }} strokeWidth={1.75} />
          </div>
          <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>
            {isAr ? 'لا توجد بيانات ديموغرافية بعد' : 'No demographic data available'}
          </p>
          <p className="text-xs mt-1 max-w-[240px]" style={{ color: 'var(--muted)' }}>
            {isAr
              ? 'أضف تاريخ الميلاد من صفحة العملاء، ثم تظهر الفئات العمرية هنا'
              : 'Add a date of birth on the Customers page — age groups appear here'}
          </p>
        </div>
      ) : (
        <div className="relative w-full overflow-hidden pt-1">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight + 35}`}
            className="w-full h-auto overflow-visible"
          >
            <defs>
              <linearGradient id={peakGrad} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7b2cbf" />
                <stop offset="100%" stopColor="#9d4edd" />
              </linearGradient>
              <linearGradient id={normGrad} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#48cae4" />
                <stop offset="100%" stopColor="#a0c4ff" />
              </linearGradient>
            </defs>

            {yTicks.map((tick) => {
              const y = chartHeight - (tick / maxY) * chartHeight + 10;
              return (
                <g key={tick} className="text-slate-700 dark:text-slate-300">
                  <text
                    x={isAr ? chartWidth - 8 : 26}
                    y={y + 3.5}
                    textAnchor={isAr ? 'start' : 'end'}
                    fontSize="10"
                    fontWeight="700"
                    fill="currentColor"
                  >
                    {tick}%
                  </text>
                  <line
                    x1={36}
                    y1={y}
                    x2={chartWidth - 10}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.2"
                    strokeDasharray="2 3"
                  />
                </g>
              );
            })}

            {points.map((pt, idx) => {
              const colWidth = (chartWidth - 55) / points.length;
              const x = 38 + idx * colWidth + (colWidth - barWidth) / 2;
              const barHeight = (pt.percentage / maxY) * chartHeight;
              const y = chartHeight - barHeight + 10;
              const highlighted = peakPct > 0 && pt.percentage === peakPct;

              return (
                <g key={idx} className="cursor-pointer group">
                  <text
                    x={x + barWidth / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="800"
                    fill="currentColor"
                    className={
                      highlighted
                        ? 'text-purple-700 dark:text-purple-300 font-black'
                        : 'text-slate-900 dark:text-slate-100 font-extrabold'
                    }
                  >
                    {pt.percentage}%
                  </text>

                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(2, barHeight)}
                    rx={5}
                    fill={highlighted ? `url(#${peakGrad})` : `url(#${normGrad})`}
                    className="transition-all duration-150 group-hover:brightness-105"
                  />

                  <text
                    x={x + barWidth / 2}
                    y={chartHeight + 25}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="currentColor"
                    className={
                      highlighted
                        ? 'text-purple-700 dark:text-purple-300 font-black'
                        : 'text-slate-800 dark:text-slate-200 font-bold'
                    }
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
});

VisitorsByAgeChart.displayName = 'VisitorsByAgeChart';
