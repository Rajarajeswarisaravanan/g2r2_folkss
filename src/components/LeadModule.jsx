import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getLocalTodayIso, useApp } from '../context/AppContext';
import { getTeamTheme } from '../data/teamThemes';
import GlobalWikiSection from './GlobalWikiSection';
import {
  Button3D,
  ColorWheelPicker,
  GroupCalendar,
  MaterialIcon,
  MobileBottomNav,
  ModalWrapper,
  NotificationBell,
  UserAvatar,
  compressImageToAvatarDataUrl,
  normalizeExternalUrl,
} from './SharedUI';

export default function LeadModule() {
  const {
    data,
    profile,
    mustChangePassword,
    changeLeadPassword,
    leadGroupId,
    leadGroup,
    linkedStudentForLead,
    leadMemberTeams,
    switchToStudentTeam,
    leadPage,
    setLeadPage,
    navigateWiki,
    leadMeetupsTab,
    setLeadMeetupsTab,
    saveJob,
    deleteJob,
    addSkill,
    renameSkill,
    deleteSkill,
    createTask,
    submitTaskEvidence,
    publishBuild,
    deleteBuild,
    scheduleMeetup,
    updateMeetup,
    cancelMeetup,
    createLeadTalk,
    reviewTalkRequest,
    addStudentToTeam,
    addOrUpdateStudentUser,
    removeStudentFromTeam,
    updateTeam,
    updateLeadProfile,
    markAllNotificationsRead,
    signOut,
    showToast,
  } = useApp();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [leadSwitcherOpen, setLeadSwitcherOpen] = useState(false);
  const [newLeadPass, setNewLeadPass] = useState('');
  const [confirmLeadPass, setConfirmLeadPass] = useState('');
  const [leadPassError, setLeadPassError] = useState('');
  const [leadPassBusy, setLeadPassBusy] = useState(false);

  // Jobs states
  const [jobSearch, setJobSearch] = useState('');
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [jobForm, setJobForm] = useState({
    title: '',
    company: '',
    location: '',
    type: 'Internship',
    link: '',
    description: '',
    skillsText: '',
  });
  const [confirmDeleteJobId, setConfirmDeleteJobId] = useState(null);
  const [confirmDeleteBuildId, setConfirmDeleteBuildId] = useState(null);
  const [confirmDeleteSkill, setConfirmDeleteSkill] = useState(null);
  const [confirmCancelMeetupId, setConfirmCancelMeetupId] = useState(null);
  const [selectedSkillForJobs, setSelectedSkillForJobs] = useState(null);

  // Skills states
  const [addSkillOpen, setAddSkillOpen] = useState(false);
  const [skillForm, setSkillForm] = useState({ name: '', category: '', description: '' });
  const [renamingSkillId, setRenamingSkillId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Tasks states
  const todayIso = getLocalTodayIso();
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    type: 'Task',
    dueDate: todayIso,
    instructions: '',
    linkedSkills: [],
    requireEvidence: true,
  });

  // Meetups & Talks states
  const [newMeetupOpen, setNewMeetupOpen] = useState(false);
  const [meetupForm, setMeetupForm] = useState({
    title: '',
    location: '',
    date: todayIso,
    time: '05:00 PM',
    meetingLink: '',
    linkEnabled: true,
  });
  const [newTalkOpen, setNewTalkOpen] = useState(false);
  const [talkForm, setTalkForm] = useState({
    topic: '',
    preferredSpeaker: '',
    reason: '',
    proposedDate: '',
  });
  const [talkReviewNotes, setTalkReviewNotes] = useState({});

  // My Tasks (same conceptual, logical & layout as StudentModule)
  const [myExpandedSection, setMyExpandedSection] = useState(null);
  const [myTaskFilter, setMyTaskFilter] = useState('All');
  const [selectedMyTask, setSelectedMyTask] = useState(null);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [evLink, setEvLink] = useState('');
  const [evNotes, setEvNotes] = useState('');
  const [evImages, setEvImages] = useState([]);
  const [evError, setEvError] = useState('');
  const [buildTitle, setBuildTitle] = useState('');
  const [buildLink, setBuildLink] = useState('');
  const [buildTech, setBuildTech] = useState('');

  // Lead Profile states
  const [leadProfForm, setLeadProfForm] = useState({
    name: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showLeadCurrPass, setShowLeadCurrPass] = useState(false);
  const [showLeadNewPass, setShowLeadNewPass] = useState(false);
  const [showLeadConfirmPass, setShowLeadConfirmPass] = useState(false);
  const [leadProfError, setLeadProfError] = useState('');
  const [leadProfSaved, setLeadProfSaved] = useState(false);
  const [customHexInput, setCustomHexInput] = useState('');
  const leadPhotoInputRef = useRef(null);

  const leadTheme = getTeamTheme(leadGroup);
  const leadActor = {
    id: linkedStudentForLead?.id || profile?.user_id || leadGroup?.leadId || 'lead',
    name:
      linkedStudentForLead?.name ||
      profile?.full_name ||
      leadGroup?.leadName ||
      'Team Lead',
    dno: linkedStudentForLead?.dno || leadGroup?.leadDno || '',
    photoUrl: linkedStudentForLead?.photoUrl || leadGroup?.leadPhotoUrl || '',
    role: 'Team Lead',
    groups: leadGroup ? [leadGroup] : [],
  };
  useEffect(() => {
    setLeadProfForm((prev) => ({
      ...prev,
      name: leadActor.name || '',
    }));
  }, [leadActor.name]);

  const leadMyActorIds = useMemo(
    () =>
      new Set(
        [
          linkedStudentForLead?.id,
          profile?.user_id,
          leadGroup?.leadId,
          leadActor.id,
        ].filter(Boolean)
      ),
    [linkedStudentForLead?.id, profile?.user_id, leadGroup?.leadId, leadActor.id]
  );
  const myNotifIds = useMemo(
    () => new Set([profile?.user_id, leadGroup?.leadId, leadActor.id].filter(Boolean)),
    [profile?.user_id, leadGroup?.leadId, leadActor.id]
  );
  const visibleNotifications = useMemo(
    () =>
      (data.notifications || []).filter((n) => {
        if (n.scope === 'admin') return false;
        if (n.scope === 'user') {
          return (
            (n.recipientId && myNotifIds.has(n.recipientId)) ||
            (!n.recipientId && n.recipientName === leadActor.name)
          );
        }
        return (
          n.scope === 'global' ||
          (!n.scope && !n.groupId) ||
          (n.groupId && n.groupId === leadGroupId)
        );
      }),
    [data.notifications, leadGroupId, myNotifIds, leadActor.name]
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
      setLeadPage('meetups');
      setLeadMeetupsTab('talks');
      return;
    }
    if (tag === 'meetup') {
      setLeadPage('meetups');
      setLeadMeetupsTab('meetups');
      return;
    }
    if (tag === 'task') {
      setLeadPage('tasks');
      return;
    }
    setLeadPage('mytasks');
  };

  // Team Progress & Add Student state
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [addMemberForm, setAddMemberForm] = useState({ dno: '', name: '', email: '' });
  const [editingMember, setEditingMember] = useState(null);
  const [editMemberForm, setEditMemberForm] = useState({ dno: '', name: '', email: '' });
  const [editMemberError, setEditMemberError] = useState('');
  const [editMemberBusy, setEditMemberBusy] = useState(false);
  const [removingMember, setRemovingMember] = useState(null);

  const groupMembers = useMemo(
    () => (data.students || []).filter((s) => (s.groupIds || []).includes(leadGroupId)),
    [data.students, leadGroupId]
  );

  const groupSkills = useMemo(
    () => (data.skills || []).filter((s) => s.groupId === leadGroupId),
    [data.skills, leadGroupId]
  );

  const groupJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return (data.jobs || [])
      .filter((j) => j.groupId === leadGroupId || j.groupId === 'all')
      .filter((j) => {
        if (!q) return true;
        return (
          (j.title || '').toLowerCase().includes(q) ||
          (j.company || '').toLowerCase().includes(q) ||
          (j.skills || []).some((s) => s.toLowerCase().includes(q))
        );
      });
  }, [data.jobs, leadGroupId, jobSearch]);

  const groupTasks = useMemo(
    () => (data.tasks || []).filter((t) => t.groupId === leadGroupId),
    [data.tasks, leadGroupId]
  );

  const groupSubmissions = useMemo(
    () => (data.submissions || []).filter((s) => s.groupId === leadGroupId),
    [data.submissions, leadGroupId]
  );

  const completedSubmissionsCount = groupSubmissions.filter((s) =>
    ['Completed', 'Approved', 'Submitted'].includes(s.status)
  ).length;
  const totalTaskSlots = groupTasks.length * groupMembers.length;
  const pendingTasksCount = Math.max(0, totalTaskSlots - completedSubmissionsCount);

  const groupTalks = useMemo(
    () =>
      (data.talks || []).filter(
        (t) => t.groupId === leadGroupId || t.groupId === 'all' || t.assignedScope === 'all'
      ),
    [data.talks, leadGroupId]
  );

  const pendingTalksCount = groupTalks.filter((t) => t.status === 'Pending').length;

  const groupMeetups = useMemo(
    () => (data.meetups || []).filter((m) => m.groupId === leadGroupId),
    [data.meetups, leadGroupId]
  );

  const groupWikiProposals = useMemo(
    () => (data.wikiProposals || []).filter((w) => w.groupId === leadGroupId),
    [data.wikiProposals, leadGroupId]
  );

  const pendingWikisCount = groupWikiProposals.filter(
    (w) => w.status === 'pending'
  ).length;

  const liveWiki = (data.wikis || {})[leadGroupId] || {
    revision: 'rev-1',
    guidelines: [],
  };

  const sortedTalks = useMemo(() => {
    const order = {
      Pending: 0,
      'Lead approved': 1,
      Scheduled: 1,
      Rejected: 2,
      Completed: 3,
    };
    return [...groupTalks].sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));
  }, [groupTalks]);

  const sortedWikis = useMemo(() => {
    const order = { pending: 0, rejected: 1, approved: 2 };
    return [...groupWikiProposals].sort(
      (a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9)
    );
  }, [groupWikiProposals]);

  const inactiveMember = groupMembers.find((m) => (m.lastActiveDaysAgo || 0) >= 14);
  const selectedTask = groupTasks.find((t) => t.id === selectedTaskId) || null;
  const selectedMember = groupMembers.find((m) => m.id === selectedMemberId) || null;

  // Derived My Tasks data for the Team Lead (matching StudentModule logic)
  const myPersonalTasks = useMemo(() => {
    if (!leadGroupId) return [];
    return groupTasks
      .filter((t) => !t.assignedStudentId || leadMyActorIds.has(t.assignedStudentId))
      .map((task) => {
        const sub = groupSubmissions.find(
          (s) => s.taskId === task.id && leadMyActorIds.has(s.studentId)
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
  }, [groupTasks, groupSubmissions, leadGroupId, leadMyActorIds]);

  const filteredMyPersonalTasks = useMemo(() => {
    if (myTaskFilter === 'All') return myPersonalTasks;
    return myPersonalTasks.filter((t) => t.studentStatus === myTaskFilter);
  }, [myPersonalTasks, myTaskFilter]);

  const leadMyBuilds = useMemo(
    () =>
      (data.builds || []).filter(
        (b) => b.groupId === leadGroupId && leadMyActorIds.has(b.studentId)
      ),
    [data.builds, leadGroupId, leadMyActorIds]
  );

  const leadTeamBuilds = useMemo(
    () =>
      (data.builds || []).filter(
        (b) => b.groupId === leadGroupId && !leadMyActorIds.has(b.studentId)
      ),
    [data.builds, leadGroupId, leadMyActorIds]
  );

  const leadTeamPublishedProjects = useMemo(() => {
    if (!leadGroupId) return [];
    const subItems = groupSubmissions
      .filter(
        (s) =>
          !leadMyActorIds.has(s.studentId) &&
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

    const buildItems = leadTeamBuilds.map((b) => ({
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
  }, [groupSubmissions, data.tasks, leadTeamBuilds, leadGroupId, leadMyActorIds]);

  const handleMyImageUpload = (e) => {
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

  const openMyTaskModal = (task) => {
    setSelectedMyTask(task);
    setEvLink(task.submission?.link || '');
    setEvNotes(task.submission?.notes || '');
    setEvImages(task.submission?.images || []);
    setEvError('');
  };

  const handleMySubmitEvidence = (e) => {
    e.preventDefault();
    if (!selectedMyTask) return;
    const cleanLink = normalizeExternalUrl(evLink);
    if (!cleanLink && evImages.length === 0) {
      const msg = 'Please provide either a project link or upload at least one document/file.';
      setEvError(msg);
      showToast(msg, 'info');
      return;
    }
    setEvError('');
    submitTaskEvidence({
      taskId: selectedMyTask.id,
      link: cleanLink,
      images: evImages,
      notes: evNotes,
      groupId: leadGroupId,
      actor: linkedStudentForLead || leadActor,
    });
    setSelectedMyTask(null);
  };

  const handleMyPublishBuild = (e) => {
    e.preventDefault();
    if (!buildTitle.trim()) return;
    publishBuild({
      title: buildTitle,
      link: buildLink,
      techStack: buildTech,
      groupId: leadGroupId,
      actor: linkedStudentForLead || leadActor,
    });
    setBuildTitle('');
    setBuildLink('');
    setBuildTech('');
    setShowcaseOpen(false);
  };

  const openJobModal = (job = null) => {
    if (job) {
      setEditingJobId(job.id);
      setJobForm({
        title: job.title,
        company: job.company,
        location: job.location,
        type: job.type,
        link: job.link,
        description: job.description,
        skillsText: job.skills.join(', '),
      });
    } else {
      setEditingJobId(null);
      setJobForm({
        title: '',
        company: '',
        location: '',
        type: 'Internship',
        link: '',
        description: '',
        skillsText: '',
      });
    }
    setJobModalOpen(true);
  };

  const navItems = [
    { id: 'mytasks', label: 'My Tasks', icon: 'task_alt' },
    { id: 'progress', label: 'Team Progress', icon: 'monitoring' },
    { id: 'tasks', label: 'Tasks', icon: 'assignment_turned_in' },
    { id: 'jobs', label: 'Jobs', icon: 'work' },
    { id: 'skills', label: 'Skills Catalog', icon: 'auto_stories' },
    { id: 'meetups', label: 'Hub', icon: 'event_note' },
    { id: 'wiki', label: 'Wiki', icon: 'menu_book' },
    { id: 'profile', label: 'Profile', icon: 'manage_accounts' },
  ];

  const navContent = (
    <div
      className="flex flex-col h-full border-r"
      style={{
        background: leadTheme.sidebarBg,
        borderColor: leadTheme.border,
      }}
    >
      <div
        className="p-4 border-b flex items-center justify-between gap-2"
        style={{ borderColor: leadTheme.border }}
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
            <span className="font-display font-bold text-sm text-on-surface block">
              The EagleX
            </span>
            <span
              className="text-[10px] font-bold tracking-wider uppercase"
              style={{ color: leadTheme.dark }}
            >
              LEAD SPACE
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1 rounded-lg text-on-surface-variant"
          aria-label="Close navigation"
        >
          <MaterialIcon name="close" />
        </button>
      </div>

      <div className="p-3 flex-1 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (item.id === 'wiki') {
                navigateWiki('/wiki');
              } else {
                setLeadPage(item.id);
              }
              setSelectedTaskId(null);
              setMobileNavOpen(false);
            }}
            style={
              leadPage === item.id
                ? { background: leadTheme.gradient, color: leadTheme.onPrimary || '#FFFFFF' }
                : undefined
            }
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${leadPage === item.id
              ? 'shadow-sm'
              : 'text-on-surface-variant hover:bg-white/70 hover:text-on-surface'
              }`}
          >
            <MaterialIcon name={item.icon} className="text-[19px]" />
            {item.label}
          </button>
        ))}

        <div
          className="pt-4 mt-4 border-t px-1"
          style={{ borderColor: leadTheme.border }}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-outline block px-1 mb-1.5">
            TEAM SWITCHER
          </span>
          <button
            type="button"
            onClick={() => setLeadSwitcherOpen((o) => !o)}
            className="w-full rounded-lg border px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-left transition"
            style={{
              background: leadTheme.cardBg,
              borderColor: leadTheme.cardBorder,
              color: leadTheme.text,
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: leadTheme.primary }}
              />
              <span className="truncate">{leadGroup?.name}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-white/80 text-on-surface">
                Lead
              </span>
              <MaterialIcon
                name={leadSwitcherOpen ? 'expand_less' : 'expand_more'}
                className="text-[17px]"
              />
            </div>
          </button>

          {leadSwitcherOpen && (
            <div className="mt-1.5 rounded-xl border border-outline-variant bg-surface-bright shadow-md py-1.5 space-y-0.5 max-h-56 overflow-y-auto">
              <div className="px-3 py-1.5 text-xs font-semibold flex items-center justify-between gap-2 bg-surface text-on-surface">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: leadTheme.primary }}
                  />
                  <span className="truncate">{leadGroup?.name}</span>
                </div>
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 shrink-0">
                  Lead
                </span>
              </div>

              {leadMemberTeams.length > 0 && (
                <>
                  <div className="my-1 border-t border-outline-variant" />
                  <p className="px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-outline">
                    Member Teams
                  </p>
                  {leadMemberTeams.map((t) => {
                    const tTheme = getTeamTheme(t);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          switchToStudentTeam(t.id);
                          setLeadSwitcherOpen(false);
                          setMobileNavOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 text-on-surface-variant hover:bg-surface hover:text-on-surface transition"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: tTheme.primary }}
                          />
                          <span className="truncate">{t.name}</span>
                        </div>
                        <span className="text-[10px] font-semibold text-primary shrink-0">
                          Member →
                        </span>
                      </button>
                    );
                  })}
                </>
              )}

              <div className="my-1 border-t border-outline-variant" />
              <button
                type="button"
                onClick={() => {
                  switchToStudentTeam(null);
                  setLeadSwitcherOpen(false);
                  setMobileNavOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs font-semibold flex items-center gap-2 text-on-surface-variant hover:bg-surface hover:text-on-surface transition"
              >
                <MaterialIcon name="grid_view" className="text-[15px]" />
                All Teams (Overview)
              </button>
            </div>
          )}
        </div>
      </div>

      <div
        className="p-3 border-t space-y-2.5"
        style={{ borderColor: leadTheme.border }}
      >
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <UserAvatar
            photoUrl={leadActor.photoUrl}
            initials={(leadGroup?.leadName || 'TL')
              .split(/\s+/)
              .map((p) => p[0] || '')
              .join('')
              .slice(0, 2)
              .toUpperCase()}
            name={profile?.full_name || leadGroup?.leadName || 'Team Lead'}
            sizeClass="h-9 w-9"
            style={{ background: leadTheme.gradient, color: leadTheme.onPrimary || '#FFFFFF' }}
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-on-surface truncate">
              {profile?.full_name || leadGroup?.leadName || 'Team Lead'}
            </p>
            <p className="text-[11px] text-on-surface-variant truncate">
              Team Lead · {leadGroup?.name || 'Cohort'}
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
      style={{ backgroundColor: leadTheme.pageBg }}
    >
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-primary/40"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
            {navContent}
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="sticky top-0 z-20 backdrop-blur border-b px-3 sm:px-6 py-2 flex items-center justify-between gap-3"
          style={{
            backgroundColor: leadTheme.soft,
            borderColor: leadTheme.border,
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border bg-white text-on-surface shrink-0"
              style={{ borderColor: leadTheme.border }}
              aria-label="Open menu"
            >
              <MaterialIcon name="menu" />
            </button>
            <span
              className="font-display font-bold text-sm truncate"
              style={{ color: leadTheme.dark }}
            >
              {leadGroup?.name || 'Lead Space'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <NotificationBell
              notifications={visibleNotifications}
              onMarkAllRead={markAllNotificationsRead}
              onNotificationClick={handleNotificationClick}
              emptyText="No notifications for your team or Global Wiki yet."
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

        <main className="flex-1 p-3 pb-20 sm:p-5 sm:pb-20 lg:p-6 lg:pb-6 max-w-6xl w-full mx-auto space-y-4 sm:space-y-5 overflow-x-hidden">
          {/* SCREEN 3A: MY TASKS */}
          {leadPage === 'mytasks' && (
            <div className="space-y-4 sm:space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                <div className="space-y-1">
                  <h1 className="font-headline text-lg sm:text-2xl font-bold text-on-surface">
                    My Tasks
                  </h1>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Assigned tasks, evidence submissions, and team builds
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowcaseOpen(true)}
                  style={{ backgroundColor: leadTheme.primary, color: leadTheme.onPrimary || '#FFFFFF' }}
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
                    setMyExpandedSection((s) => (s === 'tasks' ? null : 'tasks'))
                  }
                  style={{
                    background: leadTheme.cardBg,
                    borderColor:
                      myExpandedSection === 'tasks'
                        ? leadTheme.primary
                        : leadTheme.cardBorder,
                  }}
                  className="md:order-1 text-left rounded-xl border p-3.5 sm:p-4 shadow-subtle transition hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="h-8 w-8 rounded-lg flex items-center justify-center"
                      style={{
                        background: leadTheme.gradient,
                        color: leadTheme.onPrimary || '#FFFFFF',
                      }}
                    >
                      <MaterialIcon name="assignment" className="text-[18px]" />
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-surface-container-low text-on-surface-variant tabular-nums">
                      {myPersonalTasks.filter((t) => t.type === 'Task').length} Tasks ·{' '}
                      {myPersonalTasks.filter((t) => t.type === 'Test').length} Test
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <span className="font-mono text-xl font-bold text-on-surface tabular-nums">
                      {myPersonalTasks.length}
                    </span>
                    <h3 className="font-headline text-sm font-semibold text-on-surface mt-0.5">
                      Assigned Tasks &amp; Tests
                    </h3>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">
                      Lead-assigned briefs &amp; evidence
                    </p>
                  </div>
                  <div className="mt-2 text-xs font-semibold text-primary">
                    {myExpandedSection === 'tasks' ? 'Hide list ↑' : 'View list →'}
                  </div>
                </button>

                {/* Expanded Section: Assigned Tasks & Tests */}
                {myExpandedSection === 'tasks' && (
                  <section className="md:col-span-3 md:order-4 rounded-xl sm:rounded-2xl bg-surface-bright border border-outline-variant p-3.5 sm:p-5 space-y-3 sm:space-y-4 animate-surface-enter">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-headline text-base sm:text-lg font-bold text-on-surface">
                          Assigned Tasks &amp; Tests
                        </h2>
                        <button
                          type="button"
                          onClick={() => setMyExpandedSection(null)}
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
                              onClick={() => setMyTaskFilter(f)}
                              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${myTaskFilter === f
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
                          onClick={() => setMyExpandedSection(null)}
                          className="hidden sm:inline-flex h-8 w-8 rounded-full bg-error-container text-on-error-container items-center justify-center shrink-0"
                          aria-label="Close list"
                        >
                          <MaterialIcon name="close" className="text-[17px]" />
                        </button>
                      </div>
                    </div>

                    {filteredMyPersonalTasks.length === 0 ? (
                      <p className="text-sm text-on-surface-variant">
                        No tasks match this filter yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {filteredMyPersonalTasks.map((task) => {
                          const isDone = task.studentStatus === 'Completed';
                          return (
                            <button
                              key={task.id}
                              type="button"
                              onClick={() => openMyTaskModal(task)}
                              className="w-full text-left rounded-xl border border-outline-variant bg-surface p-4 hover:border-primary/40 transition flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${task.type === 'Test'
                                      ? 'bg-secondary-container text-on-secondary-container'
                                      : 'bg-accent-cyan-soft text-primary'
                                      }`}
                                  >
                                    {task.type}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${isDone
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
                                  {(task.linkedSkills || []).map((sk) => (
                                    <span
                                      key={sk}
                                      className="px-2 py-0.5 rounded bg-surface-container-low text-[11px] text-on-surface-variant"
                                    >
                                      {sk}
                                    </span>
                                  ))}
                                </div>
                                {isDone && task.submission?.link && (
                                  <a
                                    href={normalizeExternalUrl(task.submission.link)}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline break-all"
                                  >
                                    <MaterialIcon name="link" className="text-[14px] shrink-0" />
                                    <span>{task.submission.link}</span>
                                  </a>
                                )}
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
                    )}
                  </section>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setMyExpandedSection((s) => (s === 'my-builds' ? null : 'my-builds'))
                  }
                  style={{
                    background: leadTheme.cardBg,
                    borderColor:
                      myExpandedSection === 'my-builds'
                        ? leadTheme.primary
                        : leadTheme.cardBorder,
                  }}
                  className="md:order-2 text-left rounded-xl border p-3.5 sm:p-4 shadow-subtle transition hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="h-8 w-8 rounded-lg flex items-center justify-center"
                      style={{
                        background: leadTheme.gradient,
                        color: leadTheme.onPrimary || '#FFFFFF',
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
                      {leadMyBuilds.length}
                    </span>
                    <h3 className="font-headline text-sm font-semibold text-on-surface mt-0.5">
                      Your Recent Updates
                    </h3>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">
                      Independent builds you showcased
                    </p>
                  </div>
                  <div className="mt-2 text-xs font-bold" style={{ color: leadTheme.dark }}>
                    {myExpandedSection === 'my-builds' ? 'Hide list ↑' : 'View list →'}
                  </div>
                </button>

                {/* Expanded Section: Your Recent Updates */}
                {myExpandedSection === 'my-builds' && (
                  <section className="md:col-span-3 md:order-4 rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 animate-surface-enter">
                    <div className="flex items-center justify-between">
                      <h2 className="font-headline text-lg font-bold text-on-surface">
                        Your Recent Updates
                      </h2>
                      <button
                        type="button"
                        onClick={() => setMyExpandedSection(null)}
                        className="h-8 w-8 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center"
                        aria-label="Close list"
                      >
                        <MaterialIcon name="close" className="text-[17px]" />
                      </button>
                    </div>
                    {leadMyBuilds.length === 0 ? (
                      <p className="text-sm text-on-surface-variant">
                        No builds showcased yet. Click &quot;Showcase&quot; to share your first build.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {leadMyBuilds.map((b) => (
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

                <button
                  type="button"
                  onClick={() =>
                    setMyExpandedSection((s) => (s === 'team-builds' ? null : 'team-builds'))
                  }
                  style={{
                    background: leadTheme.cardBg,
                    borderColor:
                      myExpandedSection === 'team-builds'
                        ? leadTheme.primary
                        : leadTheme.cardBorder,
                  }}
                  className="md:order-3 text-left rounded-xl border p-3.5 sm:p-4 shadow-subtle transition hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="h-8 w-8 rounded-lg flex items-center justify-center"
                      style={{
                        background: leadTheme.gradient,
                        color: leadTheme.onPrimary || '#FFFFFF',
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
                      {leadTeamPublishedProjects.length}
                    </span>
                    <h3 className="font-headline text-sm font-semibold text-on-surface mt-0.5">
                      Team Published Projects
                    </h3>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">
                      Projects shared by your team
                    </p>
                  </div>
                  <div className="mt-2 text-xs font-bold" style={{ color: leadTheme.dark }}>
                    {myExpandedSection === 'team-builds' ? 'Hide list ↑' : 'View list →'}
                  </div>
                </button>

                {/* Expanded Section: Team Published Projects (List View) */}
                {myExpandedSection === 'team-builds' && (
                  <section className="md:col-span-3 md:order-4 rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 animate-surface-enter">
                    <div className="flex items-center justify-between">
                      <h2 className="font-headline text-lg font-bold text-on-surface">
                        Team Published Projects ({leadTeamPublishedProjects.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => setMyExpandedSection(null)}
                        className="h-8 w-8 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center"
                        aria-label="Close list"
                      >
                        <MaterialIcon name="close" className="text-[17px]" />
                      </button>
                    </div>
                    {leadTeamPublishedProjects.length === 0 ? (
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
                          {leadTeamPublishedProjects.map((item) => {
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
                                      (leadGroup?.leadName === item.memberName ? leadGroup?.leadPhotoUrl : '')
                                    }
                                    initials={item.memberInitials}
                                    name={item.memberName}
                                    sizeClass="h-7 w-7"
                                    textClass="text-[11px]"
                                    style={{
                                      background: leadTheme.gradient,
                                      color: leadTheme.onPrimary || '#FFFFFF',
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

          {/* SCREEN 3B: JOBS */}
          {leadPage === 'jobs' && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface">
                    Jobs &amp; Trending Roles
                  </h1>
                  <p className="text-sm text-on-surface-variant mt-1">
                    Active posts automatically feed the student &apos;Trending in your
                    field&apos; panel
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button3D variant="neutral" onClick={() => setLeadPage('skills')}>
                    <MaterialIcon name="auto_stories" className="text-[17px]" />
                    Skills Catalog
                  </Button3D>
                  <Button3D bgColor={leadTheme.primary} onClick={() => openJobModal()}>
                    <MaterialIcon name="add" className="text-[18px]" />
                    Add Job Post
                  </Button3D>
                </div>
              </div>

              <div className="relative max-w-md">
                <MaterialIcon
                  name="search"
                  className="text-[18px] text-outline absolute left-3 top-1/2 -translate-y-1/2"
                />
                <input
                  type="search"
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                  placeholder="Search title, company, or skill..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-bright pl-9 pr-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5">
                {groupJobs.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-2xl bg-surface-bright border border-outline-variant p-3.5 sm:p-4 shadow-subtle flex flex-col justify-between gap-3.5 min-w-0"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="font-headline text-base font-bold text-on-surface">
                            {job.title}
                          </h2>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            {job.company} · {job.location}
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface-container-low text-on-surface-variant">
                          {job.type}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant leading-relaxed">
                        {job.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {job.skills.map((sk) => (
                          <span
                            key={sk}
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent-cyan-soft text-primary"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
                      <a
                        href={normalizeExternalUrl(job.link)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Apply link →
                      </a>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openJobModal(job)}
                          className="text-xs font-semibold text-on-surface-variant hover:text-primary"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteJobId(job.id)}
                          className="text-xs font-semibold text-error hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SCREEN 3C: SKILLS CATALOG */}
          {leadPage === 'skills' && (
            <div className="space-y-4 sm:space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                <div>
                  <h1 className="font-headline text-lg sm:text-2xl font-bold text-on-surface">
                    Skills Catalog
                  </h1>
                  <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5 sm:mt-1">
                    Manage skills tracked across your group
                  </p>
                </div>
                <Button3D bgColor={leadTheme.primary} onClick={() => setAddSkillOpen((o) => !o)}>
                  <MaterialIcon name="add" className="text-[18px]" />
                  Add Skill
                </Button3D>
              </div>

              {addSkillOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!skillForm.name.trim()) return;
                    addSkill(skillForm);
                    setSkillForm({ name: '', category: '', description: '' });
                    setAddSkillOpen(false);
                  }}
                  className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 animate-surface-enter"
                >
                  <h2 className="font-headline text-base font-bold text-on-surface">
                    Add New Skill
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={skillForm.name}
                      onChange={(e) =>
                        setSkillForm((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Skill name"
                      className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={skillForm.category}
                      onChange={(e) =>
                        setSkillForm((p) => ({ ...p, category: e.target.value }))
                      }
                      placeholder="Category (e.g., Frontend)"
                      className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    value={skillForm.description}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Short description (optional)"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddSkillOpen(false)}
                      className="px-3.5 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                    >
                      Save Skill
                    </button>
                  </div>
                </form>
              )}

              {groupSkills.length === 0 ? (
                <div className="rounded-xl bg-surface-bright border border-outline-variant p-6 text-center text-xs text-on-surface-variant">
                  No skills added to your catalog yet. Click &quot;Add Skill&quot; to create the first one.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-2.5">
                  {groupSkills.map((sk) => (
                    <div
                      key={sk.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedSkillForJobs(sk)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedSkillForJobs(sk);
                        }
                      }}
                      className="rounded-xl bg-surface-bright border border-outline-variant hover:border-primary/50 p-2.5 shadow-subtle flex flex-col justify-between gap-2 min-h-[76px] min-w-0 cursor-pointer transition"
                    >
                      <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-outline truncate">
                          {sk.category || 'Core'}
                        </span>
                        <h2 className="font-headline text-xs font-bold text-on-surface mt-0.5 leading-snug break-words">
                          {sk.name}
                        </h2>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteSkill(sk);
                          }}
                          aria-label={`Delete ${sk.name}`}
                          title="Delete skill"
                          className="text-on-surface-variant hover:text-error inline-flex items-center justify-center rounded p-0.5 transition"
                        >
                          <MaterialIcon name="delete" className="text-[16px]" />
                        </button>
                        <span className="text-[10px] font-semibold text-primary">
                          Jobs →
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SCREEN 3D: TASKS & EVIDENCE */}
          {leadPage === 'tasks' && (
            <div className="space-y-6 animate-surface-enter">
              {!selectedTask ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface">
                        Tasks
                      </h1>
                      <p className="text-sm text-on-surface-variant mt-1">
                        Click any task card to view member work
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCreateTaskOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
                    >
                      <MaterialIcon name="add_task" className="text-[18px]" />
                      Create Task / Test
                    </button>
                  </div>

                  {createTaskOpen && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!taskForm.title.trim()) return;
                        createTask(taskForm);
                        setTaskForm({
                          title: '',
                          type: 'Task',
                          dueDate: todayIso,
                          instructions: '',
                          linkedSkills: [],
                          requireEvidence: true,
                        });
                        setCreateTaskOpen(false);
                      }}
                      className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3.5 animate-surface-enter"
                    >
                      <h2 className="font-headline text-base font-bold text-on-surface">
                        New Task or Test
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          required
                          value={taskForm.title}
                          onChange={(e) =>
                            setTaskForm((p) => ({ ...p, title: e.target.value }))
                          }
                          placeholder="Title"
                          className="sm:col-span-1 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        />
                        <select
                          value={taskForm.type}
                          onChange={(e) =>
                            setTaskForm((p) => ({ ...p, type: e.target.value }))
                          }
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        >
                          <option value="Task">Task</option>
                          <option value="Test">Test</option>
                        </select>
                        <input
                          type="date"
                          required
                          min={todayIso}
                          value={taskForm.dueDate}
                          onChange={(e) =>
                            setTaskForm((p) => ({ ...p, dueDate: e.target.value }))
                          }
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        />
                      </div>
                      <textarea
                        rows={3}
                        required
                        value={taskForm.instructions}
                        onChange={(e) =>
                          setTaskForm((p) => ({ ...p, instructions: e.target.value }))
                        }
                        placeholder="Instructions for members..."
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                      <div>
                        <span className="block text-xs font-semibold text-on-surface mb-1.5">
                          Linked Skills
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {groupSkills.map((sk) => {
                            const checked = taskForm.linkedSkills.includes(sk.name);
                            return (
                              <button
                                key={sk.id}
                                type="button"
                                onClick={() =>
                                  setTaskForm((p) => ({
                                    ...p,
                                    linkedSkills: checked
                                      ? p.linkedSkills.filter((x) => x !== sk.name)
                                      : [...p.linkedSkills, sk.name],
                                  }))
                                }
                                className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${checked
                                  ? 'bg-primary text-on-primary border-primary'
                                  : 'bg-surface border-outline-variant text-on-surface-variant'
                                  }`}
                              >
                                {sk.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-on-surface">
                        <input
                          type="checkbox"
                          checked={taskForm.requireEvidence}
                          onChange={(e) =>
                            setTaskForm((p) => ({
                              ...p,
                              requireEvidence: e.target.checked,
                            }))
                          }
                        />
                        Require link or screenshot evidence
                      </label>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setCreateTaskOpen(false)}
                          className="px-3.5 py-2 rounded-lg border border-outline-variant text-xs font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                        >
                          Publish Task
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {groupTasks.map((task) => {
                      const subs = groupSubmissions.filter((s) => s.taskId === task.id);
                      const completedCount = subs.filter((s) =>
                        ['Completed', 'Approved', 'Submitted'].includes(s.status)
                      ).length;
                      const pendingCount = Math.max(0, groupMembers.length - completedCount);
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => setSelectedTaskId(task.id)}
                          className="text-left rounded-2xl bg-surface-bright border border-outline-variant p-5 shadow-subtle hover:border-primary/40 transition flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${task.type === 'Test'
                                  ? 'bg-secondary-container text-on-secondary-container'
                                  : 'bg-accent-cyan-soft text-primary'
                                  }`}
                              >
                                {task.type}
                              </span>
                              <span className="text-xs font-mono text-on-surface-variant tabular-nums">
                                Due {task.dueDate}
                              </span>
                            </div>
                            <h2 className="font-headline text-base font-bold text-on-surface">
                              {task.title}
                            </h2>
                            <p className="text-xs text-on-surface-variant line-clamp-2">
                              {task.instructions}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {task.linkedSkills.map((sk) => (
                                <span
                                  key={sk}
                                  className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-container-low text-on-surface-variant"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="pt-3 border-t border-outline-variant flex items-center justify-between text-xs">
                            <span className="text-on-surface-variant font-mono tabular-nums">
                              {completedCount} completed · {pendingCount} pending
                            </span>
                            <span className="font-semibold text-primary">
                              View progress →
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                /* TASK DETAIL VIEW */
                <div className="space-y-5 animate-surface-enter">
                  <button
                    type="button"
                    onClick={() => setSelectedTaskId(null)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    ← Back to Tasks
                  </button>

                  <div className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-accent-cyan-soft text-primary">
                        {selectedTask.type}
                      </span>
                      <span className="text-xs font-mono text-outline tabular-nums">
                        Due {selectedTask.dueDate}
                      </span>
                    </div>
                    <h1 className="font-headline text-xl font-bold text-on-surface">
                      {selectedTask.title}
                    </h1>
                    <p className="text-sm text-on-surface-variant">
                      {selectedTask.instructions}
                    </p>
                  </div>

                  {(() => {
                    const subs = groupSubmissions.filter(
                      (s) => s.taskId === selectedTask.id
                    );
                    const completedIds = new Set(subs.map((s) => s.studentId));
                    const pendingMembers = groupMembers.filter(
                      (m) => !completedIds.has(m.id)
                    );
                    return (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="font-headline text-base font-bold text-on-surface tabular-nums">
                            Member Status
                          </h2>
                          <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                            <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container">
                              {subs.length} Completed
                            </span>
                            <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container">
                              {pendingMembers.length} Pending
                            </span>
                          </div>
                        </div>

                        {subs.length === 0 ? (
                          <div className="rounded-xl bg-surface-bright border border-outline-variant p-6 text-sm text-on-surface-variant">
                            No members have completed this task yet.
                          </div>
                        ) : (
                          subs.map((sub) => (
                            <div
                              key={sub.id}
                              className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 shadow-subtle"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  <UserAvatar
                                    photoUrl={
                                      data.students.find((s) => s.id === sub.studentId || s.name === sub.studentName)?.photoUrl ||
                                      ''
                                    }
                                    initials={sub.studentInitials}
                                    name={sub.studentName}
                                    sizeClass="h-9 w-9"
                                    className="bg-primary text-white"
                                  />
                                  <div>
                                    <p className="text-sm font-bold text-on-surface">
                                      {sub.studentName}{' '}
                                      <span className="font-mono text-xs text-outline font-normal">
                                        {sub.version}
                                      </span>
                                    </p>
                                    <p className="text-xs text-outline font-mono tabular-nums">
                                      Completed {sub.submittedAt}
                                    </p>
                                  </div>
                                </div>
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-container text-on-success-container">
                                  Completed
                                </span>
                              </div>

                              {sub.notes && (
                                <p className="text-xs text-on-surface-variant">{sub.notes}</p>
                              )}

                              <div className="flex flex-wrap items-center gap-2">
                                {sub.link && (
                                  <a
                                    href={normalizeExternalUrl(sub.link)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-cyan-soft text-primary text-xs font-semibold hover:underline"
                                  >
                                    <MaterialIcon name="link" className="text-[15px]" />
                                    {sub.link}
                                  </a>
                                )}
                                {sub.images?.map((img, i) => (
                                  <span
                                    key={i}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-low text-xs text-on-surface font-mono"
                                  >
                                    <MaterialIcon name="image" className="text-[14px]" />
                                    {img.name} ({img.sizeKb} KB)
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))
                        )}

                        {pendingMembers.length > 0 && (
                          <div className="rounded-2xl bg-surface-bright border border-outline-variant p-4 space-y-2">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                              Pending Members ({pendingMembers.length})
                            </h3>
                            <div className="flex flex-wrap gap-2">
                              {pendingMembers.map((m) => (
                                <span
                                  key={m.id}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning-container/60 text-on-warning-container text-xs font-semibold"
                                >
                                  {m.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* SCREEN 3E: MEETUPS & TALKS */}
          {leadPage === 'meetups' && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface">
                    Meetups &amp; Talks
                  </h1>
                  <p className="text-sm text-on-surface-variant mt-1">
                    Manage group meetups on the calendar and approve talk requests for Admin
                  </p>
                </div>

                {leadMeetupsTab === 'meetups' && (
                  <button
                    type="button"
                    onClick={() => setNewMeetupOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
                  >
                    <MaterialIcon name="add" className="text-[18px]" />
                    New Meetup
                  </button>
                )}
                {leadMeetupsTab === 'talks' && (
                  <button
                    type="button"
                    onClick={() => setNewTalkOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
                  >
                    <MaterialIcon name="add" className="text-[18px]" />
                    New Talk
                  </button>
                )}
              </div>

              {/* 2 Segmented Tabs */}
              <div className="inline-flex flex-wrap max-w-full rounded-xl bg-surface-container-low p-1 border border-outline-variant gap-1">
                {[
                  { id: 'meetups', label: 'Meetups' },
                  { id: 'talks', label: `Talk Requests (${pendingTalksCount})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLeadMeetupsTab(t.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${leadMeetupsTab === t.id
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {leadMeetupsTab === 'meetups' && (
                <div className="space-y-5">
                  {newMeetupOpen && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!meetupForm.title.trim()) return;
                        if (!meetupForm.meetingLink.trim() && !meetupForm.location.trim()) {
                          showToast('Please enter a meeting link or a venue/location.', 'info');
                          return;
                        }
                        scheduleMeetup(meetupForm);
                        setMeetupForm({
                          title: '',
                          location: '',
                          date: todayIso,
                          time: '05:00 PM',
                          meetingLink: '',
                          linkEnabled: true,
                        });
                        setNewMeetupOpen(false);
                      }}
                      className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 animate-surface-enter"
                    >
                      <h2 className="font-headline text-base font-bold text-on-surface">
                        Schedule Group Meetup
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={meetupForm.title}
                          onChange={(e) =>
                            setMeetupForm((p) => ({ ...p, title: e.target.value }))
                          }
                          placeholder="Title *"
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          value={meetupForm.meetingLink}
                          onChange={(e) =>
                            setMeetupForm((p) => ({ ...p, meetingLink: e.target.value }))
                          }
                          placeholder="Meeting Link (e.g. meet.google.com/...)"
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        />
                        <input
                          type="date"
                          required
                          min={todayIso}
                          value={meetupForm.date}
                          onChange={(e) =>
                            setMeetupForm((p) => ({ ...p, date: e.target.value }))
                          }
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          required
                          value={meetupForm.time}
                          onChange={(e) =>
                            setMeetupForm((p) => ({ ...p, time: e.target.value }))
                          }
                          placeholder="Time (e.g., 05:00 PM or 17:30)"
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        />
                      </div>
                      <input
                        type="text"
                        required={!meetupForm.meetingLink.trim()}
                        value={meetupForm.location}
                        onChange={(e) =>
                          setMeetupForm((p) => ({ ...p, location: e.target.value }))
                        }
                        placeholder={
                          meetupForm.meetingLink.trim()
                            ? 'Venue / Location (optional when link is added)'
                            : 'Venue / Location (required when no link)'
                        }
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                      <label className="flex items-center gap-2 text-xs text-on-surface cursor-pointer">
                        <input
                          type="checkbox"
                          checked={meetupForm.linkEnabled}
                          onChange={(e) =>
                            setMeetupForm((p) => ({ ...p, linkEnabled: e.target.checked }))
                          }
                          className="rounded border-outline-variant"
                        />
                        <span>Enable meetup event now (sends notification to all team students)</span>
                      </label>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setNewMeetupOpen(false)}
                          className="px-3.5 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                        >
                          Schedule Meetup
                        </button>
                      </div>
                    </form>
                  )}

                  <GroupCalendar
                    meetups={groupMeetups}
                    talks={groupTalks}
                    isLead
                    onCopyLink={(url) => {
                      navigator.clipboard?.writeText(url).catch(() => { });
                      showToast('Meeting link copied.');
                    }}
                    onAddMeetupForDate={(dateStr) => {
                      if (dateStr < todayIso) {
                        showToast('Past dates cannot be scheduled.', 'error');
                        return;
                      }
                      setMeetupForm((p) => ({ ...p, date: dateStr }));
                      setNewMeetupOpen(true);
                    }}
                    onUpdateMeetup={updateMeetup}
                    onCancelMeetup={(id) => setConfirmCancelMeetupId(id)}
                  />
                </div>
              )}

              {leadMeetupsTab === 'talks' && (
                <div className="space-y-4">
                  {newTalkOpen && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!talkForm.topic.trim()) return;
                        createLeadTalk(talkForm);
                        setTalkForm({
                          topic: '',
                          preferredSpeaker: '',
                          reason: '',
                          proposedDate: '',
                        });
                        setNewTalkOpen(false);
                      }}
                      className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 animate-surface-enter"
                    >
                      <h2 className="font-headline text-base font-bold text-on-surface">
                        Add New Talk
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          required
                          value={talkForm.topic}
                          onChange={(e) =>
                            setTalkForm((p) => ({ ...p, topic: e.target.value }))
                          }
                          placeholder="Talk topic"
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          value={talkForm.preferredSpeaker}
                          onChange={(e) =>
                            setTalkForm((p) => ({
                              ...p,
                              preferredSpeaker: e.target.value,
                            }))
                          }
                          placeholder="Speaker"
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        />
                        <input
                          type="date"
                          min={todayIso}
                          value={talkForm.proposedDate}
                          onChange={(e) =>
                            setTalkForm((p) => ({ ...p, proposedDate: e.target.value }))
                          }
                          aria-label="Requested date"
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                        />
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={talkForm.reason}
                        onChange={(e) =>
                          setTalkForm((p) => ({ ...p, reason: e.target.value }))
                        }
                        placeholder="Why this talk helps the cohort..."
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setNewTalkOpen(false)}
                          className="px-3.5 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                        >
                          Send to Admin
                        </button>
                      </div>
                    </form>
                  )}

                  {sortedTalks.length === 0 ? (
                    <div className="rounded-xl bg-surface-bright border border-outline-variant p-6 text-center text-xs text-on-surface-variant">
                      No talk requests in your team yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {sortedTalks.map((t) => {
                        const isPending = t.status === 'Pending';
                        const voteCount = (t.votes || []).length;
                        const statusStyle =
                          t.status === 'Pending'
                            ? 'bg-warning-container text-on-warning-container'
                            : t.status === 'Scheduled' || t.status === 'Completed'
                              ? 'bg-success-container text-on-success-container'
                              : t.status === 'Lead approved'
                                ? 'bg-accent-cyan-soft text-primary'
                                : 'bg-error-container text-on-error-container';
                        return (
                          <div
                            key={t.id}
                            className="rounded-xl bg-surface-bright border border-outline-variant p-4 shadow-subtle flex flex-col justify-between gap-2.5 min-w-0"
                          >
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-headline text-sm font-bold text-on-surface leading-snug break-words">
                                  {t.topic}
                                  {t.preferredSpeaker ? ` — ${t.preferredSpeaker}` : ''}
                                </h3>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${statusStyle}`}
                                >
                                  {t.status}
                                </span>
                              </div>
                              <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-2">
                                {t.reason}
                              </p>
                              {(t.status === 'Scheduled' || t.status === 'Completed') &&
                                t.scheduledDate ? (
                                  <p className="text-[11px] font-mono text-on-surface-variant tabular-nums">
                                    {t.scheduledDate}
                                    {t.scheduledTime ? ` · ${t.scheduledTime}` : ''}
                                  </p>
                                ) : t.proposedDate ? (
                                  <p className="text-[11px] font-mono text-on-surface-variant tabular-nums">
                                    Requested date: {t.proposedDate}
                                  </p>
                                ) : null}
                            </div>

                            <div className="pt-2 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                {t.mandatory ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-purple-200 bg-purple-100 text-purple-800 text-[10px] font-bold shrink-0">
                                    <MaterialIcon name="campaign" className="text-[13px]" />
                                    Mandatory
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-outline-variant bg-surface text-xs font-bold font-mono tabular-nums text-on-surface shrink-0">
                                    <MaterialIcon name="arrow_upward" className="text-[14px] text-primary" />
                                    {voteCount}
                                  </span>
                                )}
                                <span className="text-[11px] text-outline truncate">
                                  {t.requesterName}
                                </span>
                              </div>

                              {isPending && (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reviewTalkRequest(t.id, 'reject', '', talkReviewNotes[t.id] || '')
                                    }
                                    className="px-2.5 py-1 rounded-lg border border-error text-error text-[11px] font-semibold hover:bg-error-container/40 transition"
                                  >
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reviewTalkRequest(t.id, 'approve', '', talkReviewNotes[t.id] || '')
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-primary text-on-primary text-[11px] font-semibold hover:opacity-90 transition"
                                  >
                                    Send to Admin
                                  </button>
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
            </div>
          )}

          {/* SCREEN 3F: TEAM PROGRESS */}
          {leadPage === 'progress' && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface">
                    Team Progress
                  </h1>
                  <p className="text-sm text-on-surface-variant mt-1">
                    Click any member to view their activity counts and submitted tasks with
                    links or evidence files
                  </p>
                </div>
                <Button3D
                  bgColor={leadTheme.primary}
                  className="shrink-0"
                  onClick={() => {
                    setAddMemberForm({ dno: '', name: '', email: '' });
                    setAddMemberOpen(true);
                  }}
                >
                  <MaterialIcon name="person_add" className="text-[17px]" />
                  Add Student
                </Button3D>
              </div>

              {inactiveMember && (
                <div className="rounded-xl border border-amber-300 bg-warning-container px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-on-warning-container">
                  <MaterialIcon name="lightbulb" className="text-[19px]" />
                  <span>
                    Gentle check-in idea: <strong>{inactiveMember.name}</strong>{' '}
                    hasn&apos;t submitted in 2+ weeks. Send a friendly note or invite them
                    to the next meetup.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                {groupMembers.map((mem) => {
                  const talksCount = groupTalks.filter(
                    (t) => t.requesterId === mem.id
                  ).length;
                  const tasksCount = groupSubmissions.filter(
                    (s) =>
                      s.studentId === mem.id ||
                      (mem.dno && s.studentDno === mem.dno)
                  ).length;
                  return (
                    <div
                      key={mem.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedMemberId(mem.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedMemberId(mem.id);
                        }
                      }}
                      className={`text-left rounded-xl bg-surface-bright border p-2.5 sm:p-3.5 shadow-subtle transition space-y-2 sm:space-y-2.5 min-w-0 w-full cursor-pointer ${selectedMemberId === mem.id
                        ? 'border-primary ring-2 ring-primary/15'
                        : 'border-outline-variant hover:border-primary/40'
                        }`}
                    >
                      <div className="flex items-start sm:items-center justify-between gap-1.5 sm:gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <UserAvatar
                            photoUrl={mem.photoUrl}
                            initials={mem.initials}
                            name={mem.name}
                            sizeClass="h-7 w-7 sm:h-8 sm:w-8"
                            textClass="text-[10px] sm:text-[11px]"
                            style={{
                              background: leadTheme.gradient,
                              color: leadTheme.onPrimary || '#FFFFFF',
                            }}
                          />
                          <div className="min-w-0">
                            <h2 className="font-headline text-xs sm:text-sm font-bold text-on-surface truncate">
                              {mem.name}
                            </h2>
                            <p className="text-[10px] sm:text-[11px] text-on-surface-variant truncate">
                              {mem.dno || mem.college}
                            </p>
                          </div>
                        </div>
                        <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-primary/10 text-[10px] sm:text-xs font-semibold text-primary shrink-0">
                          View →
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 sm:gap-2 pt-2 border-t border-outline-variant text-center">
                        <div className="rounded-lg bg-surface p-1 sm:p-1.5">
                          <span className="font-mono text-xs sm:text-sm font-bold text-on-surface tabular-nums block">
                            {talksCount}
                          </span>
                          <span className="text-[10px] text-outline">Talks</span>
                        </div>
                        <div className="rounded-lg bg-surface p-1 sm:p-1.5">
                          <span className="font-mono text-xs sm:text-sm font-bold text-on-surface tabular-nums block">
                            {tasksCount}
                          </span>
                          <span className="text-[10px] text-outline">Tasks</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-outline-variant">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditMemberError('');
                            setEditingMember(mem);
                            setEditMemberForm({
                              dno: mem.dno || '',
                              name: mem.name || '',
                              email: mem.email || '',
                            });
                          }}
                          className="rounded-lg border border-slate-300/80 bg-white text-slate-800 hover:bg-slate-50 py-1 px-2 text-[11px] font-semibold transition text-center"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRemovingMember(mem);
                          }}
                          className="rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 py-1 px-2 text-[11px] font-semibold transition text-center"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SCREEN 3G: GLOBAL WIKI */}
          {leadPage === 'wiki' && <GlobalWikiSection currentActor={leadActor} />}

          {/* SCREEN 3H: LEAD PROFILE */}
          {leadPage === 'profile' && (
            <div className="space-y-6 animate-surface-enter max-w-2xl">
              <div>
                <h1 className="font-headline text-2xl font-bold text-on-surface">
                  Team Lead Profile &amp; Security
                </h1>
                <p className="text-sm text-on-surface-variant">
                  Update your display name and Team Lead login password across devices
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setLeadProfError('');
                  setLeadProfSaved(false);
                  if (leadProfForm.newPassword) {
                    if (leadProfForm.newPassword.length < 4) {
                      setLeadProfError('New password must be at least 4 characters.');
                      return;
                    }
                    if (leadProfForm.newPassword !== leadProfForm.confirmPassword) {
                      setLeadProfError('New password and confirmation do not match.');
                      return;
                    }
                  }
                  const res = updateLeadProfile({
                    name: leadProfForm.name,
                    currentPassword: leadProfForm.currentPassword,
                    newPassword: leadProfForm.newPassword,
                  });
                  if (!res?.ok) {
                    setLeadProfError(res?.error || 'Could not update profile.');
                    return;
                  }
                  setLeadProfForm((prev) => ({
                    ...prev,
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: '',
                  }));
                  setLeadProfSaved(true);
                }}
                className="rounded-2xl bg-surface-bright border border-outline-variant p-6 shadow-subtle space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-variant">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      photoUrl={leadActor.photoUrl}
                      initials={(leadActor.name || 'TL')
                        .split(/\s+/)
                        .map((p) => p[0] || '')
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                      name={leadActor.name || 'Team Lead'}
                      sizeClass="h-14 w-14"
                      textClass="text-base"
                      roundedClass="rounded-2xl"
                      className="shadow-sm"
                      style={{
                        background: leadTheme.gradient,
                        color: leadTheme.onPrimary || '#FFFFFF',
                      }}
                    />
                    <div className="min-w-0">
                      <h2 className="font-headline text-base font-bold text-on-surface truncate">
                        {leadActor.name || 'Team Lead'}
                      </h2>
                      <p className="text-xs text-on-surface-variant font-mono">
                        D.No: {leadActor.dno || '—'} · Team Lead ({leadGroup?.name || 'Cohort'})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={leadPhotoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setLeadProfError('');
                        setLeadProfSaved(false);
                        try {
                          const dataUrl = await compressImageToAvatarDataUrl(file);
                          const res = await updateLeadProfile({ photoUrl: dataUrl });
                          if (!res?.ok) {
                            setLeadProfError(res?.error || 'Could not update photo.');
                          } else {
                            setLeadProfSaved(true);
                          }
                        } catch (err) {
                          setLeadProfError(err.message || 'Could not process image.');
                        }
                      }}
                    />
                    <Button3D
                      type="button"
                      variant="neutral"
                      size="sm"
                      onClick={() => leadPhotoInputRef.current?.click()}
                    >
                      <MaterialIcon name="photo_camera" className="text-[15px]" />
                      {leadActor.photoUrl ? 'Change Photo' : 'Upload Photo'}
                    </Button3D>
                    {leadActor.photoUrl && (
                      <Button3D
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={async () => {
                          setLeadProfError('');
                          setLeadProfSaved(false);
                          const res = await updateLeadProfile({ photoUrl: '' });
                          if (!res?.ok) {
                            setLeadProfError(res?.error || 'Could not remove photo.');
                          } else {
                            setLeadProfSaved(true);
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
                      value={leadProfForm.name}
                      onChange={(e) => {
                        setLeadProfForm((p) => ({ ...p, name: e.target.value }));
                        setLeadProfError('');
                        setLeadProfSaved(false);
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
                      value={leadActor.dno || ''}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm font-mono text-on-surface-variant cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-outline-variant space-y-3">
                  <div>
                    <h3 className="font-headline text-sm font-bold text-on-surface">
                      Change Lead Password
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      Leave blank if you only want to update your display name.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Current Lead Password
                    </label>
                    <div className="relative">
                      <input
                        type={showLeadCurrPass ? 'text' : 'password'}
                        value={leadProfForm.currentPassword}
                        onChange={(e) => {
                          setLeadProfForm((p) => ({ ...p, currentPassword: e.target.value }));
                          setLeadProfError('');
                          setLeadProfSaved(false);
                        }}
                        placeholder="Enter current Lead password to confirm changes"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 pr-9 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLeadCurrPass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                        aria-label="Toggle current password"
                      >
                        <MaterialIcon
                          name={showLeadCurrPass ? 'visibility_off' : 'visibility'}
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
                          type={showLeadNewPass ? 'text' : 'password'}
                          value={leadProfForm.newPassword}
                          onChange={(e) => {
                            setLeadProfForm((p) => ({ ...p, newPassword: e.target.value }));
                            setLeadProfError('');
                            setLeadProfSaved(false);
                          }}
                          placeholder="Min. 4 characters"
                          className="w-full rounded-lg border border-outline-variant bg-surface px-3 pr-9 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLeadNewPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                          aria-label="Toggle new password"
                        >
                          <MaterialIcon
                            name={showLeadNewPass ? 'visibility_off' : 'visibility'}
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
                          type={showLeadConfirmPass ? 'text' : 'password'}
                          value={leadProfForm.confirmPassword}
                          onChange={(e) => {
                            setLeadProfForm((p) => ({ ...p, confirmPassword: e.target.value }));
                            setLeadProfError('');
                            setLeadProfSaved(false);
                          }}
                          placeholder="Re-enter new password"
                          className="w-full rounded-lg border border-outline-variant bg-surface px-3 pr-9 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLeadConfirmPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                          aria-label="Toggle confirm password"
                        >
                          <MaterialIcon
                            name={showLeadConfirmPass ? 'visibility_off' : 'visibility'}
                            className="text-[17px]"
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {leadProfError && (
                  <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-semibold">
                    {leadProfError}
                  </div>
                )}

                {leadProfSaved && (
                  <div className="rounded-lg bg-success-container text-on-success-container px-3 py-2 text-xs font-semibold">
                    Profile updated.
                  </div>
                )}

                <div className="flex justify-end">
                  <Button3D
                    type="submit"
                    disabled={
                      leadProfForm.name.trim() === (leadActor.name || 'Team Lead').trim() &&
                      !leadProfForm.newPassword &&
                      !leadProfForm.confirmPassword &&
                      !leadProfForm.currentPassword
                    }
                  >
                    Save Profile &amp; Password
                  </Button3D>
                </div>
              </form>

              {leadGroup && (
                <div className="rounded-2xl bg-surface-bright border border-outline-variant p-5 sm:p-6 space-y-3">
                  <div>
                    <h2 className="font-headline text-base font-bold text-on-surface">
                      Team Color Customization
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Choose a color from the color wheel, hex code, or palette for {leadGroup.name}
                    </p>
                  </div>
                  <div className="rounded-xl border border-outline-variant bg-surface p-3 space-y-2.5">
                    <ColorWheelPicker
                      value={/^#[0-9a-f]{6}$/i.test(customHexInput || '') ? customHexInput : leadTheme.primary}
                      onChange={(hex) => {
                        setCustomHexInput(hex);
                        updateTeam(leadGroup.id, { themeColor: hex });
                      }}
                    />
                    <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-outline-variant">
                      <span className="text-[11px] font-semibold text-on-surface-variant">Hex:</span>
                      <input
                        type="text"
                        maxLength={7}
                        value={customHexInput || leadTheme.primary}
                        onChange={(e) => setCustomHexInput(e.target.value.toUpperCase())}
                        placeholder="#7C3AED"
                        aria-label="Hex color code"
                        className="w-28 rounded-lg border border-outline-variant bg-white px-2.5 py-1 text-xs font-mono uppercase"
                      />
                      <Button3D
                        size="sm"
                        bgColor={leadTheme.primary}
                        onClick={() => {
                          const raw = (customHexInput || leadTheme.primary || '').trim();
                          const withHash = raw.startsWith('#') ? raw : `#${raw}`;
                          if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(withHash)) {
                            const normalized = withHash.toUpperCase();
                            setCustomHexInput(normalized);
                            updateTeam(leadGroup.id, { themeColor: normalized });
                          } else {
                            showToast('Enter a valid hex code like #7C3AED.', 'info');
                          }
                        }}
                      >
                        Apply Hex
                      </Button3D>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ADD / EDIT JOB MODAL */}
      <ModalWrapper
        open={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        title={editingJobId ? 'Edit Job Post' : 'Add Job Post'}
        subtitle="Skill tags automatically sync with your group Skills Catalog"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveJob(jobForm, editingJobId);
            setJobModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Role Title</label>
            <input
              type="text"
              required
              value={jobForm.title}
              onChange={(e) => setJobForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Company</label>
              <input
                type="text"
                required
                value={jobForm.company}
                onChange={(e) => setJobForm((p) => ({ ...p, company: e.target.value }))}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Location</label>
              <input
                type="text"
                required
                value={jobForm.location}
                onChange={(e) => setJobForm((p) => ({ ...p, location: e.target.value }))}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={jobForm.type}
                onChange={(e) => setJobForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              >
                <option value="Internship">Internship</option>
                <option value="Full-time">Full-time</option>
                <option value="Fellowship">Fellowship</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Application Link
              </label>
              <input
                type="text"
                required
                value={jobForm.link}
                onChange={(e) => setJobForm((p) => ({ ...p, link: e.target.value }))}
                placeholder="e.g. careers.company.com or https://..."
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Short Description</label>
            <textarea
              rows={2}
              required
              value={jobForm.description}
              onChange={(e) =>
                setJobForm((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Skill Tags (comma-separated)
            </label>
            <input
              type="text"
              required
              value={jobForm.skillsText}
              onChange={(e) =>
                setJobForm((p) => ({ ...p, skillsText: e.target.value }))
              }
              placeholder="React & TypeScript, GraphQL, Docker"
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setJobModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
            >
              Save Job Post
            </button>
          </div>
        </form>
      </ModalWrapper>

      {/* CONFIRM DELETE JOB MODAL */}
      <ModalWrapper
        open={Boolean(confirmDeleteJobId)}
        onClose={() => setConfirmDeleteJobId(null)}
        title="Delete Job Post"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-on-surface-variant">
          This will permanently remove the job post from both Lead Jobs and the student
          Trending Roles panel.
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={() => setConfirmDeleteJobId(null)}
            className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              deleteJob(confirmDeleteJobId);
              setConfirmDeleteJobId(null);
            }}
            className="px-4 py-2 rounded-lg bg-error text-white text-xs font-semibold"
          >
            Delete
          </button>
        </div>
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

      {/* DELETE SKILL CONFIRM MODAL */}
      <ModalWrapper
        open={Boolean(confirmDeleteSkill)}
        onClose={() => setConfirmDeleteSkill(null)}
        title="Delete Skill"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-on-surface-variant">
            Delete <strong>{confirmDeleteSkill?.name}</strong> from your group&apos;s Skills Catalog?
          </p>
          <div className="flex justify-end gap-2">
            <Button3D variant="neutral" size="sm" onClick={() => setConfirmDeleteSkill(null)}>
              Cancel
            </Button3D>
            <Button3D
              variant="danger"
              size="sm"
              onClick={() => {
                if (confirmDeleteSkill) deleteSkill(confirmDeleteSkill.id);
                setConfirmDeleteSkill(null);
              }}
            >
              Delete
            </Button3D>
          </div>
        </div>
      </ModalWrapper>

      {/* CANCEL MEETUP CONFIRM MODAL */}
      <ModalWrapper
        open={Boolean(confirmCancelMeetupId)}
        onClose={() => setConfirmCancelMeetupId(null)}
        title="Delete Meetup"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-on-surface-variant">
            Are you sure you want to delete this scheduled meetup?
          </p>
          <div className="flex justify-end gap-2">
            <Button3D variant="neutral" size="sm" onClick={() => setConfirmCancelMeetupId(null)}>
              Cancel
            </Button3D>
            <Button3D
              variant="danger"
              size="sm"
              onClick={() => {
                cancelMeetup(confirmCancelMeetupId);
                setConfirmCancelMeetupId(null);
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
              return (j.groupId === leadGroupId || inSkills) && (inSkills || inText);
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

      {/* ADD STUDENT TO TEAM MODAL (Recommend from Student Management, no password shown) */}
      <ModalWrapper
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        title="Add Student to Team"
        subtitle={leadGroup?.name}
      >
        {(() => {
          const queryUpper = addMemberForm.dno.trim().toUpperCase();
          const queryLower = addMemberForm.dno.trim().toLowerCase();
          const exactDnoMatch = queryUpper
            ? (data.students || []).find(
              (s) => String(s.dno || '').trim().toUpperCase() === queryUpper
            )
            : null;
          const recommendations = queryUpper
            ? (data.students || [])
              .filter(
                (s) =>
                  String(s.dno || '').toUpperCase().includes(queryUpper) ||
                  String(s.name || '').toLowerCase().includes(queryLower)
              )
              .slice(0, 8)
            : [];
          const exactInTeam = Boolean(
            exactDnoMatch &&
            leadGroupId &&
            (exactDnoMatch.groupIds || []).includes(leadGroupId)
          );

          return (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!leadGroupId || exactInTeam) return;
                await addStudentToTeam(leadGroupId, {
                  dno: addMemberForm.dno,
                  name: addMemberForm.name,
                  email: addMemberForm.email,
                });
                setAddMemberForm({ dno: '', name: '', email: '' });
                setAddMemberOpen(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">
                  D.No or Student Name *
                </label>
                <input
                  type="text"
                  required
                  value={addMemberForm.dno}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setAddMemberForm({ dno: nextVal, name: '', email: '' });
                  }}
                  placeholder="Type D.No or name (e.g., 24UCS105)"
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                />

                {recommendations.length > 0 && (
                  <div className="mt-1.5 rounded-lg border border-outline-variant bg-surface p-1.5 space-y-1 max-h-48 overflow-y-auto">
                    <p className="px-2 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                      Recommended Students ({recommendations.length})
                    </p>
                    {recommendations.map((s) => {
                      const inTeam =
                        leadGroupId && (s.groupIds || []).includes(leadGroupId);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          disabled={inTeam}
                          onClick={async () => {
                            if (inTeam || !leadGroupId) return;
                            await addStudentToTeam(leadGroupId, {
                              dno: s.dno || '',
                              name: s.name || '',
                              email: s.email || '',
                            });
                            setAddMemberForm({ dno: '', name: '', email: '' });
                            setAddMemberOpen(false);
                          }}
                          className={`w-full text-left rounded-md border px-2.5 py-1.5 flex items-center justify-between gap-2 transition-colors ${inTeam
                            ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                            : 'bg-surface-bright hover:bg-purple-50 border-outline-variant hover:border-purple-300'
                            }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-on-surface truncate">
                              <span className="font-mono text-primary mr-1.5">
                                {s.dno || 'NO-DNO'}
                              </span>
                              {s.name}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${inTeam
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-purple-100 text-purple-700'
                              }`}
                          >
                            {inTeam ? 'In team' : 'Add'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {!exactInTeam && (
                <div>
                  <label className="block text-xs font-semibold mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={addMemberForm.name}
                    onChange={(e) =>
                      setAddMemberForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Or enter name if not in list"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddMemberOpen(false)}
                  className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold"
                >
                  Cancel
                </button>
                {!exactInTeam && (
                  <button
                    type="submit"
                    style={{
                      backgroundColor: leadTheme.primary,
                      color: leadTheme.onPrimary || '#FFFFFF',
                    }}
                    className="px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    Add Student
                  </button>
                )}
              </div>
            </form>
          );
        })()}
      </ModalWrapper>

      {/* EDIT TEAM STUDENT MODAL */}
      <ModalWrapper
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title="Edit Student"
        subtitle={leadGroup?.name || 'Update student details in your team'}
      >
        {editingMember && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (editMemberBusy) return;
              setEditMemberError('');
              setEditMemberBusy(true);
              try {
                const res = await addOrUpdateStudentUser({
                  id: editingMember.id,
                  dno: editMemberForm.dno,
                  name: editMemberForm.name,
                  email: editMemberForm.email,
                  groupIds: editingMember.groupIds || [leadGroupId],
                });
                if (!res?.ok) {
                  setEditMemberError(res?.error || 'Could not update student.');
                } else {
                  setEditingMember(null);
                }
              } finally {
                setEditMemberBusy(false);
              }
            }}
            className="space-y-3.5"
          >
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                D.No *
              </label>
              <input
                type="text"
                required
                value={editMemberForm.dno}
                onChange={(e) =>
                  setEditMemberForm((p) => ({ ...p, dno: e.target.value.toUpperCase() }))
                }
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={editMemberForm.name}
                onChange={(e) => setEditMemberForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Email (optional)
              </label>
              <input
                type="email"
                value={editMemberForm.email}
                onChange={(e) => setEditMemberForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
              />
            </div>
            {editMemberError && (
              <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-semibold">
                {editMemberError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button3D variant="neutral" size="sm" onClick={() => setEditingMember(null)}>
                Cancel
              </Button3D>
              <Button3D type="submit" size="sm" bgColor={leadTheme.primary} disabled={editMemberBusy}>
                {editMemberBusy ? 'Saving...' : 'Save Changes'}
              </Button3D>
            </div>
          </form>
        )}
      </ModalWrapper>

      {/* REMOVE TEAM STUDENT CONFIRM MODAL */}
      <ModalWrapper
        open={Boolean(removingMember)}
        onClose={() => setRemovingMember(null)}
        title="Remove Student from Team"
        subtitle={leadGroup?.name || 'Team roster'}
      >
        {removingMember && (
          <div className="space-y-4">
            <p className="text-sm text-on-surface-variant">
              Remove <strong className="text-on-surface">{removingMember.name}</strong> (
              <span className="font-mono">{removingMember.dno}</span>) from{' '}
              <strong className="text-on-surface">{leadGroup?.name}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <Button3D variant="neutral" size="sm" onClick={() => setRemovingMember(null)}>
                Cancel
              </Button3D>
              <Button3D
                variant="danger"
                size="sm"
                onClick={async () => {
                  await removeStudentFromTeam(removingMember.id, leadGroupId);
                  if (selectedMemberId === removingMember.id) setSelectedMemberId(null);
                  setRemovingMember(null);
                }}
              >
                Remove
              </Button3D>
            </div>
          </div>
        )}
      </ModalWrapper>

      {/* FIRST-LOGIN PASSWORD CHANGE GATE */}
      <ModalWrapper
        open={mustChangePassword}
        onClose={() => { }}
        title="Set Your New Password"
        subtitle="First login detected. Replace your temporary password to access your Team Lead dashboard."
        maxWidth="max-w-md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (leadPassBusy) return;
            setLeadPassError('');
            if (newLeadPass.length < 6) {
              setLeadPassError('New password must be at least 6 characters.');
              return;
            }
            if (newLeadPass !== confirmLeadPass) {
              setLeadPassError('Passwords do not match.');
              return;
            }
            setLeadPassBusy(true);
            try {
              const res = await changeLeadPassword(newLeadPass);
              if (!res?.ok) {
                setLeadPassError(res?.error || 'Could not update password.');
                return;
              }
              setNewLeadPass('');
              setConfirmLeadPass('');
            } finally {
              setLeadPassBusy(false);
            }
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newLeadPass}
              onChange={(e) => setNewLeadPass(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmLeadPass}
              onChange={(e) => setConfirmLeadPass(e.target.value)}
              placeholder="Repeat new password"
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          {leadPassError && (
            <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
              {leadPassError}
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={signOut}
              className="text-xs font-semibold text-on-surface-variant hover:text-error"
            >
              Sign out
            </button>
            <button
              type="submit"
              disabled={leadPassBusy}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold disabled:opacity-60"
            >
              {leadPassBusy ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </ModalWrapper>

      {/* MY TASK DETAIL MODAL (Lead My Tasks) */}
      <ModalWrapper
        open={Boolean(selectedMyTask)}
        onClose={() => setSelectedMyTask(null)}
        title={selectedMyTask?.title || ''}
        subtitle={selectedMyTask ? `Due ${selectedMyTask.dueDate}` : ''}
        maxWidth="max-w-xl"
      >
        {selectedMyTask && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent-cyan-soft text-primary">
                {selectedMyTask.type}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${selectedMyTask.studentStatus === 'Completed'
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
                  }`}
              >
                {selectedMyTask.studentStatus}
              </span>
            </div>

            <div className="rounded-xl border border-outline-variant bg-surface p-4 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-outline">
                Project Brief from Team Lead
              </h4>
              <p className="text-sm text-on-surface">{selectedMyTask.instructions}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(selectedMyTask.linkedSkills || []).map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent-cyan-soft text-primary"
                  >
                    {sk}
                  </span>
                ))}
              </div>
              {selectedMyTask.referenceLinks?.length > 0 && (
                <div className="pt-1">
                  {selectedMyTask.referenceLinks.map((url) => (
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

            {selectedMyTask.studentStatus === 'Completed' ? (
              <div className="rounded-xl bg-success-container text-on-success-container p-4 text-xs font-semibold space-y-1.5">
                <p>Completed — Your project submission has been recorded.</p>
                {selectedMyTask.submission?.link && (
                  <p className="font-normal break-all">
                    Submitted link:{' '}
                    <a
                      href={normalizeExternalUrl(selectedMyTask.submission.link)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline hover:opacity-80"
                    >
                      {selectedMyTask.submission.link}
                    </a>
                  </p>
                )}
                {selectedMyTask.submission?.images?.length > 0 && (
                  <p className="font-normal">
                    Submitted files:{' '}
                    {selectedMyTask.submission.images
                      .map((f) => `${f.name} (${f.sizeKb} KB)`)
                      .join(', ')}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleMySubmitEvidence} className="space-y-3">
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
                    onChange={handleMyImageUpload}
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

      {/* SHOWCASE YOUR BUILD MODAL (Lead My Tasks) */}
      <ModalWrapper
        open={showcaseOpen}
        onClose={() => setShowcaseOpen(false)}
        title="Showcase Your Build"
        subtitle="Share an independent project with your cohort"
      >
        <form onSubmit={handleMyPublishBuild} className="space-y-3.5">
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

      {/* MEMBER PROGRESS POPUP MODAL */}
      <ModalWrapper
        open={Boolean(selectedMember)}
        onClose={() => setSelectedMemberId(null)}
        title={selectedMember?.name || ''}
        subtitle={
          [selectedMember?.dno, selectedMember?.college, selectedMember?.year]
            .filter(Boolean)
            .join(' · ')
        }
        maxWidth="max-w-xl"
      >
        {selectedMember &&
          (() => {
            const memSubs = groupSubmissions.filter(
              (s) =>
                s.studentId === selectedMember.id ||
                (selectedMember.dno && s.studentDno === selectedMember.dno)
            );
            const memTalks = groupTalks.filter(
              (t) => t.requesterId === selectedMember.id
            ).length;

            return (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-xl bg-surface p-3 border border-outline-variant">
                    <span className="font-mono text-lg sm:text-xl font-bold text-on-surface tabular-nums block">
                      {memTalks}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      Talk Requests
                    </span>
                  </div>
                  <div className="rounded-xl bg-surface p-3 border border-outline-variant">
                    <span className="font-mono text-lg sm:text-xl font-bold text-on-surface tabular-nums block">
                      {memSubs.length}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      Tasks Submitted
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="font-headline text-sm font-bold text-on-surface">
                    Submitted Tasks
                  </h4>
                  {memSubs.length === 0 ? (
                    <p className="text-xs text-on-surface-variant">
                      No task submissions yet.
                    </p>
                  ) : (
                    memSubs.map((sub) => {
                      const taskObj = groupTasks.find((t) => t.id === sub.taskId);
                      return (
                        <div
                          key={sub.id}
                          className="rounded-xl border border-outline-variant bg-surface p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-on-surface break-words">
                              {taskObj?.title || 'Assigned Task'}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              {sub.link && (
                                <a
                                  href={sub.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs font-semibold text-primary hover:underline break-all"
                                >
                                  {sub.link}
                                </a>
                              )}
                              {sub.images?.map((img, i) => (
                                <span
                                  key={i}
                                  className="text-[11px] font-mono text-outline break-all"
                                >
                                  {img.name} ({img.sizeKb} KB)
                                </span>
                              ))}
                            </div>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-success-container text-on-success-container self-start sm:self-center shrink-0">
                            {['Completed', 'Approved', 'Submitted'].includes(sub.status)
                              ? 'Completed'
                              : sub.status}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}
      </ModalWrapper>

      <MobileBottomNav
        activeKey={leadPage}
        accentColor={leadTheme.primary}
        items={[
          { key: 'mytasks', label: 'My Tasks', icon: 'mytasks', onClick: () => setLeadPage('mytasks') },
          { key: 'progress', label: 'Team Progress', icon: 'progress', onClick: () => setLeadPage('progress') },
          { key: 'meetups', label: 'Hub', icon: 'hub', onClick: () => setLeadPage('meetups') },
          { key: 'profile', label: 'Profile', icon: 'profile', onClick: () => setLeadPage('profile') },
        ]}
      />
    </div>
  );
}
