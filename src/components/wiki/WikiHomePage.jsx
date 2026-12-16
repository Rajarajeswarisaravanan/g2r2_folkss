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
import { MaterialIcon, ModalWrapper, WikiMoreMenu } from '../SharedUI';
import WikiPostPage from './WikiPostPage';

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

function WikiCardCover({ post, onOpen }) {
  const inlineSrc = useMemo(() => extractInlineImageSrc(post?.content), [post?.content]);
  const hasImgAttachment = isImageAttachment(post);
  const [resolvedUrl, setResolvedUrl] = useState(() => {
    if (hasImgAttachment && (post.attachmentUrl.startsWith('data:') || post.attachmentUrl.startsWith('http'))) {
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

  if (!resolvedUrl) return null;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full overflow-hidden rounded-lg border border-[#D8B4FE]/60 bg-[#2C0944] group focus:outline-none"
      aria-label={`Open ${post.title}`}
    >
      <img
        src={resolvedUrl}
        alt={post.attachmentName || post.title}
        loading="lazy"
        className="w-full h-40 object-cover group-hover:scale-[1.03] transition-transform duration-300"
      />
    </button>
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
  likedPostIds,
  likePopId,
  currentActor,
  onToggleLike,
  onLoadMore,
  onNavigate,
  onPostDeleted,
  onCommentCountSync,
}) {
  const [modalPostId, setModalPostId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleteBusyId, setDeleteBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const modalPost = useMemo(
    () => posts.find((p) => p.id === modalPostId) || null,
    [posts, modalPostId]
  );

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
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#FFC500] text-[#3D003C] text-[10px] font-extrabold uppercase tracking-wider">
                <MaterialIcon name="auto_stories" className="text-[13px]" />
                Wiki
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white/15 text-white text-[10px] font-bold tabular-nums">
                {totalCount} {totalCount === 1 ? 'Article' : 'Articles'}
              </span>
            </div>
            <h1 className="wiki-hero-title tracking-tight">EagleX Assemble Wiki</h1>
            <p className="wiki-hero-subtitle">
              Discover guides, notes, and shared knowledge across the cohort.
            </p>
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
            {['All Posts', ...WIKI_CATEGORIES.map((c) => c.name)].map((catName) => {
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
              Wiki Articles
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
                    The wiki is ready for its first article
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
                  const isLiked = likedPostIds.has(post.id);
                  const isAuthor = Boolean(currentActor?.id && post.userId === currentActor.id);
                  const canAdminRemove = Boolean(isAdmin && !isAuthor);
                  const isTopTrending = Boolean(topLikedPostId && post.id === topLikedPostId);

                  return (
                    <article
                      key={post.id}
                      className="rounded-xl border shadow-md hover:shadow-xl hover:-translate-y-0.5 transition p-4 flex flex-col justify-between gap-3"
                      style={{
                        background: `linear-gradient(155deg, ${catMeta.color}38 0%, #3E125F 52%, #2B0944 100%)`,
                        borderColor: `${catMeta.color}66`,
                        borderTopColor: catMeta.color,
                        borderTopWidth: '4px',
                      }}
                    >
                      <div className="space-y-2.5 min-w-0">
                        {/* Article Meta Row */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            {isTopTrending && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#FFC500] text-[#3D003C]">
                                <MaterialIcon name="local_fire_department" className="text-[12px]" />
                                #1
                              </span>
                            )}
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
                              style={{ backgroundColor: catMeta.bgTint, color: catMeta.textColor }}
                            >
                              {catMeta.name}
                            </span>
                            {post.attachmentName && (
                              <button
                                type="button"
                                onClick={() => setModalPostId(post.id)}
                                title={post.attachmentName}
                                aria-label="View attached file"
                                className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md bg-white/15 border border-white/20 text-[#FFC500] hover:bg-white/25 transition"
                              >
                                <MaterialIcon name="image" className="text-[14px]" />
                              </button>
                            )}
                          </div>

                          {(isAuthor || canAdminRemove) && confirmDeleteId !== post.id && (
                            <WikiMoreMenu
                              ariaLabel="Post options"
                              buttonClassName="!h-7 !w-7 shrink-0 !text-purple-100 hover:!bg-white/15"
                              items={[
                                ...(isAuthor
                                  ? [
                                      {
                                        label: 'Edit',
                                        icon: 'edit',
                                        onClick: () => onNavigate(`/wiki/edit/${post.id}`),
                                      },
                                      {
                                        label: 'Delete',
                                        icon: 'delete_outline',
                                        danger: true,
                                        onClick: () => setConfirmDeleteId(post.id),
                                      },
                                    ]
                                  : []),
                                ...(canAdminRemove
                                  ? [
                                      {
                                        label: 'Remove',
                                        icon: 'delete_outline',
                                        danger: true,
                                        onClick: () => setConfirmDeleteId(post.id),
                                      },
                                    ]
                                  : []),
                              ]}
                            />
                          )}
                        </div>

                        {/* Front Cover Image if Post Contains or Attaches an Image */}
                        <WikiCardCover post={post} onOpen={() => setModalPostId(post.id)} />

                        {/* Article Title & Excerpt */}
                        <div className="space-y-1.5">
                          <h3 className="text-sm sm:text-[15px] font-extrabold text-white leading-snug break-words line-clamp-2">
                            <button
                              type="button"
                              onClick={() => setModalPostId(post.id)}
                              className="text-left hover:text-[#FFC500] transition break-words"
                            >
                              {post.title}
                            </button>
                          </h3>
                          <p className="text-xs text-purple-100/85 leading-relaxed break-words line-clamp-3">
                            {truncatePreview(post.content, 130)}
                          </p>
                        </div>

                        {/* Author Line */}
                        <div className="flex items-center gap-2 pt-1">
                          <span
                            className="h-6 w-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: getAuthorAvatarColor(post.authorName) }}
                          >
                            {getInitials(post.authorName)}
                          </span>
                          <span className="text-[11px] font-bold text-white truncate">
                            {post.authorName || 'Member'}
                          </span>
                          <span className="text-[10px] text-purple-200/80 ml-auto shrink-0">
                            {formatPostedDate(post.createdAt, post.updatedAt)}
                          </span>
                        </div>
                      </div>

                      {/* Delete Confirmation */}
                      {confirmDeleteId === post.id && (
                        <div className="rounded-lg bg-[#FCE9F0] border border-[#C2255C]/30 p-2.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#9E1B49]">
                            {canAdminRemove ? 'Remove post?' : 'Delete permanently?'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded-md bg-white border border-[#E2DCE6] text-[11px] font-bold text-[#1E0C1B]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={deleteBusyId === post.id}
                              onClick={() => handleConfirmDelete(post)}
                              className="px-2.5 py-1 rounded-md bg-[#C2255C] text-white text-[11px] font-bold disabled:opacity-50"
                            >
                              {deleteBusyId === post.id ? '...' : 'Confirm'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Bottom Action Bar */}
                      <div className="pt-2.5 border-t border-purple-300/20 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleLike(post)}
                            className={`inline-flex items-center gap-1 rounded-lg min-h-[32px] px-2 py-0.5 text-xs font-bold transition ${
                              isLiked
                                ? 'bg-[#FA005A] text-white'
                                : 'bg-white/15 text-purple-100 hover:bg-white/25'
                            }`}
                            aria-label={`Like post (${post.likesCount})`}
                          >
                            <MaterialIcon
                              name={isLiked ? 'favorite' : 'favorite_border'}
                              className={`text-[15px] ${
                                likePopId === post.id ? 'wiki-heart-pop' : ''
                              }`}
                            />
                            <span className="tabular-nums">{post.likesCount}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setModalPostId(post.id)}
                            className="inline-flex items-center gap-1 rounded-lg min-h-[32px] px-2 py-0.5 text-xs font-bold bg-white/15 text-purple-100 hover:bg-white/25 transition"
                            aria-label={`View comments (${post.commentsCount})`}
                          >
                            <MaterialIcon name="chat_bubble_outline" className="text-[14px]" />
                            <span className="tabular-nums">{post.commentsCount}</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setModalPostId(post.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFC500] hover:bg-[#FFD233] text-[#3D003C] text-[11px] font-extrabold transition shadow-sm"
                        >
                          <span>Read</span>
                          <MaterialIcon name="arrow_forward" className="text-[13px]" />
                        </button>
                      </div>
                    </article>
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
                    onClick={() => setModalPostId(item.id)}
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

      {/* POST & COMMENTS POP-UP MODAL */}
      <ModalWrapper
        open={Boolean(modalPost)}
        onClose={() => setModalPostId(null)}
        title={modalPost?.title || 'Wiki Post'}
        subtitle={
          modalPost
            ? `${modalPost.authorName || 'Member'} · ${formatPostedDate(
                modalPost.createdAt,
                modalPost.updatedAt
              )}`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {modalPost && (
          <WikiPostPage
            inModal
            onClose={() => setModalPostId(null)}
            postId={modalPost.id}
            initialPost={modalPost}
            isLiked={likedPostIds.has(modalPost.id)}
            likePop={likePopId === modalPost.id}
            currentActor={currentActor}
            onToggleLike={onToggleLike}
            onNavigate={onNavigate}
            onPostDeleted={onPostDeleted}
            onCommentCountSync={onCommentCountSync}
          />
        )}
      </ModalWrapper>
    </div>
  );
}
