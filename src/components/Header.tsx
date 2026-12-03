import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppSection } from '../types/theatre';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onBookTickets: () => void;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'shows', label: 'Shows' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'journal', label: 'Journal' },
  { id: 'dashboard', label: 'Dashboard' },
];

export function Header({ activeSection, onNavigate, onBookTickets }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (section: AppSection) => {
    setMobileMenuOpen(false);
    onNavigate(section);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E4DDD0]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('shows')}
          className="font-editorial text-2xl font-semibold tracking-tight text-[#181512] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7F1D1D]"
        >
          Vespera London
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#575048]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7F1D1D] ${
                  isActive
                    ? 'text-[#181512] border-[#7F1D1D]'
                    : 'border-transparent hover:text-[#181512] hover:border-[#C9BFA9]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Nav Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBookTickets}
            className="px-4 py-2 text-xs font-semibold tracking-wide bg-[#7F1D1D] text-[#FBF9F5] rounded-md hover:bg-[#661414] transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F1D1D]"
          >
            Book Tickets
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 text-[#181512] border border-[#E4DDD0] rounded-md min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Compact mobile drawer (kept compact under sticky cap) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-[#E4DDD0] bg-[#FBF9F5] px-6 py-3 flex flex-wrap items-center gap-4"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className={`text-sm font-medium py-1.5 whitespace-nowrap ${
                activeSection === item.id
                  ? 'text-[#7F1D1D] underline underline-offset-4'
                  : 'text-[#575048]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
