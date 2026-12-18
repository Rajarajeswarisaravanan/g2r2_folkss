import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function MaterialIcon({ name, className = '', filled = false }) {
  return (
    <span
      className={`material-symbols-outlined ${filled ? 'filled' : ''} ${className}`}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

export function ModalWrapper({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) {
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/40 backdrop-blur-[2px] p-2.5 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} max-h-[90dvh] overflow-y-auto rounded-xl sm:rounded-2xl bg-surface-bright border border-outline-variant shadow-xl animate-surface-enter pb-safe`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-2.5 px-3.5 py-3 sm:px-5 sm:py-4 border-b border-outline-variant bg-surface">
          <div className="min-w-0">
            <h3 className="font-headline text-sm sm:text-lg font-semibold text-on-surface leading-snug">{title}</h3>
            {subtitle && <p className="text-[11px] sm:text-xs text-on-surface-variant mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full bg-error-container text-on-error-container hover:opacity-90 inline-flex items-center justify-center shrink-0 transition"
            aria-label="Close modal"
          >
            <MaterialIcon name="close" className="text-[17px]" />
          </button>
        </div>
        <div className="p-3.5 sm:p-5">{children}</div>
      </div>
    </div>
  );
}

export function ToastBanner({ toast }) {
  if (!toast) return null;
  const toneClasses =
    toast.tone === 'info'
      ? 'bg-primary text-on-primary border-primary-container'
      : 'bg-success text-white border-teal-800';
  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 right-4 sm:left-auto z-[60] sm:max-w-sm animate-surface-enter pb-safe">
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${toneClasses}`}
      >
        <MaterialIcon
          name={toast.tone === 'info' ? 'info' : 'check_circle'}
          className="text-[19px] shrink-0"
        />
        <span className="min-w-0 break-words">{toast.message}</span>
      </div>
    </div>
  );
}

export function PwaBar({ canInstall, onInstall }) {
  if (!canInstall) return null;
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onInstall}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-accent-cyan-soft text-primary border border-brand-sky/50 hover:bg-brand-sky/25 transition"
      >
        <MaterialIcon name="install_desktop" className="text-[14px]" />
        Install App
      </button>
    </div>
  );
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function parseMeetupDateTime(dateStr, timeStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const dateParts = dateStr.trim().split('-').map(Number);
  if (dateParts.length !== 3 || dateParts.some(Number.isNaN)) return null;
  const [y, m, d] = dateParts;

  let hours = 17;
  let minutes = 0;
  if (timeStr && typeof timeStr === 'string') {
    const match = timeStr
      .trim()
      .match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(AM|PM)?$/i);
    if (match) {
      hours = Number(match[1]);
      minutes = match[2] ? Number(match[2]) : 0;
      const meridiem = (match[3] || '').toUpperCase();
      if (meridiem === 'PM' && hours < 12) hours += 12;
      if (meridiem === 'AM' && hours === 12) hours = 0;
    }
  }
  const start = new Date(y, m - 1, d, hours, minutes, 0, 0);
  if (Number.isNaN(start.getTime())) return null;
  return start;
}

export function getMeetupTimeWindow(dateStr, timeStr, fallbackStartAt, fallbackEndAt) {
  const parsedStart = parseMeetupDateTime(dateStr, timeStr);
  const start =
    parsedStart ||
    (fallbackStartAt && !Number.isNaN(new Date(fallbackStartAt).getTime())
      ? new Date(fallbackStartAt)
      : null);
  if (!start) return null;

  const twoHoursLater = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const parsedEnd =
    fallbackEndAt && !Number.isNaN(new Date(fallbackEndAt).getTime())
      ? new Date(fallbackEndAt)
      : null;
  const end =
    parsedEnd && parsedEnd.getTime() > start.getTime()
      ? new Date(Math.max(parsedEnd.getTime(), twoHoursLater.getTime()))
      : twoHoursLater;

  const toLocalIso = (dt) =>
    `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}T${pad2(dt.getHours())}:${pad2(dt.getMinutes())}:00`;

  return {
    start,
    end,
    fifteenMinBefore: new Date(start.getTime() - 15 * 60 * 1000),
    startAt: toLocalIso(start),
    endAt: toLocalIso(end),
  };
}

