import {
  BarChart3,
  CheckCircle2,
  Download,
  KeyRound,
  LogOut,
  Mail,
  Send,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  BookingRecord,
  CustomerInsights,
  EmailAutomationSettings,
  EmailLogItem,
  PerformanceItem,
  ShowSummary,
} from '../types/theatre';
import { formatDateLondon, formatGbp } from '../utils/format';

interface DashboardSectionProps {
  shows: ShowSummary[];
  performances: PerformanceItem[];
  refreshSignal: number;
}

interface AuthStatus {
  configured: boolean;
  usesEnvPasscode: boolean;
  authenticated: boolean;
}

type DashboardTab = 'insights' | 'attendees' | 'emails';

export function DashboardSection({
  shows,
  performances,
  refreshSignal,
}: DashboardSectionProps) {
  // Token kept strictly in React memory (never localStorage/sessionStorage)
  const [bearerToken, setBearerToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<DashboardTab>('insights');
  const [insights, setInsights] = useState<CustomerInsights | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLogItem[]>([]);
  const [emailSettings, setEmailSettings] = useState<EmailAutomationSettings | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  // Attendee filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterShowId, setFilterShowId] = useState('all');

  // Email broadcast controls
  const [targetPerfId, setTargetPerfId] = useState(performances[0]?.id ?? '');
  const [advisorySubject, setAdvisorySubject] = useState('');
  const [advisoryBody, setAdvisoryBody] = useState('');
  const [emailActionMsg, setEmailActionMsg] = useState<string | null>(null);
  const [previewEmail, setPreviewEmail] = useState<EmailLogItem | null>(null);

  useEffect(() => {
    if (!targetPerfId && performances[0]?.id) {
      setTargetPerfId(performances[0].id);
    }
  }, [performances, targetPerfId]);

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/organiser/auth-status', {
        headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {},
      });
      if (res.ok) {
        const data = (await res.json()) as AuthStatus;
        setAuthStatus(data);
        if (!data.authenticated && bearerToken) {
          setBearerToken(null);
        }
      }
    } catch {
      // ignore transient error
    }
  }, [bearerToken]);

  useEffect(() => {
    loadAuthStatus();
  }, [loadAuthStatus]);

  const fetchDashboardData = useCallback(async () => {
    if (!bearerToken) return;
    setLoadingData(true);
    try {
      const res = await fetch('/api/organiser/dashboard', {
        headers: { Authorization: `Bearer ${bearerToken}` },
      });
      if (res.status === 401) {
        setBearerToken(null);
        setAuthStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setInsights(data.insights);
      setBookings(data.bookings);
      setEmailLogs(data.emailLogs);
      setEmailSettings(data.emailSettings);
    } finally {
      setLoadingData(false);
    }
  }, [bearerToken]);

  useEffect(() => {
    if (bearerToken) {
      fetchDashboardData();
    }
  }, [bearerToken, fetchDashboardData, refreshSignal]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authStatus) return;

    if (!authStatus.configured) {
      if (passcodeInput.trim().length < 6) {
        setAuthError('Choose an organiser passcode of at least 6 characters.');
        return;
      }
      if (passcodeInput !== confirmPasscodeInput) {
        setAuthError('Passcodes do not match.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      const endpoint = authStatus.configured ? '/api/organiser/login' : '/api/organiser/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');
      setBearerToken(data.token);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setAuthStatus((prev) =>
        prev ? { ...prev, configured: true, authenticated: true } : prev
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (bearerToken) {
      await fetch('/api/organiser/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${bearerToken}` },
      });
    }
    setBearerToken(null);
    setInsights(null);
    setBookings([]);
    setEmailLogs([]);
  };

  const handleToggleCheckIn = async (bookingId: string) => {
    if (!bearerToken) return;
    const res = await fetch(`/api/organiser/attendees/${encodeURIComponent(bookingId)}/checkin`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${bearerToken}` },
    });
    if (res.ok) {
      fetchDashboardData();
    }
  };

  const handleResendTicket = async (bookingId: string) => {
    if (!bearerToken) return;
    setEmailActionMsg(null);
    const res = await fetch('/api/organiser/emails/send-reminder', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify({ bookingId }),
    });
    const data = await res.json();
    if (res.ok) {
      setEmailActionMsg(`Re-sent e-ticket email (${data.sentCount} recipient).`);
      fetchDashboardData();
    }
  };

  const handleSendPerformanceReminders = async () => {
    if (!bearerToken || !targetPerfId) return;
    setEmailActionMsg(null);
    const res = await fetch('/api/organiser/emails/send-reminder', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify({ performanceId: targetPerfId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setEmailActionMsg(data.error || 'No confirmed attendees on this performance.');
      return;
    }
    setEmailActionMsg(
      `Dispatched 24h Curtain Reminder & Secret Entry Cue to ${data.sentCount} attendee(s).`
    );
    fetchDashboardData();
  };

  const handleBroadcastAdvisory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bearerToken || !targetPerfId) return;
    setEmailActionMsg(null);
    const res = await fetch('/api/organiser/emails/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify({
        performanceId: targetPerfId,
        subject: advisorySubject,
        message: advisoryBody,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setEmailActionMsg(data.error || 'Unable to send broadcast.');
      return;
    }
    setAdvisorySubject('');
    setAdvisoryBody('');
    setEmailActionMsg(`Broadcast delivered to ${data.sentCount} attendee(s).`);
    fetchDashboardData();
  };

  const handleToggleSetting = async (key: keyof EmailAutomationSettings, value: boolean) => {
    if (!bearerToken) return;
    const res = await fetch('/api/organiser/emails/settings', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify({ [key]: value }),
    });
    if (res.ok) {
      const data = await res.json();
      setEmailSettings(data.emailSettings);
    }
  };

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filterShowId !== 'all' && b.showId !== filterShowId) return false;
      if (!q) return true;
      return (
        b.attendeeName.toLowerCase().includes(q) ||
        b.attendeeEmail.toLowerCase().includes(q) ||
        b.reference.toLowerCase().includes(q) ||
        b.postcode.toLowerCase().includes(q)
      );
    });
  }, [bookings, filterShowId, searchQuery]);

  const exportCsv = () => {
    const header = [
      'Reference',
      'Name',
      'Email',
      'Postcode',
      'Show',
      'Date',
      'Time',
      'Seats',
      'Channel',
      'TotalGBP',
      'CheckedIn',
    ];
    const rows = filteredBookings.map((b) => [
      b.reference,
      b.attendeeName,
      b.attendeeEmail,
      b.postcode,
      b.showTitle ?? b.showId,
      b.performanceDate ?? '',
      b.performanceTime ?? '',
      b.seatIds.join(' '),
      b.channel,
      (b.totalPence / 100).toFixed(2),
      b.checkedIn ? 'Yes' : 'No',
    ]);
    const csvContent = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vespera-london-attendees.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="dashboard" className="py-12 lg:py-16 border-b border-[#E4DDD0] bg-[#FBF9F5]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4DDD0]">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#665E54] font-medium">
              06. Venue Operations &amp; Customer Analytics
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-[#181512]">
              Attendee Management &amp; Insights Dashboard
            </h2>
            <p className="mt-2 text-sm text-[#575048]">
              Track live box office revenue, London postcode reach, venue door check-in, and
              automated attendee email dispatches.
            </p>
          </div>

          {bearerToken && (
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="tablist"
                aria-label="Dashboard workspace tabs"
                className="flex items-center gap-1 p-1 bg-[#F3EFE6] border border-[#E4DDD0] rounded-lg"
              >
                <button
                  role="tab"
                  aria-selected={activeTab === 'insights'}
                  type="button"
                  onClick={() => setActiveTab('insights')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    activeTab === 'insights'
                      ? 'bg-[#FFFFFF] text-[#181512] shadow-sm'
                      : 'text-[#575048]'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Customer Insights</span>
                </button>
                <button
                  role="tab"
                  aria-selected={activeTab === 'attendees'}
                  type="button"
                  onClick={() => setActiveTab('attendees')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    activeTab === 'attendees'
                      ? 'bg-[#FFFFFF] text-[#181512] shadow-sm'
                      : 'text-[#575048]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Attendees ({bookings.length})</span>
                </button>
                <button
                  role="tab"
                  aria-selected={activeTab === 'emails'}
                  type="button"
                  onClick={() => setActiveTab('emails')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    activeTab === 'emails'
                      ? 'bg-[#FFFFFF] text-[#181512] shadow-sm'
                      : 'text-[#575048]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Automation ({emailLogs.length})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#575048] border border-[#D8CFBE] rounded-md hover:text-[#181512] bg-[#FFFFFF] min-h-[38px]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>

        {/* Auth Gate (First-Run Claim or Organiser Sign-In) */}
        {!bearerToken ? (
          <div className="mt-8 max-w-lg mx-auto bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-7">
            <div className="flex items-center gap-2.5 text-[#7F1D1D]">
              <KeyRound className="w-5 h-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Protected Box Office Portal
              </span>
            </div>

            <h3 className="mt-2 font-editorial text-2xl font-semibold text-[#181512]">
              {authStatus && !authStatus.configured
                ? 'Claim Your Organiser Passcode'
                : 'Sign In to Attendee & Insights Console'}
            </h3>

            <p className="mt-2 text-xs text-[#575048] leading-relaxed">
              {authStatus && !authStatus.configured
                ? 'No organiser passcode is configured yet. Create a passcode (minimum 6 characters) to unlock the Attendee Roster, Customer Insights, and Email Dispatch Console.'
                : 'Enter your venue organiser passcode to access attendee records, check-ins, and automated email controls.'}
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="org-passcode"
                  className="block text-xs font-medium text-[#181512] mb-1"
                >
                  {authStatus && !authStatus.configured
                    ? 'New Organiser Passcode'
                    : 'Organiser Passcode'}
                </label>
                <input
                  id="org-passcode"
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                />
              </div>

              {authStatus && !authStatus.configured && (
                <div>
                  <label
                    htmlFor="org-passcode-confirm"
                    className="block text-xs font-medium text-[#181512] mb-1"
                  >
                    Confirm Organiser Passcode
                  </label>
                  <input
                    id="org-passcode-confirm"
                    type="password"
                    required
                    value={confirmPasscodeInput}
                    onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                  />
                </div>
              )}

              {authError && (
                <p className="text-xs text-[#7F1D1D] bg-[#7F1D1D]/10 px-3 py-2 rounded">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading || !authStatus}
                className="w-full py-2.5 px-4 text-sm font-semibold bg-[#7F1D1D] text-[#FBF9F5] rounded-md hover:bg-[#661414] disabled:opacity-50 min-h-[42px]"
              >
                {authLoading
                  ? 'Verifying...'
                  : authStatus && !authStatus.configured
                    ? 'Claim Passcode & Open Dashboard'
                    : 'Unlock Dashboard'}
              </button>
            </form>
          </div>
        ) : loadingData && !insights ? (
          <div className="mt-8 p-10 text-center text-sm text-[#575048]">
            Loading customer analytics and attendee roster...
          </div>
        ) : (
          <div className="mt-8 space-y-8">
            {/* TAB 1: DATA-DRIVEN CUSTOMER INSIGHTS */}
            {activeTab === 'insights' && insights && (
              <div className="space-y-8">
                {/* 4 KPI Summary Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                  <div className="p-5 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg">
                    <p className="text-xs uppercase tracking-wider text-[#665E54]">
                      Verified Box Office Revenue
                    </p>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#181512] tabular-nums">
                      {formatGbp(insights.totalRevenuePence)}
                    </p>
                    <p className="mt-1 text-xs text-[#575048] tabular-nums">
                      Avg order {formatGbp(insights.averageOrderPence)}
                    </p>
                  </div>

                  <div className="p-5 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg">
                    <p className="text-xs uppercase tracking-wider text-[#665E54]">
                      Season Occupancy
                    </p>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#181512] tabular-nums">
                      {insights.occupancyRate}%
                    </p>
                    <p className="mt-1 text-xs text-[#575048] tabular-nums">
                      {insights.totalSeatsBooked} / {insights.totalSeatsCapacity} total seats
                    </p>
                  </div>

                  <div className="p-5 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg">
                    <p className="text-xs uppercase tracking-wider text-[#665E54]">
                      Repeat Patron Rate
                    </p>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#181512] tabular-nums">
                      {insights.repeatRatePct}%
                    </p>
                    <p className="mt-1 text-xs text-[#575048] tabular-nums">
                      Avg party {insights.averagePartySize} seats
                    </p>
                  </div>

                  <div className="p-5 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg">
                    <p className="text-xs uppercase tracking-wider text-[#665E54]">
                      Checked-In Patrons
                    </p>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#181512] tabular-nums">
                      {insights.checkedInCount} / {insights.totalBookings}
                    </p>
                    <p className="mt-1 text-xs text-[#575048] tabular-nums">
                      Rating {insights.avgRating} / 5.0
                    </p>
                  </div>
                </div>

                {/* Production Revenue & Occupancy Table + London Postcode Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-6">
                    <h3 className="font-editorial text-2xl font-semibold text-[#181512] pb-4 border-b border-[#EDE7DB]">
                      Revenue &amp; Occupancy by London Production
                    </h3>
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#EDE7DB] text-[#665E54] uppercase tracking-wider">
                            <th className="py-2 pr-3 font-medium">Production</th>
                            <th className="py-2 px-3 font-medium text-right">Occupancy</th>
                            <th className="py-2 px-3 font-medium text-right">Orders</th>
                            <th className="py-2 pl-3 font-medium text-right">Revenue</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDE7DB]">
                          {insights.revenueByShow.map((row) => (
                            <tr key={row.showId} className="hover:bg-[#FBF9F5]">
                              <td className="py-3 pr-3">
                                <p className="font-medium text-[#181512]">{row.title}</p>
                                <p className="text-[11px] text-[#665E54]">{row.district}</p>
                              </td>
                              <td className="py-3 px-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <div className="w-20 h-1.5 bg-[#F3EFE6] rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-[#7F1D1D]"
                                      style={{ width: `${row.occupancyPct}%` }}
                                    />
                                  </div>
                                  <span className="font-mono tabular-nums text-[#181512]">
                                    {row.occupancyPct}%
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-right font-mono tabular-nums text-[#575048]">
                                {row.bookingsCount}
                              </td>
                              <td className="py-3 pl-3 text-right font-mono font-medium tabular-nums text-[#181512]">
                                {formatGbp(row.revenuePence)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-6">
                    <div className="bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-6">
                      <h3 className="font-editorial text-2xl font-semibold text-[#181512] pb-3 border-b border-[#EDE7DB]">
                        London Postcode Audience Reach
                      </h3>
                      <div className="mt-4 space-y-2.5">
                        {insights.postcodeBreakdown.map((item) => (
                          <div
                            key={item.districtCode}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="font-mono font-medium text-[#181512]">
                              {item.districtCode}
                            </span>
                            <div className="flex items-center gap-3 flex-1 mx-4">
                              <div className="w-full h-2 bg-[#F3EFE6] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#181512]"
                                  style={{
                                    width: `${Math.min(100, item.seats * 15)}%`,
                                  }}
                                />
                              </div>
                            </div>
                            <span className="font-mono tabular-nums text-[#575048]">
                              {item.seats} seats
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-6">
                      <h3 className="font-editorial text-2xl font-semibold text-[#181512] pb-3 border-b border-[#EDE7DB]">
                        Booking Channel Attribution
                      </h3>
                      <div className="mt-4 divide-y divide-[#EDE7DB]">
                        {insights.channelAttribution.map((ch) => (
                          <div
                            key={ch.channel}
                            className="py-2.5 flex items-center justify-between text-xs"
                          >
                            <span className="text-[#181512] font-medium">{ch.channel}</span>
                            <span className="font-mono tabular-nums text-[#575048]">
                              {ch.bookings} orders · {formatGbp(ch.revenuePence)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: ATTENDEE ROSTER & DOOR CHECK-IN */}
            {activeTab === 'attendees' && (
              <div className="bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="search"
                      aria-label="Search attendees by name, email, reference, or postcode"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search patron, ref, postcode..."
                      className="px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D8CFBE] rounded-md min-h-[38px]"
                    />
                    <select
                      aria-label="Filter attendees by production"
                      value={filterShowId}
                      onChange={(e) => setFilterShowId(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D8CFBE] rounded-md min-h-[38px]"
                    >
                      <option value="all">All Productions</option>
                      {shows.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={exportCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#F3EFE6] border border-[#D8CFBE] text-[#181512] rounded-md hover:bg-[#EAE3D5] min-h-[38px]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download CSV</span>
                  </button>
                </div>

                {emailActionMsg && (
                  <div className="p-3 rounded bg-[#14532D]/10 text-[#14532D] text-xs font-medium">
                    {emailActionMsg}
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E4DDD0] text-[#665E54] uppercase tracking-wider">
                        <th className="py-2.5 pr-3 font-medium">Ref</th>
                        <th className="py-2.5 px-3 font-medium">Attendee</th>
                        <th className="py-2.5 px-3 font-medium">Production &amp; Date</th>
                        <th className="py-2.5 px-3 font-medium">Seats</th>
                        <th className="py-2.5 px-3 font-medium text-right">Paid</th>
                        <th className="py-2.5 px-3 font-medium">Door Status</th>
                        <th className="py-2.5 pl-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE7DB]">
                      {filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[#FBF9F5]">
                          <td className="py-3 pr-3 font-mono font-medium text-[#181512] whitespace-nowrap">
                            {b.reference}
                          </td>
                          <td className="py-3 px-3">
                            <p className="font-medium text-[#181512]">{b.attendeeName}</p>
                            <p className="text-[11px] text-[#575048]">
                              {b.attendeeEmail} · <span className="font-mono">{b.postcode}</span>
                            </p>
                            {b.accessOrDietaryNotes && (
                              <p className="text-[11px] text-[#7F1D1D] mt-0.5">
                                Note: {b.accessOrDietaryNotes}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <p className="text-[#181512] font-medium">{b.showTitle}</p>
                            <p className="font-mono text-[11px] text-[#575048] tabular-nums">
                              {formatDateLondon(b.performanceDate ?? '')} · {b.performanceTime}
                            </p>
                          </td>
                          <td className="py-3 px-3 font-mono text-[#181512]">
                            {b.seatIds.join(', ')}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#181512]">
                            {formatGbp(b.totalPence)}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                b.checkedIn ? 'text-[#14532D]' : 'text-[#575048]'
                              }`}
                            >
                              {b.checkedIn && <CheckCircle2 className="w-3.5 h-3.5" />}
                              <span>{b.checkedIn ? 'Checked In' : 'Confirmed'}</span>
                            </span>
                          </td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => handleToggleCheckIn(b.id)}
                              className="px-2.5 py-1 text-[11px] font-medium border border-[#D8CFBE] rounded bg-[#FFFFFF] hover:border-[#181512]"
                            >
                              {b.checkedIn ? 'Undo Check-In' : 'Check In'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResendTicket(b.id)}
                              className="px-2.5 py-1 text-[11px] font-medium text-[#7F1D1D] border border-[#7F1D1D]/30 rounded bg-[#FFFFFF] hover:bg-[#7F1D1D]/5"
                            >
                              Resend Ticket
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: AUTOMATED EMAIL NOTIFICATION SYSTEM */}
            {activeTab === 'emails' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Automation Rules + Batch Dispatcher */}
                <div className="lg:col-span-5 space-y-6">
                  {emailSettings && (
                    <div className="bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-6 space-y-4">
                      <h3 className="font-editorial text-2xl font-semibold text-[#181512]">
                        Automated Trigger Rules
                      </h3>
                      <div className="divide-y divide-[#EDE7DB] text-xs">
                        {(
                          [
                            {
                              key: 'autoConfirmOnBooking',
                              label: 'Instant E-Ticket Confirmation on Payment',
                            },
                            {
                              key: 'auto24hVaultReminder',
                              label: 'Automated 24-Hour Curtain-Up Reminder',
                            },
                            {
                              key: 'includeSecretDoorCode',
                              label: 'Include Secret Venue Door Cue in Emails',
                            },
                            {
                              key: 'postShowReviewInvite',
                              label: 'Post-Show London Review Invitation',
                            },
                          ] as const
                        ).map((rule) => (
                          <label
                            key={rule.key}
                            className="py-3 flex items-center justify-between gap-4 cursor-pointer"
                          >
                            <span className="text-[#181512] font-medium">{rule.label}</span>
                            <input
                              type="checkbox"
                              checked={emailSettings[rule.key]}
                              onChange={(e) => handleToggleSetting(rule.key, e.target.checked)}
                              className="w-4 h-4 accent-[#7F1D1D]"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-6 space-y-4">
                    <h3 className="font-editorial text-2xl font-semibold text-[#181512]">
                      Dispatch Performance Reminders &amp; Advisories
                    </h3>

                    <div>
                      <label
                        htmlFor="eml-perf"
                        className="block text-xs font-medium text-[#575048] mb-1"
                      >
                        Target London Performance
                      </label>
                      <select
                        id="eml-perf"
                        value={targetPerfId}
                        onChange={(e) => setTargetPerfId(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                      >
                        {performances.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.showTitle} · {formatDateLondon(p.date)} ({p.time})
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleSendPerformanceReminders}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold bg-[#181512] text-[#FBF9F5] rounded-md hover:bg-[#7F1D1D] transition-colors min-h-[40px]"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Send 24h Curtain Reminders Now</span>
                    </button>

                    <form
                      onSubmit={handleBroadcastAdvisory}
                      className="pt-4 border-t border-[#EDE7DB] space-y-3"
                    >
                      <p className="text-xs font-semibold text-[#181512]">
                        Or Broadcast Show / Weather Advisory
                      </p>
                      <input
                        type="text"
                        required
                        value={advisorySubject}
                        onChange={(e) => setAdvisorySubject(e.target.value)}
                        placeholder="Subject: Warm coats advised for Waterloo Arch IV"
                        className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                      />
                      <textarea
                        rows={3}
                        required
                        value={advisoryBody}
                        onChange={(e) => setAdvisoryBody(e.target.value)}
                        placeholder="Write advisory message to all booked patrons..."
                        className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D8CFBE] rounded-md"
                      />
                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold bg-[#7F1D1D] text-[#FBF9F5] rounded-md hover:bg-[#661414] transition-colors min-h-[40px]"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Advisory Broadcast</span>
                      </button>
                    </form>

                    {emailActionMsg && (
                      <p className="text-xs text-[#14532D] bg-[#14532D]/10 px-3 py-2 rounded">
                        {emailActionMsg}
                      </p>
                    )}
                  </div>
                </div>

                {/* Email Dispatch Log & Preview */}
                <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD0] rounded-lg p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#EDE7DB] pb-3">
                    <h3 className="font-editorial text-2xl font-semibold text-[#181512]">
                      Email Dispatch Log
                    </h3>
                    <span className="text-xs font-mono text-[#665E54] tabular-nums">
                      {emailLogs.length} sent
                    </span>
                  </div>

                  <div className="divide-y divide-[#EDE7DB]">
                    {emailLogs.map((log) => (
                      <div key={log.id} className="py-3.5 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#665E54]">
                            <span className="font-semibold text-[#7F1D1D]">{log.type}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{log.recipientEmail}</span>
                            <span aria-hidden="true">·</span>
                            <span>{log.deliveryMode}</span>
                          </div>
                          <p className="mt-1 text-sm font-medium text-[#181512] truncate">
                            {log.subject}
                          </p>
                          <p className="mt-0.5 text-xs text-[#575048] line-clamp-2">
                            {log.previewText}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setPreviewEmail((cur) => (cur?.id === log.id ? null : log))
                          }
                          className="px-3 py-1.5 text-xs font-medium border border-[#D8CFBE] rounded-md text-[#181512] hover:bg-[#F3EFE6] whitespace-nowrap shrink-0"
                        >
                          {previewEmail?.id === log.id ? 'Hide' : 'Preview'}
                        </button>
                      </div>
                    ))}
                  </div>

                  {previewEmail && (
                    <div className="mt-4 p-4 bg-[#FBF9F5] border border-[#D8CFBE] rounded-md space-y-2">
                      <p className="text-xs font-mono text-[#665E54]">
                        To: {previewEmail.recipientName} &lt;{previewEmail.recipientEmail}&gt;
                      </p>
                      <p className="text-sm font-semibold text-[#181512]">
                        {previewEmail.subject}
                      </p>
                      <p className="text-xs text-[#4B443C] leading-relaxed">
                        {previewEmail.previewText}
                      </p>
                      <p className="text-[11px] font-mono text-[#665E54]">
                        Sent: {new Date(previewEmail.sentAt).toLocaleString('en-GB')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
