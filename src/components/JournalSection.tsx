import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LONDON_THEATRE_BLOGS } from '../data/blogs';
import type { BlogArticle, ShowSummary } from '../types/theatre';
import { formatDateLondon } from '../utils/format';

interface JournalSectionProps {
  shows: ShowSummary[];
  onBookRelatedShow: (showId: string) => void;
}

const CATEGORIES: ('All' | BlogArticle['category'])[] = [
  'All',
  'London Guides',
  'Behind the Scenes',
  'Criticism & Craft',
];

export function JournalSection({ shows, onBookRelatedShow }: JournalSectionProps) {
  const [category, setCategory] = useState<'All' | BlogArticle['category']>('All');
  const [query, setQuery] = useState('');
  const [activeSlug, setActiveSlug] = useState<string | null>(null);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LONDON_THEATRE_BLOGS.filter((article) => {
      if (category !== 'All' && article.category !== category) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.londonDistrict.toLowerCase().includes(q) ||
        article.targetKeywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [category, query]);

  const activeArticle = activeSlug
    ? LONDON_THEATRE_BLOGS.find((a) => a.slug === activeSlug) ?? null
    : null;

  if (activeArticle) {
    const relatedShow = shows.find((s) => s.id === activeArticle.relatedShowId);
    const currentIndex = LONDON_THEATRE_BLOGS.findIndex((a) => a.slug === activeArticle.slug);
    const nextArticle =
      LONDON_THEATRE_BLOGS[(currentIndex + 1) % LONDON_THEATRE_BLOGS.length];

    return (
      <section id="journal" className="py-12 lg:py-16 border-b border-[#E4DDD0] bg-[#FBF9F5]">
        <div className="max-w-6xl mx-auto px-6">
          <button
            type="button"
            onClick={() => setActiveSlug(null)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#7F1D1D] hover:underline mb-8"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All 10 London Stagecraft Essays</span>
          </button>

          {/* Editorial Essay Header */}
          <header className="pb-8 border-b border-[#E4DDD0]">
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest text-[#665E54]">
              <span>{activeArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.londonDistrict}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDateLondon(activeArticle.publishedAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activeArticle.readTimeMinutes} min read</span>
            </div>

            <h1 className="mt-4 font-editorial text-4xl sm:text-5xl font-semibold text-[#181512] leading-[1.08] max-w-4xl text-balance">
              {activeArticle.title}
            </h1>

            <p className="mt-4 text-lg text-[#4B443C] max-w-3xl leading-relaxed">
              {activeArticle.excerpt}
            </p>

            <p className="mt-4 text-xs text-[#575048]">
              By <strong className="text-[#181512]">{activeArticle.author}</strong> —{' '}
              {activeArticle.authorRole}
            </p>
          </header>

          {activeArticle.imagePath && (
            <figure className="mt-8">
              <div className="aspect-[16/9] max-h-[440px] w-full overflow-hidden rounded-lg border border-[#E4DDD0] bg-[#1C1815]">
                <img
                  src={activeArticle.imagePath}
                  alt={activeArticle.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="mt-2 text-xs font-editorial italic text-[#665E54]">
                Fig. {currentIndex + 1} — Documentary archive from {activeArticle.londonDistrict}.
              </figcaption>
            </figure>
          )}

          {/* Asymmetric 70 / 30 Reading Canvas */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8 max-w-prose space-y-8">
              {activeArticle.sections.map((sec, sIdx) => (
                <div key={sec.heading} className="space-y-4">
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#181512]">
                    {sec.heading}
                  </h2>
                  {sec.paragraphs.map((para, pIdx) => (
                    <p
                      key={pIdx}
                      className={`text-[16px] leading-[1.8] text-[#292524] ${
                        sIdx === 0 && pIdx === 0
                          ? 'first-letter:text-5xl first-letter:font-editorial first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[#7F1D1D]'
                          : ''
                      }`}
                    >
                      {para}
                    </p>
                  ))}
                </div>
              ))}

              {/* Editorial Pull Quote (top/bottom hairlines, zero thick left accent bar) */}
              <blockquote className="my-10 py-6 border-y border-[#D8CFBE]">
                <p className="font-editorial text-2xl sm:text-3xl italic text-[#181512] leading-snug">
                  “{activeArticle.pullQuote}”
                </p>
              </blockquote>

              <div className="pt-6 border-t border-[#E4DDD0] flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setActiveSlug(null)}
                  className="text-xs font-medium text-[#575048] hover:text-[#181512]"
                >
                  All 10 Journal Essays
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSlug(nextArticle.slug);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7F1D1D] hover:underline"
                >
                  <span>Next Essay: {nextArticle.title.slice(0, 38)}…</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Margin Sidebar: SEO Meta & Related Production */}
            <aside className="lg:col-span-4 space-y-6">
              {relatedShow && (
                <div className="p-5 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg space-y-3">
                  <p className="text-xs uppercase tracking-widest text-[#665E54]">
                    Related London Stage
                  </p>
                  <h3 className="font-editorial text-2xl font-semibold text-[#181512]">
                    {relatedShow.title}
                  </h3>
                  <p className="text-xs text-[#575048]">
                    {relatedShow.venueName} · {relatedShow.postcode}
                  </p>
                  <p className="text-xs text-[#4B443C] leading-relaxed">
                    {relatedShow.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => onBookRelatedShow(relatedShow.id)}
                    className="w-full py-2.5 px-4 text-xs font-semibold bg-[#7F1D1D] text-[#FBF9F5] rounded-md hover:bg-[#661414] transition-colors min-h-[40px]"
                  >
                    Inspect Seating Chart
                  </button>
                </div>
              )}

              <div className="p-5 bg-[#F3EFE6]/70 border border-[#E4DDD0] rounded-lg space-y-3">
                <p className="text-xs uppercase tracking-widest text-[#665E54]">
                  Search &amp; Topic Index
                </p>
                <p className="text-xs font-medium text-[#181512]">{activeArticle.seoTitle}</p>
                <p className="text-xs text-[#575048] leading-relaxed">
                  {activeArticle.metaDescription}
                </p>
                <div className="pt-2 border-t border-[#E4DDD0] text-xs text-[#575048]">
                  Focus terms: {activeArticle.targetKeywords.join(' · ')}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    );
  }

  const leadArticle = filteredArticles[0];
  const secondaryArticles = filteredArticles.slice(1, 4);
  const archiveArticles = filteredArticles.slice(4);

  return (
    <section id="journal" className="py-12 lg:py-16 border-b border-[#E4DDD0] bg-[#FBF9F5]">
      <div className="max-w-7xl mx-auto px-6">
        {/* Journal Header & Search / Filter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E4DDD0]">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#665E54] font-medium">
              05. London Stagecraft Journal · 10 Curated Essays
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-[#181512]">
              Notes for London Theatre Enthusiasts
            </h2>
            <p className="mt-2 text-sm text-[#575048] max-w-2xl">
              Ten locally researched essays covering East London vault acoustics, Bermondsey prop
              workshops, pre-theatre dining, accessibility, and our winter performance calendar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#665E54] absolute left-3 top-3" />
              <input
                type="search"
                aria-label="Search London theatre blog essays"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search London essays..."
                className="pl-8 pr-3 py-2 text-xs bg-[#FFFFFF] border border-[#D8CFBE] rounded-md text-[#181512] min-h-[40px]"
              />
            </div>

            <div
              role="tablist"
              aria-label="Filter journal essays by category"
              className="flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE6] border border-[#E4DDD0] rounded-lg"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={category === cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    category === cat
                      ? 'bg-[#FFFFFF] text-[#181512] shadow-sm'
                      : 'text-[#575048] hover:text-[#181512]'
                  }`}
                >
                  {cat === 'All' ? `All (${LONDON_THEATRE_BLOGS.length})` : cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredArticles.length === 0 ? (
          <div className="mt-8 p-8 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg text-center">
            <p className="text-sm text-[#575048]">No essays matched “{query}”.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
              className="mt-3 text-xs font-semibold text-[#7F1D1D] underline"
            >
              Reset Journal Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-12">
            {/* Tier 1: Lead Story */}
            {leadArticle && (
              <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg overflow-hidden">
                <div className="lg:col-span-6 bg-[#1C1815] min-h-[260px]">
                  {leadArticle.imagePath ? (
                    <img
                      src={leadArticle.imagePath}
                      alt={leadArticle.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full lg:h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-8 bg-[#241E19] text-[#FBF9F5] font-editorial text-2xl">
                      {leadArticle.londonDistrict}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-6 p-7 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#665E54]">
                      <span>Lead Essay</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadArticle.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadArticle.londonDistrict}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{leadArticle.readTimeMinutes} min read</span>
                    </div>

                    <h3 className="mt-3 font-editorial text-3xl sm:text-4xl font-semibold text-[#181512] leading-tight">
                      {leadArticle.title}
                    </h3>
                    <p className="mt-3 text-sm text-[#4B443C] leading-relaxed">
                      {leadArticle.excerpt}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#EDE7DB] flex items-center justify-between gap-4">
                    <span className="text-xs text-[#575048]">
                      {leadArticle.author} · {formatDateLondon(leadArticle.publishedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSlug(leadArticle.slug)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#7F1D1D] text-[#FBF9F5] rounded-md hover:bg-[#661414] transition-colors whitespace-nowrap"
                    >
                      <span>Read Essay</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            )}

            {/* Tier 2: Secondary Features */}
            {secondaryArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {secondaryArticles.map((art) => (
                  <article
                    key={art.id}
                    className="bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg overflow-hidden flex flex-col justify-between"
                  >
                    {art.imagePath ? (
                      <div className="aspect-[4/3] bg-[#1C1815]">
                        <img
                          src={art.imagePath}
                          alt={art.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] bg-[#F3EFE6] border-b border-[#E4DDD0] p-6 flex flex-col justify-between">
                        <span className="text-xs uppercase tracking-widest text-[#665E54]">
                          {art.londonDistrict}
                        </span>
                        <p className="font-editorial text-xl italic text-[#181512]">
                          “{art.pullQuote}”
                        </p>
                      </div>
                    )}

                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#665E54]">
                          <span>{art.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{art.readTimeMinutes} min read</span>
                        </div>
                        <h3 className="mt-2 font-editorial text-2xl font-semibold text-[#181512] leading-snug">
                          {art.title}
                        </h3>
                        <p className="mt-2 text-xs text-[#4B443C] leading-relaxed line-clamp-3">
                          {art.excerpt}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#EDE7DB] flex items-center justify-between">
                        <span className="text-xs text-[#575048]">{art.author}</span>
                        <button
                          type="button"
                          onClick={() => setActiveSlug(art.slug)}
                          className="text-xs font-semibold text-[#7F1D1D] hover:underline"
                        >
                          Read Essay
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Tier 3: Complete Archive List */}
            {archiveArticles.length > 0 && (
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-[#181512] pb-3 border-b border-[#E4DDD0]">
                  Further Reading from the London Archive
                </h3>
                <div className="divide-y divide-[#E4DDD0]">
                  {archiveArticles.map((art, idx) => (
                    <article
                      key={art.id}
                      className="py-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#665E54]">
                          <span className="font-mono tabular-nums">
                            {String(idx + 5).padStart(2, '0')}.
                          </span>
                          <span>{art.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{art.londonDistrict}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateLondon(art.publishedAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{art.readTimeMinutes} min read</span>
                        </div>
                        <h4 className="mt-1 font-editorial text-2xl font-semibold text-[#181512]">
                          {art.title}
                        </h4>
                        <p className="mt-1 text-sm text-[#4B443C]">{art.excerpt}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveSlug(art.slug)}
                        className="px-4 py-2 text-xs font-semibold border border-[#D8CFBE] bg-[#FFFFFF] text-[#181512] rounded-md hover:border-[#7F1D1D] hover:text-[#7F1D1D] transition-colors whitespace-nowrap shrink-0 self-start md:self-center min-h-[40px]"
                      >
                        Read Full Article
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