export function normalizeExternalUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function GroupCalendar({
  meetups,
  talks,
  isLead = false,
  showTalks = true,
  onCopyLink,
  onAddMeetupForDate,
  onUpdateMeetup,
  onCancelMeetup,
}) {
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'meetups' | 'talks'
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const now = new Date(nowTick);
  const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth());
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [editingNotesId, setEditingNotesId] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [editingLinkId, setEditingLinkId] = useState(null);
  const [linkDraft, setLinkDraft] = useState('');

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = new Date(year, month, 1).getDay();

  const eventsByDate = useMemo(() => {
    const map = {};
    meetups.forEach((m) => {
      if (!map[m.date]) map[m.date] = { meetups: [], talks: [] };
      map[m.date].meetups.push(m);
    });
    if (showTalks) {
      talks
        .filter((t) => t.status === 'Scheduled' || t.status === 'Completed')
        .forEach((t) => {
          const d = t.scheduledDate;
          if (!d) return;
          if (!map[d]) map[d] = { meetups: [], talks: [] };
          map[d].talks.push(t);
        });
    }
    return map;
  }, [meetups, talks, showTalks]);

  const changeMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setMonth(m);
    setYear(y);
  };

  const selectedEvents = eventsByDate[selectedDate] || { meetups: [], talks: [] };

  // Time window check: allow join if linkEnabled and within 15 min before scheduled start through end
  const getJoinWindowState = (m) => {
    if (!m.meetingLink || m.linkEnabled === false) return 'disabled';
    const win = getMeetupTimeWindow(m.date, m.time, m.startAt, m.endAt);
    if (!win) return 'open';
    if (nowTick < win.fifteenMinBefore.getTime()) return 'upcoming';
    if (nowTick > win.end.getTime()) return 'ended';
    return 'open';
  };

  const upcomingMeetups = [...meetups].sort((a, b) => a.date.localeCompare(b.date));
  const calendarTalks = talks
    .filter((t) => t.status === 'Scheduled' || t.status === 'Completed')
    .sort((a, b) => (a.scheduledDate || '').localeCompare(b.scheduledDate || ''));

  return (
    <div className="rounded-xl bg-surface-bright border border-outline-variant shadow-subtle p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 sm:pb-4 border-b border-outline-variant">
        <div>
          <h3 className="font-headline text-base font-semibold text-on-surface">
            {showTalks ? 'Group Calendar' : 'Meetup Calendar'}
          </h3>
          <div className="flex items-center gap-3 mt-1 text-xs text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-purple-600" />
              Meetups
            </span>
            {showTalks && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-success" />
                Talks
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'calendar' && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-2 py-1">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="p-0.5 rounded hover:bg-surface-container text-on-surface-variant"
                aria-label="Previous month"
              >
                <MaterialIcon name="chevron_left" className="text-[18px]" />
              </button>
              <span className="text-[11px] sm:text-xs font-semibold text-on-surface px-1 sm:px-1.5 tabular-nums min-w-[92px] sm:min-w-[106px] text-center">
                {MONTH_NAMES[month]} {year}
              </span>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="p-0.5 rounded hover:bg-surface-container text-on-surface-variant"
                aria-label="Next month"
              >
                <MaterialIcon name="chevron_right" className="text-[18px]" />
              </button>
            </div>
          )}
        </div>
      </div>

      {viewMode === 'calendar' && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] sm:text-[11px] font-semibold text-outline uppercase tracking-wide">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                <span className="sm:hidden">{d.slice(0, 1)}</span>
                <span className="hidden sm:inline">{d}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {Array.from({ length: firstDayOffset }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-10 sm:h-16 rounded-lg bg-surface/50" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${year}-${pad2(month + 1)}-${pad2(day)}`;
              const ev = eventsByDate[iso];
              const hasMeetup = (ev?.meetups?.length || 0) > 0;
              const hasTalk = (ev?.talks?.length || 0) > 0;
              const isSelected = selectedDate === iso;

              // Strictly purple for Meetups & green for Talks
              let cellBg = 'bg-surface hover:bg-surface-container-low border-outline-variant';
              if (hasTalk && !hasMeetup) {
                cellBg = 'bg-success-container/70 border-teal-300 hover:bg-success-container';
              } else if (hasMeetup && !hasTalk) {
                cellBg = 'bg-purple-50 border-purple-200 hover:bg-purple-100';
              } else if (hasMeetup && hasTalk) {
                cellBg =
                  'bg-gradient-to-br from-purple-100 to-emerald-100 border-purple-300';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`h-12 sm:h-16 rounded-lg border p-1 sm:p-1.5 text-left flex flex-col justify-between transition ${cellBg} ${
                    isSelected ? 'ring-2 ring-primary ring-offset-1' : ''
                  }`}
                >
                  <span className="text-xs font-semibold tabular-nums text-on-surface">
                    {day}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {hasMeetup && (
                      <span className="inline-flex items-center px-1 py-0.5 rounded text-[9px] font-semibold bg-purple-600 text-white leading-none">
                        {ev.meetups.length}M
                      </span>
                    )}
                    {hasTalk && (
                      <span className="inline-flex items-center px-1 py-0.5 rounded text-[9px] font-semibold bg-success text-white leading-none">
                        {ev.talks.length}T
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Events on <Date> detail panel */}
          <div className="rounded-xl border border-outline-variant bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="font-headline text-sm font-semibold text-on-surface tabular-nums">
                Events on {selectedDate}
              </h4>
              {isLead && onAddMeetupForDate && selectedDate >= todayIso && (
                <button
                  type="button"
                  onClick={() => onAddMeetupForDate(selectedDate)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary text-on-primary hover:bg-primary-container transition"
                >
                  <MaterialIcon name="add" className="text-[15px]" />
                  Add meetup on this date
                </button>
              )}
            </div>

            {selectedEvents.meetups.length === 0 && selectedEvents.talks.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                No meetups or talks scheduled on this date.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedEvents.meetups.map((m) => {
                  const joinState = getJoinWindowState(m);
                  const joinReady = joinState === 'open';
                  return (
                    <div
                      key={m.id}
                      className="rounded-lg border border-purple-200 bg-purple-50/70 p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-600 text-white shrink-0">
                            Meetup · {m.status}
                          </span>
                          <span className="text-sm font-semibold text-on-surface truncate">
                            {m.title}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-on-surface-variant tabular-nums shrink-0">
                          {m.time}
                        </span>
                      </div>

                      {m.meetingLink ? (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <a
                            href={joinReady ? normalizeExternalUrl(m.meetingLink) : undefined}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => {
                              if (!joinReady) e.preventDefault();
                            }}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                              joinReady
                                ? 'bg-primary text-on-primary hover:bg-primary-container'
                                : 'bg-surface-container text-outline cursor-not-allowed'
                            }`}
                          >
                            <MaterialIcon name="videocam" className="text-[15px]" />
                            {joinReady
                              ? 'Join meeting'
                              : joinState === 'ended'
                                ? 'Meeting ended'
                                : joinState === 'disabled'
                                  ? 'Event disabled'
                                  : 'Link opens 15 minutes before start'}
                          </a>
                          <button
                            type="button"
                            onClick={() => onCopyLink?.(m.meetingLink)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-outline-variant bg-surface-bright text-on-surface hover:bg-surface-container-low"
                          >
                            <MaterialIcon name="content_copy" className="text-[14px]" />
                            Copy link
                          </button>
                          {m.location && (
                            <span className="text-[11px] text-on-surface-variant">
                              · {m.location}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs font-medium text-on-surface pt-0.5">
                          <MaterialIcon name="location_on" className="text-[15px] text-purple-600 shrink-0" />
                          <span>Venue: {m.location || 'Venue TBD'}</span>
                        </div>
                      )}

                      {m.status === 'Completed' && m.notes && (
                        <div className="rounded-md bg-surface-bright border border-purple-200 p-2.5 text-xs text-on-surface">
                          <span className="font-semibold">Meeting Notes: </span>
                          {m.notes}
                        </div>
                      )}

                      {isLead && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-purple-200/70">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLinkId(m.id);
                              setLinkDraft(m.meetingLink || '');
                            }}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            {m.meetingLink ? 'Update Link' : 'Enable Link'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMeetup?.(m.id, { linkEnabled: !m.linkEnabled })
                            }
                            className="text-xs font-semibold text-on-surface-variant hover:underline"
                          >
                            {m.linkEnabled ? 'Disable Event' : 'Enable Event'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNotesId(m.id);
                              setNotesDraft(m.notes || '');
                            }}
                            className="text-xs font-semibold text-tertiary hover:underline"
                          >
                            {m.notes ? 'Edit Notes' : 'Add Notes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancelMeetup?.(m.id)}
                            className="text-xs font-semibold text-error hover:underline ml-auto"
                          >
                            Cancel Meetup
                          </button>
                        </div>
                      )}

                      {isLead && editingLinkId === m.id && (
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={linkDraft}
                            onChange={(e) => setLinkDraft(e.target.value)}
                            placeholder="meet.google.com/... or https://..."
                            className="flex-1 rounded-lg border border-outline-variant bg-surface-bright px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextUrl = normalizeExternalUrl(linkDraft);
                              onUpdateMeetup?.(m.id, {
                                meetingLink: nextUrl,
                                linkEnabled: Boolean(nextUrl),
                              });
                              setEditingLinkId(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                          >
                            Save
                          </button>
                        </div>
                      )}

                      {isLead && editingNotesId === m.id && (
                        <div className="space-y-2 pt-1">
                          <textarea
                            rows={2}
                            value={notesDraft}
                            onChange={(e) => setNotesDraft(e.target.value)}
                            placeholder="Key takeaways and action items..."
                            className="w-full rounded-lg border border-outline-variant bg-surface-bright px-2.5 py-1.5 text-xs"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingNotesId(null)}
                              className="px-2.5 py-1 rounded-lg text-xs text-on-surface-variant"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateMeetup?.(m.id, { notes: notesDraft });
                                setEditingNotesId(null);
                              }}
                              className="px-3 py-1 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                            >
                              Save Notes
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {selectedEvents.talks.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-lg border border-teal-200 bg-success-container/60 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-success text-white">
                        Talk · {t.status}
                      </span>
                      <span className="text-xs font-mono text-on-success-container tabular-nums">
                        {t.scheduledTime || '06:00 PM'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-on-surface">{t.topic}</p>
                    <p className="text-xs text-on-surface-variant">
                      Speaker: {t.preferredSpeaker} · Requested by {t.requesterName}
                    </p>
                    {t.notes && (
                      <p className="text-xs text-on-success-container bg-surface-bright/80 rounded p-2">
                        {t.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'meetups' && (
        <div className="mt-4 space-y-2.5">
          {upcomingMeetups.map((m) => (
            <div
              key={m.id}
              className="rounded-lg border border-purple-200 bg-purple-50/75 p-3.5 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-600 text-white">
                    {m.status}
                  </span>
                  <span className="text-xs font-mono text-purple-900 tabular-nums">
                    {m.date} · {m.time}
                  </span>
                </div>
                <p className="text-sm font-semibold text-on-surface mt-1">{m.title}</p>
                <p className="text-xs text-on-surface-variant">{m.location}</p>
              </div>
              {m.meetingLink && (
                <button
                  type="button"
                  onClick={() => onCopyLink?.(m.meetingLink)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-surface-bright border border-purple-200 text-purple-900 hover:bg-purple-100"
                >
                  Copy link
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {viewMode === 'talks' && (
        <div className="mt-4 space-y-2.5">
          {calendarTalks.length === 0 ? (
            <p className="text-xs text-on-surface-variant">No scheduled or completed talks yet.</p>
          ) : (
            calendarTalks.map((t) => (
              <div
                key={t.id}
                className="rounded-lg border border-teal-200 bg-success-container/60 p-3.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-success text-white">
                      {t.status}
                    </span>
                    <span className="text-xs font-mono text-on-success-container tabular-nums">
                      {t.scheduledDate} · {t.scheduledTime || '06:00 PM'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-on-surface mt-1">{t.topic}</p>
                  <p className="text-xs text-on-surface-variant">
                    Speaker: {t.preferredSpeaker}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

const NOTIFICATION_TAG_STYLES = {
  wiki: {
    label: 'Wiki',
    badgeClass: 'bg-purple-100 text-purple-800 border border-purple-200',
    iconClass: 'bg-purple-100 text-purple-700',
    icon: 'menu_book',
  },
  talkup: {
    label: 'TalkUp',
    badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
    iconClass: 'bg-amber-100 text-amber-700',
    icon: 'campaign',
  },
  meetup: {
    label: 'Meetup',
    badgeClass: 'bg-cyan-100 text-cyan-800 border border-cyan-200',
    iconClass: 'bg-cyan-100 text-cyan-700',
    icon: 'event',
  },
  task: {
    label: 'Task',
    badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    iconClass: 'bg-emerald-100 text-emerald-700',
    icon: 'assignment',
  },
  general: {
    label: 'Update',
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
    iconClass: 'bg-accent-cyan-soft text-primary',
    icon: 'notifications',
  },
};

export function getNotificationMeta(notif) {
  const explicit = String(notif?.tag || '').toLowerCase();
  if (explicit && NOTIFICATION_TAG_STYLES[explicit]) {
    return { tag: explicit, ...NOTIFICATION_TAG_STYLES[explicit] };
  }
  const title = String(notif?.title || '').toLowerCase();
  const icon = String(notif?.icon || '').toLowerCase();

  let tag = 'general';
  if (title.includes('talkup') || title.includes('talk up') || icon === 'campaign') {
    tag = 'talkup';
  } else if (title.includes('meetup') || icon === 'event') {
    tag = 'meetup';
  } else if (
    title.includes('task') ||
    title.includes('assignment') ||
    icon === 'assignment' ||
    icon === 'task_alt'
  ) {
    tag = 'task';
  } else if (
    title.includes('wiki') ||
    ['menu_book', 'edit', 'edit_notifications', 'attach_file'].includes(icon) ||
    notif?.scope === 'global'
  ) {
    tag = 'wiki';
  }
  return { tag, ...NOTIFICATION_TAG_STYLES[tag] };
}

export function NotificationBell({
  notifications = [],
  onMarkAllRead,
  onNotificationClick,
  emptyText = "You're all caught up!",
}) {
  const [open, setOpen] = useState(false);
  const [openedItems, setOpenedItems] = useState([]);
  const containerRef = useRef(null);
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read),
    [notifications]
  );
  const unreadCount = unreadNotifications.length;
  const displayedItems = openedItems.length > 0 ? openedItems : unreadNotifications;
  const groupedItems = useMemo(() => {
    const map = new Map();
    for (const n of displayedItems) {
      const meta = getNotificationMeta(n);
      const existing = map.get(meta.tag);
      if (!existing) {
        map.set(meta.tag, {
          tag: meta.tag,
          meta,
          count: 1,
          latest: n,
          hasUnread: !n.read,
        });
      } else {
        existing.count += 1;
        if (!n.read) existing.hasUnread = true;
      }
    }
    return Array.from(map.values());
  }, [displayedItems]);

  useEffect(() => {
    if (!open) {
      setOpenedItems([]);
      return undefined;
    }
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleToggle = () => {
    if (!open) {
      if (unreadNotifications.length > 0) {
        setOpenedItems(unreadNotifications);
        onMarkAllRead?.(unreadNotifications.map((n) => n.id));
      } else {
        setOpenedItems([]);
      }
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative h-9 w-9 rounded-lg bg-white border border-outline-variant text-on-surface hover:bg-surface-container-low transition inline-flex items-center justify-center"
      >
        <MaterialIcon name="notifications" className="text-[20px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 h-4 min-w-[16px] px-1 rounded-full bg-brand-orange text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 max-w-[90vw] rounded-xl bg-surface-bright border border-outline-variant shadow-xl p-3.5 z-30">
          <div className="flex items-center justify-between pb-2.5 border-b border-outline-variant">
            <span className="font-headline text-sm font-semibold text-on-surface">
              Notifications
            </span>
            {unreadNotifications.length > 0 && (
              <button
                type="button"
                onClick={() => onMarkAllRead?.(unreadNotifications.map((n) => n.id))}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="divide-y divide-outline-variant max-h-64 overflow-y-auto">
            {groupedItems.length === 0 ? (
              <div className="py-5 text-center space-y-1">
                <MaterialIcon name="check_circle" className="text-[22px] text-emerald-600 mx-auto" />
                <p className="text-xs font-medium text-on-surface-variant">
                  You&apos;re all caught up!
                </p>
              </div>
            ) : (
              groupedItems.map((group) => {
                const { meta, latest, count, hasUnread } = group;
                return (
                  <button
                    key={group.tag}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onNotificationClick?.(latest, meta);
                    }}
                    className="w-full text-left py-2.5 px-1.5 rounded-lg hover:bg-surface-container-low transition flex items-center gap-2.5"
                  >
                    <span
                      className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${meta.iconClass}`}
                    >
                      <MaterialIcon name={latest.icon || meta.icon} className="text-[16px]" />
                    </span>
                    <div className="min-w-0 flex-1 flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${meta.badgeClass}`}
                      >
                        {count > 1 ? `${meta.label} (${count})` : meta.label}
                      </span>
                      {hasUnread && (
                        <span
                          className="h-2 w-2 rounded-full bg-brand-orange shrink-0"
                          aria-label="Unread"
                        />
                      )}
                      <span className="text-[10px] text-outline ml-auto shrink-0">
                        {latest.time}
                      </span>
                    </div>
                    <MaterialIcon
                      name="chevron_right"
                      className="text-[16px] text-outline shrink-0"
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/*
From Uiverse.io by Web-Potato - https://uiverse.io/Web-Potato/silent-ape-24
MIT License, Copyright (c) Web-Potato (Nick)
*/
export function Button3D({
  children,
  className = '',
  type = 'button',
  variant = 'purple',
  size = 'md',
  bgColor = '',
  style,
  ...props
}) {
  const variantClass =
    variant === 'neutral'
      ? 'uiverse-3d-btn--neutral'
      : variant === 'danger'
        ? 'uiverse-3d-btn--danger'
        : 'uiverse-3d-btn--purple';
  const sizeClass = size === 'sm' ? 'uiverse-3d-btn--sm' : '';
  const customStyle = bgColor
    ? {
        backgroundColor: bgColor,
        borderColor: bgColor,
        color: '#ffffff',
        ...style,
      }
    : style;
  return (
    <button
      type={type}
      style={customStyle}
      className={`uiverse-3d-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      <span className="uiverse-3d-btn__face">{children}</span>
    </button>
  );
}

export function WikiMoreMenu({ items = [], ariaLabel = 'More options', buttonClassName = '' }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, right: 0 });
  const menuRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleClose = () => setOpen(false);
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('resize', handleClose);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('resize', handleClose);
    };
  }, [open]);

  if (!items.length) return null;

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (!open && menuRef.current) {
            const rect = menuRef.current.getBoundingClientRect();
            setCoords({
              top: rect.bottom + 6,
              right: Math.max(8, window.innerWidth - rect.right),
            });
          }
          setOpen((o) => !o);
        }}
        aria-label={ariaLabel}
        aria-expanded={open}
        className={`h-8 w-8 rounded-lg border border-[#F0E4D2] bg-white text-[#5B7186] hover:text-[#11324D] hover:border-[#0E7C86] inline-flex items-center justify-center transition ${buttonClassName}`.trim()}
      >
        <MaterialIcon name="more_vert" className="text-[18px]" />
      </button>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dropdownRef}
            onClick={(e) => e.stopPropagation()}
            style={{ top: coords.top, right: coords.right }}
            className="fixed w-36 rounded-xl bg-white border border-[#F0E4D2] shadow-xl py-1 z-[120]"
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className={`w-full text-left px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 transition ${
                  item.danger
                    ? 'text-[#9E1B49] hover:bg-[#FCE9F0]'
                    : 'text-[#0E7C86] hover:bg-[#FFF8EE]'
                }`}
              >
                {item.icon && <MaterialIcon name={item.icon} className="text-[15px]" />}
                {item.label}
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}

function hsvToHex(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function ColorWheelPicker({ value = '#7C3AED', onChange }) {
  const canvasRef = useRef(null);
  const draggingRef = useRef(false);
  const [brightness, setBrightness] = useState(0.88);
  const size = 112;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const radius = size / 2;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const dx = x - radius;
        const dy = y - radius;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idx = (y * size + x) * 4;
        if (dist > radius) {
          data[idx + 3] = 0;
          continue;
        }
        const sat = Math.min(1, dist / radius);
        const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
        const hex = hsvToHex(deg, sat, brightness);
        data[idx] = parseInt(hex.slice(1, 3), 16);
        data[idx + 1] = parseInt(hex.slice(3, 5), 16);
        data[idx + 2] = parseInt(hex.slice(5, 7), 16);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [brightness]);

  const pickAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const radius = rect.width / 2;
    const dx = clientX - rect.left - radius;
    const dy = clientY - rect.top - radius;
    const dist = Math.min(radius, Math.sqrt(dx * dx + dy * dy));
    const sat = dist / radius;
    const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    onChange?.(hsvToHex(deg, sat, brightness));
  };

  return (
    <div className="flex items-center gap-3">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          pickAt(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) pickAt(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="w-24 h-24 sm:w-28 sm:h-28 rounded-full cursor-crosshair shrink-0 touch-none border border-slate-300 shadow-sm"
        aria-label="Interactive color wheel"
      />
      <div className="space-y-1.5 min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className="h-6 w-6 rounded-full border border-black/15 shrink-0 shadow-xs"
            style={{ backgroundColor: /^#[0-9a-f]{6}$/i.test(value) ? value : '#7C3AED' }}
          />
          <span className="text-xs font-mono font-bold text-slate-800">{value}</span>
        </div>
        <label className="block text-[10px] font-semibold text-slate-600">
          Brightness
          <input
            type="range"
            min="0.35"
            max="1"
            step="0.05"
            value={brightness}
            onChange={(e) => setBrightness(Number(e.target.value))}
            className="w-full mt-0.5 accent-purple-600"
          />
        </label>
      </div>
    </div>
  );
}

/**
 * Renders a user's uploaded profile photo if present, falling back to initials.
 */
export function UserAvatar({
  photoUrl,
  initials = 'U',
  name = '',
  sizeClass = 'h-9 w-9',
  textClass = 'text-xs',
  roundedClass = 'rounded-full',
  style,
  className = '',
}) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name || initials || 'Profile photo'}
        className={`${sizeClass} ${roundedClass} object-cover shrink-0 ${className}`}
        style={style}
      />
    );
  }
  return (
    <div
      className={`${sizeClass} ${roundedClass} ${textClass} font-bold flex items-center justify-center shrink-0 ${className}`}
      style={style}
    >
      {initials}
    </div>
  );
}

/**
 * Center-crops and scales an image file to a compact 240x240 data URL for profile avatars.
 */
export function compressImageToAvatarDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, or WebP).'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Image size must be under 8 MB.'));
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        let dataUrl = canvas.toDataURL('image/webp', 0.85);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        }
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load the selected image.'));
    };
    img.src = objectUrl;
  });
}

function NavSvgIcon({ name, active }) {
  const strokeWidth = active ? 2.2 : 1.8;
  switch (name) {
    case 'overview':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'mytasks':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case 'progress':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <path d="M3 3v18h18" />
          <path d="M7 15l4-4 4 3 5-6" />
        </svg>
      );
    case 'teams':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'students':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
      );
    case 'hub':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case 'profile':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
  }
}

export function MobileBottomNav({ items, activeKey, accentColor = '#6D28D9' }) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] pb-safe"
    >
      <div className="grid grid-cols-4 h-16 max-w-lg mx-auto px-1">
        {items.map((item) => {
          const isActive = activeKey === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              style={isActive ? { color: accentColor } : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl transition ${
                isActive ? 'font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
            >
              {isActive && (
                <span
                  className="absolute top-0.5 w-7 h-0.5 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
              )}
              <span
                className="p-1 rounded-lg transition-colors"
                style={isActive ? { backgroundColor: `${accentColor}16` } : undefined}
              >
                <NavSvgIcon name={item.icon} active={isActive} />
              </span>
              <span className="text-[10px] leading-tight truncate max-w-[76px]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
