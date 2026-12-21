import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { pickRandomTeamTheme } from '../data/teamThemes';
import { getMeetupTimeWindow } from '../components/SharedUI';
import {
  ADMIN_ACCOUNTS,
  ALL_TEAM_CATALOG,
  INITIAL_BUILDS,
  INITIAL_JOBS,
  INITIAL_MEETUPS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SKILLS,
  INITIAL_STUDENTS,
  INITIAL_SUBMISSIONS,
  INITIAL_TALKS,
  INITIAL_TASKS,
} from '../data/seedData';

const STORAGE_KEY = 'g2r2_folks_pwa_state_v7';
const LEGACY_APP_STATE_ID = 'default_cohort';

const ARRAY_COLLECTIONS = [
  { key: 'teams', prefix: 'team' },
  { key: 'students', prefix: 'student' },
  { key: 'skills', prefix: 'skill' },
  { key: 'tasks', prefix: 'task' },
  { key: 'submissions', prefix: 'submission' },
  { key: 'builds', prefix: 'build' },
  { key: 'jobs', prefix: 'job' },
  { key: 'meetups', prefix: 'meetup' },
  { key: 'talks', prefix: 'talk' },
  { key: 'notifications', prefix: 'notification' },
  { key: 'registrationLogs', prefix: 'registrationLog' },
];

const PREFIX_TO_COLLECTION = Object.fromEntries(
  ARRAY_COLLECTIONS.map((c) => [c.prefix, c.key])
);

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getIdTimestamp(id) {
  const match = String(id || '').match(/-(\d{10,})/);
  return match ? Number(match[1]) : 0;
}

function getInitials(name) {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'GF';
}

function buildDefaultAdminConfig() {
  const base = ADMIN_ACCOUNTS[0];
  return {
    id: base.id,
    name: base.name,
    username: base.username,
    email: base.email,
    password: base.password,
  };
}

