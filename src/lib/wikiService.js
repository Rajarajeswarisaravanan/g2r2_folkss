import DOMPurify from 'dompurify';
import { isSupabaseConfigured, supabase } from './supabase';

export const WIKI_BUCKET = 'community-files';
export const WIKI_PAGE_SIZE = 8;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_EXTS = ['pdf', 'png', 'jpg', 'webp', 'docx', 'pptx', 'txt'];

export const WIKI_CATEGORIES = [
  { name: 'Programming', color: '#0E7C86', textColor: '#0A5E66', bgTint: '#E6F5F6' },
  { name: 'AI & Machine Learning', color: '#D9531E', textColor: '#A93D12', bgTint: '#FDEEE7' },
  { name: 'Cybersecurity', color: '#C2255C', textColor: '#9E1B49', bgTint: '#FCE9F0' },
  { name: 'Cloud Computing', color: '#2563C9', textColor: '#1B4D9E', bgTint: '#EAF1FC' },
  { name: 'Full Stack Development', color: '#2F8F4E', textColor: '#216A39', bgTint: '#EBF7EE' },
  { name: 'Interview Preparation', color: '#B07A00', textColor: '#7A5400', bgTint: '#FDF5DF' },
  { name: 'Learning Resources', color: '#7A3FC4', textColor: '#5B2B98', bgTint: '#F2ECFB' },
  { name: 'General Discussion', color: '#4B5D73', textColor: '#374657', bgTint: '#EEF2F6' },
];

const CATEGORY_MAP = Object.fromEntries(WIKI_CATEGORIES.map((c) => [c.name, c]));

export function getCategoryMeta(categoryName) {
  return CATEGORY_MAP[categoryName] || CATEGORY_MAP['General Discussion'];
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

function assertSupabaseReady() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Check your environment variables.');
  }
}

export async function fetchWikiPostsPage({
  search = '',
  category = 'All Posts',
  myPostsOnly = false,
  userId = '',
  offset = 0,
  limit = WIKI_PAGE_SIZE,
} = {}) {
  assertSupabaseReady();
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
    query = query.or(`title.ilike.%${q}%,content.ilike.%${q}%,author_name.ilike.%${q}%`);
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
  assertSupabaseReady();
  const { data, error } = await supabase
    .from('wiki_posts')
    .select(POST_COLUMNS)
    .order('trend_score', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map(mapPostRow);
}

export async function fetchWikiPostById(postId) {
  assertSupabaseReady();
  const { data, error } = await supabase
    .from('wiki_posts')
    .select(POST_COLUMNS)
    .eq('id', postId)
    .maybeSingle();

  if (error) throw error;
  return data ? mapPostRow(data) : null;
}

export async function fetchUserLikedPostIds(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data, error } = await supabase
    .from('wiki_post_likes')
    .select('post_id')
    .eq('user_id', String(userId));
  if (error) throw error;
  return (data || []).map((r) => r.post_id);
}

export async function uploadCommunityAttachment(file, userId) {
  assertSupabaseReady();
  const validation = validateAttachmentFile(file);
  if (!validation.ok) {
    throw new Error(validation.error);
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
  assertSupabaseReady();
  if (!storagePath) return null;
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
  assertSupabaseReady();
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
  assertSupabaseReady();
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
  assertSupabaseReady();
  const { error } = await supabase.from('wiki_posts').delete().eq('id', postId);
  if (error) throw error;
  if (attachmentUrl) {
    await removeCommunityAttachment(attachmentUrl);
  }
}

export async function toggleWikiPostLike(postId, userId, currentlyLiked) {
  assertSupabaseReady();
  const cleanUser = String(userId || '').trim();
  if (!cleanUser) throw new Error('Please sign in to like posts.');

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
  assertSupabaseReady();
  const { data, error } = await supabase
    .from('wiki_comments')
    .select(COMMENT_COLUMNS)
    .eq('post_id', postId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map(mapCommentRow);
}

export async function createWikiComment({ postId, parentId = null, content, actor }) {
  assertSupabaseReady();
  const clean = String(content || '').trim();
  if (!clean) throw new Error('Comment cannot be empty.');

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
  assertSupabaseReady();
  const clean = String(content || '').trim();
  if (!clean) throw new Error('Comment cannot be empty.');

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
  assertSupabaseReady();
  const { error } = await supabase.from('wiki_comments').delete().eq('id', commentId);
  if (error) throw error;
}
