import React, { useMemo, useState } from 'react';
import {
  deleteWikiPost,
  formatPostedDate,
  friendlyWikiError,
  getAuthorAvatarColor,
  getCategoryMeta,
  getInitials,
  truncatePreview,
} from '../../lib/wikiService';
import { MaterialIcon, ModalWrapper } from '../SharedUI';
import WikiPostPage from './WikiPostPage';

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
  selectedCategory,
  onCategoryChange,
  myPostsOnly,
  onToggleMyPosts,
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
  const [adminMenuPostId, setAdminMenuPostId] = useState(null);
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
    <div className="wiki-shell max-w-5xl mx-auto space-y-5 animate-surface-enter">
      {/* HERO HEADER */}
      <section className="wiki-hero space-y-5">
        <div className="wiki-hero-orb-orange" aria-hidden="true" />
        <div className="wiki-hero-orb-lime" aria-hidden="true" />

        <div className="wiki-hero-header">
          <div className="min-w-0">
            <h1 className="wiki-hero-title">Community Wiki</h1>
            <p className="wiki-hero-subtitle">
              Discover something new. Share what you know. Grow together!
            </p>
          </div>

          <div className="wiki-hero-actions">
            <button
              type="button"
              onClick={() => onNavigate('/wiki/new')}
              className="wiki-btn-sunset"
            >
              <MaterialIcon name="add" className="text-[19px]" />
              <span>Add Post</span>
            </button>
          </div>
        </div>

        {/* Search Bar inside Hero (search by poster name) */}
        <div className="relative z-10">
          <MaterialIcon
            name="search"
            className="text-[21px] text-[#5B7186] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by who posted (name)..."
            aria-label="Search posts by poster name"
            className="wiki-search-input"
          />
        </div>
      </section>

      {/* FEED HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-base sm:text-lg font-extrabold text-[#11324D]">
          Community Feed
        </h2>
        <span className="text-xs font-semibold text-[#5B7186] tabular-nums">
          {totalCount} {totalCount === 1 ? 'post' : 'posts'}
        </span>
      </div>

      {(error || actionError) && (
        <div className="rounded-2xl bg-[#FCE9F0] border border-[#C2255C]/30 px-4 py-3 text-xs sm:text-sm font-semibold text-[#9E1B49]">
          {actionError || error}
        </div>
      )}

      {/* POST FEED (social media 3-column card grid) */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-white border border-[#F0E4D2] p-5 space-y-3 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#FFF8EE]" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-32 bg-[#FFF8EE] rounded" />
                  <div className="h-3 w-20 bg-[#FFF8EE] rounded" />
                </div>
              </div>
              <div className="h-5 w-4/5 bg-[#FFF8EE] rounded" />
              <div className="h-4 w-full bg-[#FFF8EE] rounded" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#F0E4D2] p-8 sm:p-10 text-center space-y-3 shadow-[0_8px_24px_rgba(17,50,77,0.08)]">
          {hasSearch ? (
            <>
              <div className="h-12 w-12 rounded-2xl bg-[#FFF8EE] text-[#0E7C86] mx-auto flex items-center justify-center">
                <MaterialIcon name="search_off" className="text-[26px]" />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#11324D]">
                No posts by &ldquo;{search.trim()}&rdquo;
              </h3>
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="wiki-btn-lagoon"
              >
                Show all posts
              </button>
            </>
          ) : (
            <>
              <div className="h-12 w-12 rounded-2xl bg-[#FFF8EE] text-[#0E7C86] mx-auto flex items-center justify-center">
                <MaterialIcon name="auto_stories" className="text-[26px]" />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#11324D]">
                The wiki is ready for its first post
              </h3>
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate('/wiki/new')}
                  className="wiki-btn-sunset"
                >
                  <MaterialIcon name="add" className="text-[19px]" />
                  <span>Add Post</span>
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {posts.map((post) => {
              const catMeta = getCategoryMeta(post.category);
              const isLiked = likedPostIds.has(post.id);
              const isAuthor = Boolean(currentActor?.id && post.userId === currentActor.id);
              const canAdminRemove = Boolean(isAdmin && !isAuthor);
              const isTopTrending = Boolean(topLikedPostId && post.id === topLikedPostId);

              return (
                <article
                  key={post.id}
                  className="wiki-card !p-4 flex flex-col justify-between gap-3"
                  style={{ borderLeftColor: catMeta.color, borderLeftWidth: '4px' }}
                >
                  <div className="space-y-3 min-w-0">
                    {/* Social Post Header: Poster Avatar + Name + Date + Quick Actions */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-10 w-10 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm"
                          style={{ backgroundColor: getAuthorAvatarColor(post.authorName) }}
                        >
                          {getInitials(post.authorName)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#11324D] truncate">
                            {post.authorName || 'Member'}
                          </p>
                          <p className="text-[11px] text-[#5B7186] truncate">
                            {formatPostedDate(post.createdAt, post.updatedAt)}
                          </p>
                        </div>
                      </div>

                      {(isAuthor || canAdminRemove) && (
                        <div className="flex items-center gap-1 shrink-0 relative">
                          {isAuthor && (
                            <>
                              <button
                                type="button"
                                onClick={() => onNavigate(`/wiki/edit/${post.id}`)}
                                aria-label="Edit post"
                                title="Edit post"
                                className="h-7 w-7 rounded-lg bg-[#FFF8EE] border border-[#F0E4D2] text-[#0E7C86] hover:border-[#0E7C86] inline-flex items-center justify-center transition"
                              >
                                <MaterialIcon name="edit" className="text-[14px]" />
                              </button>
                              {confirmDeleteId !== post.id && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(post.id)}
                                  aria-label="Delete post"
                                  title="Delete post"
                                  className="h-7 w-7 rounded-lg bg-[#FCE9F0] border border-[#C2255C]/25 text-[#9E1B49] hover:bg-[#C2255C] hover:text-white inline-flex items-center justify-center transition"
                                >
                                  <MaterialIcon name="delete_outline" className="text-[14px]" />
                                </button>
                              )}
                            </>
                          )}
                          {canAdminRemove && confirmDeleteId !== post.id && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setAdminMenuPostId((curr) =>
                                    curr === post.id ? null : post.id
                                  )
                                }
                                aria-label="Post options"
                                className="h-7 w-7 rounded-lg bg-white border border-[#F0E4D2] text-[#5B7186] hover:text-[#11324D] inline-flex items-center justify-center transition"
                              >
                                <MaterialIcon name="more_vert" className="text-[16px]" />
                              </button>
                              {adminMenuPostId === post.id && (
                                <div className="absolute right-0 top-8 w-32 rounded-xl bg-white border border-[#F0E4D2] shadow-lg py-1 z-20">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAdminMenuPostId(null);
                                      setConfirmDeleteId(post.id);
                                    }}
                                    className="w-full text-left px-3 py-1.5 text-xs font-bold text-[#9E1B49] hover:bg-[#FCE9F0] flex items-center gap-1.5"
                                  >
                                    <MaterialIcon name="delete_outline" className="text-[14px]" />
                                    Remove
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Category, #1 Trending & Attachment Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isTopTrending && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/40">
                          <MaterialIcon name="local_fire_department" className="text-[13px] text-[#D97706]" />
                          #1
                        </span>
                      )}
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                        style={{ backgroundColor: catMeta.bgTint, color: catMeta.textColor }}
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: catMeta.color }}
                        />
                        {catMeta.name}
                      </span>

                      {post.attachmentName && (
                        <button
                          type="button"
                          onClick={() => setModalPostId(post.id)}
                          title={post.attachmentName}
                          aria-label="View attached file"
                          className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#FFF8EE] border border-[#F0E4D2] text-[11px] hover:border-[#0E7C86] transition"
                        >
                          <span aria-hidden="true">📎</span>
                        </button>
                      )}
                    </div>

                    {/* Post Title & Excerpt */}
                    <div className="space-y-1.5">
                      <h3 className="text-sm sm:text-base font-extrabold text-[#11324D] leading-snug break-words line-clamp-2">
                        <button
                          type="button"
                          onClick={() => setModalPostId(post.id)}
                          className="text-left hover:text-[#0E7C86] transition break-words"
                        >
                          {post.title}
                        </button>
                      </h3>

                      <p className="text-xs text-[#5B7186] leading-relaxed break-words line-clamp-3">
                        {truncatePreview(post.content, 140)}
                      </p>
                    </div>
                  </div>

                  {/* Delete Confirmation */}
                  {confirmDeleteId === post.id && (
                    <div className="rounded-xl bg-[#FCE9F0] border border-[#C2255C]/30 p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#9E1B49]">
                        {canAdminRemove ? 'Remove post?' : 'Delete permanently?'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-[#F0E4D2] text-[11px] font-bold text-[#11324D]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={deleteBusyId === post.id}
                          onClick={() => handleConfirmDelete(post)}
                          className="px-2.5 py-1 rounded-lg bg-[#C2255C] text-white text-[11px] font-bold disabled:opacity-50"
                        >
                          {deleteBusyId === post.id ? '...' : 'Confirm'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Social Action Bar */}
                  <div className="pt-2.5 border-t border-[#F0E4D2] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post)}
                        className={`wiki-action-btn !min-h-[34px] !px-2.5 !py-1 !text-xs ${isLiked ? 'is-liked' : ''}`}
                        aria-label={`Like post (${post.likesCount})`}
                      >
                        <MaterialIcon
                          name={isLiked ? 'favorite' : 'favorite_border'}
                          className={`text-[16px] ${
                            likePopId === post.id ? 'wiki-heart-pop' : ''
                          }`}
                        />
                        <span className="tabular-nums">{post.likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModalPostId(post.id)}
                        className="wiki-action-btn !min-h-[34px] !px-2.5 !py-1 !text-xs"
                        aria-label={`View comments (${post.commentsCount})`}
                      >
                        <MaterialIcon name="chat_bubble_outline" className="text-[15px]" />
                        <span className="tabular-nums">{post.commentsCount}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setModalPostId(post.id)}
                      className="wiki-readmore-btn !min-h-[34px] !px-3 !py-1 !text-xs"
                    >
                      <span>Read</span>
                      <MaterialIcon name="arrow_forward" className="text-[14px]" />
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
                className="wiki-btn-lagoon min-h-[44px] px-6 disabled:opacity-50"
              >
                {loadingMore ? 'Loading...' : 'Load more'}
              </button>
            </div>
          )}
        </div>
      )}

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
