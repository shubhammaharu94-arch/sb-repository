import { useCallback, useEffect, useState } from 'react';
import { CalendarView } from './components/CalendarView';
import { CheckoutModal } from './components/CheckoutModal';
import { DashboardSection } from './components/DashboardSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { JournalSection } from './components/JournalSection';
import { ReviewsSection } from './components/ReviewsSection';
import { SeatingChart } from './components/SeatingChart';
import { ShowCatalog } from './components/ShowCatalog';
import type {
  AppSection,
  PerformanceItem,
  ReviewItem,
  SeatWithStatus,
  ShowSummary,
} from './types/theatre';

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('shows');
  const [shows, setShows] = useState<ShowSummary[]>([]);
  const [performances, setPerformances] = useState<PerformanceItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [publicStats, setPublicStats] = useState({
    showsCount: 5,
    performancesCount: 18,
    totalSeatsBooked: 140,
    occupancyRate: 42,
    avgRating: 4.9,
    reviewsCount: 5,
  });

  const [selectedShowId, setSelectedShowId] = useState('shadwell-lanterns');
  const [selectedPerformanceId, setSelectedPerformanceId] = useState('perf-shadwell-1205-1930');
  const [refreshSignal, setRefreshSignal] = useState(0);

  const [checkoutData, setCheckoutData] = useState<{
    performance: PerformanceItem;
    show: ShowSummary;
    seats: SeatWithStatus[];
    promoCode: string;
  } | null>(null);

  const fetchAllPublicData = useCallback(async () => {
    try {
      const [showsRes, perfsRes, revRes, statsRes] = await Promise.all([
        fetch('/api/shows'),
        fetch('/api/performances'),
        fetch('/api/reviews'),
        fetch('/api/insights/public'),
      ]);

      if (showsRes.ok) {
        const sData = await showsRes.json();
        setShows(sData.shows);
      }
      if (perfsRes.ok) {
        const pData = await perfsRes.json();
        setPerformances(pData.performances);
        setLastSyncedAt(pData.syncedAt);
      }
      if (revRes.ok) {
        const rData = await revRes.json();
        setReviews(rData.reviews);
      }
      if (statsRes.ok) {
        const stData = await statsRes.json();
        setPublicStats(stData);
      }
    } catch {
      // keep existing state on transient network error
    }
  }, []);

  useEffect(() => {
    fetchAllPublicData();
    // Real-time calendar availability polling every 15 seconds
    const timer = window.setInterval(fetchAllPublicData, 15000);
    return () => window.clearInterval(timer);
  }, [fetchAllPublicData]);

  const scrollToElement = (elementId: string) => {
    window.setTimeout(() => {
      const el = document.getElementById(elementId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 40);
  };

  const handleNavigate = (section: AppSection) => {
    setActiveSection(section);
    if (section === 'journal' || section === 'dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (section === 'calendar') {
      scrollToElement('calendar');
    } else if (section === 'reviews') {
      scrollToElement('reviews');
    } else {
      scrollToElement('productions');
    }
  };

  const handleSelectShowForBooking = (showId: string) => {
    setSelectedShowId(showId);
    const firstAvailable = performances.find(
      (p) => p.showId === showId && p.availableSeats > 0
    );
    if (firstAvailable) {
      setSelectedPerformanceId(firstAvailable.id);
    }
    setActiveSection('shows');
    scrollToElement('ticketing');
  };

  const handleSelectCalendarPerformance = (perf: PerformanceItem) => {
    setSelectedShowId(perf.showId);
    setSelectedPerformanceId(perf.id);
    setActiveSection('shows');
    scrollToElement('ticketing');
  };

  const handleBookingComplete = () => {
    setRefreshSignal((n) => n + 1);
    fetchAllPublicData();
  };

  const featuredShow = shows[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#181512]">
      <Header
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onBookTickets={() => handleSelectShowForBooking(selectedShowId)}
      />

      <main className="flex-1">
        {activeSection === 'journal' ? (
          <JournalSection
            shows={shows}
            onBookRelatedShow={handleSelectShowForBooking}
          />
        ) : activeSection === 'dashboard' ? (
          <DashboardSection
            shows={shows}
            performances={performances}
            refreshSignal={refreshSignal}
          />
        ) : (
          <>
            <HeroSection
              featuredShow={featuredShow}
              publicStats={publicStats}
              onExploreSeating={handleSelectShowForBooking}
              onViewCalendar={() => handleNavigate('calendar')}
            />

            <ShowCatalog
              shows={shows}
              selectedShowId={selectedShowId}
              onSelectShowForBooking={handleSelectShowForBooking}
            />

            <CalendarView
              shows={shows}
              performances={performances}
              lastSyncedAt={lastSyncedAt}
              onRefresh={fetchAllPublicData}
              onSelectPerformance={handleSelectCalendarPerformance}
            />

            <SeatingChart
              shows={shows}
              performances={performances}
              selectedShowId={selectedShowId}
              selectedPerformanceId={selectedPerformanceId}
              onChangeShow={(id) => {
                setSelectedShowId(id);
                const first = performances.find((p) => p.showId === id && p.availableSeats > 0);
                if (first) setSelectedPerformanceId(first.id);
              }}
              onChangePerformance={setSelectedPerformanceId}
              onProceedToCheckout={(data) => setCheckoutData(data)}
              refreshSignal={refreshSignal}
            />

            <ReviewsSection
              shows={shows}
              reviews={reviews}
              onReviewCreated={(newRev) => {
                setReviews((prev) => [newRev, ...prev]);
                fetchAllPublicData();
              }}
            />
          </>
        )}
      </main>

      <footer className="bg-[#181512] text-[#E4DDD0] py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-editorial text-2xl font-semibold text-[#FBF9F5]">
              Vespera London
            </p>
            <p className="mt-1 text-xs text-[#B8AFA2]">
              Site-Specific Immersive Theatre · Wapping E1W · Clerkenwell EC1V · Southbank SE1 ·
              Kew TW9 · Syon TW8
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <button
              type="button"
              onClick={() => handleNavigate('shows')}
              className="hover:text-[#FBF9F5]"
            >
              Productions
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('calendar')}
              className="hover:text-[#FBF9F5]"
            >
              Calendar
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('journal')}
              className="hover:text-[#FBF9F5]"
            >
              London Journal (10 Essays)
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="hover:text-[#FBF9F5]"
            >
              Attendee Dashboard
            </button>
          </div>
        </div>
      </footer>

      <CheckoutModal
        checkoutData={checkoutData}
        onClose={() => setCheckoutData(null)}
        onBookingComplete={handleBookingComplete}
      />
    </div>
  );
}
