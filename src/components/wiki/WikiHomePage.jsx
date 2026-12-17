import React, { useEffect, useMemo, useState } from 'react';
import {
  WIKI_CATEGORIES,
  deleteWikiPost,
  formatPostedDate,
  friendlyWikiError,
  getAuthorAvatarColor,
  getCategoryMeta,
  getCommunityAttachmentSignedUrl,
  getInitials,
  truncatePreview,
} from '../../lib/wikiService';
import { useApp } from '../../context/AppContext';
import { MaterialIcon, UserAvatar, WikiMoreMenu } from '../SharedUI';

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|bmp|svg)(\?.*)?$/i;

function extractInlineImageSrc(html = '') {
  if (!html) return null;
  const match = /<img[^>]+src=["']([^"']+)["']/i.exec(html);
  return match ? match[1] : null;
}

function isImageAttachment(post) {
  if (!post?.attachmentUrl) return false;
  if (post.attachmentMime?.startsWith('image/')) return true;
  if (post.attachmentUrl.startsWith('data:image/')) return true;
  if (post.attachmentName && IMAGE_EXT_RE.test(post.attachmentName)) return true;
  return IMAGE_EXT_RE.test(post.attachmentUrl);
}

function useResolvedPostImage(post) {
  const inlineSrc = useMemo(() => extractInlineImageSrc(post?.content), [post?.content]);
  const hasImgAttachment = isImageAttachment(post);
  const [resolvedUrl, setResolvedUrl] = useState(() => {
    if (
      hasImgAttachment &&
      (post.attachmentUrl.startsWith('data:') || post.attachmentUrl.startsWith('http'))
    ) {
      return post.attachmentUrl;
    }
    return inlineSrc || '';
  });

  useEffect(() => {
    let active = true;
    if (hasImgAttachment) {
      if (post.attachmentUrl.startsWith('data:') || post.attachmentUrl.startsWith('http')) {
        setResolvedUrl(post.attachmentUrl);
      } else {
        getCommunityAttachmentSignedUrl(post.attachmentUrl)
          .then((url) => {
            if (active && url) setResolvedUrl(url);
          })
          .catch(() => {
            if (active && inlineSrc) setResolvedUrl(inlineSrc);
          });
      }
    } else {
      setResolvedUrl(inlineSrc || '');
    }
    return () => {
      active = false;
    };
  }, [hasImgAttachment, post?.attachmentUrl, inlineSrc]);

  return resolvedUrl;
}

