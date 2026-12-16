import DOMPurify from 'dompurify';
import { isSupabaseConfigured, supabase } from './supabase';

export const WIKI_BUCKET = 'community-files';
export const WIKI_PAGE_SIZE = 8;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_EXTS = ['pdf', 'png', 'jpg', 'webp', 'docx', 'pptx', 'txt'];

export const WIKI_CATEGORIES = [
  { name: 'Interview Preparation', color: '#B07A00', textColor: '#7A5400', bgTint: '#FDF5DF' },
  { name: 'General', color: '#4B5D73', textColor: '#374657', bgTint: '#EEF2F6' },
  { name: 'Learning Resources', color: '#7A3FC4', textColor: '#5B2B98', bgTint: '#F2ECFB' },
];

const CUSTOM_CATEGORY_PALETTE = [
  { color: '#0E7C86', textColor: '#0A5E66', bgTint: '#E6F5F6' },
  { color: '#D9531E', textColor: '#A93D12', bgTint: '#FDEEE7' },
  { color: '#C2255C', textColor: '#9E1B49', bgTint: '#FCE9F0' },
  { color: '#2563C9', textColor: '#1B4D9E', bgTint: '#EAF1FC' },
  { color: '#2F8F4E', textColor: '#216A39', bgTint: '#EBF7EE' },
  { color: '#7A3FC4', textColor: '#5B2B98', bgTint: '#F2ECFB' },
];

const CATEGORY_MAP = Object.fromEntries(WIKI_CATEGORIES.map((c) => [c.name, c]));

export function getCategoryMeta(categoryName) {
  const clean = String(categoryName || '').trim();
  if (!clean) return CATEGORY_MAP.General;
  if (CATEGORY_MAP[clean]) return CATEGORY_MAP[clean];
  if (clean === 'General Discussion') return { ...CATEGORY_MAP.General, name: clean };
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  const palette = CUSTOM_CATEGORY_PALETTE[hash % CUSTOM_CATEGORY_PALETTE.length];
  return { name: clean, ...palette };
}

export function getAuthorAvatarColor(authorName) {
  const str = String(authorName || 'Member').trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  const cat = WIKI_CATEGORIES[hash % WIKI_CATEGORIES.length];
  // Use slightly darkened text-safe hex so white initials always meet WCAG AA contrast
  return cat.color === '#B07A00' ? '#8C6100' : cat.color;
}

export function getInitials(name) {
  return (
    String(name || 'M')
      .trim()
      .split(/\s+/)
      .map((part) => part[0] || '')
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'M'
  );
}

