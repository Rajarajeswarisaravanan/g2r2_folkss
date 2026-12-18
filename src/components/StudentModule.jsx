import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { getTeamTheme } from '../data/teamThemes';
import GlobalWikiSection from './GlobalWikiSection';
import {
  Button3D,
  GroupCalendar,
  MaterialIcon,
  MobileBottomNav,
  ModalWrapper,
  NotificationBell,
  UserAvatar,
  compressImageToAvatarDataUrl,
  normalizeExternalUrl,
} from './SharedUI';

function GroupSwitcherChip({ groups, activeGroup, onSelectGroup, onAllGroups }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent-cyan-soft text-primary border border-brand-sky/40 text-xs font-semibold hover:bg-brand-sky/20 transition"
      >
        <MaterialIcon name={activeGroup?.icon || 'layers'} className="text-[15px]" />
        <span>{activeGroup?.name}</span>
        <MaterialIcon name="expand_more" className="text-[16px]" />
      </button>
      {open && (
        <div
          className="absolute left-0 mt-1.5 w-60 rounded-xl bg-surface-bright border border-outline-variant shadow-lg py-1.5 z-30"
          onMouseLeave={() => setOpen(false)}
        >
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                onSelectGroup(g.id);
                setOpen(false);
              }}
              className={`w-full text-left px-3.5 py-2 text-xs font-semibold flex items-center justify-between hover:bg-surface-container-low ${
                g.id === activeGroup?.id ? 'text-primary bg-accent-cyan-soft/50' : 'text-on-surface'
              }`}
            >
              <span className="truncate">{g.name}</span>
              {g.id === activeGroup?.id && (
                <MaterialIcon name="check" className="text-[15px] text-primary" />
              )}
            </button>
          ))}
          <div className="my-1 border-t border-outline-variant" />
          <button
            type="button"
            onClick={() => {
              onAllGroups();
              setOpen(false);
            }}
            className="w-full text-left px-3.5 py-2 text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low flex items-center gap-1.5"
          >
            <MaterialIcon name="grid_view" className="text-[15px]" />
            All groups
          </button>
        </div>
      )}
    </div>
  );
}

