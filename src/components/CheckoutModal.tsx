import { CheckCircle2, CreditCard, Lock, Mail, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  BookingRecord,
  EmailLogItem,
  PerformanceItem,
  SeatWithStatus,
  ShowSummary,
} from '../types/theatre';
import {
  detectCardBrand,
  formatCardNumber,
  formatDateLondon,
  formatGbp,
  luhnCheck,
} from '../utils/format';

interface CheckoutModalProps {
  checkoutData: {
    performance: PerformanceItem;
    show: ShowSummary;
    seats: SeatWithStatus[];
    promoCode: string;
  } | null;
  onClose: () => void;
  onBookingComplete: () => void;
}

interface PaymentIntentResponse {
  intentId: string;
  signature: string;
  gatewayMode: 'Stripe Live' | 'London Box Office Sandbox';
  subtotalPence: number;
  feePence: number;
  discountPence: number;
  totalPence: number;
  promoCode?: string;
}

export function CheckoutModal({
  checkoutData,
  onClose,
  onBookingComplete,
}: CheckoutModalProps) {
  const [intent, setIntent] = useState<PaymentIntentResponse | null>(null);
  const [intentError, setIntentError] = useState<string | null>(null);

  const [attendeeName, setAttendeeName] = useState('');
  const [attendeeEmail, setAttendeeEmail] = useState('');
  const [postcode, setPostcode] = useState('');
  const [channel, setChannel] = useState<BookingRecord['channel']>('Direct Box Office');
  const [accessNotes, setAccessNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<'card' | 'express'>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{
    booking: BookingRecord;
    dispatchedEmail?: EmailLogItem;
  } | null>(null);

  useEffect(() => {
    if (!checkoutData) return;
    let cancelled = false;
    setIntent(null);
    setIntentError(null);
    setSubmitError(null);
    setConfirmed(null);

    fetch('/api/payments/create-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        performanceId: checkoutData.performance.id,
        seatIds: checkoutData.seats.map((s) => s.id),
        promoCode: checkoutData.promoCode,
      }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not initialize payment session.');
        return data as PaymentIntentResponse;
      })
      .then((data) => {
        if (!cancelled) setIntent(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setIntentError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [checkoutData]);

  if (!checkoutData) return null;

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intent) return;
    setSubmitError(null);

    if (attendeeName.trim().length < 2) {
      setSubmitError('Please enter your full name for the door list.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail.trim())) {
      setSubmitError('Please enter a valid email address for your e-tickets.');
      return;
    }
    if (postcode.trim().length < 3) {
      setSubmitError('Please enter your London / UK postcode.');
      return;
    }

    let brand = 'Apple Pay';
    let last4 = '7740';

    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!luhnCheck(digits)) {
        setSubmitError(
          'Please enter a valid card number (standard test cards like 4242 4242 4242 4242 pass verification).'
        );
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setSubmitError('Please enter card expiry as MM/YY.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvc.trim())) {
        setSubmitError('Please enter a 3- or 4-digit security CVC.');
        return;
      }
      brand = detectCardBrand(digits);
      last4 = digits.slice(-4);
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intentId: intent.intentId,
          signature: intent.signature,
          performanceId: checkoutData.performance.id,
          seatIds: checkoutData.seats.map((s) => s.id),
          attendeeName: attendeeName.trim(),
          attendeeEmail: attendeeEmail.trim(),
          postcode: postcode.trim(),
          channel,
          accessOrDietaryNotes: accessNotes.trim(),
          paymentBrand: brand,
          paymentLast4: last4,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Payment confirmation failed.');
      }
      setConfirmed({ booking: data.booking, dispatchedEmail: data.dispatchedEmail });
      onBookingComplete();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-dialog-title"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-[#FBF9F5] border border-[#E4DDD0] rounded-lg max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Top Modal Bar */}
        <div className="px-6 py-4 border-b border-[#E4DDD0] bg-[#FFFFFF] flex items-center justify-between gap-4 sticky top-0 z-10">
          <div>
            <h2
              id="checkout-dialog-title"
              className="font-editorial text-2xl font-semibold text-[#181512]"
            >
              {confirmed ? 'Booking Confirmed & E-Ticket Dispatched' : 'Secure Box Office Checkout'}
            </h2>
            <p className="text-xs text-[#575048]">
              {checkoutData.show.title} · {formatDateLondon(checkoutData.performance.date)} at{' '}
              {checkoutData.performance.time}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="p-2 text-[#575048] hover:text-[#181512] rounded-md border border-[#E4DDD0] min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 space-y-6">
            <div className="p-5 bg-[#FFFFFF] border border-[#14532D]/30 rounded-lg">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#14532D] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#14532D]">
                    Payment Verified ({confirmed.booking.paymentBrand} ••••{' '}
                    {confirmed.booking.paymentLast4})
                  </p>
                  <p className="mt-1 font-editorial text-2xl font-semibold text-[#181512]">
                    Reference {confirmed.booking.reference}
                  </p>
                  <p className="mt-1 text-sm text-[#4B443C]">
                    Seats{' '}
                    <span className="font-mono font-medium text-[#181512]">
                      {confirmed.booking.seatIds.join(', ')}
                    </span>{' '}
                    reserved for {confirmed.booking.attendeeName} at {checkoutData.show.venueName} (
                    {checkoutData.show.postcode}).
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#EDE7DB] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="uppercase tracking-wider text-[#665E54]">Secret Arrival Cue</p>
                  <p className="mt-1 font-medium text-[#181512]">
                    {checkoutData.show.secretEntryCue}
                  </p>
                </div>
                <div>
                  <p className="uppercase tracking-wider text-[#665E54]">Total Paid</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#181512]">
                    {formatGbp(confirmed.booking.totalPence)}
                  </p>
                </div>
              </div>
            </div>

            {confirmed.dispatchedEmail && (
              <div className="p-5 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#181512]">
                    <Mail className="w-4 h-4 text-[#7F1D1D]" />
                    <span>Automated Confirmation Email Dispatched</span>
                  </span>
                  <span className="text-xs font-mono text-[#665E54]">
                    {confirmed.dispatchedEmail.deliveryMode}
                  </span>
                </div>
                <p className="text-xs text-[#575048]">
                  To: <span className="font-mono">{confirmed.dispatchedEmail.recipientEmail}</span>{' '}
                  · Subject: <span className="font-medium">{confirmed.dispatchedEmail.subject}</span>
                </p>
                <p className="text-xs text-[#4B443C] bg-[#FBF9F5] p-3 rounded border border-[#EDE7DB]">
                  {confirmed.dispatchedEmail.previewText}
                </p>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-semibold bg-[#181512] text-[#FBF9F5] rounded-md hover:bg-[#7F1D1D] transition-colors min-h-[42px]"
              >
                Return to Vespera London
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirmPayment} className="p-6 space-y-6">
            {intentError ? (
              <div className="p-4 rounded-md bg-[#7F1D1D]/10 border border-[#7F1D1D]/30 text-sm text-[#7F1D1D]">
                {intentError}
              </div>
            ) : !intent ? (
              <div className="p-4 text-sm text-[#575048]">
                Verifying live seat availability and calculating GBP total...
              </div>
            ) : (
              <>
                {/* Itemised Summary */}
                <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#665E54]">
                      Selected Seats ({checkoutData.seats.length})
                    </p>
                    <p className="mt-1 font-mono text-sm font-medium text-[#181512]">
                      {checkoutData.seats.map((s) => `${s.id} (${s.zone})`).join(' · ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#575048]">
                      Gateway: {intent.gatewayMode}
                    </p>
                    <p className="font-mono text-xl font-semibold tabular-nums text-[#181512]">
                      {formatGbp(intent.totalPence)}
                    </p>
                  </div>
                </div>

                {/* Attendee Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="bk-name"
                      className="block text-xs font-medium text-[#181512] mb-1"
                    >
                      Full Name (Door List)
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      required
                      value={attendeeName}
                      onChange={(e) => setAttendeeName(e.target.value)}
                      placeholder="Clara Beaumont"
                      className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#D8CFBE] rounded-md"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bk-email"
                      className="block text-xs font-medium text-[#181512] mb-1"
                    >
                      Email Address (For E-Ticket &amp; 24h Cue)
                    </label>
                    <input
                      id="bk-email"
                      type="email"
                      required
                      value={attendeeEmail}
                      onChange={(e) => setAttendeeEmail(e.target.value)}
                      placeholder="clara@londonpatron.co.uk"
                      className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#D8CFBE] rounded-md"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bk-postcode"
                      className="block text-xs font-medium text-[#181512] mb-1"
                    >
                      London / UK Postcode
                    </label>
                    <input
                      id="bk-postcode"
                      type="text"
                      required
                      value={postcode}
                      onChange={(e) => setPostcode(e.target.value)}
                      placeholder="E1W 3SG"
                      className="w-full px-3 py-2 text-sm font-mono uppercase bg-[#FFFFFF] border border-[#D8CFBE] rounded-md"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bk-channel"
                      className="block text-xs font-medium text-[#181512] mb-1"
                    >
                      Booking Preference
                    </label>
                    <select
                      id="bk-channel"
                      value={channel}
                      onChange={(e) => setChannel(e.target.value as BookingRecord['channel'])}
                      className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#D8CFBE] rounded-md"
                    >
                      <option value="Direct Box Office">Direct Box Office</option>
                      <option value="Member Priority">Vespera Member Priority</option>
                      <option value="London Fringe Pass">London Fringe Pass</option>
                      <option value="Group & Dining">Group &amp; Banquet Table</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bk-notes"
                    className="block text-xs font-medium text-[#181512] mb-1"
                  >
                    Accessibility or Dietary Requirements (Optional)
                  </label>
                  <input
                    id="bk-notes"
                    type="text"
                    value={accessNotes}
                    onChange={(e) => setAccessNotes(e.target.value)}
                    placeholder="e.g. Step-free escort requested, vegan tasting menu"
                    className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#D8CFBE] rounded-md"
                  />
                </div>

                {/* Payment Method */}
                <div className="pt-4 border-t border-[#E4DDD0] space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#181512]">
                      <Lock className="w-4 h-4 text-[#7F1D1D]" />
                      <span>Encrypted Payment Details</span>
                    </span>

                    <div className="flex items-center gap-1 p-1 bg-[#F3EFE6] rounded-md border border-[#E4DDD0]">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('card')}
                        className={`px-3 py-1 text-xs font-medium rounded ${
                          paymentMethod === 'card'
                            ? 'bg-[#FFFFFF] text-[#181512] shadow-sm'
                            : 'text-[#575048]'
                        }`}
                      >
                        Debit / Credit Card
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('express')}
                        className={`px-3 py-1 text-xs font-medium rounded ${
                          paymentMethod === 'express'
                            ? 'bg-[#FFFFFF] text-[#181512] shadow-sm'
                            : 'text-[#575048]'
                        }`}
                      >
                        Apple Pay / Express
                      </button>
                    </div>
                  </div>

                  {paymentMethod === 'card' ? (
                    <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="card-num"
                          className="block text-xs font-medium text-[#575048] mb-1"
                        >
                          Card Number
                        </label>
                        <div className="relative">
                          <input
                            id="card-num"
                            type="text"
                            inputMode="numeric"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                            placeholder="4242 4242 4242 4242"
                            className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                          />
                          <CreditCard className="w-4 h-4 text-[#665E54] absolute left-3 top-2.5" />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="card-exp"
                          className="block text-xs font-medium text-[#575048] mb-1"
                        >
                          Expiry (MM/YY)
                        </label>
                        <input
                          id="card-exp"
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value.slice(0, 5))}
                          placeholder="09/29"
                          className="w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="card-cvc"
                          className="block text-xs font-medium text-[#575048] mb-1"
                        >
                          CVC
                        </label>
                        <input
                          id="card-cvc"
                          type="text"
                          inputMode="numeric"
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="412"
                          className="w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg text-xs text-[#4B443C]">
                      Express Wallet token authorization selected. Your verified server payment
                      intent <span className="font-mono">{intent.intentId}</span> will settle{' '}
                      <span className="font-mono font-semibold">{formatGbp(intent.totalPence)}</span>{' '}
                      immediately on confirmation.
                    </div>
                  )}
                </div>

                {submitError && (
                  <p className="text-xs font-medium text-[#7F1D1D] bg-[#7F1D1D]/10 px-3 py-2 rounded">
                    {submitError}
                  </p>
                )}

                <div className="flex items-center justify-between gap-4 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 text-xs font-medium text-[#575048] hover:text-[#181512]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 text-sm font-semibold bg-[#7F1D1D] text-[#FBF9F5] rounded-md hover:bg-[#661414] disabled:opacity-50 transition-colors min-h-[44px]"
                  >
                    {submitting
                      ? 'Authorizing & Dispatching E-Tickets...'
                      : `Pay ${formatGbp(intent.totalPence)} & Reserve Seats`}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