export function sanitizeWikiHtml(rawHtml) {
  const clean = DOMPurify.sanitize(String(rawHtml || ''), {
    ALLOWED_TAGS: [
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      'h1',
      'h2',
      'h3',
      'ul',
      'ol',
      'li',
      'a',
      'blockquote',
      'code',
      'pre',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
  return clean;
}

export function htmlToPlainText(rawHtml) {
  const str = String(rawHtml || '');
  if (!str) return '';
  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(str, 'text/html');
    return (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
  }
  return str.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function truncatePreview(rawHtml, maxChars = 200) {
  const text = htmlToPlainText(rawHtml);
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars).trimEnd()}…`;
}

export function formatPostedDate(createdAt, updatedAt) {
  if (!createdAt) return 'Posted recently';
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return `Posted ${createdAt}`;

  const dateText = created.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  let editedSuffix = '';
  if (updatedAt) {
    const updated = new Date(updatedAt);
    if (!Number.isNaN(updated.getTime()) && updated.getTime() - created.getTime() > 60 * 1000) {
      editedSuffix = ' (edited)';
    }
  }

  return `Posted ${dateText}${editedSuffix}`;
}

export function formatCommentTime(dateInput) {
  if (!dateInput) return 'just now';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getFileExtension(fileName) {
  const parts = String(fileName || '').toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
}

export function validateAttachmentFile(file) {
  if (!file) return { ok: true, file: null };
  const ext = getFileExtension(file.name);
  if (!ALLOWED_ATTACHMENT_EXTS.includes(ext)) {
    return {
      ok: false,
      error: `"${file.name}" is not supported. Allowed: ${ALLOWED_ATTACHMENT_EXTS.join(', ')}.`,
    };
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return {
      ok: false,
      error: `"${file.name}" exceeds the 10 MB size limit.`,
    };
  }
  return { ok: true, file };
}

export function formatFileSize(bytes) {
  const b = Number(bytes || 0);
  if (!b) return '';
  if (b < 1024) return `${b} B`;
  const kb = b / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function friendlyWikiError(err, fallback = 'Something went wrong. Please try again.') {
  const msg = String(err?.message || err || '');
  const code = err?.code || '';
  if (code === 'PGRST205' || code === '42P01' || /does not exist|Could not find the table/i.test(msg)) {
    return 'Community Wiki database tables are not set up yet. Run supabase/migrations/005_community_wiki.sql in Supabase SQL Editor.';
  }
  if (/row-level security/i.test(msg) || code === '42501') {
    return 'Permission denied by database policy. Please check migration 005_community_wiki.sql.';
  }
  return msg || fallback;
}

const POST_COLUMNS =
  'id, user_id, author_name, author_role, title, content, category, attachment_url, attachment_name, attachment_size, attachment_mime, likes_count, comments_count, trend_score, created_at, updated_at';

const COMMENT_COLUMNS =
  'id, post_id, parent_id, user_id, author_name, author_role, content, created_at, updated_at';

function mapPostRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    authorName: row.author_name || 'Member',
    authorRole: row.author_role || 'student',
    title: row.title || '',
    content: row.content || '',
    category: row.category || 'General Discussion',
    attachmentUrl: row.attachment_url || null,
    attachmentName: row.attachment_name || null,
    attachmentSize: row.attachment_size || null,
    attachmentMime: row.attachment_mime || null,
    likesCount: Number(row.likes_count || 0),
    commentsCount: Number(row.comments_count || 0),
    trendScore: Number(row.trend_score || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCommentRow(row) {
  return {
    id: row.id,
    postId: row.post_id,
    parentId: row.parent_id || null,
    userId: row.user_id,
    authorName: row.author_name || 'Member',
    authorRole: row.author_role || 'student',
    content: row.content || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const LOCAL_WIKI_STORAGE_KEY = 'g2r2_local_community_wiki_v1';

function useLocalWikiMode() {
  return !isSupabaseConfigured || !supabase;
}

const SAMPLE_LOCAL_WIKI_IDS = new Set([
  'local-wiki-1',
  'local-wiki-2',
  'local-wiki-3',
]);

function buildLocalWikiSeed() {
  return {
    posts: [],
    comments: [],
    likesByUser: {},
  };
}

function readLocalWikiStore() {
  if (typeof window === 'undefined') return buildLocalWikiSeed();
  try {
    const raw = window.localStorage.getItem(LOCAL_WIKI_STORAGE_KEY);
    if (!raw) {
      const seed = buildLocalWikiSeed();
      window.localStorage.setItem(LOCAL_WIKI_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    return {
      posts: Array.isArray(parsed?.posts)
        ? parsed.posts.filter((p) => !SAMPLE_LOCAL_WIKI_IDS.has(p?.id))
        : [],
      comments: Array.isArray(parsed?.comments)
        ? parsed.comments.filter((c) => !SAMPLE_LOCAL_WIKI_IDS.has(c?.postId))
        : [],
      likesByUser:
        parsed?.likesByUser && typeof parsed.likesByUser === 'object'
          ? parsed.likesByUser
          : {},
    };
  } catch {
    return buildLocalWikiSeed();
  }
}

function writeLocalWikiStore(store) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_WIKI_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function makeLocalId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read attachment file.'));
    reader.readAsDataURL(file);
  });
}

export async function fetchWikiPostsPage({
  search = '',
  category = 'All Posts',
  myPostsOnly = false,
  userId = '',
  offset = 0,
  limit = WIKI_PAGE_SIZE,
} = {}) {
  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    const q = String(search || '').trim().toLowerCase();
    const filtered = store.posts
      .filter((p) => {
        if (myPostsOnly && userId && String(p.userId) !== String(userId)) return false;
        if (category && category !== 'All Posts' && p.category !== category) return false;
        if (!q) return true;
        return String(p.authorName || '').toLowerCase().includes(q);
      })
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const posts = filtered.slice(offset, offset + limit);
    return {
      posts,
      totalCount: filtered.length,
      hasMore: offset + posts.length < filtered.length,
    };
  }
  let query = supabase
    .from('wiki_posts')
    .select(POST_COLUMNS, { count: 'exact' })
    .order('created_at', { ascending: false });

  if (myPostsOnly && userId) {
    query = query.eq('user_id', String(userId));
  }
  if (category && category !== 'All Posts') {
    query = query.eq('category', category);
  }
  const q = String(search || '').trim().replace(/[,%()]/g, ' ').trim();
  if (q) {
    query = query.ilike('author_name', `%${q}%`);
  }

  const { data, error, count } = await query.range(offset, offset + limit - 1);
  if (error) throw error;

  const posts = (data || []).map(mapPostRow);
  const totalCount = typeof count === 'number' ? count : offset + posts.length;
  return {
    posts,
    totalCount,
    hasMore: offset + posts.length < totalCount,
  };
}

export async function fetchTrendingWikiPosts(limit = 3) {
  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    return [...store.posts]
      .sort((a, b) => {
        const diff = Number(b.likesCount || 0) - Number(a.likesCount || 0);
        if (diff !== 0) return diff;
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      })
      .slice(0, limit);
  }
  const { data, error } = await supabase
    .from('wiki_posts')
    .select(POST_COLUMNS)
    .order('likes_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map(mapPostRow);
}

export async function fetchWikiCategories() {
  const base = WIKI_CATEGORIES.map((c) => c.name);
  const seen = new Set(base);
  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    for (const p of store.posts || []) {
      const cat = String(p?.category || '').trim();
      if (cat && !seen.has(cat)) {
        seen.add(cat);
        base.push(cat);
      }
    }
    return base;
  }
  const { data, error } = await supabase.from('wiki_posts').select('category');
  if (error) return base;
  for (const row of data || []) {
    const cat = String(row?.category || '').trim();
    if (cat && !seen.has(cat)) {
      seen.add(cat);
      base.push(cat);
    }
  }
  return base;
}

export async function fetchWikiPostById(postId) {
  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    return store.posts.find((p) => p.id === postId) || null;
  }
  const { data, error } = await supabase
    .from('wiki_posts')
    .select(POST_COLUMNS)
    .eq('id', postId)
    .maybeSingle();

  if (error) throw error;
  return data ? mapPostRow(data) : null;
}

export async function fetchUserLikedPostIds(userId) {
  if (!userId) return [];
  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    return Array.isArray(store.likesByUser[String(userId)])
      ? store.likesByUser[String(userId)]
      : [];
  }
  const { data, error } = await supabase
    .from('wiki_post_likes')
    .select('post_id')
    .eq('user_id', String(userId));
  if (error) throw error;
  return (data || []).map((r) => r.post_id);
}

export async function uploadCommunityAttachment(file, userId) {
  const validation = validateAttachmentFile(file);
  if (!validation.ok) {
    throw new Error(validation.error);
  }
  if (useLocalWikiMode()) {
    const dataUrl = await readFileAsDataUrl(file);
    return {
      attachmentUrl: dataUrl,
      attachmentName: file.name,
      attachmentSize: file.size,
      attachmentMime: file.type || 'application/octet-stream',
    };
  }
  const safeUser = String(userId || 'member').replace(/[^a-zA-Z0-9._-]+/g, '_');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_');
  const path = `${safeUser}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadErr } = await supabase.storage
    .from(WIKI_BUCKET)
    .upload(path, file, {
      upsert: false,
      contentType: file.type || 'application/octet-stream',
    });

  if (uploadErr) throw uploadErr;
  return {
    attachmentUrl: path,
    attachmentName: file.name,
    attachmentSize: file.size,
    attachmentMime: file.type || 'application/octet-stream',
  };
}

export async function removeCommunityAttachment(storagePath) {
  if (!isSupabaseConfigured || !supabase || !storagePath) return;
  await supabase.storage.from(WIKI_BUCKET).remove([storagePath]).catch(() => {});
}

export async function getCommunityAttachmentSignedUrl(storagePath, downloadName = null) {
  if (!storagePath) return null;
  if (useLocalWikiMode()) return storagePath;
  const options = downloadName ? { download: downloadName } : undefined;
  const { data, error } = await supabase.storage
    .from(WIKI_BUCKET)
    .createSignedUrl(storagePath, 300, options);
  if (error) throw error;
  return data?.signedUrl || null;
}

export async function createWikiPost({
  title,
  content,
  category,
  file,
  actor,
}) {
  const cleanTitle = String(title || '').trim();
  const cleanContent = sanitizeWikiHtml(content);
  if (!cleanTitle) throw new Error('Post title is required.');
  if (!htmlToPlainText(cleanContent)) throw new Error('Post content cannot be empty.');

  const userId = String(actor?.id || '').trim() || 'member';
  let attachment = {
    attachmentUrl: null,
    attachmentName: null,
    attachmentSize: null,
    attachmentMime: null,
  };

  if (file) {
    attachment = await uploadCommunityAttachment(file, userId);
  }

  if (useLocalWikiMode()) {
    const now = new Date().toISOString();
    const post = {
      id: makeLocalId('local-wiki'),
      userId,
      authorName: String(actor?.name || 'Member').trim(),
      authorRole: String(actor?.role || 'student').trim().toLowerCase(),
      title: cleanTitle,
      content: cleanContent,
      category: getCategoryMeta(category).name,
      attachmentUrl: attachment.attachmentUrl,
      attachmentName: attachment.attachmentName,
      attachmentSize: attachment.attachmentSize,
      attachmentMime: attachment.attachmentMime,
      likesCount: 0,
      commentsCount: 0,
      trendScore: 0,
      createdAt: now,
      updatedAt: now,
    };
    const store = readLocalWikiStore();
    store.posts = [post, ...store.posts];
    writeLocalWikiStore(store);
    return post;
  }

  const { data, error } = await supabase
    .from('wiki_posts')
    .insert({
      user_id: userId,
      author_name: String(actor?.name || 'Member').trim(),
      author_role: String(actor?.role || 'student').trim().toLowerCase(),
      title: cleanTitle,
      content: cleanContent,
      category: getCategoryMeta(category).name,
      attachment_url: attachment.attachmentUrl,
      attachment_name: attachment.attachmentName,
      attachment_size: attachment.attachmentSize,
      attachment_mime: attachment.attachmentMime,
    })
    .select(POST_COLUMNS)
    .single();

  if (error) {
    if (attachment.attachmentUrl) {
      await removeCommunityAttachment(attachment.attachmentUrl);
    }
    throw error;
  }

  return mapPostRow(data);
}

export async function updateWikiPost({
  postId,
  title,
  content,
  category,
  newFile,
  removeExistingAttachment = false,
  existingAttachmentUrl = null,
  existingAttachmentName = null,
  existingAttachmentSize = null,
  existingAttachmentMime = null,
  actor,
}) {
  const cleanTitle = String(title || '').trim();
  const cleanContent = sanitizeWikiHtml(content);
  if (!cleanTitle) throw new Error('Post title is required.');
  if (!htmlToPlainText(cleanContent)) throw new Error('Post content cannot be empty.');

  const userId = String(actor?.id || '').trim() || 'member';
  let nextAttachment = {
    attachmentUrl: removeExistingAttachment ? null : existingAttachmentUrl,
    attachmentName: removeExistingAttachment ? null : existingAttachmentName,
    attachmentSize: removeExistingAttachment ? null : existingAttachmentSize,
    attachmentMime: removeExistingAttachment ? null : existingAttachmentMime,
  };

  let uploadedPath = null;
  if (newFile) {
    nextAttachment = await uploadCommunityAttachment(newFile, userId);
    uploadedPath = nextAttachment.attachmentUrl;
  }

  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    const now = new Date().toISOString();
    let updatedPost = null;
    store.posts = store.posts.map((p) => {
      if (p.id !== postId) return p;
      updatedPost = {
        ...p,
        title: cleanTitle,
        content: cleanContent,
        category: getCategoryMeta(category).name,
        attachmentUrl: nextAttachment.attachmentUrl,
        attachmentName: nextAttachment.attachmentName,
        attachmentSize: nextAttachment.attachmentSize,
        attachmentMime: nextAttachment.attachmentMime,
        updatedAt: now,
      };
      return updatedPost;
    });
    writeLocalWikiStore(store);
    return updatedPost;
  }

  const { data, error } = await supabase
    .from('wiki_posts')
    .update({
      title: cleanTitle,
      content: cleanContent,
      category: getCategoryMeta(category).name,
      attachment_url: nextAttachment.attachmentUrl,
      attachment_name: nextAttachment.attachmentName,
      attachment_size: nextAttachment.attachmentSize,
      attachment_mime: nextAttachment.attachmentMime,
    })
    .eq('id', postId)
    .select(POST_COLUMNS)
    .single();

  if (error) {
    if (uploadedPath) await removeCommunityAttachment(uploadedPath);
    throw error;
  }

  if ((newFile || removeExistingAttachment) && existingAttachmentUrl) {
    await removeCommunityAttachment(existingAttachmentUrl);
  }

  return mapPostRow(data);
}

