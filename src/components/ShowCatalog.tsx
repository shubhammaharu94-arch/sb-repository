import { Clock, MapPin, Star } from 'lucide-react';
import { useState } from 'react';
import type { District, ShowSummary } from '../types/theatre';
import { formatGbp } from '../utils/format';

interface ShowCatalogProps {
  shows: ShowSummary[];
  selectedShowId: string;
  onSelectShowForBooking: (showId: string) => void;
}

const DISTRICTS: ('All' | District)[] = [
  'All',
  'East London',
  'Central',
  'Southbank',
  'West London',
];

export function ShowCatalog({
  shows,
  selectedShowId,
  onSelectShowForBooking,
}: ShowCatalogProps) {
  const [districtFilter, setDistrictFilter] = useState<'All' | District>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredShows =
    districtFilter === 'All'
      ? shows
      : shows.filter((s) => s.district === districtFilter);

  return (
    <section id="productions" className="py-12 lg:py-16 border-b border-[#E4DDD0]">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Heading + Interactive District Filter */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4DDD0]">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#665E54] font-medium">
              01. Curated Repertory
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-[#181512] text-balance">
              Unique Immersive Productions Across London
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter shows by London district"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE6] border border-[#E4DDD0] rounded-lg"
          >
            {DISTRICTS.map((district) => {
              const active = districtFilter === district;
              return (
                <button
                  key={district}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setDistrictFilter(district)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                    active
                      ? 'bg-[#FFFFFF] text-[#181512] shadow-sm'
                      : 'text-[#575048] hover:text-[#181512]'
                  }`}
                >
                  {district === 'All' ? 'All Districts' : district}
                </button>
              );
            })}
          </div>
        </div>

        {/* Shows Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredShows.map((show) => {
            const isSelected = show.id === selectedShowId;
            return (
              <article
                key={show.id}
                className={`flex flex-col bg-[#FFFFFF] border rounded-lg overflow-hidden transition-colors ${
                  isSelected ? 'border-[#7F1D1D]' : 'border-[#E4DDD0]'
                }`}
              >
                <div className="aspect-[4/3] bg-[#1C1815] overflow-hidden relative">
                  {!failedImages[show.id] ? (
                    <img
                      src={show.imagePath}
                      alt={`${show.title} staged at ${show.venueName}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [show.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#29221D] text-[#FBF9F5]">
                      <span className="font-editorial text-2xl">{show.title}</span>
                      <span className="text-xs mt-1 text-[#D6CEBE]">{show.venueName}</span>
                    </div>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Zero-pill unboxed metadata */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#665E54]">
                      <span>{show.district}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{show.postcode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{show.format}</span>
                    </div>

                    <h3 className="mt-2 font-editorial text-2xl font-semibold text-[#181512] leading-tight">
                      {show.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-[#575048]">
                      {show.subtitle}
                    </p>

                    <p className="mt-3 text-sm text-[#4B443C] leading-relaxed line-clamp-3">
                      {show.synopsis}
                    </p>

                    <div className="mt-4 pt-4 border-t border-[#EDE7DB] space-y-1.5 text-xs text-[#575048]">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#7F1D1D] shrink-0" />
                        <span className="truncate">
                          {show.venueName}, {show.venueAddress}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#665E54] shrink-0" />
                          <span className="tabular-nums">
                            {show.durationMinutes} mins · Age {show.ageGuidance}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#181512]">
                          <Star className="w-3.5 h-3.5 fill-[#92400E] text-[#92400E]" />
                          {show.avgRating} ({show.reviewCount})
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#EDE7DB] flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#665E54]">
                        {show.upcomingCount} dates · {show.totalAvailableSeats} seats left
                      </p>
                      <p className="font-mono text-sm font-medium text-[#181512] tabular-nums">
                        {formatGbp(show.basePricePence)} – {formatGbp(show.maxPricePence)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectShowForBooking(show.id)}
                      className="px-4 py-2 text-xs font-semibold bg-[#181512] text-[#FBF9F5] rounded-md hover:bg-[#7F1D1D] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Select Seats
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
