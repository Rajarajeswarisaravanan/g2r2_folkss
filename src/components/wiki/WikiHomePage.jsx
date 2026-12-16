import React, { useMemo, useState } from 'react';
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
import { MaterialIcon, ModalWrapper, WikiMoreMenu } from '../SharedUI';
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
  selectedCategory = 'All Posts',
  onCategoryChange,
  myPostsOnly = false,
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
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleteBusyId, setDeleteBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const modalPost = useMemo(
    () =>
      posts.find((p) => p.id === modalPostId) ||
      (trendingPosts || []).find((p) => p.id === modalPostId) ||
      null,
    [posts, trendingPosts, modalPostId]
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

  const featuredPost = useMemo(() => {
    if (trendingPosts?.length) return trendingPosts[0];
    return posts?.[0] || null;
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

  const recentUpdates = useMemo(() => {
    return [...(posts || [])]
      .sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt || 0).getTime() -
          new Date(a.updatedAt || a.createdAt || 0).getTime()
      )
      .slice(0, 4);
  }, [posts]);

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

  const showFeaturedSpotlight =
    !loading &&
    !hasSearch &&
    !myPostsOnly &&
    selectedCategory === 'All Posts' &&
    Boolean(featuredPost);

  return (
    <div className="fandom-wiki-root max-w-6xl mx-auto space-y-4 sm:space-y-5 animate-surface-enter">
      {/* FANDOM COMMUNITY HERO HEADER */}
      <section className="fandom-hero space-y-4">
        <div className="fandom-hero-glow-gold" aria-hidden="true" />
        <div className="fandom-hero-glow-magenta" aria-hidden="true" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#FFC500] text-[#3D003C] text-[10px] font-extrabold uppercase tracking-wider">
                <MaterialIcon name="auto_stories" className="text-[13px]" />
                Community Wiki
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white/15 text-white text-[10px] font-bold tabular-nums">
                {totalCount} {totalCount === 1 ? 'Article' : 'Articles'}
              </span>
            </div>
            <h1 className="font-headline text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white">
              EagleX Assemble Wiki
            </h1>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
              Explore community guides, engineering notes, study resources, and cohort playbooks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onToggleMyPosts && (
              <button
                type="button"
                onClick={onToggleMyPosts}
                className={`inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
                  myPostsOnly
                    ? 'bg-white text-[#3D003C] border-white shadow-sm'
                    : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
                }`}
              >
                <MaterialIcon name="person" className="text-[17px]" />
                <span>My Articles</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/wiki/new')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[42px] px-4 rounded-xl bg-[#FFC500] hover:bg-[#FFD233] text-[#3D003C] font-extrabold text-xs sm:text-sm shadow-md transition"
            >
              <MaterialIcon name="add" className="text-[18px]" />
              <span>Create Article</span>
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative z-10">
          <MaterialIcon
            name="search"
            className="text-[20px] text-[#5B7186] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search articles, topics, or author names..."
            aria-label="Search wiki articles"
            className="fandom-search-input pr-10"
          />
          {hasSearch && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B7186] hover:text-[#1E0C1B]"
            >
              <MaterialIcon name="close" className="text-[18px]" />
            </button>
          )}
        </div>
      </section>

      {/* CATEGORY NAVIGATION STRIP */}
      {onCategoryChange && (
        <nav aria-label="Wiki categories" className="fandom-cat-strip">
          <button
            type="button"
            onClick={() => onCategoryChange('All Posts')}
            className={`fandom-cat-pill ${selectedCategory === 'All Posts' ? 'is-active' : ''}`}
          >
            <MaterialIcon name="apps" className="text-[15px]" />
            <span>All Topics</span>
          </button>
          {WIKI_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onCategoryChange(cat.name)}
                className={`fandom-cat-pill ${active ? 'is-active' : ''}`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#FFC500' : cat.color }}
                />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </nav>
      )}

      {(error || actionError) && (
        <div className="rounded-xl bg-[#FCE9F0] border border-[#C2255C]/30 px-4 py-3 text-xs sm:text-sm font-semibold text-[#9E1B49]">
          {actionError || error}
        </div>
      )}

      {/* FEATURED ARTICLE SPOTLIGHT */}
      {showFeaturedSpotlight && (
        <section className="rounded-2xl bg-white border border-[#E2DCE6] shadow-sm overflow-hidden">
          <div
            className="h-1.5 w-full"
            style={{ backgroundColor: getCategoryMeta(featuredPost.category).color }}
          />
          <div className="p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#FFC500] text-[#3D003C] text-[10px] font-extrabold uppercase tracking-wider">
                  <MaterialIcon name="star" className="text-[12px]" />
                  Featured Article
                </span>
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
                  style={{
                    backgroundColor: getCategoryMeta(featuredPost.category).bgTint,
                    color: getCategoryMeta(featuredPost.category).textColor,
                  }}
                >
                  {getCategoryMeta(featuredPost.category).name}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-extrabold text-[#1E0C1B] leading-snug break-words">
                <button
                  type="button"
                  onClick={() => onNavigate(`/wiki/${featuredPost.id}`)}
                  className="text-left hover:text-[#520044] transition"
                >
                  {featuredPost.title}
                </button>
              </h2>

              <p className="text-xs sm:text-sm text-[#5B7186] leading-relaxed line-clamp-2">
                {truncatePreview(featuredPost.content, 200)}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#5B7186]">
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-6 w-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: getAuthorAvatarColor(featuredPost.authorName) }}
                  >
                    {getInitials(featuredPost.authorName)}
                  </span>
                  <span className="font-bold text-[#1E0C1B]">
                    {featuredPost.authorName || 'Member'}
                  </span>
                </div>
                <span>·</span>
                <span>{formatPostedDate(featuredPost.createdAt, featuredPost.updatedAt)}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#3D003C]">
                  <MaterialIcon name="favorite" className="text-[14px] text-[#FA005A]" />
                  {featuredPost.likesCount || 0}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#3D003C]">
                  <MaterialIcon name="chat_bubble_outline" className="text-[14px] text-[#520044]" />
                  {featuredPost.commentsCount || 0}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate(`/wiki/${featuredPost.id}`)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#520044] hover:bg-[#3D003C] text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <span>Read Article</span>
                <MaterialIcon name="arrow_forward" className="text-[16px]" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* FANDOM 2-COLUMN BODY: MAIN ARTICLES + RIGHT COMMUNITY RAIL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main Articles Column */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DCE6] pb-2">
            <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-[#3D003C] flex items-center gap-1.5">
              <MaterialIcon name="newspaper" className="text-[18px] text-[#FA005A]" />
              {myPostsOnly
                ? 'My Articles'
                : selectedCategory === 'All Posts'
                  ? 'All Wiki Articles'
                  : selectedCategory}
            </h2>
            <span className="text-xs font-semibold text-[#5B7186] tabular-nums">
              Showing {posts.length} of {totalCount}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-white border border-[#E2DCE6] p-4 space-y-3 animate-pulse"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-full bg-[#F3EEF6]" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-28 bg-[#F3EEF6] rounded" />
                      <div className="h-2.5 w-20 bg-[#F3EEF6] rounded" />
                    </div>
                  </div>
                  <div className="h-4 w-4/5 bg-[#F3EEF6] rounded" />
                  <div className="h-3.5 w-full bg-[#F3EEF6] rounded" />
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E2DCE6] p-8 sm:p-10 text-center space-y-3 shadow-sm">
              {hasSearch || selectedCategory !== 'All Posts' || myPostsOnly ? (
                <>
                  <div className="h-12 w-12 rounded-2xl bg-[#F7F2FA] text-[#520044] mx-auto flex items-center justify-center">
                    <MaterialIcon name="search_off" className="text-[26px]" />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#1E0C1B]">
                    No matching articles found
                  </h3>
                  <div className="flex flex-wrap justify-center gap-2">
                    {hasSearch && (
                      <button
                        type="button"
                        onClick={() => onSearchChange('')}
                        className="px-4 py-2 rounded-xl bg-[#520044] text-white text-xs font-bold"
                      >
                        Clear search
                      </button>
                    )}
                    {selectedCategory !== 'All Posts' && onCategoryChange && (
                      <button
                        type="button"
                        onClick={() => onCategoryChange('All Posts')}
                        className="px-4 py-2 rounded-xl border border-[#E2DCE6] bg-white text-xs font-bold text-[#3D003C]"
                      >
                        Show all categories
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="h-12 w-12 rounded-2xl bg-[#F7F2FA] text-[#520044] mx-auto flex items-center justify-center">
                    <MaterialIcon name="auto_stories" className="text-[26px]" />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#1E0C1B]">
                    The wiki is ready for its first article
                  </h3>
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('/wiki/new')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#520044] text-white text-xs sm:text-sm font-bold"
                    >
                      <MaterialIcon name="add" className="text-[18px]" />
                      <span>Create Article</span>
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
                      className="rounded-xl bg-white border border-[#E2DCE6] hover:border-[#520044]/50 shadow-sm hover:shadow-md transition p-4 flex flex-col justify-between gap-3"
                      style={{ borderTopColor: catMeta.color, borderTopWidth: '4px' }}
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
                                className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md bg-[#F7F2FA] border border-[#E2DCE6] text-[#520044] hover:border-[#520044] transition"
                              >
                                <MaterialIcon name="image" className="text-[14px]" />
                              </button>
                            )}
                          </div>

                          {(isAuthor || canAdminRemove) && confirmDeleteId !== post.id && (
                            <WikiMoreMenu
                              ariaLabel="Post options"
                              buttonClassName="!h-7 !w-7 shrink-0"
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

                        {/* Article Title & Excerpt */}
                        <div className="space-y-1.5">
                          <h3 className="text-sm sm:text-[15px] font-extrabold text-[#1E0C1B] leading-snug break-words line-clamp-2">
                            <button
                              type="button"
                              onClick={() => onNavigate(`/wiki/${post.id}`)}
                              className="text-left hover:text-[#520044] transition break-words"
                            >
                              {post.title}
                            </button>
                          </h3>
                          <p className="text-xs text-[#5B7186] leading-relaxed break-words line-clamp-3">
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
                          <span className="text-[11px] font-bold text-[#1E0C1B] truncate">
                            {post.authorName || 'Member'}
                          </span>
                          <span className="text-[10px] text-[#5B7186] ml-auto shrink-0">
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
                      <div className="pt-2.5 border-t border-[#E2DCE6] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleLike(post)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-bold transition ${
                              isLiked
                                ? 'border-[#FA005A]/40 bg-[#FCE9F0] text-[#C2255C]'
                                : 'border-[#E2DCE6] bg-white text-[#5B7186] hover:border-[#520044]/40'
                            }`}
                            aria-label={`Like post (${post.likesCount})`}
                          >
                            <MaterialIcon
                              name={isLiked ? 'favorite' : 'favorite_border'}
                              className={`text-[15px] ${
                                likePopId === post.id ? 'scale-125 transition-transform' : ''
                              }`}
                            />
                            <span className="tabular-nums">{post.likesCount}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setModalPostId(post.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2DCE6] bg-white text-[#5B7186] hover:border-[#520044]/40 text-xs font-bold transition"
                            aria-label={`View comments (${post.commentsCount})`}
                          >
                            <MaterialIcon name="chat_bubble_outline" className="text-[14px]" />
                            <span className="tabular-nums">{post.commentsCount}</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onNavigate(`/wiki/${post.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#520044] hover:bg-[#3D003C] text-white text-[11px] font-bold transition"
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
                    className="px-6 py-2.5 rounded-xl bg-[#520044] hover:bg-[#3D003C] text-white text-xs sm:text-sm font-bold shadow-sm transition disabled:opacity-50"
                  >
                    {loadingMore ? 'Loading...' : 'Load more articles'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FANDOM COMMUNITY RAIL */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          {/* Trending Topics */}
          <div className="fandom-rail-widget space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3D003C] flex items-center gap-1.5">
              <MaterialIcon name="local_fire_department" className="text-[16px] text-[#FA005A]" />
              Trending Topics
            </h3>
            {railTrending.length === 0 ? (
              <p className="text-xs text-[#5B7186]">No articles yet.</p>
            ) : (
              <div className="divide-y divide-[#EFEAF2]">
                {railTrending.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(`/wiki/${item.id}`)}
                    className="w-full text-left py-2 first:pt-0 last:pb-0 flex items-start gap-2.5 group"
                  >
                    <span className="h-5 w-5 rounded bg-[#FFC500]/30 text-[#520044] text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#1E0C1B] group-hover:text-[#520044] line-clamp-2 leading-snug">
                        {item.title}
                      </p>
                      <span className="text-[10px] text-[#5B7186]">
                        {item.authorName || 'Member'} · {item.likesCount || 0} likes
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent Updates */}
          <div className="fandom-rail-widget space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3D003C] flex items-center gap-1.5">
              <MaterialIcon name="history" className="text-[16px] text-[#520044]" />
              Recent Updates
            </h3>
            {recentUpdates.length === 0 ? (
              <p className="text-xs text-[#5B7186]">No recent updates.</p>
            ) : (
              <div className="divide-y divide-[#EFEAF2]">
                {recentUpdates.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(`/wiki/${item.id}`)}
                    className="w-full text-left py-2 first:pt-0 last:pb-0 space-y-0.5 group"
                  >
                    <p className="text-xs font-bold text-[#1E0C1B] group-hover:text-[#520044] line-clamp-1">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-[#5B7186]">
                      {item.authorName || 'Member'} ·{' '}
                      {formatPostedDate(item.createdAt, item.updatedAt)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Top Contributors */}
          <div className="fandom-rail-widget space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3D003C] flex items-center gap-1.5">
              <MaterialIcon name="groups" className="text-[16px] text-[#520044]" />
              Top Contributors
            </h3>
            {topContributors.length === 0 ? (
              <p className="text-xs text-[#5B7186]">Be the first to contribute!</p>
            ) : (
              <div className="space-y-1.5">
                {topContributors.map(([name, count]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onSearchChange(name)}
                    className="w-full flex items-center justify-between gap-2 text-left rounded-lg hover:bg-[#F7F2FA] px-2 py-1 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-6 w-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: getAuthorAvatarColor(name) }}
                      >
                        {getInitials(name)}
                      </span>
                      <span className="text-xs font-semibold text-[#1E0C1B] truncate">{name}</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#520044] bg-[#F7F2FA] px-2 py-0.5 rounded-full shrink-0 tabular-nums">
                      {count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* QUICK COMMENTS / ATTACHMENT POP-UP MODAL */}
      <ModalWrapper
        open={Boolean(modalPost)}
        onClose={() => setModalPostId(null)}
        title={modalPost?.title || 'Wiki Article'}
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