export async function deleteWikiPost(postId, attachmentUrl = null) {
  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    store.posts = store.posts.filter((p) => p.id !== postId);
    store.comments = store.comments.filter((c) => c.postId !== postId);
    writeLocalWikiStore(store);
    return;
  }
  const { error } = await supabase.from('wiki_posts').delete().eq('id', postId);
  if (error) throw error;
  if (attachmentUrl) {
    await removeCommunityAttachment(attachmentUrl);
  }
}

export async function toggleWikiPostLike(postId, userId, currentlyLiked) {
  const cleanUser = String(userId || '').trim();
  if (!cleanUser) throw new Error('Please sign in to like posts.');

  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    const userLikes = new Set(store.likesByUser[cleanUser] || []);
    const nextLiked = !currentlyLiked;
    if (nextLiked) userLikes.add(postId);
    else userLikes.delete(postId);
    store.likesByUser[cleanUser] = Array.from(userLikes);
    store.posts = store.posts.map((p) => {
      if (p.id !== postId) return p;
      const likesCount = Math.max(0, Number(p.likesCount || 0) + (nextLiked ? 1 : -1));
      return {
        ...p,
        likesCount,
        trendScore: likesCount + Number(p.commentsCount || 0) * 2,
      };
    });
    writeLocalWikiStore(store);
    return nextLiked;
  }

  if (currentlyLiked) {
    const { error } = await supabase
      .from('wiki_post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', cleanUser);
    if (error) throw error;
    return false;
  }

  const { error } = await supabase.from('wiki_post_likes').insert({
    post_id: postId,
    user_id: cleanUser,
  });
  if (error) throw error;
  return true;
}

