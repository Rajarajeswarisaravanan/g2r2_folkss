import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { getLocalTodayIso, useApp } from '../context/AppContext';
import { getTeamTheme } from '../data/teamThemes';
import GlobalWikiSection from './GlobalWikiSection';
import {
  Button3D,
  ColorWheelPicker,
  MaterialIcon,
  MobileBottomNav,
  ModalWrapper,
  NotificationBell,
  UserAvatar,
  compressImageToAvatarDataUrl,
  normalizeExternalUrl,
} from './SharedUI';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function AdminModule() {
  const {
    data,
    profile,
    memberships,
    allProfiles,
    adminPage,
    setAdminPage,
    navigateWiki,
    adminHubTab,
    setAdminHubTab,
    addTeam,
    updateTeam,
    deleteTeam,
    approveMembership,
    rejectMembership,
    addStudentToTeam,
    transferStudent,
    removeStudentFromTeam,
    importStudentsFromExcel,
    addOrUpdateStudentUser,
    deleteStudentUser,
    updateAdminProfile,
    acceptTalkUp,
    declineTalkUp,
    createAdminTalk,
    deleteTalk,
    cancelMeetup,
    saveJob,
    deleteJob,
    assignAdminTask,
    markAllNotificationsRead,
    signOut,
    clearAllData,
    showToast,
  } = useApp();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Students & Teams state
  const [teamSearch, setTeamSearch] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [teamForm, setTeamForm] = useState({
    name: '',
    leadName: '',
    leadDno: '',
    leadEmail: '',
    themeColor: '',
  });
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamError, setTeamError] = useState('');
  const [leadSearchActive, setLeadSearchActive] = useState(false);
  const [leadSearchQuery, setLeadSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [studentForm, setStudentForm] = useState({ dno: '', name: '', email: '', password: '' });
  const [transferTarget, setTransferTarget] = useState(null);
  const [transferDestId, setTransferDestId] = useState('');

  // User Management (CSV/Excel + Unique D.No) state
  const [userSearch, setUserSearch] = useState('');
  const [userTeamFilter, setUserTeamFilter] = useState('all');
  const [userPage, setUserPage] = useState(1);
  const [excelRows, setExcelRows] = useState([]);
  const [excelFileName, setExcelFileName] = useState('');
  const [manualUserOpen, setManualUserOpen] = useState(false);
  const [addStudentMode, setAddStudentMode] = useState('choose'); // 'choose' | 'manual' | 'csv'
  const [manualUserForm, setManualUserForm] = useState({
    dno: '',
    name: '',
    email: '',
    password: '',
  });
  const [manualUserError, setManualUserError] = useState('');
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);
  const [adminTaskOpen, setAdminTaskOpen] = useState(false);
  const [adminTaskError, setAdminTaskError] = useState('');
  const [jobSearch, setJobSearch] = useState('');
  const [jobTeamFilter, setJobTeamFilter] = useState('all');
  const [adminJobOpen, setAdminJobOpen] = useState(false);
  const [adminJobForm, setAdminJobForm] = useState({
    groupId: 'all',
    title: '',
    company: '',
    location: '',
    type: 'Internship',
    link: '',
    description: '',
    skillsText: '',
  });
  const [adminTalkOpen, setAdminTalkOpen] = useState(false);
  const [adminTalkError, setAdminTalkError] = useState('');
  const [adminTalkForm, setAdminTalkForm] = useState({
    topic: '',
    speaker: '',
    description: '',
    teamId: 'all',
    date: getLocalTodayIso(),
    time: '06:00 PM',
    meetingLink: '',
  });
  const [adminTaskForm, setAdminTaskForm] = useState({
    scope: 'all', // 'all' | 'team' | 'student'
    title: '',
    description: '',
    teamId: '',
    studentId: '',
    dueDate: '',
  });

  // Admin Profile state
  const [adminProfForm, setAdminProfForm] = useState({
    name: profile?.full_name || data.adminConfig?.name || 'Program Admin',
    username: data.adminConfig?.username || 'admin',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [adminProfError, setAdminProfError] = useState('');
  const [adminProfSuccess, setAdminProfSuccess] = useState('');
  const [adminProfBusy, setAdminProfBusy] = useState(false);
  const [showAdminCurrPass, setShowAdminCurrPass] = useState(false);
  const [showAdminNewPass, setShowAdminNewPass] = useState(false);
  const [showAdminConfirmPass, setShowAdminConfirmPass] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [profileStudent, setProfileStudent] = useState(null);
  const [confirmDeleteTalk, setConfirmDeleteTalk] = useState(null);
  const [confirmDeleteMeetup, setConfirmDeleteMeetup] = useState(null);
  const [confirmDeleteJob, setConfirmDeleteJob] = useState(null);
  const [confirmClearDataOpen, setConfirmClearDataOpen] = useState(false);
  const [clearDataConfirmText, setClearDataConfirmText] = useState('');
  const adminPhotoInputRef = useRef(null);

  // Hub state
  const [hubSearch, setHubSearch] = useState('');
  const [hubTalkFilter, setHubTalkFilter] = useState('All'); // 'All' | 'Pending' | 'Scheduled' | 'Completed' | 'Rejected'
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11);
  const [selectedCalDate, setSelectedCalDate] = useState(null);
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [scheduleTarget, setScheduleTarget] = useState(null);
  const [scheduleError, setScheduleError] = useState('');
  const [scheduleForm, setScheduleForm] = useState({
    date: '',
    time: '06:00 PM',
    meetingLink: '',
  });
  const todayIso = getLocalTodayIso();

  const activeTeams = useMemo(
    () => data.teams.filter((t) => !t.archived),
    [data.teams]
  );

  const pendingTalkUps = useMemo(
    () => data.talks.filter((t) => t.status === 'Lead approved'),
    [data.talks]
  );

  const hubTalkUps = useMemo(() => {
    const raw = data.talks.filter((t) =>
      ['Pending', 'Lead approved', 'Scheduled', 'Completed', 'Rejected'].includes(t.status)
    );
    const legacyCounts = new Map();
    for (const t of raw) {
      if (t.mandatory && t.requesterId === 'admin' && !t.broadcastBatchId) {
        const k = `${t.topic}|${t.preferredSpeaker}|${t.scheduledDate}`;
        legacyCounts.set(k, (legacyCounts.get(k) || 0) + 1);
      }
    }
    const seenKeys = new Set();
    const result = [];
    for (const t of raw) {
      const legacyKey =
        t.mandatory && t.requesterId === 'admin' && !t.broadcastBatchId
          ? `${t.topic}|${t.preferredSpeaker}|${t.scheduledDate}`
          : null;
      const batchKey =
        t.broadcastBatchId ||
        (t.assignedScope === 'all' ? `scope-all:${t.topic}:${t.preferredSpeaker}:${t.scheduledDate}` : null) ||
        (legacyKey && (legacyCounts.get(legacyKey) || 0) > 1 ? `legacy-all:${legacyKey}` : null);
      if (batchKey) {
        if (seenKeys.has(batchKey)) continue;
        seenKeys.add(batchKey);
        result.push({ ...t, teamName: 'All Teams' });
      } else {
        result.push(t);
      }
    }
    return result;
  }, [data.talks]);

  const upcomingMeetups = useMemo(
    () =>
      data.meetups
        .filter((m) => m.status === 'Scheduled')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [data.meetups]
  );

  const filteredTeams = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return activeTeams;
    return activeTeams.filter((t) => {
      const roster = data.students.filter((s) => s.groupIds.includes(t.id));
      return (
        t.name.toLowerCase().includes(q) ||
        t.leadName.toLowerCase().includes(q) ||
        roster.some((s) => s.name.toLowerCase().includes(q))
      );
    });
  }, [activeTeams, data.students, teamSearch]);

  const selectedTeam = activeTeams.find((t) => t.id === selectedTeamId) || null;

  const filteredTalkUps = useMemo(() => {
    const q = hubSearch.trim().toLowerCase();
    return hubTalkUps.filter((t) => {
      if (hubTalkFilter === 'Pending' && t.status !== 'Pending' && t.status !== 'Lead approved') {
        return false;
      }
      if (hubTalkFilter === 'Scheduled' && t.status !== 'Scheduled') return false;
      if (hubTalkFilter === 'Completed' && t.status !== 'Completed') return false;
      if (hubTalkFilter === 'Rejected' && t.status !== 'Rejected') return false;
      if (!q) return true;
      return (
        t.topic.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.teamName.toLowerCase().includes(q)
      );
    });
  }, [hubTalkUps, hubTalkFilter, hubSearch]);

  const filteredMeetups = useMemo(() => {
    const q = hubSearch.trim().toLowerCase();
    return upcomingMeetups.filter((m) => {
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.teamName.toLowerCase().includes(q) ||
        m.leadName.toLowerCase().includes(q)
      );
    });
  }, [upcomingMeetups, hubSearch]);

  // Calendar event aggregation (TalkUps and Meetups)
  const calendarMap = useMemo(() => {
    const map = {};
    data.talks
      .filter((t) => t.status === 'Scheduled' || t.status === 'Completed')
      .forEach((t) => {
        const d = t.scheduledDate;
        if (!d) return;
        if (!map[d]) map[d] = { talks: [], meetups: [] };
        map[d].talks.push(t);
      });
    upcomingMeetups.forEach((m) => {
      if (!map[m.date]) map[m.date] = { talks: [], meetups: [] };
      map[m.date].meetups.push(m);
    });
    return map;
  }, [data.talks, upcomingMeetups]);

  const openAddTeam = () => {
    setEditingTeam(null);
    setLeadSearchActive(false);
    setLeadSearchQuery('');
    setTeamError('');
    setTeamForm({
      name: '',
      leadName: '',
      leadDno: '',
      leadEmail: '',
      themeColor: '',
    });
    setTeamModalOpen(true);
  };

  const openEditTeam = (team) => {
    setEditingTeam(team);
    setLeadSearchActive(false);
    setLeadSearchQuery('');
    setTeamError('');
    setTeamForm({
      name: team.name,
      leadName: team.leadName,
      leadDno: team.leadDno || '',
      leadEmail: team.leadEmail || '',
      themeColor: team.themeColor || '',
    });
    setTeamModalOpen(true);
  };

  const openLeadProgress = (team) => {
    if (!team) return;
    const matchedStudent = (data.students || []).find(
      (s) =>
        (team.leadDno && s.dno && s.dno.toLowerCase() === team.leadDno.toLowerCase()) ||
        (team.leadId && (s.id === team.leadId || s.userId === team.leadId)) ||
        (team.leadName && s.name && s.name.toLowerCase() === team.leadName.toLowerCase())
    );
    if (matchedStudent) {
      setProfileStudent(matchedStudent);
      return;
    }
    const initials = String(team.leadName || 'TL')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'TL';
    setProfileStudent({
      id: team.leadId || `lead_${team.id}`,
      name: team.leadName || 'Team Lead',
      dno: team.leadDno || '',
      email: team.leadEmail || '',
      photoUrl: team.leadPhotoUrl || '',
      initials,
      role: 'Team Lead',
      groupIds: [team.id],
    });
  };

  const handleExcelFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelFileName(file.name);
    try {
      const buf = await file.arrayBuffer();
      const workbook = XLSX.read(buf, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { defval: '' });

      const normalized = rows.map((row, idx) => {
        const lowerMap = {};
        Object.keys(row).forEach((k) => {
          lowerMap[k.trim().toLowerCase().replace(/[\s._-]+/g, '')] = row[k];
        });
        const dno = String(
          lowerMap.dno || lowerMap.regno || lowerMap.rollno || lowerMap.id || ''
        )
          .trim()
          .toUpperCase();
        const name = String(
          lowerMap.name || lowerMap.fullname || lowerMap.studentname || ''
        ).trim();
        const password = String(
          lowerMap.password || lowerMap.pass || lowerMap.pwd || ''
        ).trim();
        const email = String(lowerMap.email || lowerMap.mail || '').trim().toLowerCase();
        return {
          rowNum: idx + 2,
          dno,
          name,
          password,
          email,
          valid: Boolean(dno && name && password),
        };
      });

      setExcelRows(normalized);
      if (normalized.length === 0) {
        showToast('No rows found in the uploaded Excel file.', 'info');
      }
    } catch (err) {
      showToast(`Could not parse Excel file: ${err?.message || 'Invalid file'}`, 'info');
      setExcelRows([]);
    }
  };

  const adminActor = {
    id: profile?.user_id || data.adminConfig?.id || 'admin-default',
    name: profile?.full_name || data.adminConfig?.name || 'Program Admin',
    email: profile?.email || data.adminConfig?.email || 'admin@g2r2.edu',
    role: 'Admin',
    groups: activeTeams,
  };

  const adminNotifIds = useMemo(
    () => new Set([profile?.user_id, data.adminConfig?.id, adminActor.id, 'admin'].filter(Boolean)),
    [profile?.user_id, data.adminConfig?.id, adminActor.id]
  );

  const visibleNotifications = useMemo(
    () =>
      (data.notifications || []).filter((n) => {
        if (n.scope === 'user') {
          return (
            (n.recipientId && adminNotifIds.has(n.recipientId)) ||
            (!n.recipientId && n.recipientName === adminActor.name)
          );
        }
        return true;
      }),
    [data.notifications, adminNotifIds, adminActor.name]
  );

  const handleNotificationClick = (notif, meta) => {
    markAllNotificationsRead([notif.id]);
    const tag = meta?.tag;
    if (tag === 'wiki') {
      const targetPath =
        notif.wikiRoute || (notif.wikiSlug ? `/wiki/${notif.wikiSlug}` : '/wiki');
      navigateWiki(targetPath);
      return;
    }
    if (tag === 'talkup') {
      setAdminPage('hub');
      setAdminHubTab('talkups');
      return;
    }
    if (tag === 'meetup') {
      setAdminPage('hub');
      setAdminHubTab('meetups');
      return;
    }
    if (tag === 'task') {
      if (notif.groupId && activeTeams.some((t) => t.id === notif.groupId)) {
        setSelectedTeamId(notif.groupId);
      }
      setAdminPage('teams');
      return;
    }
    setAdminPage('hub');
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-admin-outline-variant">
      <div className="p-4 border-b border-admin-outline-variant flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-admin-surface-low overflow-hidden border border-admin-outline-variant flex items-center justify-center shadow-sm shrink-0 p-0.5">
            <img
              src="/icons/eagle-logo.png"
              alt="The EagleX logo"
              className="h-full w-full object-contain"
            />
          </span>
          <div>
            <span className="font-admin-headline font-bold text-sm text-admin-ink block leading-none">
              The EagleX
            </span>
            <span className="text-[11px] font-semibold text-admin-ink-variant">
              Admin Portal
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1 rounded-lg text-admin-ink-variant"
          aria-label="Close navigation"
        >
          <MaterialIcon name="close" />
        </button>
      </div>

      {/* Admin Navigation */}
      <div className="p-3 flex-1 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            setAdminPage('teams');
            setSelectedTeamId(null);
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${adminPage === 'teams'
            ? 'bg-admin-primary text-white shadow-sm'
            : 'text-admin-ink-variant hover:bg-admin-surface-low hover:text-admin-ink'
            }`}
        >
          <MaterialIcon name="groups" className="text-[19px]" />
          Teams
        </button>

        <button
          type="button"
          onClick={() => {
            setAdminPage('users');
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${adminPage === 'users'
            ? 'bg-admin-primary text-white shadow-sm'
            : 'text-admin-ink-variant hover:bg-admin-surface-low hover:text-admin-ink'
            }`}
        >
          <MaterialIcon name="upload_file" className="text-[19px]" />
          Student Management
        </button>

        <button
          type="button"
          onClick={() => {
            setAdminPage('hub');
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition ${adminPage === 'hub'
            ? 'bg-admin-primary text-white shadow-sm'
            : 'text-admin-ink-variant hover:bg-admin-surface-low hover:text-admin-ink'
            }`}
        >
          <span className="inline-flex items-center gap-2.5">
            <MaterialIcon name="hub" className="text-[19px]" />
            Hub
          </span>
          {pendingTalkUps.length > 0 && (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${adminPage === 'hub'
                ? 'bg-white/20 text-white'
                : 'bg-admin-secondary text-white'
                }`}
            >
              {pendingTalkUps.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            navigateWiki('/wiki');
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${adminPage === 'wiki'
            ? 'bg-admin-primary text-white shadow-sm'
            : 'text-admin-ink-variant hover:bg-admin-surface-low hover:text-admin-ink'
            }`}
        >
          <MaterialIcon name="menu_book" className="text-[19px]" />
          Wiki
        </button>

        <button
          type="button"
          onClick={() => {
            setAdminPage('jobs');
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${adminPage === 'jobs'
            ? 'bg-admin-primary text-white shadow-sm'
            : 'text-admin-ink-variant hover:bg-admin-surface-low hover:text-admin-ink'
            }`}
        >
          <MaterialIcon name="work" className="text-[19px]" />
          Jobs
        </button>

        <button
          type="button"
          onClick={() => {
            setAdminProfError('');
            setAdminProfSuccess('');
            setAdminProfForm({
              name: profile?.full_name || data.adminConfig?.name || 'Program Admin',
              username: data.adminConfig?.username || 'admin',
              currentPassword: '',
              newPassword: '',
              confirmPassword: '',
            });
            setAdminPage('profile');
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${adminPage === 'profile'
            ? 'bg-admin-primary text-white shadow-sm'
            : 'text-admin-ink-variant hover:bg-admin-surface-low hover:text-admin-ink'
            }`}
        >
          <MaterialIcon name="manage_accounts" className="text-[19px]" />
          Profile
        </button>
      </div>

      <div className="p-3 border-t border-admin-outline-variant space-y-2.5">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <UserAvatar
            photoUrl={data.adminConfig?.photoUrl}
            initials={profile?.initials || 'PA'}
            name={profile?.full_name || data.adminConfig?.name || 'Program Admin'}
            sizeClass="h-9 w-9"
            className="bg-admin-inverse text-white"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-admin-ink truncate">
              {profile?.full_name || data.adminConfig?.name || 'Program Admin'}
            </p>
            <p className="text-[11px] font-admin-mono text-admin-ink-variant truncate">
              @{data.adminConfig?.username || 'admin'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            signOut();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-error bg-error-container/30 hover:bg-error-container/60 transition"
        >
          <MaterialIcon name="logout" className="text-[17px]" />
          Sign Out
        </button>
      </div>
    </div>
  );

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayOffset = new Date(calYear, calMonth, 1).getDay();

  return (
    <div className="min-h-[100dvh] bg-admin-surface text-admin-ink flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-admin-ink/40"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
            {navContent}
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-admin-surface/95 backdrop-blur border-b border-admin-outline-variant px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-admin-outline-variant bg-white text-admin-ink"
              aria-label="Open menu"
            >
              <MaterialIcon name="menu" />
            </button>
            <span className="font-admin-headline font-bold text-sm text-admin-ink">
              The EagleX Admin
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <NotificationBell
              notifications={visibleNotifications}
              onMarkAllRead={markAllNotificationsRead}
              onNotificationClick={handleNotificationClick}
              emptyText="No cohort notifications yet."
            />
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
              className="h-9 px-2.5 sm:px-3 rounded-lg bg-white border border-admin-outline-variant text-error hover:bg-error-container/40 transition inline-flex items-center gap-1.5 text-xs font-semibold shrink-0"
            >
              <MaterialIcon name="logout" className="text-[17px]" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-3 pb-20 sm:p-5 sm:pb-20 lg:p-6 lg:pb-6 max-w-6xl w-full mx-auto space-y-4 sm:space-y-5">
          {/* SCREEN B: STUDENTS & TEAMS */}
          {adminPage === 'teams' && (
            <div className="space-y-4 sm:space-y-5 animate-surface-enter">
              {!selectedTeam ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="font-admin-headline text-lg sm:text-2xl font-bold text-admin-ink">
                        Teams
                      </h1>
                      <p className="text-xs sm:text-sm text-admin-ink-variant mt-0.5">
                        Create squads, assign team leads, and manage student rosters
                      </p>
                    </div>
                    <Button3D onClick={openAddTeam}>
                      <MaterialIcon name="add" className="text-[17px]" />
                      Add New Team
                    </Button3D>
                  </div>

                  <div className="relative max-w-md">
                    <MaterialIcon
                      name="search"
                      className="text-[18px] text-admin-outline absolute left-3 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="search"
                      value={teamSearch}
                      onChange={(e) => setTeamSearch(e.target.value)}
                      placeholder="Search teams, leaders, or students"
                      className="w-full rounded-lg border border-admin-outline-variant bg-white pl-9 pr-3 py-2 text-sm"
                    />
                  </div>

                  {filteredTeams.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-admin-outline-variant p-10 text-center space-y-3 shadow-admin-card">
                      <div className="h-12 w-12 rounded-xl bg-admin-surface-low text-admin-navy mx-auto flex items-center justify-center">
                        <MaterialIcon name="groups" className="text-[26px]" />
                      </div>
                      <h2 className="font-admin-headline text-base font-bold text-admin-ink">
                        No teams yet
                      </h2>
                      <p className="text-xs text-admin-ink-variant max-w-sm mx-auto">
                        Create your first team and assign a Team Lead with a temporary
                        password to get started.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 md:gap-4 auto-rows-fr">
                      {filteredTeams.map((team) => {
                        const roster = data.students.filter((s) =>
                          s.groupIds.includes(team.id)
                        );
                        const theme = getTeamTheme(team);
                        return (
                          <div
                            key={team.id}
                            style={{
                              background: theme.cardBg,
                              borderColor: theme.cardBorder,
                            }}
                            className="aspect-square md:aspect-auto w-full h-full rounded-xl sm:rounded-2xl border p-2.5 sm:p-3.5 md:p-4 shadow-admin-card flex flex-col justify-between items-center text-center md:items-stretch md:text-left gap-1.5 sm:gap-2.5 md:gap-3 transition hover:shadow-md min-w-0 overflow-hidden"
                          >
                            <div className="min-w-0 w-full flex-1 flex flex-col items-center justify-center md:items-stretch md:justify-start gap-1 md:gap-2.5">
                              <h2
                                className="font-admin-headline text-xs sm:text-sm md:text-base font-bold leading-snug line-clamp-2 text-center md:text-left"
                                style={{ color: theme.dark }}
                              >
                                {team.name}
                              </h2>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openLeadProgress(team);
                                }}
                                className="md:hidden text-[11px] text-admin-primary hover:underline font-semibold text-center truncate max-w-full"
                              >
                                {team.leadName}
                              </button>
                              <p className="md:hidden text-[11px] text-slate-700 font-semibold text-center tabular-nums">
                                {roster.length}
                              </p>

                              <div className="hidden md:grid md:grid-cols-2 gap-2 text-xs">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openLeadProgress(team);
                                  }}
                                  className="rounded-lg bg-white/65 hover:bg-white px-2.5 py-1.5 min-w-0 text-left transition group"
                                >
                                  <span className="text-slate-500 block text-[10px]">
                                    Team lead
                                  </span>
                                  <span className="font-semibold text-slate-900 group-hover:text-admin-primary group-hover:underline truncate block">
                                    {team.leadName}
                                  </span>
                                </button>
                                <div className="rounded-lg bg-white/65 px-2.5 py-1.5 min-w-0">
                                  <span className="text-slate-500 block text-[10px]">
                                    Students
                                  </span>
                                  <span className="font-semibold text-slate-900 tabular-nums">
                                    {roster.length} enrolled
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div
                              className="pt-1.5 md:pt-2.5 border-t w-full flex flex-col md:flex-row md:items-center md:justify-between gap-1.5 text-[11px] sm:text-xs shrink-0"
                              style={{ borderColor: theme.cardBorder }}
                            >
                              <div className="grid grid-cols-2 md:flex items-center gap-1.5 w-full md:w-auto md:order-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditTeam(team)}
                                  className="w-full md:w-auto rounded-lg border border-slate-300/80 bg-white/90 text-slate-800 hover:bg-white py-1.5 px-2.5 text-[11px] font-semibold transition text-center"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(team)}
                                  className="w-full md:w-auto rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 py-1.5 px-2.5 text-[11px] font-semibold transition text-center"
                                >
                                  Delete
                                </button>
                              </div>
                              <button
                                type="button"
                                style={{
                                  backgroundColor: theme.primary,
                                  color: theme.onPrimary || '#FFFFFF',
                                }}
                                onClick={() => setSelectedTeamId(team.id)}
                                className="w-full md:w-auto md:order-1 rounded-lg py-1.5 px-3 text-[11px] font-semibold hover:opacity-90 transition text-center"
                              >
                                View roster →
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                /* TEAM DETAIL / ROSTER VIEW */
                (() => {
                  const roster = data.students.filter((s) =>
                    s.groupIds.includes(selectedTeam.id)
                  );
                  const tasksCount = data.tasks.filter(
                    (t) => t.groupId === selectedTeam.id
                  ).length;
                  const meetupsCount = data.meetups.filter(
                    (m) => m.groupId === selectedTeam.id
                  ).length;
                  const talkUpsCount = data.talks.filter(
                    (t) => t.groupId === selectedTeam.id
                  ).length;

                  return (
                    <div className="space-y-6 animate-surface-enter">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Button3D
                          variant="neutral"
                          size="sm"
                          onClick={() => setSelectedTeamId(null)}
                        >
                          ← All teams
                        </Button3D>
                        <div className="flex items-center gap-2">
                          <Button3D
                            variant="neutral"
                            size="sm"
                            onClick={() => openEditTeam(selectedTeam)}
                          >
                            Edit
                          </Button3D>
                          <Button3D
                            size="sm"
                            variant="purple"
                            onClick={() => {
                              setStudentForm({ dno: '', name: '', email: '', password: '' });
                              setAddStudentOpen(true);
                            }}
                          >
                            <MaterialIcon name="person_add" className="text-[16px]" />
                            Add student
                          </Button3D>
                        </div>
                      </div>

                      {/* Team Summary Card */}
                      {(() => {
                        const teamTheme = getTeamTheme(selectedTeam);
                        return (
                          <div
                            style={{
                              background: teamTheme.cardBg,
                              borderColor: teamTheme.cardBorder,
                            }}
                            className="rounded-xl border p-4 shadow-admin-card space-y-3.5"
                          >
                            <div className="flex flex-wrap items-start gap-3">
                              <div className="space-y-1 flex-1 min-w-0">
                                <h1 className="font-admin-headline text-lg sm:text-xl font-bold text-admin-ink">
                                  {selectedTeam.name}
                                </h1>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-admin-outline-variant">
                              <button
                                type="button"
                                onClick={() => openLeadProgress(selectedTeam)}
                                className="rounded-xl bg-admin-surface-low hover:bg-admin-surface-high/80 p-3 text-left transition group cursor-pointer"
                              >
                                <span className="text-[11px] text-admin-ink-variant flex items-center justify-between gap-1">
                                  <span>Team lead</span>
                                  <span className="text-[10px] font-semibold text-admin-primary group-hover:underline">
                                    View progress →
                                  </span>
                                </span>
                                <span className="text-sm font-bold text-admin-ink group-hover:text-admin-primary block truncate">
                                  {selectedTeam.leadName}
                                </span>
                              </button>
                              <div className="rounded-xl bg-admin-surface-low p-3">
                                <span className="text-[11px] text-admin-ink-variant block">
                                  Assigned tasks
                                </span>
                                <span className="font-admin-mono text-lg font-bold text-admin-ink tabular-nums">
                                  {tasksCount}
                                </span>
                              </div>
                              <div className="rounded-xl bg-admin-surface-low p-3">
                                <span className="text-[11px] text-admin-ink-variant block">
                                  No. of meetups
                                </span>
                                <span className="font-admin-mono text-lg font-bold text-admin-ink tabular-nums">
                                  {meetupsCount}
                                </span>
                              </div>
                              <div className="rounded-xl bg-admin-surface-low p-3">
                                <span className="text-[11px] text-admin-ink-variant block">
                                  No. of TalkUps
                                </span>
                                <span className="font-admin-mono text-lg font-bold text-admin-ink tabular-nums">
                                  {talkUpsCount}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Active Tasks (Due Date Not Completed) */}
                      {(() => {
                        const todayIso = new Date().toISOString().slice(0, 10);
                        const activeDueTasks = data.tasks.filter(
                          (t) =>
                            t.groupId === selectedTeam.id &&
                            (!t.dueDate || t.dueDate >= todayIso)
                        );
                        return (
                          <div className="rounded-2xl bg-white border border-admin-outline-variant p-5 shadow-admin-card space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <h2 className="font-admin-headline text-base font-bold text-admin-ink">
                                  Active Tasks
                                </h2>
                                <p className="text-xs text-admin-ink-variant">
                                  Tasks assigned to this team whose due date has not ended yet
                                </p>
                              </div>
                            </div>
                            {activeDueTasks.length === 0 ? (
                              <p className="text-xs text-admin-ink-variant">
                                No upcoming tasks with open due dates.
                              </p>
                            ) : (
                              <div className="divide-y divide-admin-outline-variant">
                                {activeDueTasks.map((t) => {
                                  const subs = data.submissions.filter(
                                    (s) =>
                                      s.taskId === t.id &&
                                      ['Completed', 'Approved', 'Submitted'].includes(s.status)
                                  );
                                  const pendingCnt = Math.max(0, roster.length - subs.length);
                                  return (
                                    <div
                                      key={t.id}
                                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                                    >
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-admin-navy-container text-admin-on-navy">
                                            {t.type}
                                          </span>
                                          <span className="text-sm font-semibold text-admin-ink truncate">
                                            {t.title}
                                          </span>
                                        </div>
                                        <p className="text-xs text-admin-ink-variant mt-0.5 line-clamp-1">
                                          {t.instructions}
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-2 text-xs shrink-0 tabular-nums">
                                        <span className="font-admin-mono text-admin-ink-variant">
                                          Due {t.dueDate}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-semibold text-[11px]">
                                          {subs.length} Done
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-semibold text-[11px]">
                                          {pendingCnt} Pending
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Pending Membership Requests */}
                      {(() => {
                        const pendingRequests = memberships.filter(
                          (m) =>
                            m.group_id === selectedTeam.id &&
                            m.membership_role === 'member' &&
                            m.status === 'pending'
                        );
                        if (pendingRequests.length === 0) return null;
                        return (
                          <div className="rounded-2xl bg-white border border-amber-300 p-5 shadow-admin-card space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <h2 className="font-admin-headline text-base font-bold text-admin-ink">
                                  Pending Membership Requests ({pendingRequests.length})
                                </h2>
                                <p className="text-xs text-admin-ink-variant">
                                  Only approved (active) memberships grant team access.
                                </p>
                              </div>
                            </div>
                            <div className="divide-y divide-admin-outline-variant">
                              {pendingRequests.map((req) => {
                                const prof = allProfiles.find(
                                  (p) => p.user_id === req.user_id
                                );
                                return (
                                  <div
                                    key={req.id}
                                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-sm font-semibold text-admin-ink truncate">
                                        {prof?.full_name || 'Student'}
                                      </p>
                                      <p className="text-xs text-admin-ink-variant font-admin-mono truncate">
                                        {prof?.dno || req.user_id}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <Button3D
                                        variant="danger"
                                        size="sm"
                                        onClick={() =>
                                          rejectMembership(selectedTeam.id, req.user_id)
                                        }
                                      >
                                        Reject
                                      </Button3D>
                                      <Button3D
                                        variant="purple"
                                        size="sm"
                                        onClick={() =>
                                          approveMembership(selectedTeam.id, req.user_id)
                                        }
                                      >
                                        Approve
                                      </Button3D>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Student Roster Grid */}
                      <div className="space-y-3">
                        <div>
                          <h2 className="font-admin-headline text-lg font-bold text-admin-ink">
                            Student roster
                          </h2>
                          <p className="text-xs text-admin-ink-variant">
                            Tap a student card to view details
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {roster.map((stu) => (
                            <div
                              key={stu.id}
                              onClick={() => setProfileStudent(stu)}
                              className="cursor-pointer rounded-2xl bg-white border border-admin-outline-variant p-4 shadow-admin-card hover:border-admin-primary/50 transition space-y-3"
                            >
                              <div className="flex items-center gap-3">
                                <UserAvatar
                                  photoUrl={stu.photoUrl}
                                  initials={stu.initials}
                                  name={stu.name}
                                  sizeClass="h-10 w-10"
                                  className="bg-admin-navy text-white"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <h3 className="text-sm font-bold text-admin-ink truncate">
                                      {stu.name}
                                    </h3>
                                  </div>
                                  <p className="text-xs text-admin-ink-variant truncate font-admin-mono">
                                    {stu.dno || 'NO-DNO'}
                                  </p>
                                </div>
                              </div>

                              <div
                                className="pt-2 border-t border-admin-outline-variant flex items-center justify-between text-xs"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Button3D
                                  variant="neutral"
                                  size="sm"
                                  onClick={() => setProfileStudent(stu)}
                                >
                                  View profile
                                </Button3D>
                                <div className="flex items-center gap-1.5">
                                  <Button3D
                                    variant="neutral"
                                    size="sm"
                                    onClick={() => {
                                      const other = activeTeams.find(
                                        (t) => t.id !== selectedTeam.id
                                      );
                                      setTransferTarget(stu);
                                      setTransferDestId(other?.id || '');
                                    }}
                                  >
                                    Transfer
                                  </Button3D>
                                  <Button3D
                                    variant="danger"
                                    size="sm"
                                    onClick={() => setRemoveTarget(stu)}
                                  >
                                    Remove
                                  </Button3D>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          )}

          {/* SCREEN C: HUB */}
          {adminPage === 'hub' && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-admin-headline text-xl sm:text-2xl font-bold text-admin-ink">
                    Hub
                  </h1>
                  <p className="text-xs sm:text-sm text-admin-ink-variant mt-0.5">
                    Calendar overview, TalkUp approvals, and meetup notifications
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <MaterialIcon
                    name="search"
                    className="text-[18px] text-admin-outline absolute left-3 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="search"
                    value={hubSearch}
                    onChange={(e) => setHubSearch(e.target.value)}
                    placeholder="Search TalkUps or Meetups"
                    className="w-full rounded-lg border border-admin-outline-variant bg-white pl-9 pr-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* 3-Tab Segmented Control + TalkUp Status Filter */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'calendar', label: 'Calendar' },
                    { id: 'talkups', label: 'TalkUps' },
                    { id: 'meetups', label: 'Meetups' },
                  ].map((tab) => (
                    <Button3D
                      key={tab.id}
                      size="sm"
                      variant={adminHubTab === tab.id ? 'purple' : 'neutral'}
                      onClick={() => setAdminHubTab(tab.id)}
                    >
                      {tab.label}
                    </Button3D>
                  ))}
                </div>

                {adminHubTab === 'talkups' && (
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <select
                      aria-label="Filter TalkUps by status"
                      value={hubTalkFilter}
                      onChange={(e) => setHubTalkFilter(e.target.value)}
                      className="w-full sm:w-44 rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-xs font-semibold text-admin-ink"
                    >
                      <option value="All">All</option>
                      <option value="Pending">Pending</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Completed">Completed</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                    <Button3D
                      size="sm"
                      onClick={() => {
                        setAdminTalkError('');
                        setAdminTalkForm({
                          topic: '',
                          speaker: '',
                          description: '',
                          teamId: 'all',
                          date: todayIso,
                          time: '06:00 PM',
                          meetingLink: '',
                        });
                        setAdminTalkOpen(true);
                      }}
                    >
                      <MaterialIcon name="add" className="text-[15px]" />
                      New TalkUp
                    </Button3D>
                  </div>
                )}
              </div>

              {/* TAB 1: CALENDAR */}
              {adminHubTab === 'calendar' && (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-white border border-admin-outline-variant p-5 shadow-admin-card">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-admin-outline-variant">
                      <div className="flex items-center gap-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-admin-ink">
                          <span className="h-2.5 w-2.5 rounded-sm bg-admin-primary" />
                          TalkUp
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-admin-ink">
                          <span className="h-2.5 w-2.5 rounded-sm bg-admin-secondary" />
                          Meetup
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-1 rounded-lg border border-admin-outline-variant bg-admin-surface px-2 py-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (calMonth === 0) {
                              setCalMonth(11);
                              setCalYear((y) => y - 1);
                            } else setCalMonth((m) => m - 1);
                          }}
                          className="p-0.5 rounded hover:bg-admin-surface-low"
                        >
                          <MaterialIcon name="chevron_left" className="text-[18px]" />
                        </button>
                        <span className="text-xs font-semibold px-2 tabular-nums min-w-[110px] text-center">
                          {MONTH_NAMES[calMonth]} {calYear}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (calMonth === 11) {
                              setCalMonth(0);
                              setCalYear((y) => y + 1);
                            } else setCalMonth((m) => m + 1);
                          }}
                          className="p-0.5 rounded hover:bg-admin-surface-low"
                        >
                          <MaterialIcon name="chevron_right" className="text-[18px]" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] sm:text-[11px] font-semibold text-admin-outline uppercase mt-4 mb-1">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                        <div key={d} className="py-1">
                          <span className="sm:hidden">{d.slice(0, 1)}</span>
                          <span className="hidden sm:inline">{d}</span>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                      {Array.from({ length: firstDayOffset }).map((_, idx) => (
                        <div key={`e-${idx}`} className="h-14 sm:h-20 rounded-lg bg-admin-surface/60" />
                      ))}
                      {Array.from({ length: daysInMonth }).map((_, idx) => {
                        const day = idx + 1;
                        const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(
                          day
                        ).padStart(2, '0')}`;
                        const ev = calendarMap[iso];
                        const isSelected = selectedCalDate === iso;
                        return (
                          <button
                            key={iso}
                            type="button"
                            onClick={() => setSelectedCalDate(iso)}
                            className={`h-14 sm:h-20 rounded-lg border p-1 sm:p-1.5 text-left flex flex-col justify-between transition ${isSelected
                              ? 'border-admin-primary ring-2 ring-admin-primary/25 bg-admin-surface-low'
                              : 'border-admin-outline-variant bg-white hover:bg-admin-surface-low/60'
                              }`}
                          >
                            <span className="text-xs font-semibold tabular-nums">
                              {day}
                            </span>
                            <div className="space-y-0.5 w-full overflow-hidden">
                              {ev?.talks?.length > 0 && (
                                <>
                                  <span className="sm:hidden inline-block px-1 py-0.5 rounded text-[9px] font-semibold bg-admin-primary/10 text-admin-primary leading-none">
                                    {ev.talks.length}T
                                  </span>
                                  <span className="hidden sm:block truncate px-1.5 py-0.5 rounded text-[9px] font-semibold bg-admin-primary/10 text-admin-primary">
                                    {ev.talks.length} TalkUp{ev.talks.length > 1 ? 's' : ''}
                                  </span>
                                </>
                              )}
                              {ev?.meetups?.length > 0 && (
                                <span className="sm:hidden inline-block ml-0.5 px-1 py-0.5 rounded text-[9px] font-semibold bg-admin-secondary/10 text-admin-secondary leading-none">
                                  {ev.meetups.length}M
                                </span>
                              )}
                              {ev?.meetups?.slice(0, 1).map((m) => (
                                <span
                                  key={m.id}
                                  className="hidden sm:block truncate px-1.5 py-0.5 rounded text-[9px] font-semibold bg-admin-secondary/10 text-admin-secondary"
                                >
                                  {m.title}
                                </span>
                              ))}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Date Filtered Results */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-admin-headline text-base font-bold text-admin-ink">
                        {selectedCalDate
                          ? `Events on ${selectedCalDate}`
                          : 'Select a date above to filter TalkUps & Meetups'}
                      </h2>
                      {selectedCalDate && (
                        <button
                          type="button"
                          onClick={() => setSelectedCalDate(null)}
                          className="px-3 py-1 rounded-lg border border-admin-outline-variant bg-white text-xs font-semibold text-admin-primary"
                        >
                          Show all
                        </button>
                      )}
                    </div>

                    {selectedCalDate && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {(calendarMap[selectedCalDate]?.talks || []).map((t) => {
                          const teamObj = activeTeams.find(
                            (tm) => tm.id === t.groupId || tm.name === t.teamName
                          );
                          const theme = getTeamTheme(teamObj);
                          return (
                            <div
                              key={t.id}
                              style={{
                                background: theme.cardBg,
                                borderColor: theme.cardBorder,
                              }}
                              className="rounded-xl border p-4 space-y-2 shadow-admin-card"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/85"
                                  style={{ color: theme.dark }}
                                >
                                  TalkUp · {t.status === 'Lead approved' ? 'Pending' : t.status}
                                </span>
                                <span
                                  className="text-xs font-admin-mono font-semibold"
                                  style={{ color: theme.text }}
                                >
                                  {t.teamName}
                                </span>
                              </div>
                              <h3 className="text-sm font-bold" style={{ color: theme.dark }}>
                                {t.topic}
                              </h3>
                              <p className="text-xs text-slate-700">{t.reason}</p>
                              {t.proposedDate && t.status !== 'Scheduled' && t.status !== 'Completed' && (
                                <p className="text-[11px] font-admin-mono font-semibold text-slate-700">
                                  Requested date: {t.proposedDate}
                                </p>
                              )}
                              {t.status === 'Lead approved' && (
                                <div className="flex gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setScheduleTarget(t);
                                      setScheduleForm({
                                        date: t.scheduledDate || '',
                                        time: t.scheduledTime || '06:00 PM',
                                        meetingLink: t.meetingLink || '',
                                      });
                                    }}
                                    style={{ backgroundColor: theme.primary, color: theme.onPrimary || '#FFFFFF' }}
                                    className="px-3 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
                                  >
                                    Schedule
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeclineTarget(t);
                                      setDeclineReason('');
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-white/85 border border-error text-error text-xs font-semibold"
                                  >
                                    Decline
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {(calendarMap[selectedCalDate]?.meetups || []).map((m) => {
                          const teamObj = activeTeams.find(
                            (tm) => tm.id === m.groupId || tm.name === m.teamName
                          );
                          const theme = getTeamTheme(teamObj);
                          return (
                            <div
                              key={m.id}
                              style={{
                                background: theme.cardBg,
                                borderColor: theme.cardBorder,
                              }}
                              className="rounded-xl border p-4 space-y-2 shadow-admin-card"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/85"
                                  style={{ color: theme.dark }}
                                >
                                  Meetup · Upcoming
                                </span>
                                <span
                                  className="text-xs font-admin-mono font-semibold"
                                  style={{ color: theme.text }}
                                >
                                  {m.time}
                                </span>
                              </div>
                              <h3 className="text-sm font-bold" style={{ color: theme.dark }}>
                                {m.title}
                              </h3>
                              <p className="text-xs text-slate-700">
                                {m.teamName} · Lead: {m.leadName}
                              </p>
                            </div>
                          );
                        })}
                        {!calendarMap[selectedCalDate]?.talks?.length &&
                          !calendarMap[selectedCalDate]?.meetups?.length && (
                            <p className="text-xs text-admin-ink-variant">
                              No TalkUps or Meetups on {selectedCalDate}.
                            </p>
                          )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: TALKUPS */}
              {adminHubTab === 'talkups' && (
                <div className="space-y-4">
                  {filteredTalkUps.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-admin-outline-variant p-8 text-center text-sm text-admin-ink-variant">
                      No {hubTalkFilter === 'All' ? '' : hubTalkFilter.toLowerCase()} TalkUps match right now.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredTalkUps.map((t) => {
                        const teamObj = activeTeams.find(
                          (tm) => tm.id === t.groupId || tm.name === t.teamName
                        );
                        const theme = getTeamTheme(teamObj);
                        const statusLabel =
                          t.status === 'Lead approved'
                            ? 'Pending Approval'
                            : t.status === 'Pending'
                              ? 'Awaiting Lead'
                              : t.status;
                        const statusBadgeClass =
                          t.status === 'Completed'
                            ? 'bg-success-container text-on-success-container'
                            : t.status === 'Scheduled'
                              ? 'bg-white text-admin-ink border border-admin-outline-variant'
                              : t.status === 'Rejected'
                                ? 'bg-error-container text-on-error-container'
                                : 'bg-warning-container text-on-warning-container';
                        return (
                          <div
                            key={t.id}
                            style={{
                              background: theme.cardBg,
                              borderColor: theme.cardBorder,
                            }}
                            className="rounded-2xl border p-5 shadow-admin-card flex flex-col justify-between gap-4"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${statusBadgeClass}`}
                                >
                                  {statusLabel}
                                </span>
                                {(t.status === 'Scheduled' || t.status === 'Completed') &&
                                  t.scheduledDate ? (
                                  <span
                                    className="text-xs font-admin-mono font-semibold tabular-nums"
                                    style={{ color: theme.dark }}
                                  >
                                    {t.scheduledDate}
                                    {t.scheduledTime ? ` · ${t.scheduledTime}` : ''}
                                  </span>
                                ) : (
                                  <span
                                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/85 truncate"
                                    style={{ color: theme.text }}
                                  >
                                    {t.teamName}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <h3
                                  className="font-admin-headline text-sm sm:text-base font-bold"
                                  style={{ color: theme.dark }}
                                >
                                  {t.topic}
                                </h3>
                                {t.preferredSpeaker && (
                                  <span className="text-xs text-slate-700 font-medium">
                                    · {t.preferredSpeaker}
                                  </span>
                                )}
                              </div>

                              <div>
                                <span
                                  className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/90 border shadow-xs"
                                  style={{ color: theme.dark, borderColor: theme.cardBorder }}
                                >
                                  {t.teamName}
                                </span>
                              </div>

                              <p className="text-xs text-slate-700">{t.reason}</p>
                              {t.proposedDate && t.status !== 'Scheduled' && t.status !== 'Completed' && (
                                <p className="text-[11px] font-admin-mono font-semibold text-slate-700">
                                  Requested date: {t.proposedDate}
                                </p>
                              )}

                              {t.status === 'Rejected' && (t.adminDeclineReason || t.leadNote) && (
                                <p className="text-xs bg-white/80 rounded-lg px-2.5 py-1.5 text-on-error-container">
                                  <span className="font-semibold">Reason: </span>
                                  {t.adminDeclineReason || t.leadNote}
                                </p>
                              )}
                            </div>

                            <div
                              className="pt-3 border-t flex flex-wrap items-center justify-between gap-2"
                              style={{ borderColor: theme.cardBorder }}
                            >
                              <span className="text-[11px] text-slate-600">
                                Requested by {t.requesterName}
                              </span>

                              {t.status === 'Lead approved' ? (
                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteTalk(t)}
                                    className="rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1.5 text-[11px] font-semibold transition"
                                  >
                                    Delete
                                  </button>
                                  <Button3D
                                    variant="danger"
                                    size="sm"
                                    onClick={() => {
                                      setDeclineTarget(t);
                                      setDeclineReason('');
                                    }}
                                  >
                                    Decline
                                  </Button3D>
                                  <Button3D
                                    bgColor={theme.primary}
                                    size="sm"
                                    onClick={() => {
                                      setScheduleTarget(t);
                                      setScheduleError('');
                                      setScheduleForm({
                                        date:
                                          t.scheduledDate && t.scheduledDate >= todayIso
                                            ? t.scheduledDate
                                            : t.proposedDate && t.proposedDate >= todayIso
                                              ? t.proposedDate
                                              : '',
                                        time: t.scheduledTime || '06:00 PM',
                                        meetingLink: t.meetingLink || '',
                                      });
                                    }}
                                  >
                                    Schedule TalkUp
                                  </Button3D>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteTalk(t)}
                                    className="rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1.5 text-[11px] font-semibold transition"
                                  >
                                    Delete
                                  </button>
                                  {t.meetingLink && t.status === 'Scheduled' ? (
                                    <a
                                      href={normalizeExternalUrl(t.meetingLink)}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{
                                        backgroundColor: theme.primary,
                                        color: theme.onPrimary || '#FFFFFF',
                                      }}
                                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
                                    >
                                      Join TalkUp
                                    </a>
                                  ) : t.meetingLink && t.status === 'Completed' ? (
                                    <button
                                      type="button"
                                      disabled
                                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-admin-surface-low text-admin-ink-variant border border-admin-outline-variant opacity-55 cursor-not-allowed"
                                    >
                                      Join TalkUp
                                    </button>
                                  ) : null}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: MEETUPS */}
              {adminHubTab === 'meetups' && (
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-admin-ink-variant">
                    Upcoming meeting notifications — join if you want
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredMeetups.map((m) => {
                      const teamObj = activeTeams.find(
                        (tm) => tm.id === m.groupId || tm.name === m.teamName
                      );
                      const theme = getTeamTheme(teamObj);
                      return (
                        <div
                          key={m.id}
                          style={{
                            background: theme.cardBg,
                            borderColor: theme.cardBorder,
                          }}
                          className="rounded-2xl border p-5 shadow-admin-card flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                                style={{ backgroundColor: theme.primary, color: theme.onPrimary || '#FFFFFF' }}
                              >
                                Upcoming
                              </span>
                              <span
                                className="text-xs font-admin-mono font-semibold tabular-nums"
                                style={{ color: theme.dark }}
                              >
                                {m.date} · {m.time}
                              </span>
                            </div>
                            <h3
                              className="font-admin-headline text-base font-bold"
                              style={{ color: theme.dark }}
                            >
                              {m.title}
                            </h3>
                            <p className="text-xs text-slate-700">
                              {m.teamName} · Lead: {m.leadName}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-800">
                              <span className="px-2 py-0.5 rounded bg-white/80 font-semibold">
                                {m.format}
                              </span>
                              <span className="text-slate-700 truncate">
                                {m.meetingLink || m.location}
                              </span>
                            </div>
                          </div>

                          <div
                            className="pt-3 border-t flex items-center justify-between gap-2"
                            style={{ borderColor: theme.cardBorder }}
                          >
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMeetup(m)}
                              className="rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1.5 text-[11px] font-semibold transition"
                            >
                              Delete
                            </button>
                            {m.meetingLink ? (
                              <a
                                href={normalizeExternalUrl(m.meetingLink)}
                                target="_blank"
                                rel="noreferrer"
                                style={{ backgroundColor: theme.primary, color: theme.onPrimary || '#FFFFFF' }}
                                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90"
                              >
                                Join meeting
                              </a>
                            ) : (
                              <span
                                className="text-xs font-semibold"
                                style={{ color: theme.dark }}
                              >
                                In-person ({m.location})
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SCREEN D: USER MANAGEMENT (CSV/EXCEL + UNIQUE D.NO) */}
          {adminPage === 'users' && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-admin-headline text-xl sm:text-2xl font-bold text-admin-ink">
                    Student Management
                  </h1>
                  <p className="text-sm text-admin-ink-variant mt-1">
                    Manage registered students and unique D.No accounts
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button3D
                    variant="purple"
                    onClick={() => {
                      setAdminTaskError('');
                      setAdminTaskForm({
                        scope: 'all',
                        title: '',
                        description: '',
                        teamId: 'all',
                        studentId: '',
                        dueDate: '',
                      });
                      setAdminTaskOpen(true);
                    }}
                  >
                    <MaterialIcon name="add_task" className="text-[16px]" />
                    Add New Task
                  </Button3D>
                  <Button3D
                    onClick={() => {
                      setManualUserError('');
                      setManualUserForm({ dno: '', name: '', email: '', password: '' });
                      setExcelRows([]);
                      setExcelFileName('');
                      setAddStudentMode('choose');
                      setManualUserOpen(true);
                    }}
                  >
                    <MaterialIcon name="person_add" className="text-[16px]" />
                    Add Student
                  </Button3D>
                </div>
              </div>

              {/* Student Directory (List View) */}
              {(() => {
                const getEffectiveGroupIds = (s) => {
                  const base = new Set(s.groupIds || []);
                  const stuDno = String(s.dno || '').trim().toUpperCase();
                  const stuEmail = String(s.email || '').trim().toLowerCase();
                  const stuName = String(s.name || '').trim().toLowerCase();
                  for (const t of activeTeams) {
                    const leadDno = String(t.leadDno || '').trim().toUpperCase();
                    const leadEmail = String(t.leadEmail || '').trim().toLowerCase();
                    const leadName = String(t.leadName || '').trim().toLowerCase();
                    const isLeadOfTeam =
                      t.leadId === s.id ||
                      t.leadUserId === s.id ||
                      (stuDno && leadDno && stuDno === leadDno) ||
                      (stuEmail && leadEmail && stuEmail === leadEmail) ||
                      (stuName && leadName && stuName === leadName);
                    if (isLeadOfTeam) base.add(t.id);
                  }
                  return Array.from(base);
                };

                const filteredSortedStudents = data.students
                  .filter((s) => {
                    const effectiveIds = getEffectiveGroupIds(s);
                    if (userTeamFilter === 'unassigned') {
                      if (effectiveIds.length > 0) return false;
                    } else if (userTeamFilter !== 'all') {
                      if (!effectiveIds.includes(userTeamFilter)) return false;
                    }
                    const q = userSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (s.dno || '').toLowerCase().includes(q) ||
                      s.name.toLowerCase().includes(q)
                    );
                  })
                  .slice()
                  .sort((a, b) => {
                    const dnoCmp = String(a.dno || '').localeCompare(
                      String(b.dno || ''),
                      undefined,
                      { numeric: true, sensitivity: 'base' }
                    );
                    if (dnoCmp !== 0) return dnoCmp;
                    return String(a.name || '').localeCompare(
                      String(b.name || ''),
                      undefined,
                      { sensitivity: 'base' }
                    );
                  });
                const pageSize = 10;
                const totalPages = Math.max(1, Math.ceil(filteredSortedStudents.length / pageSize));
                const safePage = Math.min(userPage, totalPages);
                const pagedStudents = filteredSortedStudents.slice(
                  (safePage - 1) * pageSize,
                  safePage * pageSize
                );

                return (
                  <div className="rounded-2xl bg-white border border-admin-outline-variant p-5 shadow-admin-card space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="relative w-full sm:w-72">
                        <MaterialIcon
                          name="search"
                          className="text-[18px] text-admin-outline absolute left-3 top-1/2 -translate-y-1/2"
                        />
                        <input
                          type="search"
                          value={userSearch}
                          onChange={(e) => {
                            setUserSearch(e.target.value);
                            setUserPage(1);
                          }}
                          placeholder="Search by D.No or name"
                          className="w-full rounded-lg border border-admin-outline-variant bg-admin-surface pl-9 pr-3 py-2 text-sm"
                        />
                      </div>
                      <div className="w-full sm:w-56">
                        <select
                          aria-label="Filter students by team"
                          value={userTeamFilter}
                          onChange={(e) => {
                            setUserTeamFilter(e.target.value);
                            setUserPage(1);
                          }}
                          className="w-full rounded-lg border border-admin-outline-variant bg-admin-surface px-3 py-2 text-sm text-admin-ink"
                        >
                          <option value="all">All Teams</option>
                          <option value="unassigned">Unassigned</option>
                          {activeTeams.map((team) => (
                            <option key={team.id} value={team.id}>
                              {team.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="rounded-xl border border-admin-outline-variant overflow-hidden">
                      {/* Mobile stacked cards (<640px) */}
                      <div className="sm:hidden divide-y divide-admin-outline-variant">
                        {pagedStudents.length === 0 ? (
                          <div className="px-4 py-6 text-center text-xs text-admin-ink-variant">
                            No students match the current filter.
                          </div>
                        ) : (
                          pagedStudents.map((stu) => (
                            <div
                              key={stu.id}
                              className="p-3 flex items-center justify-between gap-2.5 bg-white"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="inline-block px-2 py-0.5 rounded bg-admin-navy-container text-admin-on-navy text-[10px] font-admin-mono font-bold">
                                    {stu.dno || 'NO-DNO'}
                                  </span>
                                  <span className="text-xs font-semibold text-admin-ink truncate">
                                    {stu.name}
                                  </span>
                                </div>
                                <p className="text-[11px] font-admin-mono text-admin-ink-variant truncate">
                                  Pass: {stu.password || stu.dno || '—'}
                                </p>
                              </div>
                              <div className="shrink-0">
                                <Button3D
                                  variant="danger"
                                  size="sm"
                                  onClick={() => setDeleteUserTarget(stu)}
                                >
                                  Remove
                                </Button3D>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Desktop/Tablet table (>=640px) */}
                      <div className="hidden sm:block overflow-x-auto">
                        <div className="min-w-[440px]">
                          <div className="grid grid-cols-12 gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 bg-admin-surface-low text-[11px] font-bold uppercase tracking-wider text-admin-ink-variant border-b border-admin-outline-variant">
                            <div className="col-span-3">D.No</div>
                            <div className="col-span-4">Name</div>
                            <div className="col-span-3">Password</div>
                            <div className="col-span-2 text-right">Action</div>
                          </div>

                          <div className="divide-y divide-admin-outline-variant">
                            {pagedStudents.length === 0 ? (
                              <div className="px-4 py-8 text-center text-xs text-admin-ink-variant">
                                No students match the current filter.
                              </div>
                            ) : (
                              pagedStudents.map((stu) => (
                                <div
                                  key={stu.id}
                                  className="px-3 sm:px-4 py-3 grid grid-cols-12 gap-2 sm:gap-3 items-center hover:bg-admin-surface/60 transition text-xs"
                                >
                                  <div className="col-span-3">
                                    <span className="inline-block px-2 py-0.5 rounded bg-admin-navy-container text-admin-on-navy text-[11px] font-admin-mono font-bold">
                                      {stu.dno || 'NO-DNO'}
                                    </span>
                                  </div>

                                  <div className="col-span-4 font-semibold text-admin-ink truncate">
                                    {stu.name}
                                  </div>

                                  <div className="col-span-3 font-admin-mono text-admin-ink-variant truncate">
                                    {stu.password || 'student123'}
                                  </div>

                                  <div className="col-span-2 text-right">
                                    <Button3D
                                      variant="danger"
                                      size="sm"
                                      onClick={() => setDeleteUserTarget(stu)}
                                    >
                                      Remove
                                    </Button3D>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-xs font-semibold text-admin-ink-variant tabular-nums">
                        Page {safePage} of {totalPages}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button3D
                          variant="neutral"
                          size="sm"
                          disabled={safePage <= 1}
                          onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                        >
                          Previous
                        </Button3D>
                        <Button3D
                          variant="neutral"
                          size="sm"
                          disabled={safePage >= totalPages}
                          onClick={() => setUserPage((p) => Math.min(totalPages, p + 1))}
                        >
                          Next
                        </Button3D>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* SCREEN E: GLOBAL WIKI */}
          {adminPage === 'wiki' && <GlobalWikiSection currentActor={adminActor} />}

          {/* SCREEN G: ALL TEAM JOBS */}
          {adminPage === 'jobs' && (
            <div className="space-y-5 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="font-admin-headline text-xl sm:text-2xl font-bold text-admin-ink">
                    Jobs
                  </h1>
                  <p className="text-xs sm:text-sm text-admin-ink-variant mt-0.5">
                    All job openings and opportunities posted by all teams
                  </p>
                </div>
                <Button3D
                  variant="purple"
                  size="sm"
                  onClick={() => {
                    setAdminJobForm({
                      groupId: 'all',
                      title: '',
                      company: '',
                      location: '',
                      type: 'Internship',
                      link: '',
                      description: '',
                      skillsText: '',
                    });
                    setAdminJobOpen(true);
                  }}
                >
                  <MaterialIcon name="add" className="text-[17px]" />
                  Add Job
                </Button3D>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <MaterialIcon
                    name="search"
                    className="text-[18px] text-admin-outline absolute left-3 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="search"
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    placeholder="Search jobs, companies, skills, or teams"
                    className="w-full rounded-lg border border-admin-outline-variant bg-white pl-9 pr-3 py-2 text-sm"
                  />
                </div>
                <div className="w-full sm:w-56">
                  <select
                    aria-label="Filter jobs by team"
                    value={jobTeamFilter}
                    onChange={(e) => setJobTeamFilter(e.target.value)}
                    className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm text-admin-ink"
                  >
                    <option value="all">All Teams</option>
                    {activeTeams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const q = jobSearch.trim().toLowerCase();
                const allJobs = (data.jobs || []).filter((job) => {
                  if (jobTeamFilter !== 'all' && job.groupId !== jobTeamFilter && job.groupId !== 'all') return false;
                  if (!q) return true;
                  const teamObj = activeTeams.find((t) => t.id === job.groupId);
                  const teamName = (job.teamName || teamObj?.name || '').toLowerCase();
                  return (
                    (job.title || '').toLowerCase().includes(q) ||
                    (job.company || '').toLowerCase().includes(q) ||
                    (job.location || '').toLowerCase().includes(q) ||
                    teamName.includes(q) ||
                    (job.skills || []).some((sk) => sk.toLowerCase().includes(q))
                  );
                });

                if (allJobs.length === 0) {
                  return (
                    <div className="rounded-2xl bg-white border border-admin-outline-variant p-10 text-center text-sm text-admin-ink-variant shadow-admin-card">
                      No jobs posted yet matching your filter.
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {allJobs.map((job) => {
                      const teamObj = activeTeams.find((t) => t.id === job.groupId);
                      const theme = getTeamTheme(teamObj);
                      return (
                        <div
                          key={job.id}
                          style={{
                            background: theme.cardBg,
                            borderColor: theme.cardBorder,
                          }}
                          className="rounded-xl border p-3.5 shadow-admin-card flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/85 truncate"
                                style={{ color: theme.text }}
                              >
                                {job.teamName || teamObj?.name || 'Team'}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/85 text-slate-700 shrink-0">
                                {job.type || 'Full-time'}
                              </span>
                            </div>

                            <div>
                              <h2
                                className="font-admin-headline text-sm font-bold leading-snug"
                                style={{ color: theme.dark }}
                              >
                                {job.title}
                              </h2>
                              <p className="text-[11px] text-slate-700 mt-0.5 truncate">
                                {job.company} · {job.location}
                              </p>
                            </div>

                            <p className="text-[11px] text-slate-700 leading-snug line-clamp-2">
                              {job.description}
                            </p>

                            {(job.skills || []).length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {job.skills.map((sk) => (
                                  <span
                                    key={sk}
                                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/85"
                                    style={{ color: theme.dark }}
                                  >
                                    {sk}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div
                            className="pt-2 border-t flex items-center justify-between gap-2"
                            style={{ borderColor: theme.cardBorder }}
                          >
                            <span className="text-[10px] text-slate-600 truncate">
                              Posted by {job.postedBy || teamObj?.leadName || 'Team Lead'}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteJob(job)}
                                className="rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1 text-[10px] font-semibold transition"
                              >
                                Delete
                              </button>
                              {job.link && (
                                <a
                                  href={normalizeExternalUrl(job.link)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-white text-admin-primary border border-admin-primary/30 hover:bg-admin-primary hover:text-white transition shrink-0"
                                >
                                  Apply link →
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* SCREEN F: ADMIN PROFILE & PASSWORD */}
          {adminPage === 'profile' && (
            <div className="space-y-6 animate-surface-enter max-w-xl">
              <div>
                <h1 className="font-admin-headline text-xl sm:text-2xl font-bold text-admin-ink">
                  Admin Profile
                </h1>
                <p className="text-sm text-admin-ink-variant mt-1">
                  Update your administrator details and change your login password
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (adminProfBusy) return;
                  setAdminProfError('');
                  setAdminProfSuccess('');
                  if (!adminProfForm.name.trim() || !adminProfForm.username.trim()) {
                    setAdminProfError('Name and Username are required.');
                    return;
                  }
                  if (adminProfForm.newPassword) {
                    if (!adminProfForm.currentPassword) {
                      setAdminProfError('Please enter your current password.');
                      return;
                    }
                    if (adminProfForm.newPassword.length < 6) {
                      setAdminProfError('New password must be at least 6 characters.');
                      return;
                    }
                    if (adminProfForm.newPassword !== adminProfForm.confirmPassword) {
                      setAdminProfError('New passwords do not match.');
                      return;
                    }
                  }
                  setAdminProfBusy(true);
                  try {
                    const res = await updateAdminProfile(adminProfForm);
                    if (!res?.ok) {
                      setAdminProfError(res?.error || 'Could not update profile.');
                      return;
                    }
                    setAdminProfForm((p) => ({
                      ...p,
                      currentPassword: '',
                      newPassword: '',
                      confirmPassword: '',
                    }));
                    setAdminProfSuccess('Admin profile saved.');
                  } finally {
                    setAdminProfBusy(false);
                  }
                }}
                className="rounded-xl bg-white border border-admin-outline-variant p-4 sm:p-5 shadow-admin-card space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-admin-outline-variant">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      photoUrl={data.adminConfig?.photoUrl}
                      initials={profile?.initials || 'PA'}
                      name={profile?.full_name || data.adminConfig?.name || 'Program Admin'}
                      sizeClass="h-14 w-14"
                      textClass="text-base"
                      roundedClass="rounded-2xl"
                      className="bg-admin-inverse text-white shadow-sm"
                    />
                    <div className="min-w-0">
                      <h2 className="font-admin-headline text-sm sm:text-base font-bold text-admin-ink truncate">
                        {profile?.full_name || data.adminConfig?.name || 'Program Admin'}
                      </h2>
                      <p className="text-xs font-admin-mono text-admin-ink-variant truncate">
                        @{data.adminConfig?.username || 'admin'} · Administrator
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={adminPhotoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setAdminProfError('');
                        setAdminProfSuccess('');
                        try {
                          const dataUrl = await compressImageToAvatarDataUrl(file);
                          const res = await updateAdminProfile({ photoUrl: dataUrl });
                          if (!res?.ok) {
                            setAdminProfError(res?.error || 'Could not save photo.');
                          } else {
                            setAdminProfSuccess('Profile photo updated.');
                          }
                        } catch (err) {
                          setAdminProfError(err.message || 'Could not process image.');
                        }
                      }}
                    />
                    <Button3D
                      type="button"
                      variant="neutral"
                      size="sm"
                      onClick={() => adminPhotoInputRef.current?.click()}
                    >
                      <MaterialIcon name="photo_camera" className="text-[15px]" />
                      {data.adminConfig?.photoUrl ? 'Change Photo' : 'Upload Photo'}
                    </Button3D>
                    {data.adminConfig?.photoUrl && (
                      <Button3D
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={async () => {
                          setAdminProfError('');
                          setAdminProfSuccess('');
                          const res = await updateAdminProfile({ photoUrl: '' });
                          if (!res?.ok) {
                            setAdminProfError(res?.error || 'Could not remove photo.');
                          } else {
                            setAdminProfSuccess('Profile photo removed.');
                          }
                        }}
                      >
                        <MaterialIcon name="delete" className="text-[15px]" />
                        Remove
                      </Button3D>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={adminProfForm.name}
                    onChange={(e) =>
                      setAdminProfForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Admin Username *</label>
                  <input
                    type="text"
                    required
                    value={adminProfForm.username}
                    onChange={(e) =>
                      setAdminProfForm((p) => ({ ...p, username: e.target.value }))
                    }
                    className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div className="pt-3 border-t border-admin-outline-variant space-y-3">
                  <h2 className="font-admin-headline text-sm font-bold text-admin-ink">
                    Change Password
                  </h2>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Current Password {adminProfForm.newPassword ? '*' : ''}
                    </label>
                    <div className="relative">
                      <input
                        type={showAdminCurrPass ? 'text' : 'password'}
                        required={Boolean(adminProfForm.newPassword)}
                        value={adminProfForm.currentPassword}
                        onChange={(e) =>
                          setAdminProfForm((p) => ({ ...p, currentPassword: e.target.value }))
                        }
                        className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 pr-9 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminCurrPass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-ink-variant hover:text-admin-ink"
                        aria-label="Toggle current password"
                      >
                        <MaterialIcon
                          name={showAdminCurrPass ? 'visibility_off' : 'visibility'}
                          className="text-[17px]"
                        />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showAdminNewPass ? 'text' : 'password'}
                          minLength={6}
                          value={adminProfForm.newPassword}
                          onChange={(e) =>
                            setAdminProfForm((p) => ({ ...p, newPassword: e.target.value }))
                          }
                          placeholder="Min 6 characters"
                          className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 pr-9 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminNewPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-ink-variant hover:text-admin-ink"
                          aria-label="Toggle new password"
                        >
                          <MaterialIcon
                            name={showAdminNewPass ? 'visibility_off' : 'visibility'}
                            className="text-[17px]"
                          />
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showAdminConfirmPass ? 'text' : 'password'}
                          minLength={6}
                          required={Boolean(adminProfForm.newPassword)}
                          value={adminProfForm.confirmPassword}
                          onChange={(e) =>
                            setAdminProfForm((p) => ({
                              ...p,
                              confirmPassword: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 pr-9 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminConfirmPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-ink-variant hover:text-admin-ink"
                          aria-label="Toggle confirm password"
                        >
                          <MaterialIcon
                            name={showAdminConfirmPass ? 'visibility_off' : 'visibility'}
                            className="text-[17px]"
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {adminProfError && (
                  <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
                    {adminProfError}
                  </div>
                )}
                {adminProfSuccess && (
                  <div className="rounded-lg bg-success-container text-on-success-container px-3 py-2 text-xs font-semibold">
                    {adminProfSuccess}
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <Button3D
                    type="submit"
                    variant="purple"
                    disabled={
                      adminProfBusy ||
                      (adminProfForm.name.trim() ===
                        (profile?.full_name || data.adminConfig?.name || 'Program Admin').trim() &&
                        adminProfForm.username.trim().toLowerCase() ===
                          (data.adminConfig?.username || 'admin').trim().toLowerCase() &&
                        !adminProfForm.newPassword &&
                        !adminProfForm.confirmPassword &&
                        !adminProfForm.currentPassword)
                    }
                  >
                    {adminProfBusy ? 'Saving...' : 'Save Profile'}
                  </Button3D>
                </div>
              </form>

              <div className="rounded-2xl bg-white border border-red-200 p-5 shadow-admin-card flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-admin-headline text-sm font-bold text-red-700">
                    Workspace Data Reset
                  </h2>
                  <p className="text-xs text-admin-ink-variant mt-0.5">
                    Reset all teams, students, tasks, and submissions across the cohort database.
                  </p>
                </div>
                <Button3D
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setClearDataConfirmText('');
                    setConfirmClearDataOpen(true);
                  }}
                >
                  <MaterialIcon name="delete_sweep" className="text-[16px]" />
                  Clear All Data
                </Button3D>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ADD / EDIT TEAM MODAL */}
      <ModalWrapper
        open={teamModalOpen}
        onClose={() => setTeamModalOpen(false)}
        title={editingTeam ? 'Edit Team' : 'Add New Team'}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (teamBusy) return;
            setTeamError('');
            setTeamBusy(true);
            try {
              const res = editingTeam
                ? await updateTeam(editingTeam.id, teamForm)
                : await addTeam(teamForm);
              if (res && !res.ok) {
                setTeamError(res.error || 'Could not save team.');
                return;
              }
              setTeamModalOpen(false);
            } finally {
              setTeamBusy(false);
            }
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Team name</label>
            <input
              type="text"
              required
              value={teamForm.name}
              onChange={(e) => setTeamForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          {(() => {
            const leadQueryRaw = leadSearchQuery.trim();
            const leadQueryLower = leadQueryRaw.toLowerCase();
            const leadQueryUpper = leadQueryRaw.toUpperCase();
            const leadRecommendations =
              leadSearchActive && leadQueryRaw
                ? data.students
                  .filter(
                    (s) =>
                      String(s.dno || '').toUpperCase().includes(leadQueryUpper) ||
                      String(s.name || '').toLowerCase().includes(leadQueryLower) ||
                      String(s.email || '').toLowerCase().includes(leadQueryLower)
                  )
                  .slice(0, 6)
                : [];

            return (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Lead D.No (optional — search student or enter D.No)
                  </label>
                  <input
                    type="text"
                    value={teamForm.leadDno}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLeadSearchQuery(val);
                      setLeadSearchActive(true);
                      setTeamForm((p) => ({ ...p, leadDno: val }));
                    }}
                    placeholder="e.g., 24UCS101"
                    className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Team lead</label>
                  <input
                    type="text"
                    required
                    value={teamForm.leadName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLeadSearchQuery(val);
                      setLeadSearchActive(true);
                      setTeamForm((p) => ({ ...p, leadName: val }));
                    }}
                    placeholder="Type student name or select below"
                    className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
                  />
                  {leadRecommendations.length > 0 && (
                    <div className="mt-1.5 rounded-lg border border-admin-outline-variant bg-slate-50 p-1.5 space-y-1 max-h-44 overflow-y-auto">
                      <p className="px-2 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-admin-ink-variant">
                        Recommended Students ({leadRecommendations.length})
                      </p>
                      {leadRecommendations.map((s) => {
                        const otherLeadTeam = activeTeams.find(
                          (t) =>
                            (!editingTeam || t.id !== editingTeam.id) &&
                            ((s.dno &&
                              t.leadDno &&
                              t.leadDno.toUpperCase() === s.dno.toUpperCase()) ||
                              (t.leadEmail &&
                                s.email &&
                                t.leadEmail.toLowerCase() === s.email.toLowerCase()))
                        );
                        const isLeadElsewhere = Boolean(otherLeadTeam);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            disabled={isLeadElsewhere}
                            onClick={() => {
                              if (isLeadElsewhere) return;
                              setTeamForm((p) => ({
                                ...p,
                                leadDno: s.dno || '',
                                leadName: s.name || '',
                                leadEmail: s.email || '',
                              }));
                              setLeadSearchActive(false);
                            }}
                            className={`w-full text-left rounded-md border px-2.5 py-1.5 flex items-center justify-between gap-2 transition-colors ${isLeadElsewhere
                              ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                              : 'bg-white hover:bg-purple-50 border-slate-200 hover:border-purple-300'
                              }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-admin-ink truncate">
                                <span className="font-mono text-admin-primary mr-1.5">
                                  {s.dno || 'NO-DNO'}
                                </span>
                                {s.name}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${isLeadElsewhere
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-purple-100 text-purple-700'
                                }`}
                            >
                              {isLeadElsewhere ? `Lead: ${otherLeadTeam.name}` : 'Select'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            );
          })()}
          {/* Team Color Palette + Interactive Color Wheel & Hex */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold">
              Team Color Theme
            </label>
            <div className="rounded-lg border border-admin-outline-variant bg-white p-2.5 space-y-2.5">
              <ColorWheelPicker
                value={
                  /^#[0-9a-f]{6}$/i.test(teamForm.themeColor || '')
                    ? teamForm.themeColor
                    : getTeamTheme({ themeColor: teamForm.themeColor }).primary
                }
                onChange={(hex) => setTeamForm((p) => ({ ...p, themeColor: hex }))}
              />
              <div className="flex items-center gap-2 pt-1.5 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-admin-ink-variant">Hex:</span>
                <input
                  type="text"
                  maxLength={7}
                  value={teamForm.themeColor || ''}
                  onChange={(e) =>
                    setTeamForm((p) => ({ ...p, themeColor: e.target.value.toUpperCase() }))
                  }
                  placeholder="#7C3AED"
                  aria-label="Hex color code"
                  className="w-28 rounded-md border border-admin-outline-variant bg-slate-50 px-2.5 py-1 text-xs font-mono uppercase"
                />
              </div>
            </div>
          </div>

          {teamError && (
            <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
              {teamError}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button3D variant="neutral" size="sm" onClick={() => setTeamModalOpen(false)}>
              Cancel
            </Button3D>
            <Button3D type="submit" variant="purple" size="sm" disabled={teamBusy}>
              {teamBusy
                ? 'Saving...'
                : editingTeam
                  ? 'Save Changes'
                  : 'Create Team'}
            </Button3D>
          </div>
        </form>
      </ModalWrapper>

      {/* DELETE TEAM MODAL */}
      <ModalWrapper
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Team"
        maxWidth="max-w-sm"
      >
        <p className="text-xs sm:text-sm text-admin-ink-variant leading-relaxed">
          Delete <strong>{deleteTarget?.name}</strong>? All tasks, submissions, builds,
          jobs, skills, meetups, TalkUps, and notifications for this team will be
          permanently removed. Global Wiki pages will remain intact.
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button3D variant="neutral" size="sm" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button3D>
          <Button3D
            variant="danger"
            size="sm"
            onClick={() => {
              if (deleteTarget) {
                if (selectedTeamId === deleteTarget.id) setSelectedTeamId(null);
                deleteTeam(deleteTarget.id);
              }
              setDeleteTarget(null);
            }}
          >
            Delete Team
          </Button3D>
        </div>
      </ModalWrapper>

      {/* DELETE TALKUP CONFIRM MODAL */}
      <ModalWrapper
        open={Boolean(confirmDeleteTalk)}
        onClose={() => setConfirmDeleteTalk(null)}
        title="Delete TalkUp"
        maxWidth="max-w-sm"
      >
        <p className="text-xs sm:text-sm text-admin-ink-variant leading-relaxed">
          Are you sure you want to delete <strong>{confirmDeleteTalk?.topic}</strong>?
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button3D variant="neutral" size="sm" onClick={() => setConfirmDeleteTalk(null)}>
            Cancel
          </Button3D>
          <Button3D
            variant="danger"
            size="sm"
            onClick={() => {
              if (confirmDeleteTalk) deleteTalk(confirmDeleteTalk.id);
              setConfirmDeleteTalk(null);
            }}
          >
            Delete
          </Button3D>
        </div>
      </ModalWrapper>

      {/* DELETE MEETUP CONFIRM MODAL */}
      <ModalWrapper
        open={Boolean(confirmDeleteMeetup)}
        onClose={() => setConfirmDeleteMeetup(null)}
        title="Delete Meetup"
        maxWidth="max-w-sm"
      >
        <p className="text-xs sm:text-sm text-admin-ink-variant leading-relaxed">
          Are you sure you want to delete <strong>{confirmDeleteMeetup?.title}</strong>?
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button3D variant="neutral" size="sm" onClick={() => setConfirmDeleteMeetup(null)}>
            Cancel
          </Button3D>
          <Button3D
            variant="danger"
            size="sm"
            onClick={() => {
              if (confirmDeleteMeetup) cancelMeetup(confirmDeleteMeetup.id);
              setConfirmDeleteMeetup(null);
            }}
          >
            Delete
          </Button3D>
        </div>
      </ModalWrapper>

      {/* DELETE JOB CONFIRM MODAL */}
      <ModalWrapper
        open={Boolean(confirmDeleteJob)}
        onClose={() => setConfirmDeleteJob(null)}
        title="Delete Job"
        maxWidth="max-w-sm"
      >
        <p className="text-xs sm:text-sm text-admin-ink-variant leading-relaxed">
          Are you sure you want to delete <strong>{confirmDeleteJob?.title}</strong>?
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button3D variant="neutral" size="sm" onClick={() => setConfirmDeleteJob(null)}>
            Cancel
          </Button3D>
          <Button3D
            variant="danger"
            size="sm"
            onClick={() => {
              if (confirmDeleteJob) deleteJob(confirmDeleteJob.id);
              setConfirmDeleteJob(null);
            }}
          >
            Delete
          </Button3D>
        </div>
      </ModalWrapper>

      {/* CLEAR ALL DATA CONFIRM MODAL */}
      <ModalWrapper
        open={confirmClearDataOpen}
        onClose={() => {
          setConfirmClearDataOpen(false);
          setClearDataConfirmText('');
        }}
        title="Clear All Data"
        maxWidth="max-w-sm"
      >
        <p className="text-xs sm:text-sm text-admin-ink-variant leading-relaxed">
          Clear all workspace data for the entire cohort? This will reset teams, students, tasks,
          and submissions in the database.
        </p>
        <div className="mt-3">
          <label className="block text-xs font-semibold text-admin-ink mb-1.5">
            Type <span className="font-mono text-rose-600">clear all data</span> to confirm
          </label>
          <input
            type="text"
            value={clearDataConfirmText}
            onChange={(e) => setClearDataConfirmText(e.target.value)}
            placeholder="clear all data"
            autoComplete="off"
            className="w-full rounded-xl border border-admin-border bg-white px-3 py-2 text-xs sm:text-sm text-admin-ink focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
          />
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button3D
            variant="neutral"
            size="sm"
            onClick={() => {
              setConfirmClearDataOpen(false);
              setClearDataConfirmText('');
            }}
          >
            Cancel
          </Button3D>
          <Button3D
            variant="danger"
            size="sm"
            disabled={clearDataConfirmText.trim().toLowerCase() !== 'clear all data'}
            onClick={() => {
              clearAllData();
              setConfirmClearDataOpen(false);
              setClearDataConfirmText('');
            }}
          >
            Clear All Data
          </Button3D>
        </div>
      </ModalWrapper>

      {/* ADD STUDENT MODAL */}
      <ModalWrapper
        open={addStudentOpen}
        onClose={() => setAddStudentOpen(false)}
        title="Add Student to Team"
        subtitle={selectedTeam?.name}
      >
        {(() => {
          const dnoQuery = studentForm.dno.trim().toUpperCase();
          const nameOrDnoLower = studentForm.dno.trim().toLowerCase();
          const exactDnoMatch = dnoQuery
            ? data.students.find(
              (s) => String(s.dno || '').trim().toUpperCase() === dnoQuery
            )
            : null;
          const dnoRecommendations = dnoQuery
            ? data.students
              .filter(
                (s) =>
                  String(s.dno || '').toUpperCase().includes(dnoQuery) ||
                  String(s.name || '').toLowerCase().includes(nameOrDnoLower)
              )
              .slice(0, 6)
            : [];
          const exactInSelectedTeam = Boolean(
            exactDnoMatch &&
            selectedTeam &&
            (exactDnoMatch.groupIds || []).includes(selectedTeam.id)
          );
          const isAlreadyAutoFilled =
            exactDnoMatch &&
            !exactInSelectedTeam &&
            studentForm.name === (exactDnoMatch.name || '') &&
            studentForm.email === (exactDnoMatch.email || '');

          return (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!selectedTeam || exactInSelectedTeam) return;
                addStudentToTeam(selectedTeam.id, studentForm);
                setAddStudentOpen(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">Unique D.No *</label>
                <input
                  type="text"
                  required
                  value={studentForm.dno}
                  onChange={(e) => {
                    const nextDno = e.target.value;
                    const cleanNext = nextDno.trim().toUpperCase();
                    const matched = cleanNext
                      ? data.students.find(
                        (s) => String(s.dno || '').trim().toUpperCase() === cleanNext
                      )
                      : null;
                    const matchedInTeam = Boolean(
                      matched &&
                      selectedTeam &&
                      (matched.groupIds || []).includes(selectedTeam.id)
                    );
                    if (matched && !matchedInTeam) {
                      setStudentForm({
                        dno: matched.dno || nextDno,
                        name: matched.name || '',
                        email: matched.email || '',
                        password: '',
                      });
                    } else {
                      setStudentForm((p) => ({ ...p, dno: nextDno }));
                    }
                  }}
                  placeholder="Type D.No (e.g., 24UCS105)"
                  className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm uppercase"
                />
                {!isAlreadyAutoFilled && dnoRecommendations.length > 0 && (
                  <div className="mt-1.5 rounded-lg border border-admin-outline-variant bg-slate-50 p-1.5 space-y-1 max-h-44 overflow-y-auto">
                    <p className="px-2 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-admin-ink-variant">
                      Recommended Students ({dnoRecommendations.length})
                    </p>
                    {dnoRecommendations.map((s) => {
                      const inSelectedTeam =
                        selectedTeam && (s.groupIds || []).includes(selectedTeam.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          disabled={inSelectedTeam}
                          onClick={() => {
                            if (inSelectedTeam) return;
                            setStudentForm({
                              dno: s.dno || '',
                              name: s.name || '',
                              email: s.email || '',
                              password: '',
                            });
                          }}
                          className={`w-full text-left rounded-md border px-2.5 py-1.5 flex items-center justify-between gap-2 transition-colors ${inSelectedTeam
                            ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                            : 'bg-white hover:bg-purple-50 border-slate-200 hover:border-purple-300'
                            }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-admin-ink truncate">
                              <span className="font-mono text-admin-primary mr-1.5">
                                {s.dno || 'NO-DNO'}
                              </span>
                              {s.name}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${inSelectedTeam
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-purple-100 text-purple-700'
                              }`}
                          >
                            {inSelectedTeam ? 'In team' : 'Add'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Student full name *</label>
                <input
                  type="text"
                  required
                  value={studentForm.name}
                  onChange={(e) =>
                    setStudentForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Password
                </label>
                <input
                  type="text"
                  value={studentForm.password}
                  onChange={(e) =>
                    setStudentForm((p) => ({ ...p, password: e.target.value }))
                  }
                  placeholder="Default: student123"
                  className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button3D variant="neutral" size="sm" onClick={() => setAddStudentOpen(false)}>
                  Cancel
                </Button3D>
                <Button3D
                  type="submit"
                  variant="purple"
                  size="sm"
                  disabled={exactInSelectedTeam}
                >
                  Add Student
                </Button3D>
              </div>
            </form>
          );
        })()}
      </ModalWrapper>

      {/* TRANSFER STUDENT MODAL */}
      <ModalWrapper
        open={Boolean(transferTarget)}
        onClose={() => setTransferTarget(null)}
        title="Transfer Student"
        subtitle={transferTarget?.name}
        maxWidth="max-w-sm"
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Destination team</label>
            <select
              value={transferDestId}
              onChange={(e) => setTransferDestId(e.target.value)}
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            >
              {activeTeams
                .filter((t) => t.id !== selectedTeam?.id)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button3D variant="neutral" size="sm" onClick={() => setTransferTarget(null)}>
              Cancel
            </Button3D>
            <Button3D
              variant="purple"
              size="sm"
              onClick={() => {
                if (transferTarget && selectedTeam && transferDestId) {
                  transferStudent(transferTarget.id, selectedTeam.id, transferDestId);
                }
                setTransferTarget(null);
              }}
            >
              Transfer
            </Button3D>
          </div>
        </div>
      </ModalWrapper>

      {/* REMOVE STUDENT MODAL */}
      <ModalWrapper
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title="Remove Student"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-admin-ink-variant">
          Remove <strong>{removeTarget?.name}</strong> from{' '}
          <strong>{selectedTeam?.name}</strong>?
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button3D variant="neutral" size="sm" onClick={() => setRemoveTarget(null)}>
            Cancel
          </Button3D>
          <Button3D
            variant="danger"
            size="sm"
            onClick={() => {
              if (removeTarget && selectedTeam) {
                removeStudentFromTeam(removeTarget.id, selectedTeam.id);
              }
              setRemoveTarget(null);
            }}
          >
            Remove
          </Button3D>
        </div>
      </ModalWrapper>

      {/* STUDENT PROFILE MODAL */}
      <ModalWrapper
        open={Boolean(profileStudent)}
        onClose={() => setProfileStudent(null)}
        title={profileStudent?.name || ''}
        subtitle={profileStudent?.dno ? `D.No: ${profileStudent.dno}` : ''}
        maxWidth="max-w-xl"
      >
        {profileStudent && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-admin-navy-container text-admin-on-navy">
                Student
              </span>
              {profileStudent.dno && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-admin-mono font-semibold bg-admin-surface-low text-admin-ink">
                  D.No: {profileStudent.dno}
                </span>
              )}
            </div>

            {(() => {
              const stuTalks = data.talks.filter(
                (t) => t.requesterId === profileStudent.id
              ).length;
              const stuWikis = (data.wikiPosts || []).filter(
                (w) => w.authorId === profileStudent.id
              ).length;
              const matchingLeadIds = new Set(
                (data.groups || [])
                  .filter(
                    (g) =>
                      (profileStudent.dno &&
                        g.leadDno &&
                        g.leadDno.toLowerCase() === profileStudent.dno.toLowerCase()) ||
                      (profileStudent.name &&
                        g.leadName &&
                        g.leadName.toLowerCase() === profileStudent.name.toLowerCase())
                  )
                  .map((g) => g.leadId)
                  .filter(Boolean)
              );
              const stuSubs = data.submissions.filter(
                (s) =>
                  s.studentId === profileStudent.id ||
                  (profileStudent.userId && s.studentId === profileStudent.userId) ||
                  matchingLeadIds.has(s.studentId) ||
                  (s.studentName &&
                    profileStudent.name &&
                    s.studentName.toLowerCase() === profileStudent.name.toLowerCase())
              );
              const completedSubs = stuSubs.filter((s) =>
                ['Completed', 'Approved', 'Submitted'].includes(s.status)
              );

              return (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-admin-surface-low p-3">
                      <span className="font-admin-mono text-xl font-bold block tabular-nums">
                        {completedSubs.length}
                      </span>
                      <span className="text-xs text-admin-ink-variant">
                        Completed Tasks
                      </span>
                    </div>
                    <div className="rounded-xl bg-admin-surface-low p-3">
                      <span className="font-admin-mono text-xl font-bold block tabular-nums">
                        {stuTalks}
                      </span>
                      <span className="text-xs text-admin-ink-variant">
                        Talk Requests
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-admin-headline text-sm font-bold text-admin-ink">
                      Completed Tasks ({completedSubs.length})
                    </h4>
                    {completedSubs.length === 0 ? (
                      <p className="text-xs text-admin-ink-variant">
                        No completed tasks recorded yet.
                      </p>
                    ) : (
                      completedSubs.map((sub) => {
                        const taskObj = data.tasks.find((t) => t.id === sub.taskId);
                        return (
                          <div
                            key={sub.id}
                            className="rounded-xl border border-admin-outline-variant bg-admin-surface p-3 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <p className="text-sm font-semibold text-admin-ink">
                                {taskObj?.title || 'Task'}
                              </p>
                              {sub.link && (
                                <a
                                  href={normalizeExternalUrl(sub.link)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs text-admin-primary hover:underline block break-all"
                                >
                                  {sub.link}
                                </a>
                              )}
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-success-container text-on-success-container">
                              Completed
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </ModalWrapper>

      {/* ADD STUDENT MODAL (CHOOSE MANUAL OR CSV UPLOAD) */}
      <ModalWrapper
        open={manualUserOpen}
        onClose={() => setManualUserOpen(false)}
        title="Add Student"
        subtitle={
          addStudentMode === 'choose'
            ? 'Choose how you want to add students'
            : addStudentMode === 'manual'
              ? 'Enter student details manually'
              : 'Import students from CSV or Excel'
        }
      >
        {addStudentMode === 'choose' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-1">
            <button
              type="button"
              onClick={() => setAddStudentMode('manual')}
              className="text-left rounded-xl border border-admin-outline-variant bg-white hover:border-admin-primary hover:bg-purple-50/60 p-4 transition space-y-2"
            >
              <span className="h-10 w-10 rounded-lg bg-purple-100 text-admin-primary flex items-center justify-center">
                <MaterialIcon name="person_add" className="text-[20px]" />
              </span>
              <div>
                <p className="text-sm font-bold text-admin-ink">Manually Add</p>
                <p className="text-xs text-admin-ink-variant mt-0.5">
                  Add one student with D.No, name &amp; password
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setAddStudentMode('csv')}
              className="text-left rounded-xl border border-admin-outline-variant bg-white hover:border-admin-primary hover:bg-purple-50/60 p-4 transition space-y-2"
            >
              <span className="h-10 w-10 rounded-lg bg-pink-100 text-pink-700 flex items-center justify-center">
                <MaterialIcon name="upload_file" className="text-[20px]" />
              </span>
              <div>
                <p className="text-sm font-bold text-admin-ink">Upload CSV / Excel</p>
                <p className="text-xs text-admin-ink-variant mt-0.5">
                  Import a batch via .csv, .xlsx, or .xls
                </p>
              </div>
            </button>
          </div>
        )}

        {addStudentMode !== 'choose' && (
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-admin-outline-variant">
            <div className="inline-flex rounded-lg bg-admin-surface-low p-1 gap-1">
              <button
                type="button"
                onClick={() => setAddStudentMode('manual')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition ${addStudentMode === 'manual'
                  ? 'bg-white text-admin-primary shadow-sm'
                  : 'text-admin-ink-variant hover:text-admin-ink'
                  }`}
              >
                Manually Add
              </button>
              <button
                type="button"
                onClick={() => setAddStudentMode('csv')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition ${addStudentMode === 'csv'
                  ? 'bg-white text-admin-primary shadow-sm'
                  : 'text-admin-ink-variant hover:text-admin-ink'
                  }`}
              >
                Upload CSV / Excel
              </button>
            </div>
            <button
              type="button"
              onClick={() => setAddStudentMode('choose')}
              className="text-xs font-semibold text-admin-ink-variant hover:text-admin-ink"
            >
              Back
            </button>
          </div>
        )}

        {addStudentMode === 'manual' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setManualUserError('');
              const res = await addOrUpdateStudentUser(manualUserForm);
              if (!res?.ok) {
                setManualUserError(res?.error || 'Could not save student.');
                return;
              }
              setManualUserOpen(false);
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">Unique D.No *</label>
              <input
                type="text"
                required
                value={manualUserForm.dno}
                onChange={(e) =>
                  setManualUserForm((p) => ({ ...p, dno: e.target.value }))
                }
                placeholder="e.g., 24UCS201"
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={manualUserForm.name}
                onChange={(e) =>
                  setManualUserForm((p) => ({ ...p, name: e.target.value }))
                }
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Password *</label>
              <input
                type="text"
                required
                value={manualUserForm.password}
                onChange={(e) =>
                  setManualUserForm((p) => ({ ...p, password: e.target.value }))
                }
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
            {manualUserError && (
              <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
                {manualUserError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button3D variant="neutral" size="sm" onClick={() => setManualUserOpen(false)}>
                Cancel
              </Button3D>
              <Button3D type="submit" variant="purple" size="sm">
                Save Student
              </Button3D>
            </div>
          </form>
        )}

        {addStudentMode === 'csv' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-dashed border-admin-outline-variant bg-admin-surface/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-admin-ink">
                  Columns: <code className="font-admin-mono">dno</code>,{' '}
                  <code className="font-admin-mono">name</code>,{' '}
                  <code className="font-admin-mono">password</code>
                </p>
              </div>
              <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-purple-pink-gradient text-white text-xs font-semibold hover:opacity-95 shrink-0">
                <MaterialIcon name="upload_file" className="text-[16px]" />
                Choose CSV / Excel
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleExcelFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {excelRows.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-admin-ink truncate">
                    {excelFileName} ({excelRows.filter((r) => r.valid).length} valid of{' '}
                    {excelRows.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setExcelRows([]);
                      setExcelFileName('');
                    }}
                    className="text-admin-ink-variant hover:text-admin-ink font-semibold"
                  >
                    Clear
                  </button>
                </div>

                <div className="max-h-52 overflow-y-auto rounded-xl border border-admin-outline-variant divide-y divide-admin-outline-variant bg-white">
                  {excelRows.map((row, idx) => (
                    <div
                      key={`${row.dno}-${idx}`}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-admin-navy-container text-admin-on-navy font-admin-mono font-bold shrink-0">
                          {row.dno || 'NO-DNO'}
                        </span>
                        <span className="font-semibold text-admin-ink truncate">
                          {row.name || 'Missing name'}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${row.valid
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-error-container text-on-error-container'
                          }`}
                      >
                        {row.valid ? 'Ready' : 'Invalid'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button3D variant="neutral" size="sm" onClick={() => setManualUserOpen(false)}>
                Cancel
              </Button3D>
              <Button3D
                variant="purple"
                size="sm"
                disabled={excelRows.filter((r) => r.valid).length === 0}
                onClick={async () => {
                  await importStudentsFromExcel(excelRows);
                  setExcelRows([]);
                  setExcelFileName('');
                  setManualUserOpen(false);
                }}
              >
                Import Students
              </Button3D>
            </div>
          </div>
        )}
      </ModalWrapper>

      {/* CONFIRM REMOVE STUDENT (USER MANAGEMENT) MODAL */}
      <ModalWrapper
        open={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        title="Confirm Remove Student"
        subtitle={deleteUserTarget?.dno || ''}
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-admin-ink-variant">
          Are you sure you want to remove <strong>{deleteUserTarget?.name}</strong> (
          <span className="font-admin-mono">{deleteUserTarget?.dno || 'NO-DNO'}</span>) from
          Student Management? This will also remove them from all assigned teams.
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button3D variant="neutral" size="sm" onClick={() => setDeleteUserTarget(null)}>
            Cancel
          </Button3D>
          <Button3D
            variant="danger"
            size="sm"
            onClick={() => {
              if (deleteUserTarget) {
                deleteStudentUser(deleteUserTarget.id);
              }
              setDeleteUserTarget(null);
            }}
          >
            Remove Student
          </Button3D>
        </div>
      </ModalWrapper>

      {/* SCHEDULE TALKUP MODAL (ADMIN ONLY SETS DATE) */}
      <ModalWrapper
        open={Boolean(scheduleTarget)}
        onClose={() => {
          setScheduleTarget(null);
          setScheduleError('');
        }}
        title="Schedule TalkUp"
        subtitle={scheduleTarget ? `${scheduleTarget.teamName} · ${scheduleTarget.topic}` : ''}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!scheduleTarget || !scheduleForm.date) return;
            if (scheduleForm.date < todayIso) {
              setScheduleError('Past dates are not allowed. Please select today or a future date.');
              return;
            }
            const ok = acceptTalkUp(scheduleTarget.id, scheduleForm);
            if (ok !== false) {
              setScheduleError('');
              setScheduleTarget(null);
            }
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Talk Date *</label>
              <input
                type="date"
                required
                min={todayIso}
                value={scheduleForm.date}
                onChange={(e) => {
                  setScheduleForm((p) => ({ ...p, date: e.target.value }));
                  if (scheduleError) setScheduleError('');
                }}
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Time *</label>
              <input
                type="text"
                required
                value={scheduleForm.time}
                onChange={(e) =>
                  setScheduleForm((p) => ({ ...p, time: e.target.value }))
                }
                placeholder="06:00 PM"
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Meeting Link (optional)</label>
            <input
              type="text"
              value={scheduleForm.meetingLink}
              onChange={(e) =>
                setScheduleForm((p) => ({ ...p, meetingLink: e.target.value }))
              }
              placeholder="meet.google.com/... or https://..."
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          {scheduleError && (
            <p className="text-xs font-semibold text-error">{scheduleError}</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button3D variant="neutral" size="sm" onClick={() => setScheduleTarget(null)}>
              Cancel
            </Button3D>
            <Button3D type="submit" variant="purple" size="sm">
              Confirm &amp; Schedule
            </Button3D>
          </div>
        </form>
      </ModalWrapper>

      {/* DECLINE TALKUP MODAL */}
      <ModalWrapper
        open={Boolean(declineTarget)}
        onClose={() => setDeclineTarget(null)}
        title="Decline TalkUp"
        subtitle={declineTarget?.topic}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!declineReason.trim()) return;
            declineTalkUp(declineTarget.id, declineReason.trim());
            setDeclineTarget(null);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">
              Reason for declining (visible to student) *
            </label>
            <textarea
              rows={3}
              required
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Explain why this TalkUp cannot be scheduled right now..."
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button3D variant="neutral" size="sm" onClick={() => setDeclineTarget(null)}>
              Cancel
            </Button3D>
            <Button3D type="submit" variant="danger" size="sm">
              Confirm Decline
            </Button3D>
          </div>
        </form>
      </ModalWrapper>

      {/* ADD NEW TASK MODAL (STUDENT MANAGEMENT) */}
      <ModalWrapper
        open={adminTaskOpen}
        onClose={() => setAdminTaskOpen(false)}
        title="Add New Task"
        subtitle="Assign a task to all teams or a specific team"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const resolvedScope = adminTaskForm.teamId === 'all' ? 'all' : 'team';
            const res = assignAdminTask({
              ...adminTaskForm,
              scope: resolvedScope,
            });
            if (!res.ok) {
              setAdminTaskError(res.error || 'Could not assign task.');
              return;
            }
            setAdminTaskOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">
                Task Name *
              </label>
              <input
                type="text"
                required
                value={adminTaskForm.title}
                onChange={(e) =>
                  setAdminTaskForm((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="e.g. Weekly Sprint Demo"
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">
                Description (optional)
              </label>
              <input
                type="text"
                value={adminTaskForm.description}
                onChange={(e) =>
                  setAdminTaskForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Short task instructions..."
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">
                Team Name *
              </label>
              <select
                required
                value={adminTaskForm.teamId || 'all'}
                onChange={(e) =>
                  setAdminTaskForm((prev) => ({
                    ...prev,
                    teamId: e.target.value,
                    scope: e.target.value === 'all' ? 'all' : 'team',
                  }))
                }
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              >
                <option value="all">All Teams</option>
                {activeTeams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">
                Due Date
              </label>
              <input
                type="date"
                min={todayIso}
                value={adminTaskForm.dueDate}
                onChange={(e) =>
                  setAdminTaskForm((prev) => ({ ...prev, dueDate: e.target.value }))
                }
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          {adminTaskError && (
            <p className="text-xs font-semibold text-error bg-error-container/50 rounded-lg px-3 py-2">
              {adminTaskError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button3D variant="neutral" size="sm" onClick={() => setAdminTaskOpen(false)}>
              Cancel
            </Button3D>
            <Button3D type="submit" variant="purple" size="sm">
              Assign Task
            </Button3D>
          </div>
        </form>
      </ModalWrapper>

      {/* NEW TALKUP MODAL (ADMIN MANDATORY TALKUP) */}
      <ModalWrapper
        open={adminTalkOpen}
        onClose={() => setAdminTalkOpen(false)}
        title="New TalkUp"
        subtitle="Post a mandatory TalkUp directly without voting"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = createAdminTalk(adminTalkForm);
            if (!res?.ok) {
              setAdminTalkError(res?.error || 'Could not post TalkUp.');
              return;
            }
            setAdminTalkOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-admin-ink mb-1">
              Topic *
            </label>
            <input
              type="text"
              required
              value={adminTalkForm.topic}
              onChange={(e) =>
                setAdminTalkForm((prev) => ({ ...prev, topic: e.target.value }))
              }
              placeholder="e.g. System Design & Production Readiness"
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-admin-ink mb-1">
              Speaker *
            </label>
            <input
              type="text"
              required
              value={adminTalkForm.speaker}
              onChange={(e) =>
                setAdminTalkForm((prev) => ({ ...prev, speaker: e.target.value }))
              }
              placeholder="e.g. Program Admin / Guest Speaker"
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-admin-ink mb-1">
              Description (optional)
            </label>
            <textarea
              rows={3}
              value={adminTalkForm.description}
              onChange={(e) =>
                setAdminTalkForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Describe the session agenda and expectations..."
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">
                Schedule Date *
              </label>
              <input
                type="date"
                required
                min={todayIso}
                value={adminTalkForm.date}
                onChange={(e) =>
                  setAdminTalkForm((prev) => ({ ...prev, date: e.target.value }))
                }
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">
                Time *
              </label>
              <input
                type="text"
                required
                value={adminTalkForm.time}
                onChange={(e) =>
                  setAdminTalkForm((prev) => ({ ...prev, time: e.target.value }))
                }
                placeholder="06:00 PM"
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-admin-ink mb-1">
              Meeting Link (optional)
            </label>
            <input
              type="text"
              value={adminTalkForm.meetingLink}
              onChange={(e) =>
                setAdminTalkForm((prev) => ({ ...prev, meetingLink: e.target.value }))
              }
              placeholder="meet.google.com/... or https://..."
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-admin-ink mb-1">
              Choose Team Name *
            </label>
            <select
              required
              value={adminTalkForm.teamId}
              onChange={(e) =>
                setAdminTalkForm((prev) => ({ ...prev, teamId: e.target.value }))
              }
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            >
              <option value="all">All Teams (Mandatory for Everyone)</option>
              {activeTeams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>

          {adminTalkError && (
            <p className="text-xs font-semibold text-error bg-error-container/50 rounded-lg px-3 py-2">
              {adminTalkError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button3D variant="neutral" size="sm" onClick={() => setAdminTalkOpen(false)}>
              Cancel
            </Button3D>
            <Button3D type="submit" variant="purple" size="sm">
              Post TalkUp
            </Button3D>
          </div>
        </form>
      </ModalWrapper>

      {/* ADMIN ADD JOB MODAL */}
      <ModalWrapper
        open={adminJobOpen}
        onClose={() => setAdminJobOpen(false)}
        title="Add Job Post"
        subtitle="Publish a job or internship opportunity to a team or all teams"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveJob(adminJobForm);
            setAdminJobOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold text-admin-ink mb-1">Team *</label>
            <select
              value={adminJobForm.groupId}
              onChange={(e) => setAdminJobForm((p) => ({ ...p, groupId: e.target.value }))}
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            >
              <option value="all">All Teams</option>
              {activeTeams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-admin-ink mb-1">Role Title *</label>
            <input
              type="text"
              required
              value={adminJobForm.title}
              onChange={(e) => setAdminJobForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Software Engineer Intern"
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">Company *</label>
              <input
                type="text"
                required
                value={adminJobForm.company}
                onChange={(e) => setAdminJobForm((p) => ({ ...p, company: e.target.value }))}
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">Location *</label>
              <input
                type="text"
                required
                value={adminJobForm.location}
                onChange={(e) => setAdminJobForm((p) => ({ ...p, location: e.target.value }))}
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">Type</label>
              <select
                value={adminJobForm.type}
                onChange={(e) => setAdminJobForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              >
                <option value="Internship">Internship</option>
                <option value="Full-time">Full-time</option>
                <option value="Fellowship">Fellowship</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-admin-ink mb-1">Application Link *</label>
              <input
                type="text"
                required
                value={adminJobForm.link}
                onChange={(e) => setAdminJobForm((p) => ({ ...p, link: e.target.value }))}
                placeholder="e.g. careers.company.com or https://..."
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-admin-ink mb-1">Short Description *</label>
            <textarea
              rows={2}
              required
              value={adminJobForm.description}
              onChange={(e) => setAdminJobForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-admin-ink mb-1">
              Skill Tags (comma-separated)
            </label>
            <input
              type="text"
              value={adminJobForm.skillsText}
              onChange={(e) => setAdminJobForm((p) => ({ ...p, skillsText: e.target.value }))}
              placeholder="React, Node.js, SQL"
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button3D variant="neutral" size="sm" onClick={() => setAdminJobOpen(false)}>
              Cancel
            </Button3D>
            <Button3D type="submit" variant="purple" size="sm">
              Save Job Post
            </Button3D>
          </div>
        </form>
      </ModalWrapper>

      <MobileBottomNav
        activeKey={adminPage}
        accentColor="#6D28D9"
        items={[
          { key: 'teams', label: 'Teams', icon: 'teams', onClick: () => setAdminPage('teams') },
          { key: 'users', label: 'Students', icon: 'students', onClick: () => setAdminPage('users') },
          { key: 'hub', label: 'Hub', icon: 'hub', onClick: () => setAdminPage('hub') },
          {
            key: 'profile',
            label: 'Profile',
            icon: 'profile',
            onClick: () => {
              setAdminProfForm({
                name: profile?.full_name || data.adminConfig?.name || 'Program Admin',
                username: data.adminConfig?.username || 'admin',
                currentPassword: '',
                newPassword: '',
                confirmPassword: '',
              });
              setAdminPage('profile');
            },
          },
        ]}
      />
    </div>
  );
}
