import { ArrowRight, MapPin } from 'lucide-react';
import { useState } from 'react';
import type { ShowSummary } from '../types/theatre';
import { formatGbp } from '../utils/format';

interface HeroSectionProps {
  featuredShow?: ShowSummary;
  publicStats: {
    showsCount: number;
    performancesCount: number;
    totalSeatsBooked: number;
    occupancyRate: number;
    avgRating: number;
    reviewsCount: number;
  };
  onExploreSeating: (showId: string) => void;
  onViewCalendar: () => void;
}

export function HeroSection({
  featuredShow,
  publicStats,
  onExploreSeating,
  onViewCalendar,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  const heroImg =
    featuredShow?.imagePath ?? '/src/assets/images/hero_shadwell_vaults_1796330805700.jpg';

  return (
    <section className="border-b border-[#E4DDD0] bg-[#FBF9F5]">
      <div className="max-w-7xl mx-auto px-6 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#665E54] font-medium mb-4">
                London Winter Season 2026–27 · Site-Specific Immersive Stage
              </p>

              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.06] font-semibold text-[#181512] text-balance max-w-xl">
                Intimate London Theatre in Vaults, Crypts &amp; Glasshouses
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#4B443C] leading-relaxed max-w-xl">
                Curated thirty-six to forty-seat productions staged inside historic spaces across
                Wapping, Clerkenwell, Kew, Waterloo, and Syon Park—with live architectural seat
                maps and real-time evening availability.
              </p>

              {featuredShow && (
                <div className="mt-6 pt-5 border-t border-[#E4DDD0] max-w-xl">
                  <div className="flex items-center gap-2 text-xs text-[#665E54]">
                    <MapPin className="w-3.5 h-3.5 text-[#7F1D1D] shrink-0" />
                    <span>Featured Production</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {featuredShow.venueName}, {featuredShow.postcode}
                    </span>
                  </div>
                  <p className="mt-1.5 font-editorial text-2xl font-medium text-[#181512]">
                    {featuredShow.title}
                  </p>
                  <p className="mt-1 text-sm text-[#575048]">
                    “{featuredShow.criticQuote.text}” — {featuredShow.criticQuote.source}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  onExploreSeating(featuredShow?.id ?? 'shadwell-lanterns')
                }
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#7F1D1D] text-[#FBF9F5] rounded-md hover:bg-[#661414] transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D]"
              >
                <span>Select Seats &amp; Book</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onViewCalendar}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#181512] bg-[#F3EFE6] border border-[#D8CFBE] rounded-md hover:bg-[#EAE3D5] transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D]"
              >
                <span>View Real-Time Calendar</span>
              </button>
            </div>
          </div>

          {/* Right Media Column — matched height via items-stretch + lg:h-full */}
          <div className="lg:col-span-6">
            <figure className="relative h-full min-h-[320px] lg:min-h-[440px] rounded-lg overflow-hidden border border-[#E4DDD0] bg-[#1C1815]">
              {!imgError ? (
                <img
                  src={heroImg}
                  alt="Candlelit brick archways inside Wapping Hydraulic Vaults staged for The Shadwell Lanterns"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#2B221D] to-[#14110F] text-[#FBF9F5]">
                  <span className="font-editorial text-3xl">Wapping Hydraulic Vaults</span>
                  <span className="text-xs tracking-widest uppercase mt-2 text-[#D6CEBE]">
                    East London E1W 3SG
                  </span>
                </div>
              )}
              <figcaption className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-[#FBF9F5]">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#E4DDD0]">
                      Wapping Hydraulic Vaults E1W · Promenade Labyrinth
                    </p>
                    <p className="font-editorial text-xl font-medium mt-0.5">
                      The Shadwell Lanterns
                    </p>
                  </div>
                  <p className="font-mono text-xs tabular-nums text-[#F3EFE6] whitespace-nowrap">
                    From {formatGbp(featuredShow?.basePricePence ?? 5400)}
                  </p>
                </div>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Full-Width 4-Column Operational Box Office Strip */}
        <div className="mt-10 pt-6 border-t border-[#E4DDD0] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#665E54]">Active Productions</p>
            <p className="mt-1 font-mono text-xl font-medium text-[#181512] tabular-nums">
              {publicStats.showsCount} London Sites
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[#665E54]">Upcoming Performances</p>
            <p className="mt-1 font-mono text-xl font-medium text-[#181512] tabular-nums">
              {publicStats.performancesCount} Dates Open
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[#665E54]">Season Occupancy</p>
            <p className="mt-1 font-mono text-xl font-medium text-[#181512] tabular-nums">
              {publicStats.occupancyRate}% Reserved
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[#665E54]">Audience &amp; Press Rating</p>
            <p className="mt-1 font-mono text-xl font-medium text-[#181512] tabular-nums">
              {publicStats.avgRating} / 5.0 ({publicStats.reviewsCount} reviews)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
