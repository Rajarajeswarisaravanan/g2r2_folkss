import React, { useState } from 'react';
import {
  WIKI_CATEGORIES,
  deleteWikiPost,
  formatPostedDate,
  friendlyWikiError,
  getAuthorAvatarColor,
  getCategoryMeta,
  getInitials,
  truncatePreview,
} from '../../lib/wikiService';
import { MaterialIcon } from '../SharedUI';
import WikiComments from './WikiComments';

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
  const [expandedComments, setExpandedComments] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleteBusyId, setDeleteBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const isAdmin = currentActor?.role?.toLowerCase() === 'admin';
  const hasFilters = Boolean(search.trim()) || selectedCategory !== 'All Posts';

  const toggleComments = (postId) => {
    setExpandedComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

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
    <div className="wiki-shell space-y-5 animate-surface-enter">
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
              onClick={onToggleMyPosts}
              className={`wiki-btn-myposts ${myPostsOnly ? 'is-active' : ''}`}
            >
              <MaterialIcon name="person" className="text-[18px]" />
              <span>My Posts</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/wiki/new')}
              className="wiki-btn-sunset"
            >
              <MaterialIcon name="add" className="text-[19px]" />
              <span>+ Add Post</span>
            </button>
          </div>
        </div>

        {/* Search Bar inside Hero */}
        <div className="relative z-10">
          <MaterialIcon
            name="search"
            className="text-[21px] text-[#5B7186] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search posts by title, content, or author..."
            aria-label="Search Community Wiki"
            className="wiki-search-input"
          />
        </div>

        {/* Category Filter Chips */}
        <div className="relative z-10 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCategoryChange('All Posts')}
            className={`wiki-chip ${selectedCategory === 'All Posts' ? 'is-active' : ''}`}
          >
            All Posts
          </button>
          {WIKI_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onCategoryChange(cat.name)}
                className={`wiki-chip ${active ? 'is-active' : ''}`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: active ? cat.color : '#FFFFFF',
                    boxShadow: active ? 'none' : '0 0 0 1px rgba(255,255,255,0.35)',
                  }}
                />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TRENDING ROW */}
      {!myPostsOnly && trendingPosts.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 px-1">
            <span className="inline-flex items-center justify-center h-6 w-6 rounded-lg bg-[#C6E84A] text-[#11324D]">
              <MaterialIcon name="trending_up" className="text-[16px]" />
            </span>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#11324D]">
              Trending
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {trendingPosts.map((tp) => {
              const catMeta = getCategoryMeta(tp.category);
              return (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => onNavigate(`/wiki/${tp.id}`)}
                  className="wiki-trending-pill text-left flex flex-col justify-between gap-2 min-w-0"
                >
                  <div className="space-y-1 min-w-0">
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold"
                      style={{ color: catMeta.textColor }}
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: catMeta.color }}
                      />
                      <span className="truncate">{catMeta.name}</span>
                    </span>
                    <p className="text-sm font-extrabold text-[#11324D] line-clamp-2 break-words">
                      {tp.title}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5B7186]">
                    <span className="truncate">{tp.authorName}</span>
                    <span className="inline-flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-0.5">
                        <MaterialIcon name="favorite" className="text-[13px] text-[#E5407B]" />
                        {tp.likesCount}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <MaterialIcon name="chat_bubble_outline" className="text-[13px]" />
                        {tp.commentsCount}
                      </span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* FEED HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-base sm:text-lg font-extrabold text-[#11324D]">
          {myPostsOnly
            ? `My Posts (${totalCount})`
            : selectedCategory !== 'All Posts'
              ? `${selectedCategory} (${totalCount})`
              : `Community Feed (${totalCount})`}
        </h2>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onCategoryChange('All Posts');
            }}
            className="text-xs font-bold text-[#0E7C86] hover:text-[#FF7A3D] underline"
          >
            Clear filters
          </button>
        )}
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
          {myPostsOnly && !hasFilters ? (
            <>
              <div className="h-12 w-12 rounded-2xl bg-[#FFF8EE] text-[#0E7C86] mx-auto flex items-center justify-center">
                <MaterialIcon name="edit_note" className="text-[28px]" />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#11324D]">
                Your first post is waiting. Something you learned this week could save a classmate hours.
              </h3>
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate('/wiki/new')}
                  className="wiki-btn-sunset"
                >
                  + Add Post
                </button>
              </div>
            </>
          ) : hasFilters ? (
            <>
              <div className="h-12 w-12 rounded-2xl bg-[#FFF8EE] text-[#0E7C86] mx-auto flex items-center justify-center">
                <MaterialIcon name="search_off" className="text-[26px]" />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#11324D]">
                No posts match that search
              </h3>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onCategoryChange('All Posts');
                }}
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
                  + Add Post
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
              const commentsExpanded = Boolean(expandedComments[post.id]);

              return (
                <article
                  key={post.id}
                  className="wiki-card flex flex-col justify-between gap-3.5"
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
                        <div className="flex items-center gap-1 shrink-0">
                          {isAuthor && (
                            <button
                              type="button"
                              onClick={() => onNavigate(`/wiki/edit/${post.id}`)}
                              aria-label="Edit post"
                              title="Edit post"
                              className="h-7 w-7 rounded-lg bg-[#FFF8EE] border border-[#F0E4D2] text-[#0E7C86] hover:border-[#0E7C86] inline-flex items-center justify-center transition"
                            >
                              <MaterialIcon name="edit" className="text-[14px]" />
                            </button>
                          )}
                          {confirmDeleteId !== post.id && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(post.id)}
                              aria-label={canAdminRemove ? 'Remove post' : 'Delete post'}
                              title={canAdminRemove ? 'Remove post' : 'Delete post'}
                              className="h-7 w-7 rounded-lg bg-[#FCE9F0] border border-[#C2255C]/25 text-[#9E1B49] hover:bg-[#C2255C] hover:text-white inline-flex items-center justify-center transition"
                            >
                              <MaterialIcon name="delete_outline" className="text-[14px]" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Category & Attachment Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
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
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF8EE] border border-[#F0E4D2] text-[10px] font-semibold text-[#5B7186] max-w-full">
                          <MaterialIcon name="attach_file" className="text-[12px] shrink-0" />
                          <span className="truncate max-w-[120px]">{post.attachmentName}</span>
                        </span>
                      )}
                    </div>

                    {/* Post Title & Excerpt */}
                    <div className="space-y-1.5">
                      <h3 className="text-base font-extrabold text-[#11324D] leading-snug break-words line-clamp-2">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/wiki/${post.id}`)}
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
                        onClick={() => toggleComments(post.id)}
                        className="wiki-action-btn !min-h-[34px] !px-2.5 !py-1 !text-xs"
                        aria-expanded={commentsExpanded}
                      >
                        <MaterialIcon name="chat_bubble_outline" className="text-[15px]" />
                        <span className="tabular-nums">{post.commentsCount}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate(`/wiki/${post.id}`)}
                      className="wiki-readmore-btn !min-h-[34px] !px-3 !py-1 !text-xs"
                    >
                      <span>Read</span>
                      <MaterialIcon name="arrow_forward" className="text-[14px]" />
                    </button>
                  </div>

                  {commentsExpanded && (
                    <WikiComments
                      postId={post.id}
                      currentActor={currentActor}
                      onCountSync={(nextCount) => onCommentCountSync?.(post.id, nextCount)}
                    />
                  )}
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
    </div>
  );
}
