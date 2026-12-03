import { Star } from 'lucide-react';
import { useState } from 'react';
import type { ReviewItem, ShowSummary } from '../types/theatre';
import { formatDateLondon } from '../utils/format';

interface ReviewsSectionProps {
  shows: ShowSummary[];
  reviews: ReviewItem[];
  onReviewCreated: (review: ReviewItem) => void;
}

export function ReviewsSection({ shows, reviews, onReviewCreated }: ReviewsSectionProps) {
  const [filterShowId, setFilterShowId] = useState('all');
  const [showForm, setShowForm] = useState(false);

  const [formShowId, setFormShowId] = useState(shows[0]?.id ?? 'shadwell-lanterns');
  const [authorName, setAuthorName] = useState('');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered =
    filterShowId === 'all' ? reviews : reviews.filter((r) => r.showId === filterShowId);

  const avg =
    filtered.length > 0
      ? (filtered.reduce((sum, r) => sum + r.rating, 0) / filtered.length).toFixed(1)
      : '5.0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          showId: formShowId,
          authorName,
          neighbourhood,
          rating,
          title,
          body,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to post review.');
      onReviewCreated(data.review);
      setAuthorName('');
      setNeighbourhood('');
      setTitle('');
      setBody('');
      setRating(5);
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to post review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="py-12 lg:py-16 border-b border-[#E4DDD0] bg-[#F3EFE6]/45">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4DDD0]">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#665E54] font-medium">
              04. Critical &amp; Audience Response
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-[#181512]">
              London Press &amp; Theatregoer Reviews
            </h2>
            <p className="mt-2 text-sm text-[#575048] tabular-nums">
              {avg} / 5.0 average across {filtered.length} verified critic and audience notices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter reviews by production"
              value={filterShowId}
              onChange={(e) => setFilterShowId(e.target.value)}
              className="px-3.5 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#D8CFBE] rounded-md text-[#181512] min-h-[40px]"
            >
              <option value="all">All Productions</option>
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="px-4 py-2 text-xs font-semibold bg-[#181512] text-[#FBF9F5] rounded-md hover:bg-[#7F1D1D] transition-colors whitespace-nowrap min-h-[40px]"
            >
              {showForm ? 'Close Review Form' : 'Write a Review'}
            </button>
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-6 p-6 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg space-y-4"
          >
            <h3 className="font-editorial text-2xl font-semibold text-[#181512]">
              Share Your Evening Review
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label
                  htmlFor="rev-show"
                  className="block text-xs font-medium text-[#575048] mb-1"
                >
                  Production
                </label>
                <select
                  id="rev-show"
                  value={formShowId}
                  onChange={(e) => setFormShowId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                >
                  {shows.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="rev-name"
                  className="block text-xs font-medium text-[#575048] mb-1"
                >
                  Your Name
                </label>
                <input
                  id="rev-name"
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Hannah Foster"
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                />
              </div>
              <div>
                <label
                  htmlFor="rev-area"
                  className="block text-xs font-medium text-[#575048] mb-1"
                >
                  London Neighbourhood
                </label>
                <input
                  id="rev-area"
                  type="text"
                  value={neighbourhood}
                  onChange={(e) => setNeighbourhood(e.target.value)}
                  placeholder="Hackney E8"
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                />
              </div>
              <div>
                <label
                  htmlFor="rev-stars"
                  className="block text-xs font-medium text-[#575048] mb-1"
                >
                  Rating
                </label>
                <select
                  id="rev-stars"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                >
                  <option value={5}>5 Stars — Extraordinary</option>
                  <option value={4}>4 Stars — Memorable</option>
                  <option value={3}>3 Stars — Thoughtful</option>
                  <option value={2}>2 Stars — Mixed</option>
                  <option value={1}>1 Star — Disappointing</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="rev-title" className="block text-xs font-medium text-[#575048] mb-1">
                Headline
              </label>
              <input
                id="rev-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Unforgettable candlelit staging beneath the Thames"
                className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
              />
            </div>

            <div>
              <label htmlFor="rev-body" className="block text-xs font-medium text-[#575048] mb-1">
                Review Notes
              </label>
              <textarea
                id="rev-body"
                required
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Tell fellow London theatregoers about the atmosphere, acoustics, and seating view..."
                className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
              />
            </div>

            {formError && <p className="text-xs text-[#7F1D1D]">{formError}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-xs font-semibold bg-[#7F1D1D] text-[#FBF9F5] rounded-md hover:bg-[#661414] disabled:opacity-50 min-h-[40px]"
              >
                {submitting ? 'Publishing...' : 'Publish Review'}
              </button>
            </div>
          </form>
        )}

        {/* Reviews Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((rev) => {
            const show = shows.find((s) => s.id === rev.showId);
            return (
              <article
                key={rev.id}
                className="p-6 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${
                            idx < rev.rating
                              ? 'fill-[#92400E] text-[#92400E]'
                              : 'text-[#D8CFBE]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#665E54]">
                      {rev.isCritic ? `Press Notice · ${rev.publication}` : 'Verified Patron'}
                    </span>
                  </div>

                  <h3 className="mt-3 font-editorial text-2xl font-semibold text-[#181512] leading-snug">
                    “{rev.title}”
                  </h3>
                  <p className="mt-2.5 text-sm text-[#4B443C] leading-relaxed">{rev.body}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#EDE7DB] flex flex-wrap items-center justify-between gap-2 text-xs text-[#575048]">
                  <span>
                    <strong className="text-[#181512] font-medium">{rev.authorName}</strong> ·{' '}
                    {rev.neighbourhood}
                  </span>
                  <span>
                    {show?.title} · {formatDateLondon(rev.attendedDate)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
