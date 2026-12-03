import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { District, PerformanceItem, ShowSummary } from '../types/theatre';
import { formatDateLondon, formatGbp } from '../utils/format';

interface CalendarViewProps {
  shows: ShowSummary[];
  performances: PerformanceItem[];
  lastSyncedAt: string;
  onRefresh: () => void;
  onSelectPerformance: (perf: PerformanceItem) => void;
}

const MONTHS = [
  { key: '2026-12', label: 'December 2026', year: 2026, monthIndex: 11 },
  { key: '2027-01', label: 'January 2027', year: 2027, monthIndex: 0 },
];

export function CalendarView({
  shows,
  performances,
  lastSyncedAt,
  onRefresh,
  onSelectPerformance,
}: CalendarViewProps) {
  const [monthIdx, setMonthIdx] = useState(0);
  const [showFilter, setShowFilter] = useState<string>('all');
  const [districtFilter, setDistrictFilter] = useState<'All' | District>('All');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const activeMonth = MONTHS[monthIdx];

  const filteredPerformances = useMemo(() => {
    return performances.filter((p) => {
      if (showFilter !== 'all' && p.showId !== showFilter) return false;
      if (districtFilter !== 'All' && p.district !== districtFilter) return false;
      return true;
    });
  }, [performances, showFilter, districtFilter]);

  const monthCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(activeMonth.year, activeMonth.monthIndex, 1));
    // Monday-first grid (0 = Mon ... 6 = Sun)
    const startOffset = (firstDay.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(
      Date.UTC(activeMonth.year, activeMonth.monthIndex + 1, 0)
    ).getUTCDate();

    const cells: { day: number | null; dateStr?: string; perfs: PerformanceItem[] }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, perfs: [] });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dd = String(d).padStart(2, '0');
      const mm = String(activeMonth.monthIndex + 1).padStart(2, '0');
      const dateStr = `${activeMonth.year}-${mm}-${dd}`;
      const perfs = filteredPerformances.filter((p) => p.date === dateStr);
      cells.push({ day: d, dateStr, perfs });
    }
    return cells;
  }, [activeMonth, filteredPerformances]);

  const agendaPerformances = useMemo(() => {
    if (selectedDay) {
      return filteredPerformances.filter((p) => p.date === selectedDay);
    }
    return filteredPerformances.filter((p) => p.date.startsWith(activeMonth.key));
  }, [filteredPerformances, selectedDay, activeMonth.key]);

  const syncTimeLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Live';

  return (
    <section id="calendar" className="py-12 lg:py-16 border-b border-[#E4DDD0] bg-[#F3EFE6]/45">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header + Real-time Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E4DDD0]">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#665E54] font-medium">
              02. Real-Time Calendar
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-[#181512]">
              Live London Performance Schedule
            </h2>
            <p className="mt-2 text-sm text-[#575048]">
              Seat counts synchronize in real time with the box office. Select any performance to
              inspect its floorplan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter calendar by production"
              value={showFilter}
              onChange={(e) => {
                setShowFilter(e.target.value);
                setSelectedDay(null);
              }}
              className="px-3 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#D8CFBE] rounded-md text-[#181512] min-h-[40px]"
            >
              <option value="all">All Productions</option>
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter calendar by London district"
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value as 'All' | District);
                setSelectedDay(null);
              }}
              className="px-3 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#D8CFBE] rounded-md text-[#181512] min-h-[40px]"
            >
              <option value="All">All London Districts</option>
              <option value="East London">East London (E1W)</option>
              <option value="Central">Central (EC1V)</option>
              <option value="Southbank">Southbank (SE1)</option>
              <option value="West London">West London (TW8 / TW9)</option>
            </select>

            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#D8CFBE] rounded-md text-[#181512] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap min-h-[40px]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">Synced {syncTimeLabel}</span>
            </button>
          </div>
        </div>

        {/* 2-Column Calendar Grid + Agenda List */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Month Grid */}
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-5">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EDE7DB]">
              <h3 className="font-editorial text-2xl font-semibold text-[#181512]">
                {activeMonth.label}
              </h3>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={monthIdx === 0}
                  onClick={() => {
                    setMonthIdx(0);
                    setSelectedDay(null);
                  }}
                  aria-label="Previous month"
                  className="p-2 border border-[#E4DDD0] rounded-md text-[#181512] disabled:opacity-40 hover:bg-[#F3EFE6] min-h-[36px] min-w-[36px] flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={monthIdx === MONTHS.length - 1}
                  onClick={() => {
                    setMonthIdx(1);
                    setSelectedDay(null);
                  }}
                  aria-label="Next month"
                  className="p-2 border border-[#E4DDD0] rounded-md text-[#181512] disabled:opacity-40 hover:bg-[#F3EFE6] min-h-[36px] min-w-[36px] flex items-center justify-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium uppercase tracking-wider text-[#665E54]">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {monthCells.map((cell, idx) => {
                if (!cell.day || !cell.dateStr) {
                  return <div key={`empty-${idx}`} className="h-20 rounded-md bg-[#FBF9F5]/60" />;
                }

                const hasPerfs = cell.perfs.length > 0;
                const isSelected = selectedDay === cell.dateStr;
                const anyOpen = cell.perfs.some((p) => p.availableSeats > 0);

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    disabled={!hasPerfs}
                    onClick={() =>
                      setSelectedDay((prev) => (prev === cell.dateStr ? null : cell.dateStr!))
                    }
                    className={`h-20 p-1.5 rounded-md border text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'border-[#7F1D1D] bg-[#7F1D1D]/5'
                        : hasPerfs
                          ? 'border-[#E4DDD0] bg-[#FBF9F5] hover:border-[#7F1D1D]/50'
                          : 'border-transparent bg-[#FBF9F5]/40 opacity-50 cursor-default'
                    }`}
                  >
                    <span className="font-mono text-xs font-medium text-[#181512] tabular-nums">
                      {cell.day}
                    </span>

                    {hasPerfs && (
                      <div className="space-y-0.5 w-full overflow-hidden">
                        {cell.perfs.slice(0, 2).map((p) => (
                          <div
                            key={p.id}
                            className={`text-[10px] leading-tight truncate px-1 py-0.5 rounded font-medium ${
                              p.availableSeats === 0
                                ? 'bg-[#E4DDD0] text-[#575048] line-through'
                                : p.availableSeats <= 8
                                  ? 'bg-[#92400E]/15 text-[#78350F]'
                                  : 'bg-[#14532D]/10 text-[#14532D]'
                            }`}
                          >
                            {p.time} · {p.showTitle.replace('The ', '').split(' ')[0]}
                          </div>
                        ))}
                        {!anyOpen && (
                          <span className="block text-[9px] text-[#575048]">Sold Out</span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upcoming Performances Agenda */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-semibold text-[#181512]">
                {selectedDay
                  ? `Performances on ${formatDateLondon(selectedDay)}`
                  : `${activeMonth.label} Performances`}
              </h3>
              {selectedDay && (
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="text-xs font-medium text-[#7F1D1D] underline underline-offset-4"
                >
                  Show Full Month
                </button>
              )}
            </div>

            {agendaPerformances.length === 0 ? (
              <div className="p-6 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg text-sm text-[#575048]">
                No performances match your current filter for this date.
              </div>
            ) : (
              <div className="divide-y divide-[#E4DDD0] bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg overflow-hidden">
                {agendaPerformances.map((perf) => {
                  const soldOut = perf.availableSeats === 0;
                  return (
                    <div
                      key={perf.id}
                      className="p-4 flex items-center justify-between gap-4 hover:bg-[#FBF9F5] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#665E54]">
                          <CalendarIcon className="w-3.5 h-3.5 text-[#7F1D1D] shrink-0" />
                          <span className="font-mono tabular-nums text-[#181512]">
                            {formatDateLondon(perf.date)} · {perf.time}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{perf.postcode}</span>
                        </div>
                        <p className="mt-1 font-editorial text-xl font-semibold text-[#181512] truncate">
                          {perf.showTitle}
                        </p>
                        <p className="text-xs text-[#575048] truncate">
                          {perf.venueName}
                          {perf.specialNote ? ` · ${perf.specialNote}` : ''}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3 text-xs">
                          <span
                            className={`font-medium tabular-nums ${
                              soldOut
                                ? 'text-[#575048]'
                                : perf.availableSeats <= 8
                                  ? 'text-[#92400E]'
                                  : 'text-[#14532D]'
                            }`}
                          >
                            {perf.availabilityStatus} ({perf.availableSeats}/{perf.totalSeats} seats)
                          </span>
                          <span aria-hidden="true" className="text-[#C9BFA9]">
                            ·
                          </span>
                          <span className="font-mono tabular-nums text-[#181512]">
                            From {formatGbp(perf.basePricePence)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={soldOut}
                        onClick={() => onSelectPerformance(perf)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 min-h-[40px] bg-[#7F1D1D] text-[#FBF9F5] hover:bg-[#661414] disabled:bg-[#E4DDD0] disabled:text-[#665E54] disabled:cursor-not-allowed transition-colors"
                      >
                        {soldOut ? 'Sold Out' : 'Pick Seats'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