export async function fetchCommentsForPost(postId) {
  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    return store.comments
      .filter((c) => c.postId === postId)
      .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  }
  const { data, error } = await supabase
    .from('wiki_comments')
    .select(COMMENT_COLUMNS)
    .eq('post_id', postId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map(mapCommentRow);
}

export async function createWikiComment({ postId, parentId = null, content, actor }) {
  const clean = String(content || '').trim();
  if (!clean) throw new Error('Comment cannot be empty.');

  if (useLocalWikiMode()) {
    const now = new Date().toISOString();
    const comment = {
      id: makeLocalId('local-comment'),
      postId,
      parentId: parentId || null,
      userId: String(actor?.id || 'member'),
      authorName: String(actor?.name || 'Member').trim(),
      authorRole: String(actor?.role || 'student').trim().toLowerCase(),
      content: clean,
      createdAt: now,
      updatedAt: now,
    };
    const store = readLocalWikiStore();
    store.comments = [...store.comments, comment];
    store.posts = store.posts.map((p) => {
      if (p.id !== postId) return p;
      const commentsCount = Number(p.commentsCount || 0) + 1;
      return {
        ...p,
        commentsCount,
        trendScore: Number(p.likesCount || 0) + commentsCount * 2,
      };
    });
    writeLocalWikiStore(store);
    return comment;
  }

  const { data, error } = await supabase
    .from('wiki_comments')
    .insert({
      post_id: postId,
      parent_id: parentId || null,
      user_id: String(actor?.id || 'member'),
      author_name: String(actor?.name || 'Member').trim(),
      author_role: String(actor?.role || 'student').trim().toLowerCase(),
      content: clean,
    })
    .select(COMMENT_COLUMNS)
    .single();

  if (error) throw error;
  return mapCommentRow(data);
}