function WikiPostCard({
  post,
  catMeta,
  authorPhotoUrl,
  isAuthor,
  canAdminRemove,
  confirmDeleteId,
  deleteBusyId,
  onOpen,
  onNavigate,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}) {
  const resolvedUrl = useResolvedPostImage(post);
  const moreMenu =
    confirmDeleteId !== post.id ? (
      <div onClick={(e) => e.stopPropagation()} className="shrink-0">
        <WikiMoreMenu
          ariaLabel="Post options"
          buttonClassName="!h-8 !w-8 !rounded-lg !bg-purple-950/70 !border-white/25 !text-white hover:!bg-[#5A0852]"
          items={[
            {
              label: 'Edit',
              icon: 'edit',
              onClick: () => onNavigate(`/wiki/edit/${post.id}`),
            },
            ...(isAuthor
              ? [
                  {
                    label: 'Delete',
                    icon: 'delete_outline',
                    danger: true,
                    onClick: () => onRequestDelete(post.id),
                  },
                ]
              : []),
            ...(canAdminRemove
              ? [
                  {
                    label: 'Remove',
                    icon: 'delete_outline',
                    danger: true,
                    onClick: () => onRequestDelete(post.id),
                  },
                ]
              : []),
          ]}
        />
      </div>
    ) : null;

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen(post.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(post.id);
        }
      }}
      className="cursor-pointer transition hover:-translate-y-0.5 flex flex-col justify-between gap-2 group focus:outline-none"
    >
      <div className="space-y-2 min-w-0 flex-1 flex flex-col">
        {resolvedUrl ? (
          <div className="relative block w-full overflow-hidden rounded-xl border border-purple-300/25 bg-purple-950/40 shadow-md">
            <img
              src={resolvedUrl}
              alt={post.attachmentName || post.title}
              loading="lazy"
              className="w-full h-44 object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          </div>
        ) : (
          <div
            className="relative w-full h-44 rounded-xl border border-purple-300/20 flex items-center justify-center p-4 overflow-hidden shadow-md"
            style={{
              background: `linear-gradient(135deg, ${catMeta?.color || '#7C3AED'}88 0%, rgba(74, 18, 108, 0.72) 60%, rgba(43, 9, 68, 0.78) 100%)`,
            }}
          >
            <UserAvatar
              photoUrl={authorPhotoUrl}
              initials={getInitials(post.authorName)}
              name={post.authorName || 'Member'}
              sizeClass="h-20 w-20"
              textClass="text-2xl"
              className="text-white ring-4 ring-white/25 shadow-lg"
              style={{ backgroundColor: getAuthorAvatarColor(post.authorName) }}
            />
          </div>
        )}
        <div className="flex items-start justify-between gap-2 px-0.5">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-[15px] font-extrabold text-white group-hover:text-[#FFC500] transition leading-snug break-words line-clamp-2">
              {post.title}
            </h3>
            {resolvedUrl && (
              <p className="text-[11px] font-medium text-purple-200/85 truncate mt-0.5">
                Posted by {post.authorName || 'Member'}
              </p>
            )}
          </div>
          {moreMenu}
        </div>
      </div>

      {confirmDeleteId === post.id && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="rounded-lg bg-[#FCE9F0] border border-[#C2255C]/30 p-2.5 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="text-[11px] font-bold text-[#9E1B49]">
            {canAdminRemove ? 'Remove post?' : 'Delete permanently?'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCancelDelete}
              className="px-2.5 py-1 rounded-md bg-white border border-[#E2DCE6] text-[11px] font-bold text-[#1E0C1B]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleteBusyId === post.id}
              onClick={() => onConfirmDelete(post)}
              className="px-2.5 py-1 rounded-md bg-[#C2255C] text-white text-[11px] font-bold disabled:opacity-50"
            >
              {deleteBusyId === post.id ? '...' : 'Confirm'}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function WikiHomePage({
  posts,
  trendingPosts,
  totalCount,
  hasMore,
  loading,
  loadingMore,
  error,
  search,
  onSearchChange,
  selectedCategory = 'All Posts',
  onCategoryChange,
  categories = [],
  likedPostIds,
  likePopId,
  currentActor,
  onToggleLike,
  onLoadMore,
  onNavigate,
  onPostDeleted,
  onCommentCountSync,
}) {
  const { data } = useApp();
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleteBusyId, setDeleteBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const resolveAuthorPhotoUrl = (post) => {
    const uid = String(post?.userId || '').trim();
    const authorName = String(post?.authorName || '').trim().toLowerCase();
    const role = String(post?.authorRole || '').toLowerCase();
    if (role === 'admin' || uid === 'admin' || uid === data?.adminConfig?.id) {
      if (data?.adminConfig?.photoUrl) return data.adminConfig.photoUrl;
    }
    const stu = (data?.students || []).find(
      (s) =>
        (uid && s.id === uid) ||
        (authorName && String(s.name || '').trim().toLowerCase() === authorName)
    );
    if (stu?.photoUrl) return stu.photoUrl;
    const team = (data?.teams || []).find(
      (t) =>
        (uid && (t.leadId === uid || t.leadUserId === uid)) ||
        (authorName && String(t.leadName || '').trim().toLowerCase() === authorName)
    );
    if (team?.leadPhotoUrl) return team.leadPhotoUrl;
    return '';
  };

  const openPostPage = (postId) => {
    onNavigate(`/wiki/${encodeURIComponent(postId)}`);
  };

  const isAdmin = currentActor?.role?.toLowerCase() === 'admin';
  const hasSearch = Boolean(search.trim());

  const topLikedPostId = useMemo(() => {
    const pool = [...(trendingPosts || []), ...(posts || [])];
    let best = null;
    for (const p of pool) {
      const likes = Number(p?.likesCount || 0);
      if (likes <= 0) continue;
      if (!best || likes > Number(best.likesCount || 0)) {
        best = p;
      }
    }
    return best?.id || null;
  }, [trendingPosts, posts]);

  const railTrending = useMemo(() => {
    const pool = [...(trendingPosts?.length ? trendingPosts : posts || [])];
    const seen = new Set();
    return pool
      .filter((p) => {
        if (!p?.id || seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
      })
      .sort((a, b) => Number(b.likesCount || 0) - Number(a.likesCount || 0))
      .slice(0, 4);
  }, [trendingPosts, posts]);

  const topContributors = useMemo(() => {
    const counts = new Map();
    for (const p of posts || []) {
      const name = (p.authorName || 'Member').trim();
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [posts]);

  const filterCategories = useMemo(() => {
    const excluded = new Set(['general', 'general discussion']);
    const base = ['All Posts'];
    const seen = new Set(base);
    const candidates = [
      ...WIKI_CATEGORIES.map((c) => c.name),
      ...(categories || []),
      ...[...(posts || []), ...(trendingPosts || [])].map((p) => p?.category),
    ];
    for (const rawCat of candidates) {
      const cat = String(rawCat || '').trim();
      if (!cat || excluded.has(cat.toLowerCase()) || seen.has(cat)) continue;
      seen.add(cat);
      base.push(cat);
    }
    if (
      selectedCategory &&
      !excluded.has(selectedCategory.toLowerCase()) &&
      !seen.has(selectedCategory)
    ) {
      base.push(selectedCategory);
    }
    return base;
  }, [categories, posts, trendingPosts, selectedCategory]);

  const handleConfirmDelete = async (post) => {
    if (deleteBusyId) return;
    setDeleteBusyId(post.id);
    setActionError('');
    try {
      await deleteWikiPost(post.id, post.attachmentUrl);
      setConfirmDeleteId(null);
      onPostDeleted?.(post.id);
    } catch (err) {
      setActionError(friendlyWikiError(err, 'Could not delete post.'));
    } finally {
      setDeleteBusyId(null);
    }
  };

  return (
    <div className="wiki-shell max-w-6xl mx-auto space-y-4 sm:space-y-5 animate-surface-enter">
      {/* FANDOM COMMUNITY HEADER */}
      <section className="wiki-hero space-y-3.5 sm:space-y-4">
        <div className="wiki-hero-orb-orange" aria-hidden="true" />
        <div className="wiki-hero-orb-lime" aria-hidden="true" />

        <div className="wiki-hero-header">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#FFC500] text-[#3D003C] text-[10px] font-extrabold tabular-nums">
                {totalCount} {totalCount === 1 ? 'Article' : 'Articles'}
              </span>
            </div>
            <h1 className="wiki-hero-title tracking-tight">The EagleX</h1>
            <div className="wiki-marquee-wrap">
              <p className="wiki-hero-subtitle wiki-subtitle-marquee">
                Discover guides, notes, and shared knowledge across the cohort.
              </p>
            </div>
          </div>

          <div className="wiki-hero-actions w-full sm:w-auto flex-col sm:flex-row">
            <div className="relative w-full sm:w-64 md:w-72">
              <MaterialIcon
                name="search"
                className="text-[18px] text-[#5B7186] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search by author..."
                aria-label="Search posts by poster name"
                className="wiki-search-input !py-2 !text-xs sm:!text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/wiki/new')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[42px] px-4 rounded-xl bg-[#FFC500] hover:bg-[#FFD233] text-[#3D003C] font-extrabold text-xs sm:text-sm shadow-md transition shrink-0"
            >
              <MaterialIcon name="add" className="text-[18px]" />
              <span>Add Post</span>
            </button>
          </div>
        </div>

        {/* Category Filters */}
        {onCategoryChange && (
          <div className="relative z-10 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {filterCategories.map((catName) => {
              const active = selectedCategory === catName;
              return (
                <button
                  key={catName}
                  type="button"
                  onClick={() => onCategoryChange(catName)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition shrink-0 ${
                    active
                      ? 'bg-[#FFC500] text-[#3D003C] shadow-sm'
                      : 'bg-white/15 text-purple-100 hover:bg-white/25'
                  }`}
                >
                  {catName}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {(error || actionError) && (
        <div className="rounded-xl bg-[#FCE9F0] border border-[#C2255C]/30 px-4 py-3 text-xs sm:text-sm font-semibold text-[#9E1B49]">
          {actionError || error}
        </div>
      )}

      {/* FANDOM 2-COLUMN BODY: MAIN FEED + RIGHT COMMUNITY RAIL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main Articles Column */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-300/25 pb-2">
            <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-white flex items-center gap-1.5">
              <MaterialIcon name="newspaper" className="text-[18px] text-[#FFC500]" />
              Articles
            </h2>
            <span className="text-xs font-semibold text-purple-200 tabular-nums">
              Showing {posts.length} of {totalCount}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#4A176E]/70 border border-purple-300/20 p-4 space-y-3 animate-pulse"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-full bg-purple-300/25" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-28 bg-purple-300/25 rounded" />
                      <div className="h-2.5 w-20 bg-purple-300/25 rounded" />
                    </div>
                  </div>
                  <div className="h-4 w-4/5 bg-purple-300/25 rounded" />
                  <div className="h-3.5 w-full bg-purple-300/25 rounded" />
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl bg-[#3A1058]/90 border border-purple-300/25 p-8 sm:p-10 text-center space-y-3 shadow-sm text-white">
              {hasSearch ? (
                <>
                  <div className="h-12 w-12 rounded-2xl bg-purple-500/25 text-[#FFC500] mx-auto flex items-center justify-center">
                    <MaterialIcon name="search_off" className="text-[26px]" />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-white">
                    No articles by &ldquo;{search.trim()}&rdquo;
                  </h3>
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="wiki-btn-lagoon"
                  >
                    Show all articles
                  </button>
                </>
              ) : (
                <>
                  <div className="h-12 w-12 rounded-2xl bg-purple-500/25 text-[#FFC500] mx-auto flex items-center justify-center">
                    <MaterialIcon name="auto_stories" className="text-[26px]" />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-white">
                    Ready for the first article
                  </h3>
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('/wiki/new')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFC500] text-[#3D003C] text-xs sm:text-sm font-extrabold shadow"
                    >
                      <MaterialIcon name="add" className="text-[18px]" />
                      <span>Add Post</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 items-stretch">
                {posts.map((post) => {
                  const catMeta = getCategoryMeta(post.category);
                  const isAuthor = Boolean(currentActor?.id && post.userId === currentActor.id);
                  const canAdminRemove = Boolean(isAdmin && !isAuthor);

                  return (
                    <WikiPostCard
                      key={post.id}
                      post={post}
                      catMeta={catMeta}
                      authorPhotoUrl={resolveAuthorPhotoUrl(post)}
                      isAuthor={isAuthor}
                      canAdminRemove={canAdminRemove}
                      confirmDeleteId={confirmDeleteId}
                      deleteBusyId={deleteBusyId}
                      onOpen={openPostPage}
                      onNavigate={onNavigate}
                      onRequestDelete={setConfirmDeleteId}
                      onCancelDelete={() => setConfirmDeleteId(null)}
                      onConfirmDelete={handleConfirmDelete}
                    />
                  );
                })}
              </div>

              {hasMore && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={onLoadMore}
                    className="wiki-btn-lagoon min-h-[40px] px-6 disabled:opacity-50"
                  >
                    {loadingMore ? 'Loading...' : 'Load more'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FANDOM COMMUNITY RAIL (Right Sidebar on Desktop, Below on Mobile) */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          {/* Popular Pages Rail Widget */}
          <div className="fandom-rail-card space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FFC500] flex items-center gap-1.5">
              <MaterialIcon name="local_fire_department" className="text-[16px] text-[#FA005A]" />
              Popular Pages
            </h3>
            {railTrending.length === 0 ? (
              <p className="text-xs text-purple-200/80">No articles yet.</p>
            ) : (
              <div className="divide-y divide-purple-300/15">
                {railTrending.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openPostPage(item.id)}
                    className="w-full text-left py-2 first:pt-0 last:pb-0 flex items-start gap-2.5 group"
                  >
                    <span className="h-5 w-5 rounded bg-[#FFC500] text-[#3D003C] text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white group-hover:text-[#FFC500] line-clamp-2 leading-snug">
                        {item.title}
                      </p>
                      <span className="text-[10px] text-purple-200/80">
                        {item.authorName || 'Member'} · {item.likesCount || 0} likes
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Top Contributors Rail Widget */}
          <div className="fandom-rail-card space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FFC500] flex items-center gap-1.5">
              <MaterialIcon name="groups" className="text-[16px] text-[#FFC500]" />
              Top Contributors
            </h3>
            {topContributors.length === 0 ? (
              <p className="text-xs text-purple-200/80">Be the first to contribute!</p>
            ) : (
              <div className="space-y-2">
                {topContributors.map(([name, count]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onSearchChange(name)}
                    className="w-full flex items-center justify-between gap-2 text-left rounded-lg hover:bg-white/10 px-2 py-1 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-6 w-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: getAuthorAvatarColor(name) }}
                      >
                        {getInitials(name)}
                      </span>
                      <span className="text-xs font-semibold text-white truncate">{name}</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#3D003C] bg-[#FFC500] px-2 py-0.5 rounded-full shrink-0 tabular-nums">
                      {count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
