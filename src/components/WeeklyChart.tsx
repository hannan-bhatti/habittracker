import type React from 'react';
import {
  BarChart,
  Cell,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import type { DailyChartPoint } from '../types/habit';

interface TooltipPayloadItem {
  payload: DailyChartPoint;
}

interface CustomChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}

/**
 * Declared outside the component to prevent recreation during render (fixes Oxlint static-components warning).
 */
export const CustomChartTooltip: React.FC<CustomChartTooltipProps> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm text-slate-800 dark:text-slate-200">
        <p className="font-bold text-xs text-slate-900 dark:text-slate-100">
          {data.fullDay} <span className="text-slate-400 font-normal">({data.date})</span>
        </p>
        <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
          {data.isFrozen ? 'Sick day' : `${data.completed} of ${data.total} done (${data.percentage}%)`}
        </p>
      </div>
    );
  }
  return null;
};

interface WeeklyChartProps {
  chartData: DailyChartPoint[];
  isDarkMode: boolean;
}

export const WeeklyChart: React.FC<WeeklyChartProps> = ({ chartData, isDarkMode }) => {
  const axis = isDarkMode ? '#9a968d' : '#6f6c66';
  const grid = isDarkMode ? '#232a2e' : '#efede8';
  return (
    <section className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" aria-label="Daily completion this week">
      <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-50">Day by day</h2>
      <p className="text-[13px] text-slate-500 dark:text-slate-400 mb-4">Share of scheduled habits done each day.</p>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={grid} />
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: axis, fontSize: 12 }} />
            <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} tick={{ fill: axis, fontSize: 11 }} />
            <Tooltip content={<CustomChartTooltip />} cursor={{ fill: isDarkMode ? '#171e22' : '#f7f6f2' }} />
            <Bar dataKey="percentage" radius={[8, 8, 8, 8]} maxBarSize={28}>
              {chartData.map((d) => (
                <Cell key={d.dateStr} fill={d.isFrozen ? (isDarkMode ? '#0c4a6e' : '#bae6fd') : isDarkMode ? '#57ab9e' : '#21756b'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