function generateUniqueTeamCode(existingTeams = []) {
  const used = new Set(existingTeams.map((t) => String(t.teamCode || '').toUpperCase()));
  for (let i = 0; i < 40; i += 1) {
    const code = `TEAM-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    if (!used.has(code)) return code;
  }
  return `TEAM-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

export function getLocalTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeTalkStatus(talk, todayIso = getLocalTodayIso()) {
  if (!talk || typeof talk !== 'object') return talk;
  if (talk.status === 'Scheduled' && talk.scheduledDate && talk.scheduledDate < todayIso) {
    return { ...talk, status: 'Completed' };
  }
  return talk;
}

function buildDefaultState() {
  return {
    teams: ALL_TEAM_CATALOG.map((t) => ({ ...t, archived: false })),
    students: INITIAL_STUDENTS,
    skills: INITIAL_SKILLS,
    tasks: INITIAL_TASKS,
    submissions: INITIAL_SUBMISSIONS,
    builds: INITIAL_BUILDS,
    jobs: INITIAL_JOBS,
    meetups: INITIAL_MEETUPS,
    talks: INITIAL_TALKS,
    wikis: {},
    wikiProposals: [],
    notifications: INITIAL_NOTIFICATIONS,
    registrationLogs: [],
    adminConfig: buildDefaultAdminConfig(),
  };
}

function normalizeState(rawState) {
  const base = buildDefaultState();
  if (!rawState || typeof rawState !== 'object') return base;
  const next = { ...base };
  for (const { key } of ARRAY_COLLECTIONS) {
    next[key] = Array.isArray(rawState[key]) ? rawState[key] : base[key];
  }
  const todayIso = getLocalTodayIso();
  next.talks = (next.talks || []).map((t) => normalizeTalkStatus(t, todayIso));
  next.wikis = {};
  next.wikiProposals = [];
  next.adminConfig =
    rawState.adminConfig && typeof rawState.adminConfig === 'object'
      ? { ...base.adminConfig, ...rawState.adminConfig }
      : base.adminConfig;
  return next;
}

function parseRowKey(rowId) {
  const idx = String(rowId || '').indexOf(':');
  if (idx === -1) return null;
  return {
    prefix: rowId.slice(0, idx),
    entityId: rowId.slice(idx + 1),
  };
}

function rowsToState(rows) {
  const legacyRow = rows.find((r) => r.id === LEGACY_APP_STATE_ID);
  const state = legacyRow?.data && Array.isArray(legacyRow.data.teams)
    ? normalizeState(legacyRow.data)
    : buildDefaultState();

  const maps = {};
  for (const { key } of ARRAY_COLLECTIONS) {
    const map = new Map();
    for (const item of state[key]) {
      if (item?.id) map.set(item.id, item);
    }
    maps[key] = map;
  }
  const wikisMap = { ...(state.wikis || {}) };
  let adminConfig = state.adminConfig || buildDefaultAdminConfig();

  for (const row of rows) {
    if (!row || row.id === LEGACY_APP_STATE_ID) continue;
    if (row.id === 'adminConfig:default' && row.data?.item) {
      adminConfig = { ...adminConfig, ...row.data.item };
      continue;
    }
    const parsed = parseRowKey(row.id);
    if (!parsed) continue;
    const { prefix, entityId } = parsed;
    const payload = row.data;

    if (prefix === 'wiki') {
      if (payload?.deleted) {
        delete wikisMap[entityId];
      } else if (payload?.item) {
        wikisMap[entityId] = payload.item;
      }
      continue;
    }

    const colKey = PREFIX_TO_COLLECTION[prefix];
    if (!colKey) continue;
    const map = maps[colKey];
    if (payload?.deleted) {
      map.delete(entityId);
    } else if (payload?.item && payload.item.id) {
      map.set(payload.item.id, payload.item);
    }
  }

  const rebuilt = { wikis: wikisMap, adminConfig };
  const todayIso = getLocalTodayIso();
  for (const { key } of ARRAY_COLLECTIONS) {
    rebuilt[key] = Array.from(maps[key].values()).sort(
      (a, b) => getIdTimestamp(b.id) - getIdTimestamp(a.id)
    );
  }
  rebuilt.talks = (rebuilt.talks || []).map((t) => normalizeTalkStatus(t, todayIso));
  return rebuilt;
}

function computeChangedRows(prevData, nextData) {
  const rows = [];
  const nowIso = new Date().toISOString();
  const prev = normalizeState(prevData);
  const next = normalizeState(nextData);

  for (const { key, prefix } of ARRAY_COLLECTIONS) {
    const prevMap = new Map((prev[key] || []).map((item) => [item.id, item]));
    const nextMap = new Map((next[key] || []).map((item) => [item.id, item]));

    for (const [id, item] of nextMap.entries()) {
      const prevItem = prevMap.get(id);
      if (!prevItem || JSON.stringify(prevItem) !== JSON.stringify(item)) {
        rows.push({
          id: `${prefix}:${id}`,
          data: { kind: prefix, item },
          updated_at: nowIso,
        });
      }
    }

    for (const [id, prevItem] of prevMap.entries()) {
      if (!nextMap.has(id)) {
        rows.push({
          id: `${prefix}:${id}`,
          data: { kind: prefix, deleted: true, item: prevItem },
          updated_at: nowIso,
        });
      }
    }
  }

  const prevWikis = prev.wikis || {};
  const nextWikis = next.wikis || {};
  for (const groupId of Object.keys(nextWikis)) {
    if (
      !prevWikis[groupId] ||
      JSON.stringify(prevWikis[groupId]) !== JSON.stringify(nextWikis[groupId])
    ) {
      rows.push({
        id: `wiki:${groupId}`,
        data: { kind: 'wiki', groupId, item: nextWikis[groupId] },
        updated_at: nowIso,
      });
    }
  }
  for (const groupId of Object.keys(prevWikis)) {
    if (!nextWikis[groupId]) {
      rows.push({
        id: `wiki:${groupId}`,
        data: { kind: 'wiki', groupId, deleted: true },
        updated_at: nowIso,
      });
    }
  }

  if (
    next.adminConfig &&
    JSON.stringify(prev.adminConfig || {}) !== JSON.stringify(next.adminConfig)
  ) {
    rows.push({
      id: 'adminConfig:default',
      data: { kind: 'adminConfig', item: next.adminConfig },
      updated_at: nowIso,
    });
  }

  return rows;
}

function buildAllAppStateRows(stateData) {
  const next = normalizeState(stateData);
  const nowIso = new Date().toISOString();
  const rows = [];
  for (const { key, prefix } of ARRAY_COLLECTIONS) {
    for (const item of next[key] || []) {
      if (!item?.id) continue;
      rows.push({
        id: `${prefix}:${item.id}`,
        data: { kind: prefix, item },
        updated_at: nowIso,
      });
    }
  }
  for (const groupId of Object.keys(next.wikis || {})) {
    rows.push({
      id: `wiki:${groupId}`,
      data: { kind: 'wiki', groupId, item: next.wikis[groupId] },
      updated_at: nowIso,
    });
  }
  if (next.adminConfig) {
    rows.push({
      id: 'adminConfig:default',
      data: { kind: 'adminConfig', item: next.adminConfig },
      updated_at: nowIso,
    });
  }
  return rows;
}

function appendNotification(existingList, newNotif) {
  const list = Array.isArray(existingList) ? existingList : [];
  if (!newNotif || !newNotif.id) return list;
  const alreadyExists = list.some(
    (n) =>
      n.id === newNotif.id ||
      (newNotif.activityKey && n.activityKey && n.activityKey === newNotif.activityKey)
  );
  if (alreadyExists) return list;
  return [newNotif, ...list].slice(0, 100);
}

function applyRowToState(prevState, row, eventType = 'UPSERT') {
  if (!row || !row.id) return prevState;
  if (row.id === 'adminConfig:default' && row.data?.item) {
    return {
      ...prevState,
      adminConfig: { ...(prevState.adminConfig || buildDefaultAdminConfig()), ...row.data.item },
    };
  }
  if (row.id === LEGACY_APP_STATE_ID) {
    if (row.data && Array.isArray(row.data.teams)) {
      return normalizeState(row.data);
    }
    return prevState;
  }

  const parsed = parseRowKey(row.id);
  if (!parsed) return prevState;
  const { prefix, entityId } = parsed;
  const payload = row.data;
  const isDeleted = eventType === 'DELETE' || Boolean(payload?.deleted);

  if (prefix === 'wiki') {
    const nextWikis = { ...(prevState.wikis || {}) };
    if (isDeleted) {
      delete nextWikis[entityId];
    } else if (payload?.item) {
      nextWikis[entityId] = payload.item;
    }
    return { ...prevState, wikis: nextWikis };
  }

  const colKey = PREFIX_TO_COLLECTION[prefix];
  if (!colKey) return prevState;
  const list = prevState[colKey] || [];

  if (isDeleted) {
    return {
      ...prevState,
      [colKey]: list.filter((item) => item.id !== entityId),
    };
  }

  if (!payload?.item?.id) return prevState;
  const exists = list.some((item) => item.id === payload.item.id);
  const nextList = exists
    ? list.map((item) => (item.id === payload.item.id ? payload.item : item))
    : [payload.item, ...list].sort(
        (a, b) => getIdTimestamp(b.id) - getIdTimestamp(a.id)
      );

  return {
    ...prevState,
    [colKey]: nextList,
  };
}

function toLeadEmail(leadName) {
  const slug = String(leadName || 'lead')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return `${slug || 'lead'}@g2r2.edu`;
}

function isMissingTableError(err) {
  if (!err) return false;
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    /does not exist|Could not find the table/i.test(err.message || '')
  );
}

function studentToUserMgmtRow(student, nowIso = new Date().toISOString()) {
  const cleanDno = String(student?.dno || '').trim().toUpperCase();
  return {
    id: student.id,
    role: 'student',
    dno: cleanDno || null,
    username: null,
    name: String(student?.name || '').trim() || cleanDno || 'Student',
    password: String(student?.password || ''),
    email: String(student?.email || '').trim().toLowerCase(),
    college: student?.college || 'Cohort 2026',
    group_ids: Array.isArray(student?.groupIds) ? student.groupIds : [],
    updated_at: nowIso,
  };
}

function adminToUserMgmtRow(adminCfg, nowIso = new Date().toISOString()) {
  return {
    id: adminCfg?.id || 'admin-default',
    role: 'admin',
    dno: null,
    username: String(adminCfg?.username || 'admin').trim().toLowerCase(),
    name: String(adminCfg?.name || 'Program Admin').trim(),
    password: String(adminCfg?.password || ''),
    email: String(adminCfg?.email || 'admin@g2r2.edu').trim().toLowerCase(),
    college: 'Administration',
    group_ids: [],
    updated_at: nowIso,
  };
}

function userMgmtRowToStudent(row, existingStudent = null) {
  const cleanName = String(row?.name || existingStudent?.name || '').trim();
  const cleanDno = String(row?.dno || existingStudent?.dno || '').trim().toUpperCase();
  return {
    id: row.id,
    dno: cleanDno,
    name: cleanName,
    initials: existingStudent?.initials || getInitials(cleanName || cleanDno),
    photoUrl:
      row?.photo_url !== undefined && row?.photo_url !== null && row?.photo_url !== ''
        ? row.photo_url
        : existingStudent?.photoUrl || '',
    email: String(row?.email || existingStudent?.email || '').trim().toLowerCase(),
    password: String(row?.password ?? existingStudent?.password ?? ''),
    college: row?.college || existingStudent?.college || 'Cohort 2026',
    groupIds: Array.isArray(row?.group_ids)
      ? row.group_ids
      : existingStudent?.groupIds || [],
    lastActiveDaysAgo: existingStudent?.lastActiveDaysAgo ?? 0,
  };
}

async function syncUserManagementFromBatch(batch) {
  if (!isSupabaseConfigured || !supabase || !Array.isArray(batch) || batch.length === 0) {
    return;
  }
  const nowIso = new Date().toISOString();
  const upserts = [];
  const deleteIds = [];

  for (const row of batch) {
    if (!row?.id) continue;
    if (row.id === 'adminConfig:default' && row.data?.item) {
      upserts.push(adminToUserMgmtRow(row.data.item, row.updated_at || nowIso));
      continue;
    }
    if (row.id.startsWith('student:')) {
      const stuId = row.id.slice('student:'.length);
      if (row.data?.deleted) {
        if (stuId) deleteIds.push(stuId);
      } else if (row.data?.item?.id) {
        upserts.push(studentToUserMgmtRow(row.data.item, row.updated_at || nowIso));
      }
    }
  }

  if (upserts.length > 0) {
    const { error } = await supabase
      .from('user_management')
      .upsert(upserts, { onConflict: 'id' });
    if (error && !isMissingTableError(error)) {
      console.error('Supabase user_management upsert failed:', error.message);
    }
  }

  if (deleteIds.length > 0) {
    const { error } = await supabase
      .from('user_management')
      .delete()
      .in('id', deleteIds);
    if (error && !isMissingTableError(error)) {
      console.error('Supabase user_management delete failed:', error.message);
    }
  }
}

function loadState() {
  try {
    [
      'g2r2_folks_pwa_state_v1',
      'g2r2_folks_pwa_state_v2',
      'g2r2_folks_pwa_state_v3',
      STORAGE_KEY,
    ].forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
  return buildDefaultState();
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [data, setData] = useState(loadState);
  const [authRole, setAuthRole] = useState(() => {
    try {
      return localStorage.getItem('g2r2_auth_role') || null;
    } catch {
      return null;
    }
  });
  const [currentStudentId, setCurrentStudentId] = useState(() => {
    try {
      const val = localStorage.getItem('g2r2_student_id');
      return val && val !== 'null' ? val : null;
    } catch {
      return null;
    }
  });
  const [activeGroupId, setActiveGroupId] = useState(() => {
    try {
      const urlParam = new URLSearchParams(window.location.search).get('group');
      return urlParam || localStorage.getItem('g2r2_active_group') || null;
    } catch {
      return null;
    }
  });
  const initialIsWiki =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/wiki');
  const [wikiRoute, setWikiRoute] = useState(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/wiki')
      ? window.location.pathname
      : '/wiki'
  );
  const [studentPage, setStudentPage] = useState(initialIsWiki ? 'wiki' : 'overview');
  const [studentHubTab, setStudentHubTab] = useState('meetups');
  const [redirectNotice, setRedirectNotice] = useState(false);

  const [leadGroupId, setLeadGroupId] = useState(() => {
    try {
      const val = localStorage.getItem('g2r2_lead_group');
      return val && val !== 'null' ? val : null;
    } catch {
      return null;
    }
  });
  const [leadVerifiedTeamId, setLeadVerifiedTeamId] = useState(() => {
    try {
      const val = sessionStorage.getItem('g2r2_lead_verified_team');
      return val && val !== 'null' ? val : null;
    } catch {
      return null;
    }
  });
  const [leadPage, setLeadPage] = useState(initialIsWiki ? 'wiki' : 'mytasks');
  const [leadMeetupsTab, setLeadMeetupsTab] = useState('meetups');

  const [adminPage, setAdminPage] = useState(initialIsWiki ? 'wiki' : 'teams');
  const [adminHubTab, setAdminHubTab] = useState('calendar');

  const [toast, setToast] = useState(null);
  const [supabaseSyncStatus, setSupabaseSyncStatus] = useState(
    isSupabaseConfigured ? 'syncing' : 'disabled'
  );
  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [dbGroups, setDbGroups] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [allProfiles, setAllProfiles] = useState([]);

  const hasLoadedRemoteRef = useRef(false);
  const latestDataRef = useRef(data);
  const prevSnapshotRef = useRef(data);
  const pendingRowsRef = useRef(new Map());
  const flushTimerRef = useRef(null);
  const hydratePromiseRef = useRef(null);
  const inFlightIdsRef = useRef(new Set());
  const rlsAlertShownRef = useRef(false);

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    latestDataRef.current = data;
  }, [data]);

  const flushPendingRows = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return { ok: true };
    if (flushTimerRef.current) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }

    const entries = Array.from(pendingRowsRef.current.entries());
    if (entries.length === 0) {
      setSupabaseSyncStatus('synced');
      return { ok: true };
    }

    const batch = entries.map(([, row]) => row);
    const batchIds = entries.map(([id]) => id);
    batchIds.forEach((id) => {
      pendingRowsRef.current.delete(id);
      inFlightIdsRef.current.add(id);
    });

    setSupabaseSyncStatus('syncing');
    const { error } = await supabase.from('app_state').upsert(batch, {
      onConflict: 'id',
    });

    batchIds.forEach((id) => inFlightIdsRef.current.delete(id));

    if (error) {
      console.error('Supabase sync failed:', error.message);
      // Re-queue failed rows unless newer local edits superseded them
      entries.forEach(([id, row]) => {
        if (!pendingRowsRef.current.has(id)) {
          pendingRowsRef.current.set(id, row);
        }
      });
      setSupabaseSyncStatus('error');
      if (
        !rlsAlertShownRef.current &&
        (error.code === '42501' || /row-level security/i.test(error.message || ''))
      ) {
        rlsAlertShownRef.current = true;
        setToast({
          id: Date.now(),
          type: 'info',
          message:
            'Database sync blocked by Supabase RLS. Run supabase/migrations/003_app_state_public_sync.sql in Supabase SQL Editor.',
        });
      }
      return { ok: false, error: error.message };
    }

    rlsAlertShownRef.current = false;
    await syncUserManagementFromBatch(batch);
    if (pendingRowsRef.current.size > 0) {
      return flushPendingRows();
    }

    setSupabaseSyncStatus('synced');
    return { ok: true };
  }, []);

  const applyLocalChange = useCallback(
    (updater, { immediate = false } = {}) => {
      const prev = latestDataRef.current;
      const next = normalizeState(typeof updater === 'function' ? updater(prev) : updater);
      const changedRows = computeChangedRows(prevSnapshotRef.current, next);

      latestDataRef.current = next;
      prevSnapshotRef.current = next;
      setData(next);

      if (changedRows.length > 0 && isSupabaseConfigured && supabase) {
        changedRows.forEach((row) => pendingRowsRef.current.set(row.id, row));
        setSupabaseSyncStatus('syncing');

        if (hasLoadedRemoteRef.current) {
          if (immediate) {
            return flushPendingRows();
          }
          if (flushTimerRef.current) {
            window.clearTimeout(flushTimerRef.current);
          }
          flushTimerRef.current = window.setTimeout(() => {
            flushPendingRows();
          }, 80);
        }
      }

      return Promise.resolve({ ok: true });
    },
    [flushPendingRows]
  );

  const hydrateFromSupabase = useCallback(
    async ({ silent = false } = {}) => {
      if (!isSupabaseConfigured || !supabase) return latestDataRef.current;

      const task = (async () => {
        if (!silent) setSupabaseSyncStatus('syncing');
        const { data: rows, error } = await supabase
          .from('app_state')
          .select('id, data, updated_at');

        if (error) {
          console.error('Supabase fetch failed:', error.message);
          setSupabaseSyncStatus('error');
          hasLoadedRemoteRef.current = true;
          return latestDataRef.current;
        }

        let merged;
        if (!rows || rows.length === 0) {
          merged = normalizeState(latestDataRef.current);
          const seedRows = buildAllAppStateRows(merged);
          seedRows.forEach((row) => {
            if (!pendingRowsRef.current.has(row.id)) {
              pendingRowsRef.current.set(row.id, row);
            }
          });
        } else {
          merged = rowsToState(rows);
        }

        // Sync with dedicated public.user_management table (Admin + Students) when available
        const { data: umRows, error: umErr } = await supabase
          .from('user_management')
          .select('*');

        if (!umErr && Array.isArray(umRows)) {
          if (umRows.length === 0) {
            const seedUsers = [
              ...(merged.adminConfig ? [adminToUserMgmtRow(merged.adminConfig)] : []),
              ...(merged.students || []).map((s) => studentToUserMgmtRow(s)),
            ];
            if (seedUsers.length > 0) {
              const { error: seedUmErr } = await supabase
                .from('user_management')
                .upsert(seedUsers, { onConflict: 'id' });
              if (seedUmErr && !isMissingTableError(seedUmErr)) {
                console.error('Supabase user_management seed failed:', seedUmErr.message);
              }
            }
          } else {
            const umAdmin = umRows.find((r) => r.role === 'admin');
            if (umAdmin) {
              merged = {
                ...merged,
                adminConfig: {
                  ...(merged.adminConfig || buildDefaultAdminConfig()),
                  id: umAdmin.id || merged.adminConfig?.id || 'admin-default',
                  name: umAdmin.name || merged.adminConfig?.name || 'Program Admin',
                  username: umAdmin.username || merged.adminConfig?.username || 'admin',
                  email: umAdmin.email || merged.adminConfig?.email || 'admin@g2r2.edu',
                  password:
                    umAdmin.password !== undefined && umAdmin.password !== null
                      ? umAdmin.password
                      : merged.adminConfig?.password || 'admin123',
                },
              };
            } else if (merged.adminConfig) {
              await supabase
                .from('user_management')
                .upsert([adminToUserMgmtRow(merged.adminConfig)], { onConflict: 'id' });
            }

            const umStudentRows = umRows.filter((r) => r.role === 'student');
            if (umStudentRows.length > 0) {
              const existingById = new Map(
                (merged.students || []).map((s) => [s.id, s])
              );
              const syncedStudents = umStudentRows
                .map((row) => userMgmtRowToStudent(row, existingById.get(row.id) || null))
                .sort((a, b) => getIdTimestamp(b.id) - getIdTimestamp(a.id));
              merged = {
                ...merged,
                students: syncedStudents,
              };
            } else if ((merged.students || []).length > 0) {
              const backfillStudents = merged.students.map((s) => studentToUserMgmtRow(s));
              await supabase
                .from('user_management')
                .upsert(backfillStudents, { onConflict: 'id' });
            }
          }
        } else if (umErr && !isMissingTableError(umErr)) {
          console.error('Supabase user_management fetch failed:', umErr.message);
        }

        // Overlay any un-flushed local mutations so early offline/pre-load edits aren't lost
        for (const [, pendingRow] of pendingRowsRef.current.entries()) {
          merged = applyRowToState(merged, pendingRow, 'UPSERT');
        }

        latestDataRef.current = merged;
        prevSnapshotRef.current = merged;
        setData(merged);
        hasLoadedRemoteRef.current = true;

        if (pendingRowsRef.current.size > 0) {
          await flushPendingRows();
        } else {
          setSupabaseSyncStatus('synced');
        }

        return merged;
      })();

      hydratePromiseRef.current = task;
      return task;
    },
    [flushPendingRows]
  );

  const hydrateRelationalData = useCallback(async (userOverride = undefined) => {
    if (!isSupabaseConfigured || !supabase) return null;

    const activeUser =
      userOverride !== undefined
        ? userOverride
        : (await supabase.auth.getUser()).data?.user || null;

    setAuthUser(activeUser);

    const { data: groupsRows, error: groupsErr } = await supabase
      .from('groups')
      .select('*')
      .order('created_at', { ascending: false });

    if (!groupsErr && Array.isArray(groupsRows)) {
      setDbGroups(groupsRows);
    }

    if (!activeUser) {
      setProfile(null);
      setMemberships([]);
      setAllProfiles([]);
      return { user: null, profile: null, groups: groupsRows || [], memberships: [], profiles: [] };
    }

    const { data: ownProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', activeUser.id)
      .maybeSingle();

    const { data: memberRows } = await supabase
      .from('group_members')
      .select('*')
      .order('created_at', { ascending: false });

    const { data: visibleProfiles } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    setProfile(ownProfile || null);
    setMemberships(Array.isArray(memberRows) ? memberRows : []);
    setAllProfiles(Array.isArray(visibleProfiles) ? visibleProfiles : ownProfile ? [ownProfile] : []);

    return {
      user: activeUser,
      profile: ownProfile || null,
      groups: groupsRows || [],
      memberships: memberRows || [],
      profiles: visibleProfiles || [],
    };
  }, []);

  // Initial load + Realtime subscription + foreground refresh from Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    hydrateFromSupabase();
    hydrateRelationalData();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setAuthRole(null);
        setCurrentStudentId(null);
        setLeadGroupId(null);
      }
      hydrateRelationalData(session?.user || null);
    });

    const channel = supabase
      .channel('app_state_sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'app_state',
        },
        (payload) => {
          const row = payload.eventType === 'DELETE' ? payload.old : payload.new;
          if (!row?.id) return;
          if (pendingRowsRef.current.has(row.id) || inFlightIdsRef.current.has(row.id)) {
            return;
          }
          const next = applyRowToState(latestDataRef.current, row, payload.eventType);
          latestDataRef.current = next;
          prevSnapshotRef.current = next;
          setData(next);
          setSupabaseSyncStatus('synced');
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'groups' },
        () => hydrateRelationalData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_members' },
        () => hydrateRelationalData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => hydrateRelationalData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_management' },
        (payload) => {
          const row = payload.eventType === 'DELETE' ? payload.old : payload.new;
          if (!row?.id) return;
          const prev = latestDataRef.current;
          let next = prev;
          if (row.role === 'admin' && payload.eventType !== 'DELETE') {
            const nextCfg = {
              ...(prev.adminConfig || buildDefaultAdminConfig()),
              id: row.id || prev.adminConfig?.id || 'admin-default',
              name: row.name || prev.adminConfig?.name || 'Program Admin',
              username: row.username || prev.adminConfig?.username || 'admin',
              email: row.email || prev.adminConfig?.email || 'admin@g2r2.edu',
              password:
                row.password !== undefined && row.password !== null
                  ? row.password
                  : prev.adminConfig?.password || 'admin123',
            };
            if (JSON.stringify(nextCfg) === JSON.stringify(prev.adminConfig)) return;
            next = { ...prev, adminConfig: nextCfg };
          } else if (row.role === 'student' || payload.eventType === 'DELETE') {
            if (payload.eventType === 'DELETE') {
              const filtered = (prev.students || []).filter((s) => s.id !== row.id);
              if (filtered.length === (prev.students || []).length) return;
              next = { ...prev, students: filtered };
            } else {
              const existing = (prev.students || []).find((s) => s.id === row.id) || null;
              const updatedStu = userMgmtRowToStudent(row, existing);
              if (existing && JSON.stringify(updatedStu) === JSON.stringify(existing)) return;
              const nextStudents = existing
                ? prev.students.map((s) => (s.id === row.id ? updatedStu : s))
                : [updatedStu, ...(prev.students || [])].sort(
                    (a, b) => getIdTimestamp(b.id) - getIdTimestamp(a.id)
                  );
              next = { ...prev, students: nextStudents };
            }
          }
          if (next !== prev) {
            latestDataRef.current = next;
            prevSnapshotRef.current = next;
            setData(next);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          hydrateFromSupabase({ silent: true });
          hydrateRelationalData();
        }
      });

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        hydrateFromSupabase({ silent: true });
        hydrateRelationalData();
      }
    };
    const onOnlineRefresh = () => {
      hydrateFromSupabase({ silent: true });
      hydrateRelationalData();
    };

    const syncInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        hydrateFromSupabase({ silent: true });
      }
    }, 30000);

    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);
    window.addEventListener('online', onOnlineRefresh);

    return () => {
      if (flushTimerRef.current) {
        window.clearTimeout(flushTimerRef.current);
      }
      window.clearInterval(syncInterval);
      authListener?.subscription?.unsubscribe();
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
      window.removeEventListener('online', onOnlineRefresh);
      supabase.removeChannel(channel);
    };
  }, [hydrateFromSupabase, hydrateRelationalData]);

  useEffect(() => {
    try {
      if (authRole) localStorage.setItem('g2r2_auth_role', authRole);
      else localStorage.removeItem('g2r2_auth_role');
    } catch {
      // ignore
    }
  }, [authRole]);

  useEffect(() => {
    try {
      if (currentStudentId) localStorage.setItem('g2r2_student_id', currentStudentId);
      else localStorage.removeItem('g2r2_student_id');
    } catch {
      // ignore
    }
  }, [currentStudentId]);

  useEffect(() => {
    try {
      if (leadGroupId) localStorage.setItem('g2r2_lead_group', leadGroupId);
      else localStorage.removeItem('g2r2_lead_group');
    } catch {
      // ignore
    }
  }, [leadGroupId]);

  useEffect(() => {
    try {
      if (leadVerifiedTeamId) {
        sessionStorage.setItem('g2r2_lead_verified_team', leadVerifiedTeamId);
      } else {
        sessionStorage.removeItem('g2r2_lead_verified_team');
      }
    } catch {
      // ignore
    }
  }, [leadVerifiedTeamId]);

  useEffect(() => {
    try {
      if (activeGroupId) {
        localStorage.setItem('g2r2_active_group', activeGroupId);
        const url = new URL(window.location.href);
        url.searchParams.set('group', activeGroupId);
        window.history.replaceState({}, '', url.toString());
      } else {
        localStorage.removeItem('g2r2_active_group');
        const url = new URL(window.location.href);
        url.searchParams.delete('group');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore
    }
  }, [activeGroupId]);

  // Automatically mark past-date Scheduled TalkUps as Completed
  useEffect(() => {
    const todayIso = getLocalTodayIso();
    const hasExpiredScheduled = (data.talks || []).some(
      (t) => t.status === 'Scheduled' && t.scheduledDate && t.scheduledDate < todayIso
    );
    if (!hasExpiredScheduled) return;
    applyLocalChange(
      (prev) => ({
        ...prev,
        talks: (prev.talks || []).map((t) => normalizeTalkStatus(t, todayIso)),
      }),
      { immediate: true }
    );
  }, [data.talks]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const showToast = (message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  };

  const promptInstall = async () => {
    if (!deferredPrompt) {
      showToast('Use browser menu â†’ "Install app" or "Add to Home Screen".', 'info');
      return;
    }
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      showToast('The EagleX installed as a standalone app.');
    }
    setDeferredPrompt(null);
  };

  const notifViewerKey = useMemo(() => {
    if (authRole === 'admin') {
      return profile?.user_id || data.adminConfig?.id || 'admin';
    }
    if (authRole === 'lead') {
      return profile?.user_id || leadGroupId || 'lead';
    }
    return profile?.user_id || currentStudentId || 'student';
  }, [authRole, profile?.user_id, data.adminConfig?.id, leadGroupId, currentStudentId]);

  const [localReadNotifIds, setLocalReadNotifIds] = useState([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`g2r2_read_notifs_${notifViewerKey}`);
      const parsed = raw ? JSON.parse(raw) : [];
      setLocalReadNotifIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setLocalReadNotifIds([]);
    }
  }, [notifViewerKey]);

  const normalizedNotifications = useMemo(() => {
    const readSet = new Set(localReadNotifIds);
    const taskIds = new Set((data.tasks || []).map((t) => t.id));
    const meetupIds = new Set((data.meetups || []).map((m) => m.id));
    const talkIds = new Set((data.talks || []).map((t) => t.id));
    return (data.notifications || [])
      .filter((n) => {
        if (n.taskId && !taskIds.has(n.taskId)) return false;
        if (n.meetupId && !meetupIds.has(n.meetupId)) return false;
        if (n.talkId && !talkIds.has(n.talkId)) return false;
        return true;
      })
      .map((n) => {
        const readBy = Array.isArray(n.readBy) ? n.readBy : [];
        const isRead = Boolean(n.read) || readSet.has(n.id) || readBy.includes(notifViewerKey);
        return { ...n, read: isRead, readBy };
      });
  }, [data.notifications, data.tasks, data.meetups, data.talks, localReadNotifIds, notifViewerKey]);

  const mergedData = useMemo(() => {
    if (!isSupabaseConfigured) {
      return { ...data, notifications: normalizedNotifications };
    }

    const profilesById = new Map(allProfiles.map((p) => [p.user_id, p]));
    const existingTeamsById = new Map((data.teams || []).map((t) => [t.id, t]));
    const teamsMap = new Map(existingTeamsById);

    dbGroups.forEach((g) => {
      const existing = existingTeamsById.get(g.group_id);
      const leadProf = g.lead_user_id ? profilesById.get(g.lead_user_id) : null;
      teamsMap.set(g.group_id, {
        ...(existing || {}),
        id: g.group_id,
        name: g.group_name,
        description: g.group_description || '',
        leadUserId: g.lead_user_id || null,
        leadName: leadProf?.full_name || existing?.leadName || 'Unassigned',
        leadEmail: leadProf?.email || existing?.leadEmail || '',
        icon: g.icon || existing?.icon || 'groups',
        progress: g.progress ?? existing?.progress ?? 0,
        archived: Boolean(g.archived),
      });
    });

    const existingStudentsById = new Map((data.students || []).map((s) => [s.id, s]));
    const studentsMap = new Map(existingStudentsById);

    const activeGroupsByUser = new Map();
    memberships.forEach((m) => {
      if (m.status === 'active' && m.membership_role === 'member') {
        const list = activeGroupsByUser.get(m.user_id) || [];
        if (!list.includes(m.group_id)) list.push(m.group_id);
        activeGroupsByUser.set(m.user_id, list);
      }
    });

    allProfiles
      .filter((p) => p.role === 'student')
      .forEach((p) => {
        const existing = existingStudentsById.get(p.user_id);
        studentsMap.set(p.user_id, {
          ...(existing || {}),
          id: p.user_id,
          name: p.full_name || existing?.name || p.email,
          initials: p.initials || getInitials(p.full_name || p.email),
          email: p.email,
          college: p.college || existing?.college || 'Cohort 2026',
          groupIds: activeGroupsByUser.get(p.user_id) || [],
          lastActiveDaysAgo: existing?.lastActiveDaysAgo ?? 0,
        });
      });

    return {
      ...data,
      skills: data.skills || [],
      tasks: data.tasks || [],
      submissions: data.submissions || [],
      builds: data.builds || [],
      jobs: data.jobs || [],
      meetups: data.meetups || [],
      talks: data.talks || [],
      notifications: normalizedNotifications,
      registrationLogs: data.registrationLogs || [],
      wikis: data.wikis || {},
      wikiProposals: data.wikiProposals || [],
      teams: Array.from(teamsMap.values()),
      students: Array.from(studentsMap.values()),
    };
  }, [data, dbGroups, allProfiles, memberships, normalizedNotifications]);

  const currentStudent = useMemo(() => {
    if (profile && profile.role === 'student') {
      const fromList = mergedData.students.find((s) => s.id === profile.user_id);
      if (fromList) return fromList;
      return {
        id: profile.user_id,
        name: profile.full_name || profile.email,
        initials: profile.initials || getInitials(profile.full_name || profile.email),
        email: profile.email,
        college: profile.college || 'Cohort 2026',
        groupIds: memberships
          .filter((m) => m.user_id === profile.user_id && m.status === 'active')
          .map((m) => m.group_id),
        lastActiveDaysAgo: 0,
      };
    }
    const fromStudents = mergedData.students.find((s) => s.id === currentStudentId);
    if (fromStudents) return fromStudents;
    const leadTeam = mergedData.teams.find(
      (t) => !t.archived && t.leadId === currentStudentId
    );
    if (leadTeam) {
      return {
        id: leadTeam.leadId,
        dno: leadTeam.leadDno || '',
        name: leadTeam.leadName || 'Team Lead',
        initials: getInitials(leadTeam.leadName || 'TL'),
        photoUrl: leadTeam.leadPhotoUrl || '',
        email: leadTeam.leadEmail || '',
        college: 'Cohort 2026',
        groupIds: [],
        lastActiveDaysAgo: 0,
      };
    }
    return null;
  }, [mergedData.students, mergedData.teams, currentStudentId, profile, memberships]);

  const studentGroups = useMemo(() => {
    if (isSupabaseConfigured && authUser && profile?.role === 'student') {
      const activeIds = new Set(
        memberships
          .filter((m) => m.user_id === authUser.id && m.status === 'active')
          .map((m) => m.group_id)
      );
      return mergedData.teams.filter((t) => !t.archived && activeIds.has(t.id));
    }
    const ids = currentStudent?.groupIds || [];
    return mergedData.teams.filter((t) => !t.archived && ids.includes(t.id));
  }, [mergedData.teams, currentStudent, authUser, profile, memberships]);

  const pendingStudentGroups = useMemo(() => {
    if (!authUser) return [];
    const pendingIds = new Set(
      memberships
        .filter((m) => m.user_id === authUser.id && m.status === 'pending')
        .map((m) => m.group_id)
    );
    return mergedData.teams.filter((t) => !t.archived && pendingIds.has(t.id));
  }, [mergedData.teams, authUser, memberships]);

  const rejectedStudentGroups = useMemo(() => {
    if (!authUser) return [];
    const rejectedIds = new Set(
      memberships
        .filter((m) => m.user_id === authUser.id && m.status === 'rejected')
        .map((m) => m.group_id)
    );
    return mergedData.teams.filter((t) => !t.archived && rejectedIds.has(t.id));
  }, [mergedData.teams, authUser, memberships]);

  const activeGroup = useMemo(() => {
    const found = mergedData.teams.find((t) => t.id === activeGroupId && !t.archived) || null;
    if (!found) return null;
    if (authRole === 'student' && isSupabaseConfigured && authUser) {
      const hasActive = studentGroups.some((g) => g.id === found.id);
      return hasActive ? found : null;
    }
    return found;
  }, [mergedData.teams, activeGroupId, authRole, authUser, studentGroups]);

  const leadGroup = useMemo(
    () => mergedData.teams.find((t) => t.id === leadGroupId && !t.archived) || null,
    [mergedData.teams, leadGroupId]
  );

  const doesStudentMatchTeamLead = (team, student) => {
    if (!team || team.archived || !student) return false;
    const stuDno = String(student.dno || '').trim().toUpperCase();
    const leadDno = String(team.leadDno || '').trim().toUpperCase();
    if (stuDno && leadDno) return stuDno === leadDno;
    const stuEmail = String(student.email || '').trim().toLowerCase();
    const leadEmail = String(team.leadEmail || '').trim().toLowerCase();
    if (stuEmail && leadEmail && stuEmail === leadEmail) return true;
    const stuName = String(student.name || '').trim().toLowerCase();
    const leadName = String(team.leadName || '').trim().toLowerCase();
    return Boolean(stuName && leadName && stuName === leadName);
  };

  const ledTeamForStudent = useMemo(() => {
    if (!currentStudent) return null;
    return mergedData.teams.find((t) => doesStudentMatchTeamLead(t, currentStudent)) || null;
  }, [mergedData.teams, currentStudent]);

  const linkedStudentForLead = useMemo(() => {
    if (!leadGroup) return null;
    return mergedData.students.find((s) => doesStudentMatchTeamLead(leadGroup, s)) || null;
  }, [mergedData.students, leadGroup]);

  const leadMemberTeams = useMemo(() => {
    const ids = linkedStudentForLead?.groupIds || [];
    return mergedData.teams.filter((t) => !t.archived && ids.includes(t.id));
  }, [mergedData.teams, linkedStudentForLead]);

  // Auth Actions
  const registerStudent = async ({ fullName, email, password, primaryTeamId, secondaryTeamId }) => {
    const cleanName = fullName.trim();
    const cleanSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.') || 'student';
    const studentEmail = String(email || '').trim().toLowerCase() || `${cleanSlug}@g2r2.edu`;

    if (isSupabaseConfigured && supabase) {
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: studentEmail,
        password: String(password || ''),
        options: {
          data: {
            full_name: cleanName,
            primary_team_id: primaryTeamId || '',
            secondary_team_id:
              secondaryTeamId && secondaryTeamId !== 'none' && secondaryTeamId !== primaryTeamId
                ? secondaryTeamId
                : '',
          },
        },
      });

      if (signUpErr) {
        return { ok: false, error: signUpErr.message };
      }

      const createdUser = signUpData?.user;
      if (!createdUser) {
        return { ok: false, error: 'Could not create student account.' };
      }

      if (!signUpData.session) {
        showToast('Account created! Please check your email to confirm before signing in.', 'info');
        return { ok: true, requiresEmailConfirmation: true };
      }

      const rel = await hydrateRelationalData(createdUser);
      await hydrateFromSupabase({ silent: true });

      const activeIds = (rel?.memberships || [])
        .filter((m) => m.user_id === createdUser.id && m.status === 'active')
        .map((m) => m.group_id);

      const newStudent = {
        id: createdUser.id,
        name: cleanName,
        initials: getInitials(cleanName),
        email: studentEmail,
        college: 'Cohort 2026',
        groupIds: activeIds,
        lastActiveDaysAgo: 0,
      };

      const requestedTeams = [];
      if (primaryTeamId) requestedTeams.push(primaryTeamId);
      if (secondaryTeamId && secondaryTeamId !== 'none' && secondaryTeamId !== primaryTeamId) {
        requestedTeams.push(secondaryTeamId);
      }

      await applyLocalChange(
        (prev) => ({
          ...prev,
          students: [newStudent, ...prev.students.filter((s) => s.id !== createdUser.id)],
          registrationLogs: [
            {
              id: makeId('reg'),
              name: newStudent.name,
              teams: requestedTeams,
              createdAt: new Date().toISOString(),
            },
            ...prev.registrationLogs,
          ],
        }),
        { immediate: true }
      );

      setCurrentStudentId(createdUser.id);
      if (activeIds.length === 1) {
        setActiveGroupId(activeIds[0]);
        setStudentPage('tasks');
      } else {
        setActiveGroupId(null);
        setStudentPage('overview');
      }
      setAuthRole('student');
      showToast('Account created! Your team membership request is pending Admin approval.');
      return { ok: true };
    }

    const existing = latestDataRef.current.students.find(
      (s) => s.email?.trim().toLowerCase() === studentEmail
    );
    if (existing) {
      return {
        ok: false,
        error: 'An account with this email already exists. Please sign in instead.',
      };
    }

    const id = makeId('stu');
    const groupIds = [];
    if (primaryTeamId) groupIds.push(primaryTeamId);
    if (secondaryTeamId && secondaryTeamId !== 'none' && secondaryTeamId !== primaryTeamId) {
      groupIds.push(secondaryTeamId);
    }

    const newStudent = {
      id,
      name: cleanName,
      initials: getInitials(cleanName),
      email: studentEmail,
      password: password || '',
      college: 'Member',
      groupIds,
      lastActiveDaysAgo: 0,
    };

    const syncRes = await applyLocalChange(
      (prev) => ({
        ...prev,
        students: [newStudent, ...prev.students],
        registrationLogs: [
          {
            id: makeId('reg'),
            name: newStudent.name,
            teams: groupIds,
            createdAt: new Date().toISOString(),
          },
          ...prev.registrationLogs,
        ],
      }),
      { immediate: true }
    );

    if (!syncRes.ok) {
      return {
        ok: false,
        error: `Could not save account to database (${syncRes.error}). Please check Supabase connection.`,
      };
    }

    setCurrentStudentId(id);
    if (groupIds.length === 1) {
      setActiveGroupId(groupIds[0]);
      setStudentPage('tasks');
    } else {
      setActiveGroupId(null);
      setStudentPage('overview');
    }
    setAuthRole('student');
    showToast('Account created and saved to cohort database.');
    return { ok: true };
  };

  const matchCredentials = (stateSnapshot, ident, pass) => {
    const adminCandidates = [
      ...(stateSnapshot.adminConfig ? [stateSnapshot.adminConfig] : []),
      ...ADMIN_ACCOUNTS.filter(
        (a) =>
          !stateSnapshot.adminConfig ||
          (a.id !== stateSnapshot.adminConfig.id &&
            a.username?.toLowerCase() !== stateSnapshot.adminConfig.username?.toLowerCase() &&
            a.email?.toLowerCase() !== stateSnapshot.adminConfig.email?.toLowerCase())
      ),
    ];
    const adminMatch = adminCandidates.find(
      (a) =>
        (a.username?.toLowerCase() === ident ||
          a.name?.trim().toLowerCase() === ident ||
          a.email?.toLowerCase() === ident) &&
        a.password === pass
    );
    if (adminMatch) return { type: 'admin', account: adminMatch };

    const normalizedPass = String(pass || '').trim().toLowerCase();

    const leadMatch = stateSnapshot.teams.find(
      (t) =>
        !t.archived &&
        ((t.leadDno && t.leadDno.trim().toLowerCase() === ident) ||
          t.leadName?.trim().toLowerCase() === ident ||
          t.leadEmail?.toLowerCase() === ident) &&
        (t.temporaryPassword
          ? t.temporaryPassword === pass
          : Boolean(t.leadDno && normalizedPass === t.leadDno.trim().toLowerCase()))
    );
    if (leadMatch) return { type: 'lead', team: leadMatch };

    const studentMatch = stateSnapshot.students.find(
      (s) =>
        ((s.dno && s.dno.trim().toLowerCase() === ident) ||
          s.name?.trim().toLowerCase() === ident ||
          s.email?.trim().toLowerCase() === ident) &&
        (s.password
          ? s.password === pass
          : Boolean(s.dno && normalizedPass === s.dno.trim().toLowerCase()))
    );
    if (studentMatch) return { type: 'student', student: studentMatch };

    return null;
  };

  const signInWithCredentials = async (identifierInput, passwordInput) => {
    const ident = String(identifierInput || '').trim().toLowerCase();
    const pass = String(passwordInput || '');
    if (!ident || !pass) {
      return { ok: false, error: 'Please enter your D.No / Username and password.' };
    }

    if (isSupabaseConfigured && !hasLoadedRemoteRef.current && hydratePromiseRef.current) {
      await hydratePromiseRef.current;
    }

    // All students (including Team Leads) can sign in using their D.No as both username and password.
    const appStateMatch = matchCredentials(latestDataRef.current, ident, pass);

    if (appStateMatch?.type === 'admin') {
      setAdminPage('teams');
      setAuthRole('admin');
      showToast(`Signed in as ${appStateMatch.account.name}.`);
      return { ok: true, role: 'admin' };
    }

    if (appStateMatch?.type === 'lead') {
      const linkedStu = (latestDataRef.current.students || []).find((s) =>
        doesStudentMatchTeamLead(appStateMatch.team, s)
      );
      setCurrentStudentId(linkedStu ? linkedStu.id : appStateMatch.team.leadId);
      setLeadGroupId(appStateMatch.team.id);
      setLeadVerifiedTeamId(appStateMatch.team.id);
      setActiveGroupId(null);
      setStudentPage('overview');
      setAuthRole('student');
      showToast(`Welcome back, ${appStateMatch.team.leadName || linkedStu?.name || 'Team Lead'}.`);
      return { ok: true, role: 'student' };
    }

    if (appStateMatch?.type === 'student') {
      const matchedLeadTeam = (latestDataRef.current.teams || []).find((t) =>
        doesStudentMatchTeamLead(t, appStateMatch.student)
      );
      setCurrentStudentId(appStateMatch.student.id);
      if (matchedLeadTeam) {
        setLeadGroupId(matchedLeadTeam.id);
        setLeadVerifiedTeamId(matchedLeadTeam.id);
      } else {
        setLeadVerifiedTeamId(null);
      }
      setActiveGroupId(null);
      setStudentPage('overview');
      setAuthRole('student');
      showToast(`Welcome back, ${appStateMatch.student.name}.`);
      return { ok: true, role: 'student' };
    }

    if (isSupabaseConfigured && supabase) {
      let emailToUse = ident;
      if (!ident.includes('@')) {
        const { data: resolvedEmail } = await supabase.rpc('resolve_login_email', {
          identifier: ident,
        });
        emailToUse = resolvedEmail || (ident === 'admin' ? 'admin@g2r2.edu' : ident);
      }

      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password: pass,
      });

      if (!authErr && authData?.user) {
        const rel = await hydrateRelationalData(authData.user);
        await hydrateFromSupabase({ silent: true });

        const userProfile = rel?.profile;
        const role = userProfile?.role || 'student';

        if (role === 'admin') {
          setAdminPage('teams');
          setAuthRole('admin');
          showToast(`Signed in as ${userProfile?.full_name || 'Admin'}.`);
          return { ok: true, role: 'admin' };
        }

        if (role === 'lead') {
          const activeLeadMembership = (rel?.memberships || []).find(
            (m) =>
              m.user_id === authData.user.id &&
              m.membership_role === 'lead' &&
              m.status === 'active'
          );
          const assignedGroup =
            activeLeadMembership?.group_id ||
            (rel?.groups || []).find((g) => g.lead_user_id === authData.user.id && !g.archived)
              ?.group_id ||
            null;

          if (!assignedGroup) {
            await supabase.auth.signOut();
            return {
              ok: false,
              error: 'No active team is assigned to this Team Lead account yet.',
            };
          }

          setLeadGroupId(assignedGroup);
          setLeadPage('dashboard');
          setAuthRole('lead');
          showToast(`Signed in as ${userProfile?.full_name || 'Team Lead'}.`);
          return { ok: true, role: 'lead' };
        }

        const activeGroupIds = (rel?.memberships || [])
          .filter((m) => m.user_id === authData.user.id && m.status === 'active')
          .map((m) => m.group_id);

        setCurrentStudentId(authData.user.id);
        if (activeGroupIds.length === 1) {
          setActiveGroupId(activeGroupIds[0]);
          setStudentPage('tasks');
        } else {
          setActiveGroupId(null);
          setStudentPage('overview');
        }
        setAuthRole('student');
        showToast(`Welcome back, ${userProfile?.full_name || 'Student'}.`);
        return { ok: true, role: 'student' };
      }

      return {
        ok: false,
        error: authErr?.message || 'Invalid credentials. Check your D.No / Username and password.',
      };
    }

    return { ok: false, error: 'Invalid credentials. Check your D.No / Username and password.' };
  };

  const changeLeadPassword = async (newPassword) => {
    const clean = String(newPassword || '');
    if (clean.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters.' };
    }
    if (!isSupabaseConfigured || !supabase || !authUser) {
      return { ok: false, error: 'Active Supabase session is required.' };
    }

    const { error: authErr } = await supabase.auth.updateUser({ password: clean });
    if (authErr) {
      return { ok: false, error: authErr.message };
    }

    const { error: profErr } = await supabase
      .from('profiles')
      .update({ must_change_password: false })
      .eq('user_id', authUser.id);

    if (profErr) {
      return { ok: false, error: profErr.message };
    }

    setProfile((prev) => (prev ? { ...prev, must_change_password: false } : prev));
    showToast('Password updated. Welcome to your Team Lead dashboard.');
    return { ok: true };
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setAuthUser(null);
    setProfile(null);
    setMemberships([]);
    setAllProfiles([]);
    setAuthRole(null);
    setCurrentStudentId(null);
    setActiveGroupId(null);
    setLeadGroupId(null);
    setLeadVerifiedTeamId(null);
    setStudentPage('overview');
  };

  // Student Workspace Navigation
  const selectGroup = (groupId, targetPage = 'tasks') => {
    setActiveGroupId(groupId);
    setStudentPage(targetPage);
    setRedirectNotice(false);
  };

  const clearGroupToOverview = (withRedirectBanner = false) => {
    setActiveGroupId(null);
    setStudentPage('overview');
    setRedirectNotice(withRedirectBanner);
  };

  const switchToLeadSpace = (teamId) => {
    const team = mergedData.teams.find((t) => t.id === teamId && !t.archived);
    if (!team) {
      return { ok: false, error: 'Team not found.' };
    }
    setLeadGroupId(team.id);
    setLeadVerifiedTeamId(team.id);
    setLeadPage('mytasks');
    setAuthRole('lead');
    showToast(`Opened ${team.name} (Lead Space).`);
    return { ok: true };
  };

  const switchToStudentTeam = (teamId = null) => {
    const targetStudent = linkedStudentForLead || currentStudent;
    if (!targetStudent) {
      return { ok: false, error: 'No student profile linked to this account.' };
    }
    const targetTeam = teamId
      ? mergedData.teams.find((t) => t.id === teamId && !t.archived)
      : null;
    setCurrentStudentId(targetStudent.id);
    setActiveGroupId(targetTeam ? targetTeam.id : null);
    setStudentPage(targetTeam ? 'tasks' : 'overview');
    setRedirectNotice(false);
    setAuthRole('student');
    if (targetTeam) {
      showToast(`Switched to ${targetTeam.name}.`);
    }
    return { ok: true };
  };

  const markAllNotificationsRead = (targetIds = null) => {
    const allIds = (latestDataRef.current.notifications || []).map((n) => n.id);
    const idsToMark = Array.isArray(targetIds) ? targetIds.filter(Boolean) : allIds;
    if (idsToMark.length === 0) return;
    const idSet = new Set(idsToMark);

    setLocalReadNotifIds((prev) => {
      const nextSet = new Set([...prev, ...idsToMark]);
      const nextArr = Array.from(nextSet).slice(-250);
      try {
        localStorage.setItem(`g2r2_read_notifs_${notifViewerKey}`, JSON.stringify(nextArr));
      } catch {
        // ignore storage quota errors
      }
      return nextArr;
    });

    applyLocalChange(
      (prev) => ({
        ...prev,
        notifications: (prev.notifications || []).map((n) => {
          if (!idSet.has(n.id)) return n;
          const prevReadBy = Array.isArray(n.readBy) ? n.readBy : [];
          if (prevReadBy.includes(notifViewerKey)) return n;
          return { ...n, readBy: [...prevReadBy, notifViewerKey] };
        }),
      }),
      { immediate: true }
    );
  };

  const submitTaskEvidence = ({ taskId, link, images, notes, groupId: groupIdOverride, actor: actorOverride }) => {
    const targetGroupId = groupIdOverride || (authRole === 'lead' ? leadGroupId : activeGroupId);
    const targetActor =
      actorOverride ||
      (authRole === 'lead'
        ? linkedStudentForLead ||
          (leadGroup
            ? {
                id: leadGroup.leadId,
                name: leadGroup.leadName || 'Team Lead',
                initials: getInitials(leadGroup.leadName || 'TL'),
              }
            : null)
        : currentStudent);
    if (!targetGroupId || !targetActor) return;
    const rawLink = String(link || '').trim();
    const cleanLink = rawLink
      ? /^(https?:\/\/|mailto:|tel:)/i.test(rawLink)
        ? rawLink
        : `https://${rawLink}`
      : '';
    applyLocalChange(
      (prev) => {
        const existing = prev.submissions.find(
          (s) => s.taskId === taskId && s.studentId === targetActor.id
        );
        const nextVer = existing ? `v${parseInt(existing.version.replace('v', ''), 10) + 1}` : 'v1';
        const newSub = {
          id: existing ? existing.id : makeId('sub'),
          taskId,
          groupId: targetGroupId,
          studentId: targetActor.id,
          studentName: targetActor.name,
          studentInitials: targetActor.initials || getInitials(targetActor.name),
          version: nextVer,
          status: 'Completed',
          link: cleanLink,
          images,
          notes,
          leadNote: '',
          submittedAt: new Date().toISOString().slice(0, 10),
        };
        const nextSubs = existing
          ? prev.submissions.map((s) => (s.id === existing.id ? newSub : s))
          : [newSub, ...prev.submissions];
        return {
          ...prev,
          submissions: nextSubs,
        };
      },
      { immediate: true }
    );
    showToast('Project submitted and marked as completed.');
  };

  const publishBuild = ({ title, link, techStack, groupId: groupIdOverride, actor: actorOverride }) => {
    const targetGroupId = groupIdOverride || (authRole === 'lead' ? leadGroupId : activeGroupId);
    const targetActor =
      actorOverride ||
      (authRole === 'lead'
        ? linkedStudentForLead ||
          (leadGroup
            ? {
                id: leadGroup.leadId,
                name: leadGroup.leadName || 'Team Lead',
              }
            : null)
        : currentStudent);
    if (!targetGroupId || !targetActor) return;
    const rawLink = String(link || '').trim();
    const normalizedLink = rawLink
      ? /^(https?:\/\/|mailto:|tel:)/i.test(rawLink)
        ? rawLink
        : `https://${rawLink}`
      : '';
    const item = {
      id: makeId('build'),
      groupId: targetGroupId,
      studentId: targetActor.id,
      studentName: targetActor.name,
      title,
      link: normalizedLink,
      techStack,
      date: new Date().toISOString().slice(0, 10),
    };
    applyLocalChange((prev) => ({ ...prev, builds: [item, ...prev.builds] }), {
      immediate: true,
    });
    showToast('Build published to team showcase.');
  };

  const deleteBuild = (buildId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        builds: prev.builds.filter((b) => b.id !== buildId),
      }),
      { immediate: true }
    );
    showToast('Build removed from your showcase.', 'info');
  };

  const rsvpMeetup = (meetupId, status) => {
    if (!currentStudent) return;
    applyLocalChange((prev) => ({
      ...prev,
      meetups: prev.meetups.map((m) =>
        m.id === meetupId
          ? { ...m, rsvps: { ...m.rsvps, [currentStudent.id]: status } }
          : m
      ),
    }));
    showToast(`RSVP updated: ${status}`);
  };

  const submitTalkRequest = ({ topic, preferredSpeaker, reason, preferredDate = '' }) => {
    if (!activeGroup || !currentStudent) return;
    const newTalk = {
      id: makeId('talk'),
      groupId: activeGroup.id,
      teamName: activeGroup.name,
      requesterId: currentStudent.id,
      requesterName: currentStudent.name,
      topic,
      preferredSpeaker: preferredSpeaker || 'Open to Lead suggestion',
      reason,
      status: 'Pending',
      votes: [currentStudent.id],
      proposedDate: String(preferredDate || '').trim(),
      scheduledDate: '',
      scheduledTime: '',
      leadNote: '',
      adminDeclineReason: '',
      requestedAt: 'Just now',
      ratings: {},
    };
    applyLocalChange(
      (prev) => ({
        ...prev,
        talks: [newTalk, ...prev.talks],
      }),
      {
        immediate: true,
      }
    );
    showToast('Talk request submitted to your Team Lead.');
  };

  const toggleTalkVote = (talkId) => {
    if (!currentStudent) return;
    applyLocalChange((prev) => ({
      ...prev,
      talks: prev.talks.map((t) => {
        if (t.id !== talkId) return t;
        const has = t.votes.includes(currentStudent.id);
        return {
          ...t,
          votes: has
            ? t.votes.filter((id) => id !== currentStudent.id)
            : [...t.votes, currentStudent.id],
        };
      }),
    }));
  };

  const rateCompletedTalk = (talkId, stars, comment) => {
    if (!currentStudent) return;
    applyLocalChange((prev) => ({
      ...prev,
      talks: prev.talks.map((t) =>
        t.id === talkId
          ? {
              ...t,
              ratings: {
                ...(t.ratings || {}),
                [currentStudent.id]: { stars, comment },
              },
            }
          : t
      ),
    }));
    showToast('Thank you for rating this session.');
  };

  // Lead Actions
  const syncSkillsFromTags = (prevSkills, groupId, tags) => {
    const existingNames = new Set(
      prevSkills.filter((s) => s.groupId === groupId).map((s) => s.name.toLowerCase())
    );
    const added = [];
    tags.forEach((rawTag) => {
      const clean = rawTag.trim();
      if (!clean || existingNames.has(clean.toLowerCase())) return;
      existingNames.add(clean.toLowerCase());
      added.push({
        id: makeId('sk'),
        groupId,
        name: clean,
        category: 'Synced from Jobs',
        description: `Automatically synced from job role tags in ${groupId}.`,
        status: 'Active',
        history: ['Synced from Jobs module'],
      });
    });
    return added.length ? [...prevSkills, ...added] : prevSkills;
  };

  const saveJob = (jobInput, editingId = null) => {
    const targetGroupId = jobInput.groupId || (authRole === 'lead' ? leadGroupId : activeGroupId);
    if (!targetGroupId) return;
    const normalizedTags = Array.from(
      new Set(
        String(jobInput.skillsText || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
    const rawJobLink = String(jobInput.link || '').trim();
    const normalizedJobLink = rawJobLink
      ? /^(https?:\/\/|mailto:|tel:)/i.test(rawJobLink)
        ? rawJobLink
        : `https://${rawJobLink}`
      : '';
    const posterName =
      authRole === 'admin'
        ? profile?.full_name || latestDataRef.current.adminConfig?.name || 'Program Admin'
        : authRole === 'lead'
          ? leadGroup?.leadName || profile?.full_name || 'Team Lead'
          : currentStudent?.name || profile?.full_name || 'Student';
    const posterId =
      authRole === 'admin'
        ? 'admin'
        : authRole === 'lead'
          ? leadGroup?.leadId || profile?.user_id || ''
          : currentStudent?.id || profile?.user_id || '';
    const existingJob = editingId
      ? (latestDataRef.current.jobs || []).find((j) => j.id === editingId)
      : null;
    const targetTeamObj =
      targetGroupId === 'all'
        ? null
        : (latestDataRef.current.teams || []).find((t) => t.id === targetGroupId);
    const payload = {
      id: editingId || makeId('job'),
      groupId: existingJob?.groupId || targetGroupId,
      teamName:
        existingJob?.teamName ||
        (targetGroupId === 'all' ? 'All Teams' : targetTeamObj?.name || ''),
      title: jobInput.title,
      company: jobInput.company,
      location: jobInput.location,
      type: jobInput.type,
      link: normalizedJobLink,
      description: jobInput.description,
      skills: normalizedTags,
      postedBy: existingJob?.postedBy || posterName,
      postedById: existingJob?.postedById || posterId,
    };
    applyLocalChange(
      (prev) => ({
        ...prev,
        jobs: editingId
          ? prev.jobs.map((j) => (j.id === editingId ? payload : j))
          : [payload, ...prev.jobs],
        skills:
          payload.groupId && payload.groupId !== 'all'
            ? syncSkillsFromTags(prev.skills, payload.groupId, normalizedTags)
            : prev.skills,
      }),
      { immediate: true }
    );
    showToast(editingId ? 'Job post updated & skills synced.' : 'Job post added & skills synced.');
  };

  const deleteJob = (jobId) => {
    applyLocalChange(
      (prev) => ({ ...prev, jobs: prev.jobs.filter((j) => j.id !== jobId) }),
      { immediate: true }
    );
    showToast('Job post deleted.', 'info');
  };

  const addSkill = ({ name, category, description }) => {
    const item = {
      id: makeId('sk'),
      groupId: leadGroupId,
      name: name.trim(),
      category: category.trim() || 'Core',
      description: (description || '').trim(),
      status: 'Active',
      history: ['Added to group catalog'],
    };
    applyLocalChange((prev) => ({ ...prev, skills: [item, ...prev.skills] }), {
      immediate: true,
    });
    showToast(`Skill "${item.name}" added.`);
  };

  const renameSkill = (skillId, newName) => {
    if (!newName.trim()) return;
    applyLocalChange((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId
          ? {
              ...s,
              name: newName.trim(),
              history: [`Renamed from "${s.name}"`, ...(s.history || [])],
            }
          : s
      ),
    }));
    showToast('Skill renamed.');
  };

  const deleteSkill = (skillId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        skills: (prev.skills || []).filter((s) => s.id !== skillId),
      }),
      { immediate: true }
    );
    showToast('Skill deleted.', 'info');
  };

  const createTask = (taskInput) => {
    const todayIso = getLocalTodayIso();
    if (taskInput.dueDate && taskInput.dueDate < todayIso) {
      showToast('Past dates cannot be selected. Choose today or an upcoming date.', 'error');
      return;
    }
    const item = {
      id: makeId('task'),
      groupId: leadGroupId,
      title: taskInput.title,
      type: taskInput.type,
      dueDate: taskInput.dueDate,
      instructions: taskInput.instructions,
      linkedSkills: taskInput.linkedSkills,
      referenceLinks: [],
      requireEvidence: taskInput.requireEvidence,
      createdBy: leadGroup?.leadName || 'Team Lead',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const notif = {
      id: makeId('notif'),
      activityKey: `task:${item.id}`,
      scope: 'group',
      tag: 'task',
      taskId: item.id,
      groupId: leadGroupId,
      teamName: leadGroup?.name || 'Team',
      icon: 'assignment',
      title: `New ${taskInput.type}: ${taskInput.title}`,
      body: `${item.createdBy} posted "${taskInput.title}" (Due ${taskInput.dueDate}) for ${leadGroup?.name || 'your team'}.`,
      time: 'Just now',
      read: false,
    };
    applyLocalChange(
      (prev) => ({
        ...prev,
        tasks: [item, ...prev.tasks],
        notifications: appendNotification(prev.notifications, notif),
      }),
      {
        immediate: true,
      }
    );
    showToast(`${taskInput.type} published to team workspace.`);
  };

  const assignAdminTask = ({
    scope = 'all',
    title,
    description,
    teamId = '',
    studentId = '',
    dueDate = '',
    type = 'Task',
  }) => {
    const cleanTitle = String(title || '').trim();
    const cleanDesc = String(description || '').trim();
    if (!cleanTitle) return { ok: false, error: 'Please enter a task name.' };

    const activeTeamsList = (latestDataRef.current.teams || []).filter((t) => !t.archived);
    if (activeTeamsList.length === 0) {
      return { ok: false, error: 'No active teams available.' };
    }

    const today = getLocalTodayIso();
    if (dueDate && dueDate < today) {
      return {
        ok: false,
        error: 'Past dates are not allowed. Please select today or an upcoming date.',
      };
    }
    const resolvedDueDate =
      dueDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const createdBy = profile?.full_name || latestDataRef.current.adminConfig?.name || 'Program Admin';

    if (scope === 'all') {
      const newTasks = activeTeamsList.map((team) => ({
        id: makeId('task'),
        groupId: team.id,
        title: cleanTitle,
        type,
        dueDate: resolvedDueDate,
        instructions: cleanDesc,
        linkedSkills: [],
        referenceLinks: [],
        requireEvidence: true,
        assignedScope: 'all',
        createdBy,
        createdAt: today,
      }));
      const notif = {
        id: makeId('notif'),
        activityKey: `admin-task-all:${newTasks[0]?.id || cleanTitle}`,
        scope: 'global',
        tag: 'task',
        taskId: newTasks[0]?.id,
        groupId: null,
        icon: 'assignment',
        title: `New Task (All Teams): ${cleanTitle}`,
        body: `${createdBy} assigned "${cleanTitle}" to all teams.`,
        time: 'Just now',
        read: false,
      };
      applyLocalChange(
        (prev) => ({
          ...prev,
          tasks: [...newTasks, ...(prev.tasks || [])],
          notifications: appendNotification(prev.notifications, notif),
        }),
        { immediate: true }
      );
      showToast(`Task "${cleanTitle}" assigned to all ${activeTeamsList.length} teams.`);
      return { ok: true };
    }

    const targetTeam = activeTeamsList.find((t) => t.id === teamId);
    if (!targetTeam) return { ok: false, error: 'Please select a team.' };

    if (scope === 'team') {
      const item = {
        id: makeId('task'),
        groupId: targetTeam.id,
        title: cleanTitle,
        type,
        dueDate: resolvedDueDate,
        instructions: cleanDesc,
        linkedSkills: [],
        referenceLinks: [],
        requireEvidence: true,
        assignedScope: 'team',
        createdBy,
        createdAt: today,
      };
      const notif = {
        id: makeId('notif'),
        activityKey: `admin-task-team:${item.id}`,
        scope: 'group',
        tag: 'task',
        taskId: item.id,
        groupId: targetTeam.id,
        teamName: targetTeam.name,
        icon: 'assignment',
        title: `New Task: ${cleanTitle}`,
        body: `${createdBy} assigned "${cleanTitle}" to ${targetTeam.name}.`,
        time: 'Just now',
        read: false,
      };
      applyLocalChange(
        (prev) => ({
          ...prev,
          tasks: [item, ...(prev.tasks || [])],
          notifications: appendNotification(prev.notifications, notif),
        }),
        { immediate: true }
      );
      showToast(`Task "${cleanTitle}" assigned to ${targetTeam.name}.`);
      return { ok: true };
    }

    const targetStudent = (latestDataRef.current.students || []).find(
      (s) => s.id === studentId && (s.groupIds || []).includes(targetTeam.id)
    );
    if (!targetStudent) {
      return { ok: false, error: 'Please select a student from the chosen team.' };
    }

    const item = {
      id: makeId('task'),
      groupId: targetTeam.id,
      title: cleanTitle,
      type,
      dueDate: resolvedDueDate,
      instructions: cleanDesc,
      linkedSkills: [],
      referenceLinks: [],
      requireEvidence: true,
      assignedScope: 'student',
      assignedStudentId: targetStudent.id,
      assignedStudentName: targetStudent.name,
      createdBy,
      createdAt: today,
    };
    const notif = {
      id: makeId('notif'),
      activityKey: `admin-task-user:${item.id}`,
      scope: 'user',
      tag: 'task',
      taskId: item.id,
      groupId: targetTeam.id,
      teamName: targetTeam.name,
      recipientId: targetStudent.id,
      recipientName: targetStudent.name,
      icon: 'assignment',
      title: `Personal Task: ${cleanTitle}`,
      body: `${createdBy} assigned "${cleanTitle}" to ${targetStudent.name} (${targetTeam.name}).`,
      time: 'Just now',
      read: false,
    };
    applyLocalChange(
      (prev) => ({
        ...prev,
        tasks: [item, ...(prev.tasks || [])],
        notifications: appendNotification(prev.notifications, notif),
      }),
      { immediate: true }
    );
    showToast(`Task "${cleanTitle}" assigned to ${targetStudent.name}.`);
    return { ok: true };
  };

  const reviewSubmission = (submissionId, status, leadNote) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        submissions: prev.submissions.map((s) =>
          s.id === submissionId ? { ...s, status, leadNote } : s
        ),
      }),
      { immediate: true }
    );
    showToast(`Submission marked as ${status}.`);
  };

  const scheduleMeetup = ({ title, location, date, time, meetingLink, linkEnabled }) => {
    const todayIso = getLocalTodayIso();
    if (!date || date < todayIso) {
      showToast('Past dates cannot be scheduled. Choose today or an upcoming date.', 'error');
      return;
    }
    const rawCleanLink = (meetingLink || '').trim();
    const cleanLink = rawCleanLink
      ? /^(https?:\/\/|mailto:|tel:)/i.test(rawCleanLink)
        ? rawCleanLink
        : `https://${rawCleanLink}`
      : '';
    const cleanLocation = (location || '').trim();
    const cleanTime = (time || '').trim() || '05:00 PM';
    const timeWin = getMeetupTimeWindow(date, cleanTime);
    const format = cleanLink ? 'Online' : 'In-person';
    const isEnabled = linkEnabled !== undefined ? Boolean(linkEnabled) : Boolean(cleanLink);
    const item = {
      id: makeId('meet'),
      groupId: leadGroupId,
      teamName: leadGroup?.name || 'Team',
      leadName: leadGroup?.leadName || 'Team Lead',
      title,
      description: `Cohort meetup led by ${leadGroup?.leadName || 'Team Lead'}.`,
      date,
      time: cleanTime,
      startAt: timeWin?.startAt || `${date}T17:00:00`,
      endAt: timeWin?.endAt || `${date}T19:00:00`,
      format,
      location: cleanLocation || (cleanLink ? '' : 'Venue TBD'),
      meetingLink: cleanLink,
      linkEnabled: isEnabled,
      status: 'Scheduled',
      notes: '',
    };
    const notif = isEnabled
      ? {
          id: makeId('notif'),
          activityKey: `meetup-enabled:${item.id}`,
          scope: 'group',
          tag: 'meetup',
          meetupId: item.id,
          groupId: leadGroupId,
          teamName: leadGroup?.name || 'Team',
          icon: 'event',
          title: `Meetup Event Enabled: ${title}`,
          body: `${title} on ${date} at ${cleanTime} (${format}) for ${leadGroup?.name || 'your team'}.`,
          time: 'Just now',
          read: false,
        }
      : null;
    applyLocalChange(
      (prev) => ({
        ...prev,
        meetups: [item, ...prev.meetups],
        notifications: notif ? appendNotification(prev.notifications, notif) : prev.notifications,
      }),
      {
        immediate: true,
      }
    );
    showToast(isEnabled ? 'Meetup enabled & team notified.' : 'Meetup saved on calendar.');
  };

  const updateMeetup = (meetupId, patch) => {
    const todayIso = getLocalTodayIso();
    if (patch?.date && patch.date < todayIso) {
      showToast('Past dates cannot be scheduled. Choose today or an upcoming date.', 'error');
      return;
    }
    applyLocalChange(
      (prev) => {
        const target = prev.meetups.find((m) => m.id === meetupId);
        const targetGroupId = target?.groupId || leadGroupId;
        const targetTeamName = target?.teamName || leadGroup?.name || 'Team';
        const justEnabled = patch.linkEnabled === true && !target?.linkEnabled;
        const nextDate = patch.date ?? target?.date;
        const nextTime = patch.time ?? target?.time;
        const nextWin =
          patch.date !== undefined || patch.time !== undefined
            ? getMeetupTimeWindow(nextDate, nextTime)
            : null;
        const normalizedPatch = { ...patch };
        if (normalizedPatch.meetingLink !== undefined) {
          const rawM = String(normalizedPatch.meetingLink || '').trim();
          normalizedPatch.meetingLink = rawM
            ? /^(https?:\/\/|mailto:|tel:)/i.test(rawM)
              ? rawM
              : `https://${rawM}`
            : '';
        }
        const nextPatch = nextWin
          ? { ...normalizedPatch, startAt: nextWin.startAt, endAt: nextWin.endAt }
          : normalizedPatch;
        const notif =
          justEnabled && targetGroupId
            ? {
                id: makeId('notif'),
                activityKey: `meetup-enabled:${meetupId}`,
                scope: 'group',
                tag: 'meetup',
                meetupId,
                groupId: targetGroupId,
                teamName: targetTeamName,
                icon: 'event',
                title: `Meetup Event Enabled: ${patch.title || target?.title || 'Meetup'}`,
                body: `${patch.title || target?.title || 'Meetup'} on ${nextDate || ''} at ${nextTime || ''} is now live for ${targetTeamName}.`,
                time: 'Just now',
                read: false,
              }
            : null;
        return {
          ...prev,
          meetups: prev.meetups.map((m) => (m.id === meetupId ? { ...m, ...nextPatch } : m)),
          notifications: notif ? appendNotification(prev.notifications, notif) : prev.notifications,
        };
      },
      { immediate: true }
    );
    showToast(patch.linkEnabled === true ? 'Meetup event enabled & team notified.' : 'Meetup updated.');
  };

  const cancelMeetup = (meetupId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        meetups: prev.meetups.filter((m) => m.id !== meetupId),
        notifications: (prev.notifications || []).filter((n) => n.meetupId !== meetupId),
      }),
      { immediate: true }
    );
    showToast('Meetup deleted.', 'info');
  };

  const deleteTalk = (talkId) => {
    applyLocalChange(
      (prev) => {
        const target = (prev.talks || []).find((t) => t.id === talkId);
        const batchId = target?.broadcastBatchId || null;
        const removedTalkIds = new Set(
          (prev.talks || [])
            .filter((t) => (batchId ? t.broadcastBatchId === batchId : t.id === talkId))
            .map((t) => t.id)
        );
        return {
          ...prev,
          talks: (prev.talks || []).filter((t) => !removedTalkIds.has(t.id)),
          notifications: (prev.notifications || []).filter(
            (n) => !n.talkId || !removedTalkIds.has(n.talkId)
          ),
        };
      },
      { immediate: true }
    );
    showToast('TalkUp deleted.', 'info');
  };

  const createLeadTalk = ({ topic, preferredSpeaker, reason, proposedDate = '' }) => {
    const item = {
      id: makeId('talk'),
      groupId: leadGroupId,
      teamName: leadGroup?.name || 'Team',
      requesterId: 'lead',
      requesterName: `${leadGroup?.leadName || 'Team Lead'} (Lead)`,
      topic,
      preferredSpeaker: preferredSpeaker || leadGroup?.leadName || 'Team Lead',
      reason,
      status: 'Lead approved',
      votes: [],
      proposedDate: String(proposedDate || '').trim(),
      scheduledDate: '',
      scheduledTime: '',
      leadNote: 'Approved by Team Lead for Admin scheduling.',
      adminDeclineReason: '',
      requestedAt: 'Just now',
      ratings: {},
    };
    const notif = {
      id: makeId('notif'),
      activityKey: `talk-admin:${item.id}`,
      scope: 'admin',
      tag: 'talkup',
      talkId: item.id,
      groupId: leadGroupId,
      teamName: leadGroup?.name || 'Team',
      icon: 'campaign',
      title: `TalkUp Pending Schedule: ${topic}`,
      body: `${item.requesterName} submitted "${topic}" for Admin Hub scheduling.`,
      time: 'Just now',
      read: false,
    };
    applyLocalChange(
      (prev) => ({
        ...prev,
        talks: [item, ...prev.talks],
        notifications: appendNotification(prev.notifications, notif),
      }),
      {
        immediate: true,
      }
    );
    showToast('Talk sent to Admin Hub for scheduling.');
  };

  const reviewTalkRequest = (talkId, decision, _proposedDate, leadNote) => {
    applyLocalChange(
      (prev) => {
        const target = prev.talks.find((t) => t.id === talkId);
        const notif =
          decision === 'approve' && target
            ? {
                id: makeId('notif'),
                activityKey: `talk-ready:${target.id}`,
                scope: 'admin',
                tag: 'talkup',
                talkId: target.id,
                groupId: target.groupId,
                teamName: target.teamName || 'Team',
                icon: 'campaign',
                title: `TalkUp Ready for Admin: ${target.topic}`,
                body: `${target.teamName || 'Team'} lead approved "${target.topic}" for scheduling.`,
                time: 'Just now',
                read: false,
              }
            : null;
        return {
          ...prev,
          talks: prev.talks.map((t) => {
            if (t.id !== talkId) return t;
            if (decision === 'approve') {
              return {
                ...t,
                status: 'Lead approved',
                proposedDate: '',
                scheduledDate: '',
                scheduledTime: '',
                leadNote,
              };
            }
            return { ...t, status: 'Rejected', leadNote };
          }),
          notifications: notif ? appendNotification(prev.notifications, notif) : prev.notifications,
        };
      },
      { immediate: true }
    );
    showToast(
      decision === 'approve'
        ? 'Approved and forwarded to Admin Hub for scheduling.'
        : 'Talk request rejected.',
      decision === 'approve' ? 'success' : 'info'
    );
  };

  // Admin Actions
  const findLeadConflict = (teamsList, { leadEmail, leadDno, leadName }, excludeTeamId = null) => {
    const cleanEmail = String(leadEmail || '').trim().toLowerCase();
    const cleanDno = String(leadDno || '').trim().toUpperCase();
    const cleanName = String(leadName || '').trim().toLowerCase();
    return teamsList.find((t) => {
      if (t.archived || t.id === excludeTeamId) return false;
      if (cleanDno && t.leadDno && t.leadDno.trim().toUpperCase() === cleanDno) return true;
      if (cleanEmail && t.leadEmail && t.leadEmail.trim().toLowerCase() === cleanEmail) return true;
      if (!cleanDno && cleanName && t.leadName && t.leadName.trim().toLowerCase() === cleanName) {
        return true;
      }
      return false;
    });
  };

  const findTeamNameConflict = (teamsList, teamName, excludeTeamId = null) => {
    const cleanTarget = String(teamName || '').trim().toLowerCase();
    if (!cleanTarget) return null;
    return teamsList.find(
      (t) =>
        !t.archived &&
        t.id !== excludeTeamId &&
        String(t.name || '').trim().toLowerCase() === cleanTarget
    );
  };

  const addTeam = async ({ name, leadName, leadEmail, leadDno, temporaryPassword, description = '', themeColor: customThemeColor = '' }) => {
    const cleanTeamName = String(name || '').trim();
    if (!cleanTeamName) {
      return { ok: false, error: 'Team name is required.' };
    }
    const nameConflict = findTeamNameConflict(mergedData.teams, cleanTeamName);
    if (nameConflict) {
      const msg = `Team "${nameConflict.name}" already exists.`;
      showToast(msg, 'info');
      return { ok: false, error: msg };
    }

    const id = makeId('team');
    const resolvedLeadEmail = String(leadEmail || '').trim().toLowerCase() || toLeadEmail(leadName);
    const cleanLeadDno = String(leadDno || '').trim().toUpperCase();
    const tempPass = String(temporaryPassword || '');
    const cleanDescription = String(description || '').trim();

    const conflict = findLeadConflict(mergedData.teams, {
      leadEmail: resolvedLeadEmail,
      leadDno: cleanLeadDno,
      leadName,
    });
    if (conflict) {
      const msg = `${leadName} is already Team Lead for "${conflict.name}". One student/lead cannot lead 2 teams, though they can be a member in other teams.`;
      showToast(msg, 'info');
      return { ok: false, error: msg };
    }

    const teamCode = generateUniqueTeamCode(mergedData.teams);
    const themeColor = customThemeColor || pickRandomTeamTheme(mergedData.teams);

    if (isSupabaseConfigured && supabase && authUser) {
      const { data: fnData, error: fnErr } = await supabase.functions.invoke('create-team-lead', {
        body: {
          email: resolvedLeadEmail,
          fullName: leadName.trim(),
          temporaryPassword: tempPass,
          groupId: id,
          groupName: name.trim(),
          groupDescription: cleanDescription,
        },
      });

      if (fnErr || fnData?.error) {
        let msg = fnData?.error || fnErr?.message || 'Failed to invoke create-team-lead function.';
        if (fnErr?.context) {
          try {
            const errJson = await fnErr.context.json();
            if (errJson?.error) msg = errJson.error;
            else if (errJson?.message) msg = errJson.message;
          } catch {
            // ignore non-JSON body
          }
        }
        showToast(msg, 'info');
        return { ok: false, error: msg };
      }

      await hydrateRelationalData();

      const item = {
        id,
        teamCode,
        themeColor,
        name: name.trim(),
        leadUserId: fnData.leadUserId,
        leadId: fnData.leadUserId,
        leadDno: cleanLeadDno,
        leadName: leadName.trim(),
        leadEmail: resolvedLeadEmail,
        description: (description || '').trim(),
        icon: 'groups',
        progress: 0,
        archived: false,
      };
      await applyLocalChange(
        (prev) => ({ ...prev, teams: [item, ...prev.teams.filter((t) => t.id !== id)] }),
        { immediate: true }
      );
      showToast(`Team "${name.trim()}" created.`);
      return { ok: true, groupId: id, teamCode, themeColor };
    }

    const item = {
      id,
      teamCode,
      themeColor,
      name: name.trim(),
      leadId: makeId('lead'),
      leadDno: cleanLeadDno,
      leadName: leadName.trim(),
      leadEmail: resolvedLeadEmail,
      temporaryPassword: tempPass,
      description: cleanDescription,
      icon: 'groups',
      progress: 0,
      archived: false,
    };
    const res = await applyLocalChange(
      (prev) => ({
        ...prev,
        teams: [item, ...prev.teams],
        students: (prev.students || []).map((s) => {
          if (!doesStudentMatchTeamLead(item, s)) return s;
          const nextGroups = (s.groupIds || []).includes(item.id)
            ? s.groupIds
            : [...(s.groupIds || []), item.id];
          return { ...s, groupIds: nextGroups };
        }),
      }),
      { immediate: true }
    );
    if (!res.ok) {
      showToast(`Team saved locally only â€” database error: ${res.error}`, 'info');
      return { ok: false, error: res.error };
    }
    showToast(`Team "${name.trim()}" created.`);
    return { ok: true, groupId: id, teamCode, themeColor };
  };

  const updateTeam = async (teamId, patch) => {
    const existing = mergedData.teams.find((t) => t.id === teamId);
    const nextLeadName = (patch.leadName ?? existing?.leadName ?? '').trim();
    const nextLeadDno = String(patch.leadDno ?? existing?.leadDno ?? '').trim().toUpperCase();
    const nextLeadEmail =
      String(patch.leadEmail || '').trim().toLowerCase() ||
      (patch.leadName ? toLeadEmail(nextLeadName) : existing?.leadEmail || toLeadEmail(nextLeadName));
    const nextName = (patch.name ?? existing?.name ?? '').trim();
    const nextDesc = (patch.description ?? existing?.description ?? '').trim();

    if (!nextName) {
      return { ok: false, error: 'Team name is required.' };
    }
    const nameConflict = findTeamNameConflict(mergedData.teams, nextName, teamId);
    if (nameConflict) {
      const msg = `Team "${nameConflict.name}" already exists.`;
      showToast(msg, 'info');
      return { ok: false, error: msg };
    }

    const conflict = findLeadConflict(
      mergedData.teams,
      { leadEmail: nextLeadEmail, leadDno: nextLeadDno, leadName: nextLeadName },
      teamId
    );
    if (conflict) {
      const msg = `${nextLeadName} is already leading "${conflict.name}". One student/lead cannot lead 2 teams.`;
      showToast(msg, 'info');
      return { ok: false, error: msg };
    }

    const isThemeOnlyPatch =
      patch &&
      typeof patch === 'object' &&
      Object.keys(patch).every((k) => k === 'themeColor');

    if (!isThemeOnlyPatch && isSupabaseConfigured && supabase && authUser) {
      const leadChanged =
        Boolean(patch.temporaryPassword) ||
        (patch.leadName && patch.leadName.trim() !== existing?.leadName) ||
        (patch.leadEmail && nextLeadEmail !== existing?.leadEmail);

      if (leadChanged && nextLeadEmail) {
        const { data: fnData, error: fnErr } = await supabase.functions.invoke('create-team-lead', {
          body: {
            email: nextLeadEmail,
            fullName: nextLeadName,
            temporaryPassword: patch.temporaryPassword || '',
            groupId: teamId,
            groupName: nextName,
            groupDescription: nextDesc,
          },
        });
        if (fnErr || fnData?.error) {
          let msg = fnData?.error || fnErr?.message || 'Failed to update Team Lead assignment.';
          if (fnErr?.context) {
            try {
              const errJson = await fnErr.context.json();
              if (errJson?.error) msg = errJson.error;
              else if (errJson?.message) msg = errJson.message;
            } catch {
              // ignore non-JSON body
            }
          }
          showToast(msg, 'info');
          return { ok: false, error: msg };
        }
      } else {
        const { error: grpErr } = await supabase
          .from('groups')
          .update({ group_name: nextName, group_description: nextDesc })
          .eq('group_id', teamId);
        if (grpErr) {
          showToast(`Database error: ${grpErr.message}`, 'info');
          return { ok: false, error: grpErr.message };
        }
      }
      await hydrateRelationalData();
    }

    const res = await applyLocalChange(
      (prev) => {
        const hasTeam = (prev.teams || []).some((t) => t.id === teamId);
        const baseTeams = hasTeam
          ? prev.teams
          : [...(prev.teams || []), ...(existing ? [existing] : [])];
        const nextTeams = baseTeams.map((t) => {
          if (t.id !== teamId) return t;
          return {
            ...t,
            ...patch,
            teamCode: t.teamCode || generateUniqueTeamCode(baseTeams),
            themeColor: patch.themeColor || t.themeColor || pickRandomTeamTheme(baseTeams),
            leadDno: nextLeadDno,
            leadEmail: nextLeadEmail,
            temporaryPassword: patch.temporaryPassword
              ? patch.temporaryPassword
              : t.temporaryPassword,
          };
        });
        const updatedTeam = nextTeams.find((t) => t.id === teamId);
        return {
          ...prev,
          teams: nextTeams,
          students: updatedTeam
            ? (prev.students || []).map((s) => {
                if (!doesStudentMatchTeamLead(updatedTeam, s)) return s;
                const nextGroups = (s.groupIds || []).includes(teamId)
                  ? s.groupIds
                  : [...(s.groupIds || []), teamId];
                return { ...s, groupIds: nextGroups };
              })
            : prev.students,
        };
      },
      { immediate: true }
    );
    if (!res.ok) {
      showToast(`Updated locally only â€” database error: ${res.error}`, 'info');
      return { ok: false, error: res.error };
    }
    showToast('Team details updated.');
    return { ok: true };
  };

  const deleteTeam = async (teamId) => {
    if (isSupabaseConfigured && supabase && authUser) {
      const { error } = await supabase
        .from('groups')
        .delete()
        .eq('group_id', teamId);
      if (error) {
        showToast(`Could not delete team: ${error.message}`, 'info');
        return;
      }
      await hydrateRelationalData();
    }
    await applyLocalChange(
      (prev) => {
        const deletedTaskIds = new Set(
          (prev.tasks || []).filter((t) => t.groupId === teamId).map((t) => t.id)
        );

        return {
          ...prev,
          teams: (prev.teams || []).filter((t) => t.id !== teamId),
          students: (prev.students || []).map((s) => ({
            ...s,
            groupIds: (s.groupIds || []).filter((gid) => gid !== teamId),
          })),
          skills: (prev.skills || []).filter((sk) => sk.groupId !== teamId),
          tasks: (prev.tasks || []).filter((t) => t.groupId !== teamId),
          submissions: (prev.submissions || []).filter(
            (sub) => sub.groupId !== teamId && !deletedTaskIds.has(sub.taskId)
          ),
          builds: (prev.builds || []).filter((b) => b.groupId !== teamId),
          jobs: (prev.jobs || []).filter((j) => j.groupId !== teamId),
          meetups: (prev.meetups || []).filter((m) => m.groupId !== teamId),
          talks: (prev.talks || []).filter((tk) => tk.groupId !== teamId),
          notifications: (prev.notifications || []).filter((n) => n.groupId !== teamId),
        };
      },
      { immediate: true }
    );
    if (activeGroupId === teamId) setActiveGroupId(null);
    if (leadGroupId === teamId) setLeadGroupId(null);
    showToast('Team and all related team data deleted (Wiki preserved).', 'info');
  };

  const approveMembership = async (groupId, userId) => {
    if (!isSupabaseConfigured || !supabase) return;
    const { error } = await supabase
      .from('group_members')
      .update({ status: 'active' })
      .eq('group_id', groupId)
      .eq('user_id', userId);
    if (error) {
      showToast(`Approval failed: ${error.message}`, 'info');
      return;
    }
    await hydrateRelationalData();
    await applyLocalChange(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === userId && !s.groupIds.includes(groupId)
            ? { ...s, groupIds: [...s.groupIds, groupId] }
            : s
        ),
      }),
      { immediate: true }
    );
    showToast('Student membership approved.');
  };

  const rejectMembership = async (groupId, userId) => {
    if (!isSupabaseConfigured || !supabase) return;
    const { error } = await supabase
      .from('group_members')
      .update({ status: 'rejected' })
      .eq('group_id', groupId)
      .eq('user_id', userId);
    if (error) {
      showToast(`Rejection failed: ${error.message}`, 'info');
      return;
    }
    await hydrateRelationalData();
    await applyLocalChange(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === userId
            ? { ...s, groupIds: s.groupIds.filter((id) => id !== groupId) }
            : s
        ),
      }),
      { immediate: true }
    );
    showToast('Membership request rejected.', 'info');
  };

  const addStudentToTeam = async (teamId, { dno, name, email, password }) => {
    const cleanDno = String(dno || '').trim().toUpperCase();
    const cleanEmail =
      String(email || '').trim().toLowerCase() ||
      (cleanDno ? `${cleanDno.toLowerCase().replace(/[^a-z0-9]+/g, '')}@g2r2.edu` : '');

    if (isSupabaseConfigured && supabase && authUser) {
      const { data: targetProf } = await supabase
        .from('profiles')
        .select('*')
        .ilike('email', cleanEmail)
        .maybeSingle();

      if (targetProf) {
        const { error: memErr } = await supabase.from('group_members').upsert(
          {
            group_id: teamId,
            user_id: targetProf.user_id,
            membership_role: 'member',
            status: 'active',
          },
          { onConflict: 'group_id,user_id' }
        );

        if (memErr) {
          showToast(`Could not add student to team: ${memErr.message}`, 'info');
          return;
        }

        await hydrateRelationalData();
        showToast(`Successfully added ${targetProf.full_name || cleanDno}.`);
        return;
      }
    }

    const dupDnoConflict = cleanDno
      ? latestDataRef.current.students.find(
          (s) =>
            String(s.dno || '').trim().toUpperCase() === cleanDno &&
            s.email?.trim().toLowerCase() !== cleanEmail
        )
      : null;
    if (dupDnoConflict && email) {
      showToast(
        `D.No "${cleanDno}" already belongs to ${dupDnoConflict.name}. Each student must have a unique D.No.`,
        'info'
      );
      return;
    }

    const res = await applyLocalChange(
      (prev) => {
        const existing = prev.students.find(
          (s) =>
            (cleanDno && String(s.dno || '').trim().toUpperCase() === cleanDno) ||
            (cleanEmail && s.email?.trim().toLowerCase() === cleanEmail)
        );
        if (existing) {
          return {
            ...prev,
            students: prev.students.map((s) =>
              s.id === existing.id
                ? {
                    ...s,
                    dno: cleanDno || s.dno,
                    groupIds: s.groupIds.includes(teamId)
                      ? s.groupIds
                      : [...s.groupIds, teamId],
                    password: password?.trim() ? password.trim() : s.password,
                  }
                : s
            ),
          };
        }
        const newStu = {
          id: makeId('stu'),
          dno: cleanDno || `DNO-${Date.now().toString().slice(-4)}`,
          name: name.trim(),
          initials: getInitials(name),
          email: cleanEmail,
          password: password?.trim() || 'student123',
          college: 'Cohort 2026',
          groupIds: [teamId],
          lastActiveDaysAgo: 0,
        };
        return { ...prev, students: [newStu, ...prev.students] };
      },
      { immediate: true }
    );
    if (!res.ok) {
      showToast(`Added locally only â€” database error: ${res.error}`, 'info');
      return;
    }
    showToast(`Successfully added ${name}.`);
  };

  const transferStudent = async (studentId, fromTeamId, toTeamId) => {
    if (isSupabaseConfigured && supabase && authUser) {
      await supabase
        .from('group_members')
        .delete()
        .eq('group_id', fromTeamId)
        .eq('user_id', studentId);

      const { error } = await supabase.from('group_members').upsert(
        {
          group_id: toTeamId,
          user_id: studentId,
          membership_role: 'member',
          status: 'active',
        },
        { onConflict: 'group_id,user_id' }
      );
      if (error) {
        showToast(`Transfer failed: ${error.message}`, 'info');
        return;
      }
      await hydrateRelationalData();
    }

    applyLocalChange(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) => {
          if (s.id !== studentId) return s;
          const filtered = s.groupIds.filter((id) => id !== fromTeamId);
          return {
            ...s,
            groupIds: filtered.includes(toTeamId) ? filtered : [...filtered, toTeamId],
          };
        }),
      }),
      { immediate: true }
    );
    showToast('Student transferred to destination team.');
  };

  const removeStudentFromTeam = async (studentId, teamId) => {
    if (isSupabaseConfigured && supabase && authUser) {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', teamId)
        .eq('user_id', studentId);
      if (error) {
        showToast(`Removal failed: ${error.message}`, 'info');
        return;
      }
      await hydrateRelationalData();
    }

    applyLocalChange(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? { ...s, groupIds: s.groupIds.filter((id) => id !== teamId) }
            : s
        ),
      }),
      { immediate: true }
    );
    showToast('Student removed from team.', 'info');
  };

  const createAdminTalk = ({ topic, speaker, description, teamId = 'all', date = '', time = '06:00 PM', meetingLink = '' }) => {
    const cleanTopic = String(topic || '').trim();
    const cleanSpeaker = String(speaker || '').trim();
    const cleanDesc = String(description || '').trim();
    if (!cleanTopic) return { ok: false, error: 'Please enter a topic.' };
    if (!cleanSpeaker) return { ok: false, error: 'Please enter a speaker name.' };

    const activeTeamsList = (latestDataRef.current.teams || []).filter((t) => !t.archived);
    if (activeTeamsList.length === 0) {
      return { ok: false, error: 'No active teams available.' };
    }

    const todayIso = getLocalTodayIso();
    const cleanDate = String(date || '').trim() || todayIso;
    if (cleanDate < todayIso) {
      return { ok: false, error: 'Past dates cannot be scheduled. Choose today or a future date.' };
    }
    const cleanTime = String(time || '').trim() || '06:00 PM';
    const rawLink = String(meetingLink || '').trim();
    const cleanLink = rawLink
      ? /^(https?:\/\/|mailto:|tel:)/i.test(rawLink)
        ? rawLink
        : `https://${rawLink}`
      : 'https://meet.google.com/g2r2-talkup-live';

    const requesterName =
      profile?.full_name || latestDataRef.current.adminConfig?.name || 'Program Admin';

    let newTalks = [];
    if (teamId === 'all') {
      newTalks = [
        {
          id: makeId('talk'),
          broadcastBatchId: null,
          assignedScope: 'all',
          groupId: 'all',
          teamName: 'All Teams',
          requesterId: 'admin',
          requesterName,
          topic: cleanTopic,
          preferredSpeaker: cleanSpeaker,
          reason: cleanDesc,
          mandatory: true,
          status: 'Scheduled',
          votes: [],
          proposedDate: '',
          scheduledDate: cleanDate,
          scheduledTime: cleanTime,
          meetingLink: cleanLink,
          leadNote: 'Mandatory TalkUp posted by Admin.',
          adminDeclineReason: '',
          requestedAt: 'Just now',
          ratings: {},
        },
      ];
    } else {
      const targetTeam = activeTeamsList.find((t) => t.id === teamId);
      if (!targetTeam) {
        return { ok: false, error: 'Please choose a team.' };
      }
      newTalks = [
        {
          id: makeId('talk'),
          broadcastBatchId: null,
          assignedScope: 'team',
          groupId: targetTeam.id,
          teamName: targetTeam.name,
          requesterId: 'admin',
          requesterName,
          topic: cleanTopic,
          preferredSpeaker: cleanSpeaker,
          reason: cleanDesc,
          mandatory: true,
          status: 'Scheduled',
          votes: [],
          proposedDate: '',
          scheduledDate: cleanDate,
          scheduledTime: cleanTime,
          meetingLink: cleanLink,
          leadNote: 'Mandatory TalkUp posted by Admin.',
          adminDeclineReason: '',
          requestedAt: 'Just now',
          ratings: {},
        },
      ];
    }

    const notif =
      teamId === 'all'
        ? {
            id: makeId('notif'),
            activityKey: `admin-talk-all:${newTalks[0]?.id || cleanTopic}`,
            scope: 'global',
            tag: 'talkup',
            talkId: newTalks[0]?.id,
            groupId: null,
            teamName: 'All Teams',
            icon: 'campaign',
            title: `Mandatory TalkUp: ${cleanTopic}`,
            body: `${requesterName} scheduled "${cleanTopic}" by ${cleanSpeaker} on ${cleanDate} for all teams.`,
            time: 'Just now',
            read: false,
          }
        : {
            id: makeId('notif'),
            activityKey: `admin-talk-team:${newTalks[0]?.id || cleanTopic}`,
            scope: 'group',
            tag: 'talkup',
            talkId: newTalks[0]?.id,
            groupId: newTalks[0].groupId,
            teamName: newTalks[0].teamName,
            icon: 'campaign',
            title: `Mandatory TalkUp: ${cleanTopic}`,
            body: `${requesterName} posted a mandatory TalkUp "${cleanTopic}" by ${cleanSpeaker} for ${targetTeams[0].name}.`,
            time: 'Just now',
            read: false,
          };

    applyLocalChange(
      (prev) => ({
        ...prev,
        talks: [...newTalks, ...(prev.talks || [])],
        notifications: appendNotification(prev.notifications, notif),
      }),
      { immediate: true }
    );
    showToast(
      teamId === 'all'
        ? `Mandatory TalkUp "${cleanTopic}" posted to all teams.`
        : `Mandatory TalkUp "${cleanTopic}" posted to ${targetTeams[0].name}.`
    );
    return { ok: true };
  };

  const acceptTalkUp = (talkId, scheduleInput = {}) => {
    const todayIso = getLocalTodayIso();
    const currentTarget = latestDataRef.current.talks.find((t) => t.id === talkId);
    const chosenDate = scheduleInput?.date || currentTarget?.scheduledDate || '';
    if (!chosenDate || chosenDate < todayIso) {
      showToast('Past dates cannot be scheduled. Choose today or a future date.', 'error');
      return false;
    }
    applyLocalChange(
      (prev) => {
        const target = prev.talks.find((t) => t.id === talkId);
        const schedDate = scheduleInput?.date || target?.scheduledDate || todayIso;
        const schedTime = scheduleInput?.time || target?.scheduledTime || '06:00 PM';
        const rawSchedLink = String(
          scheduleInput?.meetingLink ||
            target?.meetingLink ||
            'https://meet.google.com/g2r2-talkup-live'
        ).trim();
        const schedLink = rawSchedLink
          ? /^(https?:\/\/|mailto:|tel:)/i.test(rawSchedLink)
            ? rawSchedLink
            : `https://${rawSchedLink}`
          : '';
        const notif = target
          ? {
              id: makeId('notif'),
              activityKey: `talk-scheduled:${target.id}`,
              scope: 'group',
              tag: 'talkup',
              talkId: target.id,
              groupId: target.groupId,
              teamName: target.teamName || 'Team',
              icon: 'campaign',
              title: `TalkUp Scheduled: ${target.topic}`,
              body: `Scheduled on ${schedDate} at ${schedTime} for ${target.teamName || 'your team'}.`,
              time: 'Just now',
              read: false,
            }
          : null;
        return {
          ...prev,
          talks: prev.talks.map((t) =>
            t.id === talkId
              ? {
                  ...t,
                  status: 'Scheduled',
                  scheduledDate: schedDate,
                  scheduledTime: schedTime,
                  meetingLink: schedLink,
                }
              : t
          ),
          notifications: notif ? appendNotification(prev.notifications, notif) : prev.notifications,
        };
      },
      { immediate: true }
    );
    showToast('TalkUp scheduled and team notified.');
    return true;
  };

  const declineTalkUp = (talkId, reason) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        talks: prev.talks.map((t) =>
          t.id === talkId
            ? { ...t, status: 'Rejected', adminDeclineReason: reason }
            : t
        ),
      }),
      { immediate: true }
    );
    showToast('TalkUp declined.', 'info');
  };

  const completeTalkUp = (talkId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        talks: prev.talks.map((t) =>
          t.id === talkId ? { ...t, status: 'Completed' } : t
        ),
      }),
      { immediate: true }
    );
    showToast('TalkUp marked as completed.');
  };

  const clearAllData = async () => {
    const fresh = buildDefaultState();
    await applyLocalChange(fresh, { immediate: true });
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('app_state')
        .upsert(
          {
            id: LEGACY_APP_STATE_ID,
            data: fresh,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
    }
    setCurrentStudentId(null);
    setActiveGroupId(null);
    setLeadGroupId(null);
    showToast('All workspace data cleared.', 'info');
  };

  // User Management (Excel Bulk Import + Unique D.No Students)
  const importStudentsFromExcel = async (rows = []) => {
    let addedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    const res = await applyLocalChange(
      (prev) => {
        const byDno = new Map();
        (prev.students || []).forEach((s) => {
          const key = String(s.dno || '').trim().toUpperCase();
          if (key) byDno.set(key, s);
        });

        const nextStudents = [...(prev.students || [])];
        const seenInBatch = new Set();

        rows.forEach((raw) => {
          const dno = String(raw.dno || '').trim().toUpperCase();
          const name = String(raw.name || '').trim();
          const password = String(raw.password || '').trim();
          if (!dno || !name || !password || seenInBatch.has(dno)) {
            skippedCount += 1;
            return;
          }
          seenInBatch.add(dno);

          const derivedEmail =
            String(raw.email || '').trim().toLowerCase() ||
            `${dno.toLowerCase().replace(/[^a-z0-9]+/g, '')}@g2r2.edu`;

          const existing = byDno.get(dno);
          if (existing) {
            const idx = nextStudents.findIndex((s) => s.id === existing.id);
            if (idx !== -1) {
              nextStudents[idx] = {
                ...nextStudents[idx],
                dno,
                name,
                initials: getInitials(name),
                password,
                email: nextStudents[idx].email || derivedEmail,
              };
              updatedCount += 1;
            }
          } else {
            const created = {
              id: makeId('stu'),
              dno,
              name,
              initials: getInitials(name),
              email: derivedEmail,
              password,
              college: 'Cohort 2026',
              groupIds: [],
              lastActiveDaysAgo: 0,
            };
            nextStudents.unshift(created);
            byDno.set(dno, created);
            addedCount += 1;
          }
        });

        return { ...prev, students: nextStudents };
      },
      { immediate: true }
    );

    if (!res.ok) {
      showToast(`Excel import saved locally only: ${res.error}`, 'info');
      return { ok: false, error: res.error };
    }

    showToast(
      `Imported ${addedCount} new, updated ${updatedCount}${
        skippedCount ? `, skipped ${skippedCount}` : ''
      }.`
    );
    return { ok: true, addedCount, updatedCount, skippedCount };
  };

  const addOrUpdateStudentUser = async ({ id = null, dno, name, email, password, groupIds = [] }) => {
    const cleanDno = String(dno || '').trim().toUpperCase();
    const cleanName = String(name || '').trim();
    const cleanPass = String(password || '').trim();
    if (!cleanDno || !cleanName || (!id && !cleanPass)) {
      return { ok: false, error: 'D.No, Name, and Password are required.' };
    }

    const duplicateDno = latestDataRef.current.students.find(
      (s) => s.id !== id && String(s.dno || '').trim().toUpperCase() === cleanDno
    );
    if (duplicateDno) {
      return {
        ok: false,
        error: `D.No "${cleanDno}" is already assigned to ${duplicateDno.name}. Each student must have a unique D.No.`,
      };
    }

    const cleanEmail =
      String(email || '').trim().toLowerCase() ||
      `${cleanDno.toLowerCase().replace(/[^a-z0-9]+/g, '')}@g2r2.edu`;

    const res = await applyLocalChange(
      (prev) => {
        if (id) {
          return {
            ...prev,
            students: prev.students.map((s) =>
              s.id === id
                ? {
                    ...s,
                    dno: cleanDno,
                    name: cleanName,
                    initials: getInitials(cleanName),
                    email: cleanEmail,
                    password: cleanPass || s.password,
                    groupIds: Array.isArray(groupIds) ? groupIds : s.groupIds,
                  }
                : s
            ),
          };
        }
        const created = {
          id: makeId('stu'),
          dno: cleanDno,
          name: cleanName,
          initials: getInitials(cleanName),
          email: cleanEmail,
          password: cleanPass,
          college: 'Cohort 2026',
          groupIds: Array.isArray(groupIds) ? groupIds : [],
          lastActiveDaysAgo: 0,
        };
        return { ...prev, students: [created, ...prev.students] };
      },
      { immediate: true }
    );

    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    showToast(id ? `Updated ${cleanName} (${cleanDno}).` : `Added ${cleanName} (${cleanDno}).`);
    return { ok: true };
  };

  const deleteStudentUser = async (studentId) => {
    await applyLocalChange(
      (prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
      }),
      { immediate: true }
    );
    showToast('Student removed from directory.', 'info');
  };

  // Admin Profile & Password Update
  const updateAdminProfile = async ({ name, username, email, photoUrl, currentPassword, newPassword }) => {
    const cleanName = String(name || currentCfgFallbackName() || '').trim();
    function currentCfgFallbackName() {
      return latestDataRef.current.adminConfig?.name || 'Program Admin';
    }
    const currentCfg = latestDataRef.current.adminConfig || buildDefaultAdminConfig();
    const cleanUsername = String(username || currentCfg.username || 'admin').trim().toLowerCase();
    const cleanEmail = String(email || currentCfg.email || 'admin@g2r2.edu').trim().toLowerCase();
    if (!cleanName || !cleanUsername) {
      return { ok: false, error: 'Name and Username are required.' };
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      if (!authUser && currentPassword !== currentCfg.password) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      if (isSupabaseConfigured && supabase && authUser) {
        const { error: authErr } = await supabase.auth.updateUser({ password: newPassword });
        if (authErr) {
          return { ok: false, error: authErr.message };
        }
      }
    }

    if (isSupabaseConfigured && supabase && authUser) {
      await supabase
        .from('profiles')
        .update({ full_name: cleanName })
        .eq('user_id', authUser.id);
    }

    const nextCfg = {
      ...currentCfg,
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      ...(photoUrl !== undefined ? { photoUrl } : {}),
      password: newPassword ? newPassword : currentCfg.password,
    };

    const res = await applyLocalChange(
      (prev) => ({
        ...prev,
        adminConfig: nextCfg,
      }),
      { immediate: true }
    );

    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    if (photoUrl !== undefined && !newPassword && name === undefined) {
      showToast(photoUrl ? 'Profile photo updated.' : 'Profile photo removed.');
    } else {
      showToast(newPassword ? 'Admin profile and password updated.' : 'Admin profile updated.');
    }
    return { ok: true };
  };

  const updateStudentProfile = async ({ name, photoUrl, currentPassword, newPassword }) => {
    const cleanName = String(name !== undefined ? name : currentStudent?.name || '').trim();
    if (!cleanName) {
      return { ok: false, error: 'Name is required.' };
    }
    if (!currentStudent) {
      return { ok: false, error: 'Student account not found.' };
    }

    const storedStudent = latestDataRef.current.students.find((s) => s.id === currentStudent.id);
    if (!storedStudent && ledTeamForStudent) {
      return updateLeadProfile({ name: cleanName, photoUrl, currentPassword, newPassword });
    }
    if (!storedStudent) {
      return { ok: false, error: 'Student account not found.' };
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      const linkedTeam = latestDataRef.current.teams.find((t) =>
        doesStudentMatchTeamLead(t, storedStudent)
      );
      const currNorm = String(currentPassword || '').trim().toLowerCase();
      const dnoNorm = String(storedStudent.dno || '').trim().toLowerCase();
      const matchesStored =
        (storedStudent.password && currentPassword === storedStudent.password) ||
        (linkedTeam?.temporaryPassword && currentPassword === linkedTeam.temporaryPassword) ||
        (dnoNorm && currNorm === dnoNorm && (!storedStudent.password || storedStudent.password === storedStudent.dno));
      if (!matchesStored) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      if (isSupabaseConfigured && supabase && authUser) {
        const { error: authErr } = await supabase.auth.updateUser({ password: newPassword });
        if (authErr) {
          return { ok: false, error: authErr.message };
        }
      }
    }

    const res = await applyLocalChange(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === storedStudent.id
            ? {
                ...s,
                name: cleanName,
                initials: getInitials(cleanName),
                ...(photoUrl !== undefined ? { photoUrl } : {}),
                password: newPassword ? newPassword : s.password,
              }
            : s
        ),
        teams:
          photoUrl !== undefined || newPassword
            ? prev.teams.map((t) =>
                doesStudentMatchTeamLead(t, storedStudent)
                  ? {
                      ...t,
                      ...(photoUrl !== undefined ? { leadPhotoUrl: photoUrl } : {}),
                      ...(newPassword ? { temporaryPassword: newPassword } : {}),
                    }
                  : t
              )
            : prev.teams,
      }),
      { immediate: true }
    );
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    if (photoUrl !== undefined && !newPassword && name === undefined) {
      showToast(photoUrl ? 'Profile photo updated.' : 'Profile photo removed.');
    } else {
      showToast(newPassword ? 'Profile and password updated.' : 'Profile updated.');
    }
    return { ok: true };
  };

  const updateLeadProfile = async ({ name, photoUrl, currentPassword, newPassword }) => {
    const targetTeam = leadGroup || ledTeamForStudent;
    const cleanName = String(name !== undefined ? name : targetTeam?.leadName || '').trim();
    if (!cleanName) {
      return { ok: false, error: 'Name is required.' };
    }
    if (!targetTeam) {
      return { ok: false, error: 'Team Lead profile not found.' };
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      const linkedStu = latestDataRef.current.students.find((s) =>
        doesStudentMatchTeamLead(targetTeam, s)
      );
      const currNorm = String(currentPassword || '').trim().toLowerCase();
      const dnoNorm = String(targetTeam.leadDno || linkedStu?.dno || '').trim().toLowerCase();
      const matchesStored =
        (targetTeam.temporaryPassword && currentPassword === targetTeam.temporaryPassword) ||
        (linkedStu?.password && currentPassword === linkedStu.password) ||
        (dnoNorm && currNorm === dnoNorm && (!targetTeam.temporaryPassword || targetTeam.temporaryPassword === dnoNorm));
      if (!matchesStored) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      if (isSupabaseConfigured && supabase && authUser) {
        const { error: authErr } = await supabase.auth.updateUser({ password: newPassword });
        if (authErr) {
          return { ok: false, error: authErr.message };
        }
      }
    }

    const res = await applyLocalChange(
      (prev) => ({
        ...prev,
        teams: prev.teams.map((t) =>
          t.id === targetTeam.id
            ? {
                ...t,
                leadName: cleanName,
                ...(photoUrl !== undefined ? { leadPhotoUrl: photoUrl } : {}),
                temporaryPassword: newPassword ? newPassword : t.temporaryPassword,
              }
            : t
        ),
        students: prev.students.map((s) =>
          doesStudentMatchTeamLead(targetTeam, s)
            ? {
                ...s,
                name: cleanName,
                initials: getInitials(cleanName),
                ...(photoUrl !== undefined ? { photoUrl } : {}),
                ...(newPassword ? { password: newPassword } : {}),
              }
            : s
        ),
      }),
      { immediate: true }
    );
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    if (photoUrl !== undefined && !newPassword && name === undefined) {
      showToast(photoUrl ? 'Profile photo updated.' : 'Profile photo removed.');
    } else {
      showToast(newPassword ? 'Lead profile and password updated.' : 'Lead profile updated.');
    }
    return { ok: true };
  };

  // ============================================================================
  // Community Wiki Navigation
  // ============================================================================
  const navigateWiki = useCallback(
    (nextPath = '/wiki') => {
      const cleanPath = String(nextPath || '/wiki').startsWith('/wiki') ? nextPath : '/wiki';
      setWikiRoute(cleanPath);
      if (typeof window !== 'undefined' && window.location.pathname !== cleanPath) {
        window.history.pushState({}, '', cleanPath);
      }
      if (authRole === 'student') setStudentPage('wiki');
      else if (authRole === 'lead') setLeadPage('wiki');
      else if (authRole === 'admin') setAdminPage('wiki');
    },
    [authRole]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onPopState = () => {
      const path = window.location.pathname || '/';
      if (path.startsWith('/wiki')) {
        setWikiRoute(path);
        if (authRole === 'student') setStudentPage('wiki');
        else if (authRole === 'lead') setLeadPage('wiki');
        else if (authRole === 'admin') setAdminPage('wiki');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [authRole]);

  const value = {
    data: mergedData,
    authUser,
    profile,
    memberships,
    allProfiles,
    mustChangePassword: false,
    authRole,
    setAuthRole,
    currentStudent,
    studentGroups,
    pendingStudentGroups,
    rejectedStudentGroups,
    activeGroupId,
    activeGroup,
    studentPage,
    setStudentPage,
    studentHubTab,
    setStudentHubTab,
    redirectNotice,
    setRedirectNotice,
    leadGroupId,
    setLeadGroupId,
    leadVerifiedTeamId,
    leadGroup,
    ledTeamForStudent,
    linkedStudentForLead,
    leadMemberTeams,
    switchToLeadSpace,
    switchToStudentTeam,
    leadPage,
    setLeadPage,
    leadMeetupsTab,
    setLeadMeetupsTab,
    adminPage,
    setAdminPage,
    adminHubTab,
    setAdminHubTab,
    toast,
    showToast,
    isSupabaseConfigured,
    supabaseSyncStatus,
    refreshFromSupabase: () => hydrateFromSupabase({ silent: false }),
    isOnline,
    canInstall: Boolean(deferredPrompt),
    promptInstall,
    registerStudent,
    signInWithCredentials,
    changeLeadPassword,
    signOut,
    selectGroup,
    clearGroupToOverview,
    markAllNotificationsRead,
    submitTaskEvidence,
    publishBuild,
    deleteBuild,
    rsvpMeetup,
    submitTalkRequest,
    toggleTalkVote,
    rateCompletedTalk,
    saveJob,
    deleteJob,
    addSkill,
    renameSkill,
    deleteSkill,
    createTask,
    assignAdminTask,
    reviewSubmission,
    scheduleMeetup,
    updateMeetup,
    cancelMeetup,
    deleteTalk,
    createLeadTalk,
    reviewTalkRequest,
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
    updateStudentProfile,
    updateLeadProfile,
    wikiRoute,
    navigateWiki,
    createAdminTalk,
    acceptTalkUp,
    declineTalkUp,
    completeTalkUp,
    clearAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
