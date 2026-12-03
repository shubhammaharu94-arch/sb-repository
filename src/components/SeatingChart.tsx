import { Accessibility, Check, Info, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PerformanceItem, SeatWithStatus, ShowSummary } from '../types/theatre';
import { formatDateLondon, formatGbp } from '../utils/format';

interface SeatingChartProps {
  shows: ShowSummary[];
  performances: PerformanceItem[];
  selectedShowId: string;
  selectedPerformanceId: string;
  onChangeShow: (showId: string) => void;
  onChangePerformance: (performanceId: string) => void;
  onProceedToCheckout: (params: {
    performance: PerformanceItem;
    show: ShowSummary;
    seats: SeatWithStatus[];
    promoCode: string;
  }) => void;
  refreshSignal: number;
}

export function SeatingChart({
  shows,
  performances,
  selectedShowId,
  selectedPerformanceId,
  onChangeShow,
  onChangePerformance,
  onProceedToCheckout,
  refreshSignal,
}: SeatingChartProps) {
  const [seats, setSeats] = useState<SeatWithStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [hoveredSeat, setHoveredSeat] = useState<SeatWithStatus | null>(null);
  const [promoCode, setPromoCode] = useState('');

  const activeShow = shows.find((s) => s.id === selectedShowId) ?? shows[0];
  const showPerformances = performances.filter((p) => p.showId === activeShow?.id);
  const activePerf =
    showPerformances.find((p) => p.id === selectedPerformanceId) ??
    showPerformances.find((p) => p.availableSeats > 0) ??
    showPerformances[0];

  useEffect(() => {
    if (!activePerf) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSelectedSeatIds([]);

    fetch(`/api/performances/${encodeURIComponent(activePerf.id)}/seats`)
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load venue seating chart.');
        return res.json();
      })
      .then((data: { seats: SeatWithStatus[] }) => {
        if (!cancelled) {
          setSeats(data.seats);
          setLoading(false);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setLoadError(err.message);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activePerf?.id, refreshSignal]);

  const toggleSeat = (seat: SeatWithStatus) => {
    if (seat.status === 'booked') return;
    setSelectedSeatIds((prev) => {
      if (prev.includes(seat.id)) {
        return prev.filter((id) => id !== seat.id);
      }
      if (prev.length >= 8) {
        return prev;
      }
      return [...prev, seat.id];
    });
  };

  const selectedSeats = seats.filter((s) => selectedSeatIds.includes(s.id));
  const subtotalPence = selectedSeats.reduce((sum, s) => sum + s.pricePence, 0);
  const feePence = selectedSeats.length > 0 ? selectedSeats.length * 150 + 150 : 0;

  const upperPromo = promoCode.trim().toUpperCase();
  const discountPence =
    upperPromo === 'LONDON10'
      ? Math.round(subtotalPence * 0.1)
      : upperPromo === 'MATINEE'
        ? Math.round(subtotalPence * 0.15)
        : 0;

  const totalPence = Math.max(0, subtotalPence + feePence - discountPence);
  const isRoundStage = activeShow?.id === 'kew-glasshouse';

  if (!activeShow || !activePerf) return null;

  return (
    <section id="ticketing" className="py-12 lg:py-16 border-b border-[#E4DDD0] bg-[#FBF9F5]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E4DDD0]">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#665E54] font-medium">
              03. Box Office &amp; Architectural Floorplan
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-[#181512]">
              Interactive Seating Chart &amp; Ticketing
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Choose production"
              value={activeShow.id}
              onChange={(e) => onChangeShow(e.target.value)}
              className="px-3.5 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#D8CFBE] rounded-md text-[#181512] min-h-[40px]"
            >
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.postcode})
                </option>
              ))}
            </select>

            <select
              aria-label="Choose performance date and time"
              value={activePerf.id}
              onChange={(e) => onChangePerformance(e.target.value)}
              className="px-3.5 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#D8CFBE] rounded-md text-[#181512] font-mono min-h-[40px]"
            >
              {showPerformances.map((p) => (
                <option key={p.id} value={p.id}>
                  {formatDateLondon(p.date)} · {p.time} ({p.availableSeats} left)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive SVG Seating Map */}
          <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EDE7DB]">
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-[#181512]">
                  {activeShow.venueName}
                </h3>
                <p className="text-xs text-[#575048]">
                  {activeShow.venueAddress}, {activeShow.postcode} · Doors {activePerf.doorsOpen} ·
                  Cast: {activePerf.castLead}
                </p>
              </div>

              {/* Explicit Legend (color + shape/label for accessibility) */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#575048]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-[#181512] bg-[#FBF9F5]" />
                  <span>Available</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-[#7F1D1D] text-white flex items-center justify-center text-[9px]">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                  <span>Selected</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-[#E4DDD0] border border-[#C9BFA9]" />
                  <span>Booked</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Accessibility className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  <span>Step-Free Bay</span>
                </span>
              </div>
            </div>

            {loading ? (
              <div className="h-[420px] flex items-center justify-center text-sm text-[#575048]">
                Loading live venue floorplan...
              </div>
            ) : loadError ? (
              <div className="h-[420px] flex items-center justify-center text-sm text-[#7F1D1D]">
                {loadError}
              </div>
            ) : (
              <div className="mt-5">
                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox="0 0 800 440"
                    className="w-full min-w-[600px] h-auto select-none"
                    role="img"
                    aria-label={`Interactive seating chart for ${activeShow.title} at ${activeShow.venueName}`}
                  >
                    {/* Architectural Room Outline */}
                    <rect
                      x="12"
                      y="12"
                      width="776"
                      height="416"
                      rx="10"
                      fill="#FBF9F5"
                      stroke="#E4DDD0"
                      strokeWidth="1.5"
                    />

                    {isRoundStage ? (
                      <>
                        {/* Kew Conservatory Central Circular Stage */}
                        <circle
                          cx="400"
                          cy="235"
                          r="74"
                          fill="#F3EFE6"
                          stroke="#C9BFA9"
                          strokeWidth="1.5"
                        />
                        <text
                          x="400"
                          y="230"
                          textAnchor="middle"
                          className="fill-[#181512] text-[13px] font-semibold"
                        >
                          CENTRAL FERN RING
                        </text>
                        <text
                          x="400"
                          y="248"
                          textAnchor="middle"
                          className="fill-[#665E54] text-[10px]"
                        >
                          360° Acoustic Performance
                        </text>
                      </>
                    ) : (
                      <>
                        {/* Vault / Crypt / Arch Promenade Stage */}
                        <path
                          d="M 140 36 L 660 36 L 620 112 L 180 112 Z"
                          fill="#F3EFE6"
                          stroke="#C9BFA9"
                          strokeWidth="1.5"
                        />
                        <text
                          x="400"
                          y="70"
                          textAnchor="middle"
                          className="fill-[#181512] text-[13px] font-semibold tracking-wider"
                        >
                          MAIN LANTERN STAGE &amp; PROMENADE THRESHOLD
                        </text>
                        <text
                          x="400"
                          y="90"
                          textAnchor="middle"
                          className="fill-[#665E54] text-[10px]"
                        >
                          {activeShow.secretEntryCue}
                        </text>
                        {/* Mezzanine Box Outlines */}
                        <rect
                          x="22"
                          y="132"
                          width="52"
                          height="245"
                          rx="6"
                          fill="#F3EFE6"
                          stroke="#E4DDD0"
                        />
                        <text
                          x="48"
                          y="146"
                          textAnchor="middle"
                          className="fill-[#665E54] text-[9px]"
                        >
                          WEST BOX
                        </text>
                        <rect
                          x="726"
                          y="132"
                          width="52"
                          height="245"
                          rx="6"
                          fill="#F3EFE6"
                          stroke="#E4DDD0"
                        />
                        <text
                          x="752"
                          y="146"
                          textAnchor="middle"
                          className="fill-[#665E54] text-[9px]"
                        >
                          EAST BOX
                        </text>
                      </>
                    )}

                    {/* Seats */}
                    {seats.map((seat) => {
                      const isBooked = seat.status === 'booked';
                      const isSelected = selectedSeatIds.includes(seat.id);
                      const isAccessible = Boolean(seat.accessible);

                      const fill = isBooked
                        ? '#E4DDD0'
                        : isSelected
                          ? '#7F1D1D'
                          : isAccessible
                            ? '#EFF6FF'
                            : '#FFFFFF';

                      const stroke = isBooked
                        ? '#C9BFA9'
                        : isSelected
                          ? '#7F1D1D'
                          : isAccessible
                            ? '#1E3A8A'
                            : '#181512';

                      const textColor = isBooked
                        ? '#7A7166'
                        : isSelected
                          ? '#FBF9F5'
                          : isAccessible
                            ? '#1E3A8A'
                            : '#181512';

                      return (
                        <g
                          key={seat.id}
                          transform={`translate(${seat.x}, ${seat.y})`}
                          role="button"
                          tabIndex={isBooked ? -1 : 0}
                          aria-label={`Seat ${seat.id}, ${seat.zone}, ${formatGbp(seat.pricePence)}, ${isBooked ? 'Booked' : isSelected ? 'Selected' : 'Available'}`}
                          onClick={() => toggleSeat(seat)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggleSeat(seat);
                            }
                          }}
                          onMouseEnter={() => setHoveredSeat(seat)}
                          onFocus={() => setHoveredSeat(seat)}
                          className={isBooked ? 'cursor-not-allowed' : 'cursor-pointer'}
                        >
                          <rect
                            x="-18"
                            y="-15"
                            width="36"
                            height="30"
                            rx="5"
                            fill={fill}
                            stroke={stroke}
                            strokeWidth={isSelected ? 2 : 1.25}
                          />
                          <text
                            x="0"
                            y="4"
                            textAnchor="middle"
                            fill={textColor}
                            className="text-[10px] font-mono font-medium pointer-events-none"
                          >
                            {seat.id}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Live Sightline & Pricing Inspector */}
                <div className="mt-4 p-3.5 rounded-md bg-[#FBF9F5] border border-[#E4DDD0] flex flex-wrap items-center justify-between gap-3 text-xs">
                  {hoveredSeat ? (
                    <>
                      <div className="flex items-center gap-2 text-[#181512]">
                        <Info className="w-4 h-4 text-[#7F1D1D] shrink-0" />
                        <span className="font-mono font-semibold">{hoveredSeat.id}</span>
                        <span>· {hoveredSeat.zone}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#575048]">{hoveredSeat.sightlineNote}</span>
                      </div>
                      <div className="font-mono font-medium tabular-nums text-[#181512]">
                        {formatGbp(hoveredSeat.pricePence)} ·{' '}
                        {hoveredSeat.status === 'booked' ? 'Reserved' : 'Available'}
                      </div>
                    </>
                  ) : (
                    <span className="text-[#575048]">
                      Hover or focus any seat on the architectural plan to inspect sightlines, zone
                      inclusions, and pricing.
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Ticket Folio Summary Panel */}
          <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#EDE7DB] pb-4">
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-[#181512]">
                  Your Ticket Folio
                </h3>
                <p className="text-xs text-[#575048]">
                  {formatDateLondon(activePerf.date)} · {activePerf.time}
                </p>
              </div>
              <Ticket className="w-5 h-5 text-[#7F1D1D]" />
            </div>

            {selectedSeats.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[#D8CFBE] rounded-md px-4">
                <p className="text-sm font-medium text-[#181512]">No seats selected yet</p>
                <p className="mt-1 text-xs text-[#575048]">
                  Click up to 8 available seats on the floorplan to reserve your party together.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <ul className="divide-y divide-[#EDE7DB]">
                  {selectedSeats.map((s) => (
                    <li
                      key={s.id}
                      className="py-2 flex items-center justify-between gap-3 text-sm"
                    >
                      <div>
                        <span className="font-mono font-medium text-[#181512]">{s.id}</span>
                        <span className="ml-2 text-xs text-[#575048]">{s.zone}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono tabular-nums text-[#181512]">
                          {formatGbp(s.pricePence)}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSeat(s)}
                          className="text-xs text-[#7F1D1D] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Promo code input */}
                <div className="pt-2">
                  <label
                    htmlFor="promo-code-input"
                    className="block text-xs font-medium text-[#575048] mb-1"
                  >
                    London Patron Code (try LONDON10 or MATINEE)
                  </label>
                  <input
                    id="promo-code-input"
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Enter promo code"
                    className="w-full px-3 py-2 text-xs font-mono uppercase bg-[#FBF9F5] border border-[#D8CFBE] rounded-md text-[#181512]"
                  />
                </div>

                {/* Totals */}
                <div className="pt-3 border-t border-[#EDE7DB] space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#575048]">
                    <span>Tickets ({selectedSeats.length})</span>
                    <span className="font-mono tabular-nums">{formatGbp(subtotalPence)}</span>
                  </div>
                  <div className="flex justify-between text-[#575048]">
                    <span>Heritage Venue &amp; Box Office Fee</span>
                    <span className="font-mono tabular-nums">{formatGbp(feePence)}</span>
                  </div>
                  {discountPence > 0 && (
                    <div className="flex justify-between text-[#14532D] font-medium">
                      <span>Code ({upperPromo})</span>
                      <span className="font-mono tabular-nums">-{formatGbp(discountPence)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#EDE7DB] flex justify-between text-base font-semibold text-[#181512]">
                    <span>Total Due</span>
                    <span className="font-mono tabular-nums">{formatGbp(totalPence)}</span>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={selectedSeats.length === 0}
              onClick={() =>
                onProceedToCheckout({
                  performance: activePerf,
                  show: activeShow,
                  seats: selectedSeats,
                  promoCode: upperPromo,
                })
              }
              className="w-full py-3 px-4 text-sm font-semibold bg-[#7F1D1D] text-[#FBF9F5] rounded-md hover:bg-[#661414] disabled:bg-[#E4DDD0] disabled:text-[#665E54] disabled:cursor-not-allowed transition-colors min-h-[44px]"
            >
              {selectedSeats.length > 0
                ? `Proceed to Secure Payment · ${formatGbp(totalPence)}`
                : 'Select Seats to Continue'}
            </button>

            <p className="text-[11px] text-[#665E54] leading-relaxed">
              Automated e-tickets and your secret London arrival cue are dispatched immediately by
              email upon payment confirmation.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