export default function StudentModule() {
  const {
    data,
    profile,
    currentStudent,
    studentGroups,
    ledTeamForStudent,
    pendingStudentGroups,
    rejectedStudentGroups,
    activeGroupId,
    activeGroup,
    studentPage,
    setStudentPage,
    navigateWiki,
    studentHubTab,
    setStudentHubTab,
    redirectNotice,
    setRedirectNotice,
    selectGroup,
    clearGroupToOverview,
    switchToLeadSpace,
    leadVerifiedTeamId,
    markAllNotificationsRead,
    submitTaskEvidence,
    publishBuild,
    deleteBuild,
    submitTalkRequest,
    toggleTalkVote,
    saveJob,
    deleteJob,
    updateStudentProfile,
    signOut,
    showToast,
  } = useApp();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [teamSwitcherOpen, setTeamSwitcherOpen] = useState(false);
  const [leadAuthTarget, setLeadAuthTarget] = useState(null);
  const [leadAuthPass, setLeadAuthPass] = useState('');
  const [leadAuthError, setLeadAuthError] = useState('');
  const [showLeadAuthPass, setShowLeadAuthPass] = useState(false);

  // My Tasks state
  const [expandedSection, setExpandedSection] = useState(null); // 'tasks' | 'my-builds' | 'team-builds' | null
  const [taskFilter, setTaskFilter] = useState('All'); // 'All' | 'New Task' | 'Completed'
  const [selectedTask, setSelectedTask] = useState(null);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [confirmDeleteBuildId, setConfirmDeleteBuildId] = useState(null);
  const [selectedSkillForJobs, setSelectedSkillForJobs] = useState(null);
  const studentPhotoInputRef = useRef(null);

  // Task submission form
  const [evLink, setEvLink] = useState('');
  const [evNotes, setEvNotes] = useState('');
  const [evImages, setEvImages] = useState([]);
  const [evError, setEvError] = useState('');

  // Showcase form
  const [buildTitle, setBuildTitle] = useState('');
  const [buildLink, setBuildLink] = useState('');
  const [buildTech, setBuildTech] = useState('');

  // Group Hub states
  const [talkTopic, setTalkTopic] = useState('');
  const [talkSpeaker, setTalkSpeaker] = useState('');
  const [talkDate, setTalkDate] = useState('');
  const [talkReason, setTalkReason] = useState('');

  // Jobs states
  const [jobSearch, setJobSearch] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('All');
  const [stuJobModalOpen, setStuJobModalOpen] = useState(false);
  const [editingStuJobId, setEditingStuJobId] = useState(null);
  const [confirmDeleteStuJobId, setConfirmDeleteStuJobId] = useState(null);
  const [stuJobForm, setStuJobForm] = useState({
    groupId: '',
    title: '',
    company: '',
    location: '',
    type: 'Internship',
    link: '',
    description: '',
    skillsText: '',
  });

  // Student Profile states
  const [stuProfForm, setStuProfForm] = useState({
    name: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showStuCurrPass, setShowStuCurrPass] = useState(false);
  const [showStuNewPass, setShowStuNewPass] = useState(false);
  const [showStuConfirmPass, setShowStuConfirmPass] = useState(false);
  const [stuProfError, setStuProfError] = useState('');
  const [stuProfSaved, setStuProfSaved] = useState(false);

  useEffect(() => {
    setStuProfForm((prev) => ({
      ...prev,
      name: currentStudent?.name || '',
    }));
  }, [currentStudent?.name]);

  const overviewTeams = useMemo(() => {
    const items = [];
    if (ledTeamForStudent) {
      items.push({ group: ledTeamForStudent, isLead: true });
    }
    studentGroups.forEach((g) => {
      if (g.id !== ledTeamForStudent?.id) {
        items.push({ group: g, isLead: false });
      }
    });
    return items;
  }, [ledTeamForStudent, studentGroups]);

  const activeTheme = getTeamTheme(activeGroup);
  const studentActor = {
    id: currentStudent?.id || 'student',
    name: currentStudent?.name || 'Student',
    dno: currentStudent?.dno || '',
    role: 'Student',
    groups: studentGroups,
  };

  const studentGroupIdSet = useMemo(
    () => new Set(currentStudent?.groupIds || []),
    [currentStudent]
  );

  const myNotifIds = useMemo(
    () => new Set([currentStudent?.id, profile?.user_id].filter(Boolean)),
    [currentStudent?.id, profile?.user_id]
  );

  const visibleNotifications = useMemo(
    () =>
      (data.notifications || []).filter((n) => {
        if (n.scope === 'admin') return false;
        if (n.scope === 'user') {
          return (
            (n.recipientId && myNotifIds.has(n.recipientId)) ||
            (!n.recipientId && n.recipientName === currentStudent?.name)
          );
        }
        return (
          n.scope === 'global' ||
          (!n.scope && !n.groupId) ||
          (n.groupId && studentGroupIdSet.has(n.groupId))
        );
      }),
    [data.notifications, studentGroupIdSet, myNotifIds, currentStudent?.name]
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
    const targetGroupId =
      notif.groupId && studentGroupIdSet.has(notif.groupId)
        ? notif.groupId
        : activeGroupId || studentGroups[0]?.id || null;
    if (tag === 'talkup') {
      if (targetGroupId) selectGroup(targetGroupId, 'hub');
      else setStudentPage('hub');
      setStudentHubTab('talks');
      return;
    }
    if (tag === 'meetup') {
      if (targetGroupId) selectGroup(targetGroupId, 'hub');
      else setStudentPage('hub');
      setStudentHubTab('meetups');
      return;
    }
    if (tag === 'task') {
      if (targetGroupId) selectGroup(targetGroupId, 'tasks');
      else setStudentPage('tasks');
      return;
    }
    setStudentPage('overview');
  };

  const hasAccessToActiveGroup = useMemo(() => {
    if (!activeGroupId) return false;
    return currentStudent?.groupIds?.includes(activeGroupId);
  }, [activeGroupId, currentStudent]);

  // Derived data for active group
  const groupTasks = useMemo(() => {
    if (!activeGroupId) return [];
    return (data.tasks || [])
      .filter(
        (t) =>
          t.groupId === activeGroupId &&
          (!t.assignedStudentId || t.assignedStudentId === currentStudent?.id)
      )
      .map((task) => {
        const sub = (data.submissions || []).find(
          (s) => s.taskId === task.id && s.studentId === currentStudent?.id
        );
        const isCompleted = ['Completed', 'Approved', 'Submitted'].includes(sub?.status);
        return {
          ...task,
          submission: sub || null,
          studentStatus: isCompleted ? 'Completed' : 'New Task',
        };
      })
      .sort((a, b) => {
        if (a.studentStatus !== b.studentStatus) {
          return a.studentStatus === 'New Task' ? -1 : 1;
        }
        return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
      });
  }, [data.tasks, data.submissions, activeGroupId, currentStudent]);

  const filteredTasks = useMemo(() => {
    if (taskFilter === 'All') return groupTasks;
    return groupTasks.filter((t) => t.studentStatus === taskFilter);
  }, [groupTasks, taskFilter]);

  const myBuilds = useMemo(
    () =>
      (data.builds || []).filter(
        (b) => b.groupId === activeGroupId && b.studentId === currentStudent?.id
      ),
    [data.builds, activeGroupId, currentStudent]
  );

  const teamBuilds = useMemo(
    () =>
      (data.builds || []).filter(
        (b) => b.groupId === activeGroupId && b.studentId !== currentStudent?.id
      ),
    [data.builds, activeGroupId, currentStudent]
  );

  const teamPublishedProjects = useMemo(() => {
    if (!activeGroupId) return [];
    const subItems = (data.submissions || [])
      .filter(
        (s) =>
          s.groupId === activeGroupId &&
          s.studentId !== currentStudent?.id &&
          ['Completed', 'Approved', 'Submitted'].includes(s.status)
      )
      .map((s) => {
        const taskObj = data.tasks.find((t) => t.id === s.taskId);
        return {
          id: `sub-${s.id}`,
          memberName: s.studentName || 'Teammate',
          memberInitials: s.studentInitials || 'TM',
          title: taskObj?.title || 'Team Project',
          typeLabel: taskObj?.type || 'Task Submission',
          date: s.submittedAt || '',
          evidenceLink: s.link || '',
          evidenceFiles: Array.isArray(s.images) ? s.images : [],
          evidenceNotes: s.notes || '',
        };
      });

    const buildItems = teamBuilds.map((b) => ({
      id: `bld-${b.id}`,
      memberName: b.studentName || 'Teammate',
      memberInitials: (b.studentName || 'T')
        .split(/\s+/)
        .map((p) => p[0] || '')
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      title: b.title,
      typeLabel: b.techStack || 'Showcase Build',
      date: b.date || '',
      evidenceLink: b.link || '',
      evidenceFiles: [],
      evidenceNotes: '',
    }));

    return [...subItems, ...buildItems];
  }, [data.submissions, data.tasks, teamBuilds, activeGroupId, currentStudent]);

  const groupJobs = useMemo(
    () =>
      activeGroupId
        ? (data.jobs || []).filter((j) => j.groupId === activeGroupId || j.groupId === 'all')
        : (data.jobs || []).filter((j) => studentGroupIdSet.has(j.groupId) || j.groupId === 'all'),
    [data.jobs, activeGroupId, studentGroupIdSet]
  );

  const filteredJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return groupJobs.filter((job) => {
      if (jobTypeFilter !== 'All' && job.type !== jobTypeFilter) return false;
      if (!q) return true;
      return (
        (job.title || '').toLowerCase().includes(q) ||
        (job.company || '').toLowerCase().includes(q) ||
        (job.location || '').toLowerCase().includes(q) ||
        (job.skills || []).some((sk) => sk.toLowerCase().includes(q))
      );
    });
  }, [groupJobs, jobSearch, jobTypeFilter]);

  const groupMeetups = useMemo(
    () => (data.meetups || []).filter((m) => m.groupId === activeGroupId),
    [data.meetups, activeGroupId]
  );

  const groupTalks = useMemo(
    () =>
      (data.talks || []).filter(
        (t) => t.groupId === activeGroupId || t.groupId === 'all' || t.assignedScope === 'all'
      ),
    [data.talks, activeGroupId]
  );

  const groupSkills = useMemo(
    () => (data.skills || []).filter((s) => s.groupId === activeGroupId),
    [data.skills, activeGroupId]
  );

  const activeTalkRequests = useMemo(
    () => [...groupTalks].sort((a, b) => (b.votes || []).length - (a.votes || []).length),
    [groupTalks]
  );

  const liveWiki = (data.wikis || {})[activeGroupId] || {
    revision: 'rev-1',
    updatedBy: activeGroup?.leadName || 'Team Lead',
    updatedAt: '2026-12-01',
    guidelines: ['Keep evidence reproducible and cite your sources.'],
  };

  const groupWikiProposals = useMemo(
    () => (data.wikiProposals || []).filter((w) => w.groupId === activeGroupId),
    [data.wikiProposals, activeGroupId]
  );

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 5 - evImages.length);
    const items = files.map((file) => ({
      name: file.name,
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
      type: file.type || '',
      previewUrl: file.type?.startsWith('image/') ? URL.createObjectURL(file) : '',
    }));
    setEvImages((prev) => [...prev, ...items].slice(0, 5));
    setEvError('');
    e.target.value = '';
  };

  const openTaskModal = (task) => {
    setSelectedTask(task);
    setEvLink(task.submission?.link || '');
    setEvNotes(task.submission?.notes || '');
    setEvImages(task.submission?.images || []);
    setEvError('');
  };

  const handleSubmitEvidence = (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    const cleanLink = normalizeExternalUrl(evLink);
    if (!cleanLink && evImages.length === 0) {
      const msg = 'Please provide either a project link or upload at least one document/file.';
      setEvError(msg);
      showToast(msg, 'info');
      return;
    }
    setEvError('');
    submitTaskEvidence({
      taskId: selectedTask.id,
      link: cleanLink,
      images: evImages,
      notes: evNotes,
    });
    setSelectedTask(null);
  };

  const handlePublishBuild = (e) => {
    e.preventDefault();
    if (!buildTitle.trim()) return;
    publishBuild({ title: buildTitle, link: buildLink, techStack: buildTech });
    setBuildTitle('');
    setBuildLink('');
    setBuildTech('');
    setShowcaseOpen(false);
  };

  const copyMeetingLink = (url) => {
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('Meeting link copied to clipboard.');
  };

  const openStuJobModal = (job = null) => {
    const defaultTeamId = activeGroup?.id || studentGroups[0]?.id || '';
    if (job) {
      setEditingStuJobId(job.id);
      setStuJobForm({
        groupId: job.groupId || defaultTeamId,
        title: job.title || '',
        company: job.company || '',
        location: job.location || '',
        type: job.type || 'Internship',
        link: job.link || '',
        description: job.description || '',
        skillsText: (job.skills || []).join(', '),
      });
    } else {
      setEditingStuJobId(null);
      setStuJobForm({
        groupId: defaultTeamId,
        title: '',
        company: '',
        location: '',
        type: 'Internship',
        link: '',
        description: '',
        skillsText: '',
      });
    }
    setStuJobModalOpen(true);
  };

  const navContent = (
    <div
      className="flex flex-col h-full border-r transition-colors"
      style={
        activeGroup
          ? { background: activeTheme.sidebarBg, borderColor: activeTheme.border }
          : { backgroundColor: '#FFFFFF', borderColor: '#E9DDFB' }
      }
    >
      <div
        className="p-4 border-b flex items-center justify-between gap-2"
        style={activeGroup ? { borderColor: activeTheme.border } : { borderColor: '#E9DDFB' }}
      >
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-surface overflow-hidden border border-outline-variant flex items-center justify-center shadow-sm shrink-0 p-0.5">
            <img
              src="/icons/eagle-logo.png"
              alt="The EagleX logo"
              className="h-full w-full object-contain"
            />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm text-on-surface">
                The EagleX
              </span>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                style={
                  activeGroup
                    ? { backgroundColor: activeTheme.soft, color: activeTheme.text }
                    : undefined
                }
              >
                Student
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
          aria-label="Close navigation"
        >
          <MaterialIcon name="close" />
        </button>
      </div>

      <div className="p-3 flex-1 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            clearGroupToOverview(false);
            setTeamSwitcherOpen(false);
            setMobileNavOpen(false);
          }}
          style={
            studentPage === 'overview' && activeGroup
              ? { backgroundColor: activeTheme.primary, color: activeTheme.onPrimary || '#FFFFFF' }
              : undefined
          }
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
            studentPage === 'overview'
              ? activeGroup
                ? 'shadow-sm'
                : 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
          }`}
        >
          <MaterialIcon name="dashboard" className="text-[19px]" />
          Overview
        </button>

        {!activeGroup ? (
          <p className="px-3 py-2 text-xs text-outline">
            Select a group to enable workspace menu
          </p>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                setStudentPage('tasks');
                setMobileNavOpen(false);
              }}
              style={
                studentPage === 'tasks'
                  ? { backgroundColor: activeTheme.primary, color: activeTheme.onPrimary || '#FFFFFF' }
                  : undefined
              }
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
                studentPage === 'tasks'
                  ? 'shadow-sm'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <MaterialIcon name="task_alt" className="text-[19px]" />
              My Tasks
            </button>

            <button
              type="button"
              onClick={() => {
                setStudentPage('hub');
                setMobileNavOpen(false);
              }}
              style={
                studentPage === 'hub'
                  ? { backgroundColor: activeTheme.primary, color: activeTheme.onPrimary || '#FFFFFF' }
                  : undefined
              }
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
                studentPage === 'hub'
                  ? 'shadow-sm'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <MaterialIcon name="forum" className="text-[19px]" />
              Group Hub
            </button>

            <button
              type="button"
              onClick={() => {
                setStudentPage('skills');
                setMobileNavOpen(false);
              }}
              style={
                studentPage === 'skills'
                  ? { backgroundColor: activeTheme.primary, color: activeTheme.onPrimary || '#FFFFFF' }
                  : undefined
              }
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
                studentPage === 'skills'
                  ? 'shadow-sm'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <MaterialIcon name="auto_stories" className="text-[19px]" />
              Skills Catalog
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            setStudentPage('jobs');
            setMobileNavOpen(false);
          }}
          style={
            studentPage === 'jobs' && activeGroup
              ? { backgroundColor: activeTheme.primary, color: activeTheme.onPrimary || '#FFFFFF' }
              : undefined
          }
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
            studentPage === 'jobs'
              ? activeGroup
                ? 'shadow-sm'
                : 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
          }`}
        >
          <MaterialIcon name="work" className="text-[19px]" />
          Jobs
        </button>

        <button
          type="button"
          onClick={() => {
            navigateWiki('/wiki');
            setMobileNavOpen(false);
          }}
          style={
            studentPage === 'wiki' && activeGroup
              ? { backgroundColor: activeTheme.primary, color: activeTheme.onPrimary || '#FFFFFF' }
              : undefined
          }
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
            studentPage === 'wiki'
              ? activeGroup
                ? 'shadow-sm'
                : 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
          }`}
        >
          <MaterialIcon name="menu_book" className="text-[19px]" />
          Wiki
        </button>

        <button
          type="button"
          onClick={() => {
            setStudentPage('profile');
            setMobileNavOpen(false);
          }}
          style={
            studentPage === 'profile' && activeGroup
              ? { backgroundColor: activeTheme.primary, color: activeTheme.onPrimary || '#FFFFFF' }
              : undefined
          }
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
            studentPage === 'profile'
              ? activeGroup
                ? 'shadow-sm'
                : 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
          }`}
        >
          <MaterialIcon name="manage_accounts" className="text-[19px]" />
          Profile
        </button>

        {studentPage !== 'overview' && (studentGroups.length > 0 || ledTeamForStudent) && (
          <div
            className="pt-4 mt-4 border-t px-1 relative"
            style={{ borderColor: activeGroup ? activeTheme.border : '#E9DDFB' }}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-outline block px-1 mb-1.5">
              Team Switcher
            </span>
            <button
              type="button"
              onClick={() => setTeamSwitcherOpen((o) => !o)}
              style={
                activeGroup
                  ? {
                      background: activeTheme.cardBg,
                      borderColor: activeTheme.cardBorder,
                      color: activeTheme.text,
                    }
                  : undefined
              }
              className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-left transition ${
                activeGroup
                  ? ''
                  : 'bg-surface border-outline-variant hover:border-primary/40 text-on-surface'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: activeGroup ? activeTheme.primary : '#9333EA',
                  }}
                />
                <span className="truncate">
                  {activeGroup ? activeGroup.name : 'Select a team'}
                </span>
              </div>
              <MaterialIcon
                name={teamSwitcherOpen ? 'expand_less' : 'expand_more'}
                className="text-[17px] shrink-0"
              />
            </button>

            {teamSwitcherOpen && (
              <div className="mt-1.5 rounded-xl border border-outline-variant bg-surface-bright shadow-md py-1.5 space-y-0.5 max-h-56 overflow-y-auto">
                {studentGroups.map((g) => {
                  const gTheme = getTeamTheme(g);
                  const isCurrent = activeGroup?.id === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        selectGroup(g.id);
                        setTeamSwitcherOpen(false);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 transition ${
                        isCurrent
                          ? 'bg-surface text-on-surface'
                          : 'text-on-surface-variant hover:bg-surface hover:text-on-surface'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: gTheme.primary }}
                        />
                        <span className="truncate">{g.name}</span>
                      </div>
                      {isCurrent && (
                        <MaterialIcon
                          name="check"
                          className="text-[15px] shrink-0"
                          style={{ color: gTheme.primary }}
                        />
                      )}
                    </button>
                  );
                })}

                {ledTeamForStudent && (
                  <>
                    {studentGroups.length > 0 && (
                      <div className="my-1 border-t border-outline-variant" />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setTeamSwitcherOpen(false);
                        setMobileNavOpen(false);
                        if (
                          leadVerifiedTeamId === ledTeamForStudent.id ||
                          !ledTeamForStudent.temporaryPassword
                        ) {
                          switchToLeadSpace(ledTeamForStudent.id);
                          return;
                        }
                        setLeadAuthTarget(ledTeamForStudent);
                        setLeadAuthPass('');
                        setLeadAuthError('');
                        setShowLeadAuthPass(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-on-surface hover:bg-surface transition"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: getTeamTheme(ledTeamForStudent).primary }}
                        />
                        <span className="truncate">{ledTeamForStudent.name}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 shrink-0">
                        {leadVerifiedTeamId !== ledTeamForStudent.id &&
                          Boolean(ledTeamForStudent.temporaryPassword) && (
                            <MaterialIcon name="lock" className="text-[11px]" />
                          )}
                        Lead
                      </span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-outline-variant space-y-2.5">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <UserAvatar
            photoUrl={currentStudent?.photoUrl}
            initials={currentStudent?.initials}
            name={currentStudent?.name}
            sizeClass="h-9 w-9"
            style={{
              backgroundColor: activeGroup ? activeTheme.primary : '#0B193C',
              color: activeGroup ? activeTheme.onPrimary || '#FFFFFF' : '#FFFFFF',
            }}
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-on-surface truncate">
              {currentStudent?.name}
            </p>
            <p className="text-[11px] text-on-surface-variant truncate">
              {currentStudent?.college}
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

  return (
    <div
      className="min-h-[100dvh] flex transition-colors"
      style={{ backgroundColor: activeGroup ? activeTheme.pageBg : '#FAF7FF' }}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-primary/40 backdrop-blur-[1px]"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-64 h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header
          style={
            activeGroup
              ? { backgroundColor: activeTheme.soft, borderColor: activeTheme.border }
              : undefined
          }
          className={`sticky top-0 z-20 backdrop-blur border-b px-3 sm:px-6 py-2 flex items-center justify-between gap-3 ${
            activeGroup ? '' : 'bg-surface/95 border-outline-variant'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border bg-white text-on-surface shrink-0"
              style={activeGroup ? { borderColor: activeTheme.border } : undefined}
              aria-label="Open menu"
            >
              <MaterialIcon name="menu" />
            </button>
            <span
              className="font-display font-bold text-sm truncate"
              style={{ color: activeGroup ? activeTheme.dark : '#6D28D9' }}
            >
              {activeGroup ? activeGroup.name : 'The EagleX'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <NotificationBell
              notifications={visibleNotifications}
              onMarkAllRead={markAllNotificationsRead}
              onNotificationClick={handleNotificationClick}
              emptyText="No notifications for your teams or Global Wiki yet."
            />
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
              className="h-9 px-2.5 sm:px-3 rounded-lg bg-white border border-outline-variant text-error hover:bg-error-container/40 transition inline-flex items-center gap-1.5 text-xs font-semibold shrink-0"
            >
              <MaterialIcon name="logout" className="text-[17px]" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-3 pb-20 sm:p-5 sm:pb-20 lg:p-6 lg:pb-6 max-w-6xl w-full mx-auto space-y-4 sm:space-y-5">
          {/* SCREEN 2A: OVERVIEW (MY GROUPS) */}
          {studentPage === 'overview' && (
            <div className="space-y-4 sm:space-y-5 animate-surface-enter">
              <div>
                <h1 className="font-headline text-lg sm:text-2xl font-bold text-on-surface">
                  My Groups
                </h1>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                  Select a group to open its workspace, progress, and hub
                </p>
              </div>

              {redirectNotice && (
                <div className="rounded-xl border border-amber-300 bg-warning-container px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-on-warning-container">
                    <MaterialIcon name="info" className="text-[18px]" />
                    Pick a group to continue
                  </div>
                  <button
                    type="button"
                    onClick={() => setRedirectNotice(false)}
                    className="text-xs font-semibold text-on-warning-container underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {overviewTeams.length === 0 ? (
                <div className="rounded-2xl bg-surface-bright border border-outline-variant p-10 text-center max-w-lg mx-auto my-8">
                  <div className="h-14 w-14 rounded-2xl bg-surface-container-low text-outline mx-auto flex items-center justify-center mb-4">
                    <MaterialIcon name="group_add" className="text-[30px]" />
                  </div>
                  <h2 className="font-headline text-lg font-bold text-on-surface">
                    {pendingStudentGroups.length > 0
                      ? 'Membership approval pending'
                      : "You're not in any group yet"}
                  </h2>
                  <p className="text-sm text-on-surface-variant mt-2">
                    {pendingStudentGroups.length > 0
                      ? 'Your team membership request is waiting for Admin approval. Team access unlocks once approved.'
                      : 'Ask your Team Lead or Admin for an invite link or group code to join a cohort.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 auto-rows-fr">
                  {overviewTeams.map(({ group, isLead }) => {
                    const memberCount = (data.students || []).filter((s) =>
                      (s.groupIds || []).includes(group.id)
                    ).length;

                    const theme = getTeamTheme(group);
                    return (
                      <button
                        key={`${isLead ? 'lead' : 'member'}-${group.id}`}
                        type="button"
                        onClick={() => {
                          if (isLead) {
                            switchToLeadSpace(group.id);
                          } else {
                            selectGroup(group.id, 'tasks');
                          }
                        }}
                        style={{
                          background: theme.cardBg,
                          borderColor: theme.cardBorder,
                        }}
                        className="min-h-[124px] md:min-h-0 w-full h-full rounded-xl sm:rounded-2xl border p-2.5 sm:p-4 shadow-subtle hover:shadow-md transition group flex flex-col justify-between items-center text-center md:items-stretch md:text-left gap-1.5 sm:gap-2.5 md:gap-3 min-w-0 overflow-hidden"
                      >
                        <div className="flex flex-col md:flex-row items-center md:items-start justify-center md:justify-start gap-1.5 md:gap-2.5 min-w-0 w-full flex-1">
                          <span
                            className="h-9 w-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm"
                            style={{ background: theme.gradient }}
                          >
                            <MaterialIcon name={group.icon} className="text-[19px]" />
                          </span>
                          <div className="min-w-0 w-full">
                            <div className="flex flex-wrap items-center justify-center md:justify-between gap-1.5">
                              <h2
                                className="font-headline text-xs sm:text-sm md:text-base font-bold leading-snug line-clamp-2 text-center md:text-left"
                                style={{ color: theme.dark }}
                              >
                                {group.name}
                              </h2>
                              {isLead && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 shrink-0">
                                  <MaterialIcon name="star" className="text-[11px]" />
                                  Lead
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mt-0.5 md:mt-1">
                              <span className="text-[10px] sm:text-[11px] text-slate-700 tabular-nums font-medium">
                                {memberCount} members
                              </span>
                            </div>
                          </div>
                        </div>

                        <div
                          className="pt-1.5 md:pt-2.5 border-t w-full flex items-center justify-center md:justify-end gap-1.5 text-[10px] md:text-[11px] shrink-0"
                          style={{ borderColor: theme.cardBorder }}
                        >
                          <span
                            className="font-bold group-hover:translate-x-0.5 transition shrink-0"
                            style={{ color: theme.primary }}
                          >
                            {isLead ? 'Lead Space →' : 'Open →'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {(pendingStudentGroups.length > 0 || rejectedStudentGroups.length > 0) && (
                <div className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3">
                  <h3 className="font-headline text-sm font-bold text-on-surface">
                    Team Membership Status
                  </h3>
                  <div className="space-y-2">
                    {pendingStudentGroups.map((g) => (
                      <div
                        key={`pending-${g.id}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3.5 py-2.5 border border-outline-variant"
                      >
                        <span className="text-xs font-semibold text-on-surface">{g.name}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-warning-container text-on-warning-container">
                          Pending Approval
                        </span>
                      </div>
                    ))}
                    {rejectedStudentGroups.map((g) => (
                      <div
                        key={`rejected-${g.id}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3.5 py-2.5 border border-outline-variant"
                      >
                        <span className="text-xs font-semibold text-on-surface">{g.name}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-error-container text-on-error-container">
                          Rejected
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* UNAUTHORIZED GROUP GUARD */}
          {(studentPage === 'tasks' || studentPage === 'hub' || studentPage === 'skills') &&
            (!activeGroup || !hasAccessToActiveGroup) && (
            <div className="rounded-2xl bg-surface-bright border border-outline-variant p-10 text-center max-w-md mx-auto my-8">
              <div className="h-14 w-14 rounded-2xl bg-error-container text-on-error-container mx-auto flex items-center justify-center mb-4">
                <MaterialIcon name="lock" className="text-[28px]" />
              </div>
              <h2 className="font-headline text-lg font-bold text-on-surface">
                You don&apos;t have access to this group
              </h2>
              <p className="text-sm text-on-surface-variant mt-1.5">
                Select one of your enrolled groups to continue.
              </p>
              <button
                type="button"
                onClick={() => clearGroupToOverview(true)}
                className="mt-5 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold"
              >
                Back to My Groups
              </button>
            </div>
          )}

          {/* SCREEN 2B: TEAM WORKSPACE (MY TASKS) */}
          {studentPage === 'tasks' && activeGroup && hasAccessToActiveGroup && (
            <div className="space-y-4 sm:space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-headline text-lg sm:text-2xl font-bold text-on-surface">
                      My Tasks
                    </h1>
                    <GroupSwitcherChip
                      groups={studentGroups}
                      activeGroup={activeGroup}
                      onSelectGroup={(id) => selectGroup(id, 'tasks')}
                      onAllGroups={() => clearGroupToOverview(false)}
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Assigned tasks, evidence submissions, and team builds
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowcaseOpen(true)}
                  style={{ backgroundColor: activeTheme.primary, color: activeTheme.onPrimary || '#FFFFFF' }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold hover:opacity-90 transition shadow-subtle"
                >
                  <MaterialIcon name="rocket_launch" className="text-[18px]" />
                  Showcase
                </button>
              </div>

              {/* 3 Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSection((s) => (s === 'tasks' ? null : 'tasks'))
                    }
                    style={{
                      background: activeTheme.cardBg,
                      borderColor:
                        expandedSection === 'tasks'
                          ? activeTheme.primary
                          : activeTheme.cardBorder,
                    }}
                    className="md:order-1 text-left rounded-xl border p-3.5 sm:p-4 shadow-subtle transition hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-8 w-8 rounded-lg flex items-center justify-center"
                        style={{
                          background: activeTheme.gradient,
                          color: activeTheme.onPrimary || '#FFFFFF',
                        }}
                      >
                        <MaterialIcon name="assignment" className="text-[18px]" />
                      </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-surface-container-low text-on-surface-variant tabular-nums">
                      {groupTasks.filter((t) => t.type === 'Task').length} Tasks ·{' '}
                      {groupTasks.filter((t) => t.type === 'Test').length} Test
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <span className="font-mono text-xl font-bold text-on-surface tabular-nums">
                      {groupTasks.length}
                    </span>
                    <h3 className="font-headline text-sm font-semibold text-on-surface mt-0.5">
                      Assigned Tasks &amp; Tests
                    </h3>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">
                      Lead-assigned briefs &amp; evidence
                    </p>
                  </div>
                  <div className="mt-2 text-xs font-semibold text-primary">
                    {expandedSection === 'tasks' ? 'Hide list ↑' : 'View list →'}
                  </div>
                </button>

              {/* Expanded Section: Assigned Tasks & Tests */}
              {expandedSection === 'tasks' && (
                <section className="md:col-span-3 md:order-4 rounded-xl sm:rounded-2xl bg-surface-bright border border-outline-variant p-3.5 sm:p-5 space-y-3 sm:space-y-4 animate-surface-enter">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-headline text-base sm:text-lg font-bold text-on-surface">
                        Assigned Tasks &amp; Tests
                      </h2>
                      <button
                        type="button"
                        onClick={() => setExpandedSection(null)}
                        className="sm:hidden h-8 w-8 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center shrink-0"
                        aria-label="Close list"
                      >
                        <MaterialIcon name="close" className="text-[17px]" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:flex-1">
                      <div className="inline-flex rounded-lg bg-surface-container-low p-1 border border-outline-variant">
                        {['All', 'New Task', 'Completed'].map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setTaskFilter(f)}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                              taskFilter === f
                                ? 'bg-primary text-on-primary'
                                : 'text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedSection(null)}
                        className="hidden sm:inline-flex h-8 w-8 rounded-full bg-error-container text-on-error-container items-center justify-center shrink-0"
                        aria-label="Close list"
                      >
                        <MaterialIcon name="close" className="text-[17px]" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {filteredTasks.map((task) => {
                      const isDone = task.studentStatus === 'Completed';
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => openTaskModal(task)}
                          className="w-full text-left rounded-xl border border-outline-variant bg-surface p-4 hover:border-primary/40 transition flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  task.type === 'Test'
                                    ? 'bg-secondary-container text-on-secondary-container'
                                    : 'bg-accent-cyan-soft text-primary'
                                }`}
                              >
                                {task.type}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  isDone
                                    ? 'bg-success-container text-on-success-container'
                                    : 'bg-warning-container text-on-warning-container'
                                }`}
                              >
                                {task.studentStatus}
                              </span>
                            </div>
                            <h3 className="font-headline text-sm font-bold text-on-surface">
                              {task.title}
                            </h3>
                            <div className="flex flex-wrap gap-1.5">
                              {task.linkedSkills.map((sk) => (
                                <span
                                  key={sk}
                                  className="px-2 py-0.5 rounded bg-surface-container-low text-[11px] text-on-surface-variant"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-mono text-on-surface-variant block tabular-nums">
                              Due {task.dueDate}
                            </span>
                            <span className="text-xs font-semibold text-primary mt-1 inline-block">
                              {isDone ? 'View details →' : 'Submit evidence →'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Card 2: Your Recent Updates */}
              <button
                type="button"
                onClick={() =>
                  setExpandedSection((s) => (s === 'my-builds' ? null : 'my-builds'))
                }
                style={{
                  background: activeTheme.cardBg,
                  borderColor:
                    expandedSection === 'my-builds'
                      ? activeTheme.primary
                      : activeTheme.cardBorder,
                }}
                className="md:order-2 text-left rounded-xl border p-3.5 sm:p-4 shadow-subtle transition hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="h-8 w-8 rounded-lg flex items-center justify-center"
                    style={{
                      background: activeTheme.gradient,
                      color: activeTheme.onPrimary || '#FFFFFF',
                    }}
                  >
                    <MaterialIcon name="rocket_launch" className="text-[18px]" />
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/80 text-slate-900">
                    My Builds
                  </span>
                </div>
                <div className="mt-2.5">
                  <span className="font-mono text-xl font-bold text-on-surface tabular-nums">
                    {myBuilds.length}
                  </span>
                  <h3 className="font-headline text-sm font-semibold text-on-surface mt-0.5">
                    Your Recent Updates
                  </h3>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    Independent builds you showcased
                  </p>
                </div>
                <div className="mt-2 text-xs font-bold" style={{ color: activeTheme.dark }}>
                  {expandedSection === 'my-builds' ? 'Hide list ↑' : 'View list →'}
                </div>
              </button>

              {/* Expanded Section: Your Recent Updates */}
              {expandedSection === 'my-builds' && (
                <section className="md:col-span-3 md:order-4 rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 animate-surface-enter">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-lg font-bold text-on-surface">
                      Your Recent Updates
                    </h2>
                    <button
                      type="button"
                      onClick={() => setExpandedSection(null)}
                      className="h-8 w-8 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center"
                      aria-label="Close list"
                    >
                      <MaterialIcon name="close" className="text-[17px]" />
                    </button>
                  </div>
                  {myBuilds.length === 0 ? (
                    <p className="text-sm text-on-surface-variant">
                      No builds showcased yet. Click &quot;Showcase&quot; to share your first build.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {myBuilds.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-xl border border-outline-variant bg-surface p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <h3 className="font-headline text-sm font-bold text-on-surface">
                              {b.title}
                            </h3>
                            <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                              {b.techStack} · {b.date}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            {b.link && (
                              <a
                                href={normalizeExternalUrl(b.link)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-semibold text-primary hover:underline"
                              >
                                Link ↗
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBuildId(b.id)}
                              className="text-xs font-semibold text-error hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Card 3: Team Published Projects */}
              <button
                type="button"
                onClick={() =>
                  setExpandedSection((s) => (s === 'team-builds' ? null : 'team-builds'))
                }
                style={{
                  background: activeTheme.cardBg,
                  borderColor:
                    expandedSection === 'team-builds'
                      ? activeTheme.primary
                      : activeTheme.cardBorder,
                }}
                className="md:order-3 text-left rounded-xl border p-3.5 sm:p-4 shadow-subtle transition hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="h-8 w-8 rounded-lg flex items-center justify-center"
                    style={{
                      background: activeTheme.gradient,
                      color: activeTheme.onPrimary || '#FFFFFF',
                    }}
                  >
                    <MaterialIcon name="groups" className="text-[18px]" />
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/80 text-slate-900">
                    Teammates
                  </span>
                </div>
                <div className="mt-2.5">
                  <span className="font-mono text-xl font-bold text-on-surface tabular-nums">
                    {teamPublishedProjects.length}
                  </span>
                  <h3 className="font-headline text-sm font-semibold text-on-surface mt-0.5">
                    Team Published Projects
                  </h3>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    Projects shared by your team
                  </p>
                </div>
                <div className="mt-2 text-xs font-bold" style={{ color: activeTheme.dark }}>
                  {expandedSection === 'team-builds' ? 'Hide list ↑' : 'View list →'}
                </div>
              </button>

              {/* Expanded Section: Team Published Projects (List View) */}
              {expandedSection === 'team-builds' && (
                <section className="md:col-span-3 md:order-4 rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 animate-surface-enter">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-lg font-bold text-on-surface">
                      Team Published Projects ({teamPublishedProjects.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setExpandedSection(null)}
                      className="h-8 w-8 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center"
                      aria-label="Close list"
                    >
                      <MaterialIcon name="close" className="text-[17px]" />
                    </button>
                  </div>
                  {teamPublishedProjects.length === 0 ? (
                    <p className="text-sm text-on-surface-variant">
                      No projects published by teammates yet.
                    </p>
                  ) : (
                    <div className="rounded-xl border border-outline-variant overflow-hidden">
                      <div className="hidden md:grid md:grid-cols-12 gap-3 px-4 py-2.5 bg-surface-container-low text-[11px] font-bold uppercase tracking-wider text-on-surface-variant border-b border-outline-variant">
                        <div className="col-span-3">Team Member</div>
                        <div className="col-span-4">Project Title</div>
                        <div className="col-span-5">Project Evidence</div>
                      </div>
                      <div className="divide-y divide-outline-variant">
                        {teamPublishedProjects.map((item) => {
                          const hasEvidence =
                            Boolean(item.evidenceLink) ||
                            item.evidenceFiles.length > 0 ||
                            Boolean(item.evidenceNotes);
                          return (
                            <div
                              key={item.id}
                              className="px-4 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-3 items-start bg-surface hover:bg-surface-bright transition text-xs"
                            >
                              <div className="md:col-span-3 flex items-center gap-2.5 min-w-0">
                                <UserAvatar
                                  photoUrl={
                                    data.students.find((s) => s.name === item.memberName)?.photoUrl ||
                                    (activeGroup?.leadName === item.memberName ? activeGroup?.leadPhotoUrl : '')
                                  }
                                  initials={item.memberInitials}
                                  name={item.memberName}
                                  sizeClass="h-7 w-7"
                                  textClass="text-[11px]"
                                  style={{
                                    background: activeTheme.gradient,
                                    color: activeTheme.onPrimary || '#FFFFFF',
                                  }}
                                />
                                <div className="min-w-0">
                                  <p className="font-semibold text-on-surface truncate">
                                    {item.memberName}
                                  </p>
                                  {item.date && (
                                    <p className="text-[11px] font-mono text-outline">
                                      {item.date}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="md:col-span-4 min-w-0">
                                <p className="font-headline text-sm font-bold text-on-surface break-words">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-on-surface-variant mt-0.5 truncate">
                                  {item.typeLabel}
                                </p>
                              </div>

                              <div className="md:col-span-5 space-y-1.5 min-w-0">
                                {!hasEvidence ? (
                                  <span className="text-[11px] text-outline italic">
                                    No evidence attached
                                  </span>
                                ) : (
                                  <>
                                    {item.evidenceLink && (
                                      <a
                                        href={normalizeExternalUrl(item.evidenceLink)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 font-semibold text-primary hover:underline break-all"
                                      >
                                        <span>{item.evidenceLink}</span>
                                        <span className="shrink-0">↗</span>
                                      </a>
                                    )}
                                    {item.evidenceFiles.length > 0 && (
                                      <div className="flex flex-wrap gap-1.5">
                                        {item.evidenceFiles.map((f, idx) => (
                                          <span
                                            key={idx}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant text-[11px] font-mono text-on-surface"
                                          >
                                            <MaterialIcon name="attach_file" className="text-[13px]" />
                                            {f.name} ({f.sizeKb} KB)
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                    {item.evidenceNotes && (
                                      <p className="text-xs text-on-surface-variant">
                                        {item.evidenceNotes}
                                      </p>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>
              )}
              </div>
            </div>
          )}

          {/* SCREEN 2C: GROUP HUB */}
          {studentPage === 'hub' && activeGroup && hasAccessToActiveGroup && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface">
                      Group Hub
                    </h1>
                    <GroupSwitcherChip
                      groups={studentGroups}
                      activeGroup={activeGroup}
                      onSelectGroup={(id) => selectGroup(id, 'hub')}
                      onAllGroups={() => clearGroupToOverview(false)}
                    />
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Group meetups &amp; talk requests
                  </p>
                </div>

                {/* 2 Tabs */}
                <div className="inline-flex flex-wrap max-w-full rounded-xl bg-surface-container-low p-1 border border-outline-variant gap-1">
                  {[
                    { id: 'meetups', label: 'Meetups', icon: 'calendar_month' },
                    { id: 'talks', label: 'TalkUps', icon: 'campaign' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStudentHubTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                        studentHubTab === tab.id
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <MaterialIcon name={tab.icon} className="text-[16px]" />
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* TAB 1: MEETUPS (Meetup-only Calendar) */}
              {studentHubTab === 'meetups' && (
                <div className="space-y-6">
                  <GroupCalendar
                    meetups={groupMeetups}
                    talks={[]}
                    showTalks={false}
                    onCopyLink={copyMeetingLink}
                  />
                </div>
              )}

              {/* TAB 2: TALKUPS (Only TalkUp Requests, Voting & Scheduled TalkUps) */}
              {studentHubTab === 'talks' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!talkTopic.trim() || !talkReason.trim()) return;
                      submitTalkRequest({
                        topic: talkTopic,
                        preferredSpeaker: talkSpeaker,
                        reason: talkReason,
                        preferredDate: talkDate,
                      });
                      setTalkTopic('');
                      setTalkSpeaker('');
                      setTalkDate('');
                      setTalkReason('');
                      setTalkReason('');
                    }}
                    className="lg:col-span-5 rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3.5 h-fit"
                  >
                    <h2 className="font-headline text-base font-bold text-on-surface">
                      Request a TalkUp
                    </h2>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Topic
                      </label>
                      <input
                        type="text"
                        required
                        value={talkTopic}
                        onChange={(e) => setTalkTopic(e.target.value)}
                        placeholder="e.g., WebSockets & Conflict Resolution"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Preferred Speaker (optional)
                      </label>
                      <input
                        type="text"
                        value={talkSpeaker}
                        onChange={(e) => setTalkSpeaker(e.target.value)}
                        placeholder="Team Lead, peer, or guest"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Why this talk matters
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={talkReason}
                        onChange={(e) => setTalkReason(e.target.value)}
                        placeholder="How will this help the group's current builds?"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Preferred Date (optional)
                      </label>
                      <input
                        type="date"
                        min={new Date().toISOString().slice(0, 10)}
                        value={talkDate}
                        onChange={(e) => setTalkDate(e.target.value)}
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <Button3D type="submit" className="w-full">
                      Submit Talk Request
                    </Button3D>
                  </form>

                  <div className="lg:col-span-7 space-y-4">
                    <h2 className="font-headline text-base font-bold text-on-surface">
                      Team TalkUps
                    </h2>
                    {activeTalkRequests.length === 0 ? (
                      <div className="rounded-xl bg-surface-bright border border-outline-variant p-6 text-center text-xs text-on-surface-variant">
                        No talk requests in your team yet. Submit the first topic!
                      </div>
                    ) : (
                      activeTalkRequests.map((t) => {
                        const voted = t.votes.includes(currentStudent?.id);
                        const statusStyle =
                          t.status === 'Scheduled' || t.status === 'Completed'
                            ? 'bg-success-container text-on-success-container'
                            : t.status === 'Lead approved'
                            ? 'bg-accent-cyan-soft text-primary'
                            : t.status === 'Rejected'
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-warning-container text-on-warning-container';
                        return (
                          <div
                            key={t.id}
                            className="rounded-xl bg-surface-bright border border-outline-variant p-4 flex gap-3.5"
                          >
                            {t.mandatory ? (
                              <div className="h-14 w-16 rounded-xl border border-purple-200 bg-purple-100 text-purple-800 flex flex-col items-center justify-center shrink-0 px-1">
                                <MaterialIcon name="campaign" className="text-[17px]" />
                                <span className="text-[9px] font-bold uppercase tracking-wide">
                                  Mandatory
                                </span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggleTalkVote(t.id)}
                                className={`h-14 w-12 rounded-xl border flex flex-col items-center justify-center shrink-0 transition ${
                                  voted
                                    ? 'bg-primary text-on-primary border-primary'
                                    : 'bg-surface border-outline-variant text-on-surface-variant hover:border-primary/50'
                                }`}
                              >
                                <MaterialIcon name="arrow_upward" className="text-[17px]" />
                                <span className="text-xs font-bold font-mono tabular-nums">
                                  {t.votes.length}
                                </span>
                              </button>
                            )}

                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h3 className="font-headline text-sm font-bold text-on-surface">
                                    {t.topic}
                                  </h3>
                                  {(t.status === 'Scheduled' || t.status === 'Completed') &&
                                    t.scheduledDate ? (
                                      <span className="text-xs font-mono text-on-surface-variant tabular-nums block mt-0.5">
                                        {t.scheduledDate}
                                        {t.scheduledTime ? ` · ${t.scheduledTime}` : ''}
                                      </span>
                                    ) : t.proposedDate ? (
                                      <span className="text-xs font-mono text-on-surface-variant tabular-nums block mt-0.5">
                                        Requested date: {t.proposedDate}
                                      </span>
                                    ) : null}
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${statusStyle}`}
                                >
                                  {t.status}
                                </span>
                              </div>
                              <p className="text-xs text-on-surface-variant">{t.reason}</p>
                              <p className="text-[11px] text-outline">
                                Requested by {t.requesterName} · Speaker: {t.preferredSpeaker}
                              </p>
                              {t.leadNote && (
                                <p className="text-xs bg-surface-container-low rounded-lg px-2.5 py-1.5 text-on-surface">
                                  <span className="font-semibold">Lead note: </span>
                                  {t.leadNote}
                                </p>
                              )}
                              {t.adminDeclineReason && (
                                <p className="text-xs bg-error-container/60 rounded-lg px-2.5 py-1.5 text-on-error-container">
                                  <span className="font-semibold">Admin feedback: </span>
                                  {t.adminDeclineReason}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SCREEN 2C-2: SKILLS CATALOG */}
          {studentPage === 'skills' && activeGroup && hasAccessToActiveGroup && (
            <div className="space-y-4 sm:space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-headline text-lg sm:text-2xl font-bold text-on-surface">
                      Skills Catalog
                    </h1>
                    <GroupSwitcherChip
                      groups={studentGroups}
                      activeGroup={activeGroup}
                      onSelectGroup={(id) => selectGroup(id, 'skills')}
                      onAllGroups={() => clearGroupToOverview(false)}
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Skills tracked across your group
                  </p>
                </div>
              </div>

              {groupSkills.length === 0 ? (
                <div className="rounded-xl bg-surface-bright border border-outline-variant p-6 text-center text-xs text-on-surface-variant">
                  No skills added to this group&apos;s catalog yet.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-2.5">
                  {groupSkills.map((sk) => (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => setSelectedSkillForJobs(sk)}
                      className="text-left rounded-xl bg-surface-bright border border-outline-variant hover:border-primary/50 p-2.5 shadow-subtle flex flex-col justify-between gap-2 min-h-[76px] min-w-0 transition"
                    >
                      <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-outline truncate">
                          {sk.category || 'Core'}
                        </span>
                        <h2 className="font-headline text-xs font-bold text-on-surface mt-0.5 leading-snug break-words">
                          {sk.name}
                        </h2>
                        {sk.description && (
                          <p className="text-[11px] text-on-surface-variant mt-1 line-clamp-2">
                            {sk.description}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] font-semibold text-primary">
                        View jobs →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SCREEN 2D: JOBS (SEPARATE PAGE IN SIDE MENU) */}
          {studentPage === 'jobs' && (
            <div className="space-y-4 sm:space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-headline text-lg sm:text-2xl font-bold text-on-surface">
                      Jobs &amp; Opportunities
                    </h1>
                    {activeGroup && (
                      <GroupSwitcherChip
                        groups={studentGroups}
                        activeGroup={activeGroup}
                        onSelectGroup={(id) => selectGroup(id, 'jobs')}
                        onAllGroups={() => clearGroupToOverview(false)}
                      />
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    {activeGroup
                      ? `Curated roles for ${activeGroup.name}`
                      : 'Curated roles across your teams'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <MaterialIcon
                      name="search"
                      className="text-[18px] text-outline absolute left-3 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="search"
                      value={jobSearch}
                      onChange={(e) => setJobSearch(e.target.value)}
                      placeholder="Search roles, companies, skills"
                      className="w-full rounded-lg border border-outline-variant bg-surface-bright pl-9 pr-3 py-2 text-sm"
                    />
                  </div>
                  {(activeGroup || studentGroups.length > 0) && (
                    <Button3D
                      type="button"
                      size="sm"
                      bgColor={activeGroup ? activeTheme.primary : undefined}
                      onClick={() => openStuJobModal()}
                    >
                      <MaterialIcon name="add_link" className="text-[17px]" />
                      Post Job Link
                    </Button3D>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {['All', 'Internship', 'Full-time', 'Contract'].map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setJobTypeFilter(tp)}
                    style={
                      jobTypeFilter === tp && activeGroup
                        ? {
                            backgroundColor: activeTheme.primary,
                            color: activeTheme.onPrimary || '#FFFFFF',
                          }
                        : undefined
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                      jobTypeFilter === tp
                        ? activeGroup
                          ? 'shadow-sm'
                          : 'bg-primary text-on-primary shadow-sm'
                        : 'bg-surface-bright border border-outline-variant text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tp}
                  </button>
                ))}
              </div>

              {filteredJobs.length === 0 ? (
                <div className="rounded-2xl bg-surface-bright border border-outline-variant p-10 text-center space-y-2">
                  <MaterialIcon name="work_outline" className="text-[32px] text-outline" />
                  <p className="text-sm font-semibold text-on-surface">
                    No matching job postings right now
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Check back soon when your Team Lead adds roles for your track.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredJobs.map((job) => {
                    const jobTeam = studentGroups.find((g) => g.id === job.groupId);
                    const theme = getTeamTheme(jobTeam || activeGroup);
                    return (
                      <div
                        key={job.id}
                        style={{
                          background: theme.cardBg,
                          borderColor: theme.cardBorder,
                        }}
                        className="rounded-2xl border p-5 shadow-subtle flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-xs font-bold"
                              style={{ color: theme.dark }}
                            >
                              {job.company}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/85 text-slate-800">
                              {job.type}
                            </span>
                          </div>
                          <h2
                            className="font-headline text-base font-bold"
                            style={{ color: theme.dark }}
                          >
                            {job.title}
                          </h2>
                          {job.location && (
                            <p className="text-xs text-slate-700 inline-flex items-center gap-1">
                              <MaterialIcon name="location_on" className="text-[14px]" />
                              {job.location}
                            </p>
                          )}
                          {job.description && (
                            <p className="text-xs text-slate-700 leading-relaxed">
                              {job.description}
                            </p>
                          )}
                          {(job.skills || []).length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {job.skills.map((sk) => (
                                <span
                                  key={sk}
                                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/85 text-slate-800"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div
                          className="pt-3 border-t flex flex-wrap items-center justify-between gap-2"
                          style={{ borderColor: theme.cardBorder }}
                        >
                          <span className="text-[11px] font-semibold text-slate-600 truncate">
                            {job.postedBy
                              ? `Posted by ${job.postedBy}`
                              : jobTeam?.name || activeGroup?.name || ''}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {job.postedById &&
                              currentStudent?.id &&
                              job.postedById === currentStudent.id && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openStuJobModal(job)}
                                    className="text-[11px] font-semibold text-slate-700 hover:underline"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteStuJobId(job.id)}
                                    className="text-[11px] font-semibold text-error hover:underline"
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            {job.link && (
                              <a
                                href={normalizeExternalUrl(job.link)}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  backgroundColor: theme.primary,
                                  color: theme.onPrimary || '#FFFFFF',
                                }}
                                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90 shrink-0"
                              >
                                Apply ↗
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SCREEN 2E: GLOBAL WIKI */}
          {studentPage === 'wiki' && <GlobalWikiSection currentActor={studentActor} />}

          {/* SCREEN 2F: PROFILE */}
          {studentPage === 'profile' && (
            <div className="space-y-6 animate-surface-enter max-w-2xl">
              <div>
                <h1 className="font-headline text-2xl font-bold text-on-surface">
                  Student Profile &amp; Security
                </h1>
                <p className="text-sm text-on-surface-variant">
                  Update your display name and login password across devices
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setStuProfError('');
                  setStuProfSaved(false);
                  if (stuProfForm.newPassword) {
                    if (stuProfForm.newPassword.length < 4) {
                      setStuProfError('New password must be at least 4 characters.');
                      return;
                    }
                    if (stuProfForm.newPassword !== stuProfForm.confirmPassword) {
                      setStuProfError('New password and confirmation do not match.');
                      return;
                    }
                  }
                  const res = updateStudentProfile({
                    name: stuProfForm.name,
                    currentPassword: stuProfForm.currentPassword,
                    newPassword: stuProfForm.newPassword,
                  });
                  if (!res?.ok) {
                    setStuProfError(res?.error || 'Could not update profile.');
                    return;
                  }
                  setStuProfForm((prev) => ({
                    ...prev,
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: '',
                  }));
                  setStuProfSaved(true);
                }}
                className="rounded-2xl bg-surface-bright border border-outline-variant p-6 shadow-subtle space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-variant">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      photoUrl={currentStudent?.photoUrl}
                      initials={currentStudent?.initials || 'ST'}
                      name={currentStudent?.name || 'Student'}
                      sizeClass="h-14 w-14"
                      textClass="text-base"
                      roundedClass="rounded-2xl"
                      className={`shadow-sm ${!activeGroup ? 'bg-gradient-to-br from-purple-700 to-pink-600 text-white' : 'text-white'}`}
                      style={{
                        background: activeGroup ? activeTheme.gradient : undefined,
                      }}
                    />
                    <div className="min-w-0">
                      <h2 className="font-headline text-base font-bold text-on-surface truncate">
                        {currentStudent?.name || 'Student'}
                      </h2>
                      <p className="text-xs text-on-surface-variant font-mono">
                        D.No: {currentStudent?.dno || profile?.dno || '—'} ·{' '}
                        {ledTeamForStudent ? 'Team Lead & Student' : 'Student'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={studentPhotoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setStuProfError('');
                        setStuProfSaved(false);
                        try {
                          const dataUrl = await compressImageToAvatarDataUrl(file);
                          const res = await updateStudentProfile({ photoUrl: dataUrl });
                          if (!res?.ok) {
                            setStuProfError(res?.error || 'Could not update photo.');
                          } else {
                            setStuProfSaved(true);
                          }
                        } catch (err) {
                          setStuProfError(err.message || 'Could not process image.');
                        }
                      }}
                    />
                    <Button3D
                      type="button"
                      variant="neutral"
                      size="sm"
                      onClick={() => studentPhotoInputRef.current?.click()}
                    >
                      <MaterialIcon name="photo_camera" className="text-[15px]" />
                      {currentStudent?.photoUrl ? 'Change Photo' : 'Upload Photo'}
                    </Button3D>
                    {currentStudent?.photoUrl && (
                      <Button3D
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={async () => {
                          setStuProfError('');
                          setStuProfSaved(false);
                          const res = await updateStudentProfile({ photoUrl: '' });
                          if (!res?.ok) {
                            setStuProfError(res?.error || 'Could not remove photo.');
                          } else {
                            setStuProfSaved(true);
                          }
                        }}
                      >
                        <MaterialIcon name="delete" className="text-[15px]" />
                        Remove
                      </Button3D>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={stuProfForm.name}
                      onChange={(e) => {
                        setStuProfForm((p) => ({ ...p, name: e.target.value }));
                        setStuProfError('');
                        setStuProfSaved(false);
                      }}
                      className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      D.No (Sign-In ID)
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={currentStudent?.dno || profile?.dno || ''}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono text-on-surface-variant cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-outline-variant space-y-3">
                  <div>
                    <h3 className="font-headline text-sm font-bold text-on-surface">
                      Change Password
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      Leave blank if you only want to update your display name.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        type={showStuCurrPass ? 'text' : 'password'}
                        value={stuProfForm.currentPassword}
                        onChange={(e) => {
                          setStuProfForm((p) => ({ ...p, currentPassword: e.target.value }));
                          setStuProfError('');
                          setStuProfSaved(false);
                        }}
                        placeholder="Enter current password to confirm changes"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 pr-9 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowStuCurrPass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                        aria-label="Toggle current password"
                      >
                        <MaterialIcon
                          name={showStuCurrPass ? 'visibility_off' : 'visibility'}
                          className="text-[17px]"
                        />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showStuNewPass ? 'text' : 'password'}
                          value={stuProfForm.newPassword}
                          onChange={(e) => {
                            setStuProfForm((p) => ({ ...p, newPassword: e.target.value }));
                            setStuProfError('');
                            setStuProfSaved(false);
                          }}
                          placeholder="Min. 4 characters"
                          className="w-full rounded-lg border border-outline-variant bg-surface px-3 pr-9 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowStuNewPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                          aria-label="Toggle new password"
                        >
                          <MaterialIcon
                            name={showStuNewPass ? 'visibility_off' : 'visibility'}
                            className="text-[17px]"
                          />
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showStuConfirmPass ? 'text' : 'password'}
                          value={stuProfForm.confirmPassword}
                          onChange={(e) => {
                            setStuProfForm((p) => ({ ...p, confirmPassword: e.target.value }));
                            setStuProfError('');
                            setStuProfSaved(false);
                          }}
                          placeholder="Re-enter new password"
                          className="w-full rounded-lg border border-outline-variant bg-surface px-3 pr-9 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowStuConfirmPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                          aria-label="Toggle confirm password"
                        >
                          <MaterialIcon
                            name={showStuConfirmPass ? 'visibility_off' : 'visibility'}
                            className="text-[17px]"
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {stuProfError && (
                  <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-semibold">
                    {stuProfError}
                  </div>
                )}

                {stuProfSaved && (
                  <div className="rounded-lg bg-success-container text-on-success-container px-3 py-2 text-xs font-semibold">
                    Profile updated.
                  </div>
                )}

                <div className="flex justify-end">
                  <Button3D
                    type="submit"
                    disabled={
                      stuProfForm.name.trim() === (currentStudent?.name || '').trim() &&
                      !stuProfForm.newPassword &&
                      !stuProfForm.confirmPassword &&
                      !stuProfForm.currentPassword
                    }
                  >
                    Save Profile &amp; Password
                  </Button3D>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* TASK DETAIL MODAL */}
      <ModalWrapper
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title || ''}
        subtitle={selectedTask ? `Due ${selectedTask.dueDate}` : ''}
        maxWidth="max-w-xl"
      >
        {selectedTask && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent-cyan-soft text-primary">
                {selectedTask.type}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  selectedTask.studentStatus === 'Completed'
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-warning-container text-on-warning-container'
                }`}
              >
                {selectedTask.studentStatus}
              </span>
            </div>

            <div className="rounded-xl border border-outline-variant bg-surface p-4 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-outline">
                Project Brief from Team Lead
              </h4>
              <p className="text-sm text-on-surface">{selectedTask.instructions}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedTask.linkedSkills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent-cyan-soft text-primary"
                  >
                    {sk}
                  </span>
                ))}
              </div>
              {selectedTask.referenceLinks?.length > 0 && (
                <div className="pt-1">
                  {selectedTask.referenceLinks.map((url) => (
                    <a
                      key={url}
                      href={normalizeExternalUrl(url)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-primary hover:underline block truncate"
                    >
                      Reference: {url}
                    </a>
                  ))}
                </div>
              )}
            </div>

            {selectedTask.studentStatus === 'Completed' ? (
              <div className="rounded-xl bg-success-container text-on-success-container p-4 text-xs font-semibold space-y-1.5">
                <p>Completed — Your project submission has been recorded.</p>
                {selectedTask.submission?.link && (
                  <p className="font-normal break-all">
                    Submitted link:{' '}
                    <a
                      href={normalizeExternalUrl(selectedTask.submission.link)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline hover:opacity-80"
                    >
                      {selectedTask.submission.link}
                    </a>
                  </p>
                )}
                {selectedTask.submission?.images?.length > 0 && (
                  <p className="font-normal">
                    Submitted files:{' '}
                    {selectedTask.submission.images
                      .map((f) => `${f.name} (${f.sizeKb} KB)`)
                      .join(', ')}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitEvidence} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <h4 className="font-headline text-sm font-bold text-on-surface">
                    Submit Project Evidence
                  </h4>
                  <span className="text-[11px] text-on-surface-variant">
                    Provide a link or upload a document/file
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Project / GitHub / Live Demo Link (optional if file attached)
                  </label>
                  <input
                    type="text"
                    value={evLink}
                    onChange={(e) => {
                      setEvLink(e.target.value);
                      if (evError) setEvError('');
                    }}
                    placeholder="e.g. github.com/... or https://..."
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Evidence Document or Image (PDF, DOCX, PPTX, TXT, ZIP, PNG, JPG, WEBP — up to 5)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,.csv,image/png,image/jpeg,image/webp"
                    multiple
                    onChange={handleImageUpload}
                    className="block w-full text-xs text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-accent-cyan-soft file:text-primary"
                  />
                  {evImages.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {evImages.map((img, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-[11px] flex items-center gap-2"
                        >
                          {img.previewUrl ? (
                            <img
                              src={img.previewUrl}
                              alt={img.name}
                              className="h-7 w-7 rounded object-cover"
                            />
                          ) : (
                            <MaterialIcon name="description" className="text-[16px] text-primary" />
                          )}
                          <span className="truncate max-w-[120px]">{img.name}</span>
                          <span className="text-outline font-mono">{img.sizeKb}KB</span>
                          <button
                            type="button"
                            onClick={() =>
                              setEvImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove ${img.name}`}
                            className="text-outline hover:text-error"
                          >
                            <MaterialIcon name="close" className="text-[14px]" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {evError && (
                  <p className="text-xs font-semibold text-error">{evError}</p>
                )}
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Notes (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={evNotes}
                    onChange={(e) => setEvNotes(e.target.value)}
                    placeholder="What did you build or verify?"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                  />
                </div>
                <Button3D type="submit" className="w-full">
                  Submit Evidence
                </Button3D>
              </form>
            )}
          </div>
        )}
      </ModalWrapper>

      {/* SHOWCASE YOUR BUILD MODAL */}
      <ModalWrapper
        open={showcaseOpen}
        onClose={() => setShowcaseOpen(false)}
        title="Showcase Your Build"
        subtitle="Share an independent project with your cohort"
      >
        <form onSubmit={handlePublishBuild} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Title With Description
            </label>
            <input
              type="text"
              required
              value={buildTitle}
              onChange={(e) => setBuildTitle(e.target.value)}
              placeholder="e.g., Offline Flashcards PWA with IndexedDB Sync"
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              GitHub Link / Live Demo Link
            </label>
            <input
              type="text"
              required
              value={buildLink}
              onChange={(e) => setBuildLink(e.target.value)}
              placeholder="e.g. github.com/... or https://..."
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Technologies Used
            </label>
            <input
              type="text"
              required
              value={buildTech}
              onChange={(e) => setBuildTech(e.target.value)}
              placeholder="React · Tailwind · Service Workers"
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button3D variant="neutral" size="sm" onClick={() => setShowcaseOpen(false)}>
              Cancel
            </Button3D>
            <Button3D type="submit" size="sm">
              Publish
            </Button3D>
          </div>
        </form>
      </ModalWrapper>

      {/* SIGN IN TO LEAD SPACE MODAL */}
      <ModalWrapper
        open={Boolean(leadAuthTarget)}
        onClose={() => {
          setLeadAuthTarget(null);
          setLeadAuthPass('');
          setLeadAuthError('');
        }}
        title="Sign in to Lead Space"
        subtitle={leadAuthTarget?.name}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!leadAuthTarget) return;
            const res = switchToLeadSpace(leadAuthTarget.id, leadAuthPass);
            if (!res?.ok) {
              setLeadAuthError(res?.error || 'Invalid Team Lead password.');
              return;
            }
            setLeadAuthTarget(null);
            setLeadAuthPass('');
            setLeadAuthError('');
          }}
          className="space-y-3"
        >
          <p className="text-xs text-on-surface-variant">
            Enter the Admin-provided Team Lead password for{' '}
            <strong>{leadAuthTarget?.name}</strong>
            {leadAuthTarget?.leadDno ? ` (${leadAuthTarget.leadDno})` : ''}.
          </p>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Team Lead Password *
            </label>
            <div className="relative">
              <input
                type={showLeadAuthPass ? 'text' : 'password'}
                required
                autoFocus
                value={leadAuthPass}
                onChange={(e) => {
                  setLeadAuthPass(e.target.value);
                  setLeadAuthError('');
                }}
                placeholder="Enter Team Lead password"
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 pr-9 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowLeadAuthPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                aria-label="Toggle password visibility"
              >
                <MaterialIcon
                  name={showLeadAuthPass ? 'visibility_off' : 'visibility'}
                  className="text-[18px]"
                />
              </button>
            </div>
          </div>
          {leadAuthError && (
            <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
              {leadAuthError}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setLeadAuthTarget(null);
                setLeadAuthPass('');
                setLeadAuthError('');
              }}
              className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface-variant"
            >
              Cancel
            </button>
            <button
              type="submit"
              style={
                leadAuthTarget
                  ? {
                      backgroundColor: getTeamTheme(leadAuthTarget).primary,
                      color: getTeamTheme(leadAuthTarget).onPrimary || '#FFFFFF',
                    }
                  : undefined
              }
              className="px-4 py-2 rounded-lg text-xs font-semibold"
            >
              Sign in to Lead Space
            </button>
          </div>
        </form>
      </ModalWrapper>

      {/* DELETE BUILD CONFIRM MODAL */}
      <ModalWrapper
        open={Boolean(confirmDeleteBuildId)}
        onClose={() => setConfirmDeleteBuildId(null)}
        title="Delete Build"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-on-surface-variant">
            Are you sure you want to delete this showcased build?
          </p>
          <div className="flex justify-end gap-2">
            <Button3D variant="neutral" size="sm" onClick={() => setConfirmDeleteBuildId(null)}>
              Cancel
            </Button3D>
            <Button3D
              variant="danger"
              size="sm"
              onClick={() => {
                deleteBuild(confirmDeleteBuildId);
                setConfirmDeleteBuildId(null);
              }}
            >
              Delete
            </Button3D>
          </div>
        </div>
      </ModalWrapper>

      {/* SKILL RELATED JOBS MODAL */}
      <ModalWrapper
        open={Boolean(selectedSkillForJobs)}
        onClose={() => setSelectedSkillForJobs(null)}
        title={selectedSkillForJobs ? `Jobs for ${selectedSkillForJobs.name}` : 'Related Jobs'}
        subtitle={selectedSkillForJobs?.category || 'Skills Catalog'}
        maxWidth="max-w-lg"
      >
        {selectedSkillForJobs &&
          (() => {
            const targetName = String(selectedSkillForJobs.name || '').trim().toLowerCase();
            const matchingJobs = (data.jobs || []).filter((j) => {
              const inSkills = (j.skills || []).some(
                (s) => String(s || '').trim().toLowerCase() === targetName
              );
              const inText =
                (j.title || '').toLowerCase().includes(targetName) ||
                (j.description || '').toLowerCase().includes(targetName);
              return (j.groupId === activeGroupId || inSkills) && (inSkills || inText);
            });
            return matchingJobs.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-3 text-center">
                No jobs posted for &ldquo;{selectedSkillForJobs.name}&rdquo; yet.
              </p>
            ) : (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {matchingJobs.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-xl border border-outline-variant bg-surface p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-headline text-sm font-bold text-on-surface">
                          {job.title}
                        </h4>
                        <p className="text-xs text-on-surface-variant">
                          {job.company} · {job.location}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary shrink-0">
                        {job.type || 'Full-time'}
                      </span>
                    </div>
                    {job.description && (
                      <p className="text-xs text-on-surface-variant">{job.description}</p>
                    )}
                    {job.link && (
                      <div className="pt-1">
                        <a
                          href={normalizeExternalUrl(job.link)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          Apply / View Role ↗
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })()}
      </ModalWrapper>

      {/* STUDENT POST JOB LINK MODAL */}
      <ModalWrapper
        open={stuJobModalOpen}
        onClose={() => setStuJobModalOpen(false)}
        title={editingStuJobId ? 'Edit Job Link' : 'Post Job Link'}
        subtitle="Share a job or internship opportunity with your team"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveJob(stuJobForm, editingStuJobId);
            setStuJobModalOpen(false);
          }}
          className="space-y-3"
        >
          {studentGroups.length > 1 && !editingStuJobId && (
            <div>
              <label className="block text-xs font-semibold mb-1">Team</label>
              <select
                value={stuJobForm.groupId}
                onChange={(e) => setStuJobForm((p) => ({ ...p, groupId: e.target.value }))}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              >
                {studentGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1">Role Title *</label>
            <input
              type="text"
              required
              value={stuJobForm.title}
              onChange={(e) => setStuJobForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Frontend Intern"
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Company *</label>
              <input
                type="text"
                required
                value={stuJobForm.company}
                onChange={(e) => setStuJobForm((p) => ({ ...p, company: e.target.value }))}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Location</label>
              <input
                type="text"
                value={stuJobForm.location}
                onChange={(e) => setStuJobForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="Remote / Bengaluru"
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={stuJobForm.type}
                onChange={(e) => setStuJobForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              >
                <option value="Internship">Internship</option>
                <option value="Full-time">Full-time</option>
                <option value="Fellowship">Fellowship</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Application Link *</label>
              <input
                type="text"
                required
                value={stuJobForm.link}
                onChange={(e) => setStuJobForm((p) => ({ ...p, link: e.target.value }))}
                placeholder="e.g. google.com/careers or https://..."
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Short Description</label>
            <textarea
              rows={2}
              value={stuJobForm.description}
              onChange={(e) => setStuJobForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Skill Tags (comma-separated)</label>
            <input
              type="text"
              value={stuJobForm.skillsText}
              onChange={(e) => setStuJobForm((p) => ({ ...p, skillsText: e.target.value }))}
              placeholder="React, Python, SQL"
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button3D variant="neutral" size="sm" onClick={() => setStuJobModalOpen(false)}>
              Cancel
            </Button3D>
            <Button3D type="submit" size="sm" bgColor={activeGroup ? activeTheme.primary : undefined}>
              {editingStuJobId ? 'Save Changes' : 'Post Job Link'}
            </Button3D>
          </div>
        </form>
      </ModalWrapper>

      {/* CONFIRM DELETE STUDENT JOB MODAL */}
      <ModalWrapper
        open={Boolean(confirmDeleteStuJobId)}
        onClose={() => setConfirmDeleteStuJobId(null)}
        title="Delete Job Post"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-on-surface-variant">
          Are you sure you want to remove this job post?
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button3D variant="neutral" size="sm" onClick={() => setConfirmDeleteStuJobId(null)}>
            Cancel
          </Button3D>
          <Button3D
            variant="danger"
            size="sm"
            onClick={() => {
              if (confirmDeleteStuJobId) deleteJob(confirmDeleteStuJobId);
              setConfirmDeleteStuJobId(null);
            }}
          >
            Delete
          </Button3D>
        </div>
      </ModalWrapper>

      <MobileBottomNav
        activeKey={studentPage}
        accentColor={activeGroup ? activeTheme.primary : '#6D28D9'}
        items={[
          { key: 'overview', label: 'Overview', icon: 'overview', onClick: () => setStudentPage('overview') },
          {
            key: 'tasks',
            label: 'My Tasks',
            icon: 'mytasks',
            onClick: () => {
              if (!activeGroup && studentGroups.length > 0) {
                selectGroup(studentGroups[0].id);
              }
              setStudentPage(activeGroup || studentGroups.length > 0 ? 'tasks' : 'overview');
            },
          },
          {
            key: 'hub',
            label: 'Hub',
            icon: 'hub',
            onClick: () => {
              if (!activeGroup && studentGroups.length > 0) {
                selectGroup(studentGroups[0].id);
              }
              setStudentPage(activeGroup || studentGroups.length > 0 ? 'hub' : 'overview');
            },
          },
          { key: 'profile', label: 'Profile', icon: 'profile', onClick: () => setStudentPage('profile') },
        ]}
      />
    </div>
  );
}