export async function updateWikiComment(commentId, content) {
  const clean = String(content || '').trim();
  if (!clean) throw new Error('Comment cannot be empty.');

  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    const now = new Date().toISOString();
    let updated = null;
    store.comments = store.comments.map((c) => {
      if (c.id !== commentId) return c;
      updated = { ...c, content: clean, updatedAt: now };
      return updated;
    });
    writeLocalWikiStore(store);
    return updated;
  }

  const { data, error } = await supabase
    .from('wiki_comments')
    .update({ content: clean })
    .eq('id', commentId)
    .select(COMMENT_COLUMNS)
    .single();

  if (error) throw error;
  return mapCommentRow(data);
}

export async function deleteWikiComment(commentId) {
  if (useLocalWikiMode()) {
    const store = readLocalWikiStore();
    const target = store.comments.find((c) => c.id === commentId);
    store.comments = store.comments.filter(
      (c) => c.id !== commentId && c.parentId !== commentId
    );
    if (target) {
      const remaining = store.comments.filter((c) => c.postId === target.postId).length;
      store.posts = store.posts.map((p) =>
        p.id === target.postId
          ? {
              ...p,
              commentsCount: remaining,
              trendScore: Number(p.likesCount || 0) + remaining * 2,
            }
          : p
      );
    }
    writeLocalWikiStore(store);
    return;
  }
  const { error } = await supabase.from('wiki_comments').delete().eq('id', commentId);
  if (error) throw error;
}
