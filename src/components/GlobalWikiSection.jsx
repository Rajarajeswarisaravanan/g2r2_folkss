import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  WIKI_CATEGORIES,
  WIKI_PAGE_SIZE,
  fetchTrendingWikiPosts,
  fetchUserLikedPostIds,
  fetchWikiCategories,
  fetchWikiPostsPage,
  friendlyWikiError,
  toggleWikiPostLike,
} from '../lib/wikiService';
import WikiEditorPage from './wiki/WikiEditorPage';
import WikiHomePage from './wiki/WikiHomePage';
import WikiPostPage from './wiki/WikiPostPage';

export default function GlobalWikiSection({ currentActor }) {
  const { wikiRoute, navigateWiki, showToast } = useApp();

  const [posts, setPosts] = useState([]);
  const [trendingPosts, setTrendingPosts] = useState([]);
  const [availableCategories, setAvailableCategories] = useState(() =>
    WIKI_CATEGORIES.map((c) => c.name)
  );
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Posts');
  const [myPostsOnly, setMyPostsOnly] = useState(false);

  const [likedPostIds, setLikedPostIds] = useState(() => new Set());
  const [likePopId, setLikePopId] = useState(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadFeed = useCallback(
    async ({ reset = true, offset = 0 } = {}) => {
      const seq = ++requestSeqRef.current;
      if (reset) setLoading(true);
      else setLoadingMore(true);
      setError('');

      try {
        const [pageRes, trendRes] = await Promise.all([
          fetchWikiPostsPage({
            search: debouncedSearch,
            category: selectedCategory,
            myPostsOnly,
            userId: currentActor?.id || '',
            offset,
            limit: WIKI_PAGE_SIZE,
          }),
          reset ? fetchTrendingWikiPosts(3) : Promise.resolve(null),
        ]);

        if (seq !== requestSeqRef.current) return;

        setPosts((prev) => (reset ? pageRes.posts : [...prev, ...pageRes.posts]));
        setTotalCount(pageRes.totalCount);
        setHasMore(pageRes.hasMore);
        if (trendRes) setTrendingPosts(trendRes);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setError(friendlyWikiError(err, 'Could not load Wiki posts.'));
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [debouncedSearch, selectedCategory, myPostsOnly, currentActor?.id]
  );

  const loadLikes = useCallback(async () => {
    if (!currentActor?.id) {
      setLikedPostIds(new Set());
      return;
    }
    try {
      const ids = await fetchUserLikedPostIds(currentActor.id);
      setLikedPostIds(new Set(ids));
    } catch {
      // Keep non-blocking if likes table isn't migrated yet
    }
  }, [currentActor?.id]);

  const loadCategories = useCallback(async () => {
    try {
      const cats = await fetchWikiCategories();
      setAvailableCategories(cats);
    } catch {
      // Keep default categories
    }
  }, []);

  useEffect(() => {
    loadFeed({ reset: true, offset: 0 });
  }, [loadFeed]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadLikes();
  }, [loadLikes]);

  // Live Realtime updates from Supabase tables
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    const channel = supabase
      .channel('community_wiki_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wiki_posts' },
        () => {
          loadFeed({ reset: true, offset: 0 });
          loadCategories();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wiki_post_likes' },
        () => {
          loadLikes();
          fetchTrendingWikiPosts(3).then(setTrendingPosts).catch(() => {});
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadFeed, loadLikes]);

  const handleToggleLike = async (post) => {
    if (!post?.id || !currentActor?.id) return;
    const wasLiked = likedPostIds.has(post.id);
    const delta = wasLiked ? -1 : 1;

    setLikedPostIds((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(post.id);
      else next.add(post.id);
      return next;
    });

    if (!wasLiked) {
      setLikePopId(post.id);
      window.setTimeout(() => {
        setLikePopId((curr) => (curr === post.id ? null : curr));
      }, 320);
    }

    const patchCount = (list) =>
      list.map((p) =>
        p.id === post.id
          ? { ...p, likesCount: Math.max(0, Number(p.likesCount || 0) + delta) }
          : p
      );

    setPosts(patchCount);
    setTrendingPosts(patchCount);

    try {
      await toggleWikiPostLike(post.id, currentActor.id, wasLiked);
      fetchTrendingWikiPosts(3).then(setTrendingPosts).catch(() => {});
    } catch (err) {
      // Roll back optimistic update on failure
      setLikedPostIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.add(post.id);
        else next.delete(post.id);
        return next;
      });
      const rollbackCount = (list) =>
        list.map((p) =>
          p.id === post.id
            ? { ...p, likesCount: Math.max(0, Number(p.likesCount || 0) - delta) }
            : p
        );
      setPosts(rollbackCount);
      setTrendingPosts(rollbackCount);
      showToast(friendlyWikiError(err, 'Could not update like.'), 'info');
    }
  };

  const handlePostSaved = (savedPost, wasEditing) => {
    showToast(wasEditing ? 'Post changes saved.' : 'Post published to Wiki.');
    setPosts((prev) => {
      const exists = prev.some((p) => p.id === savedPost.id);
      if (exists) return prev.map((p) => (p.id === savedPost.id ? savedPost : p));
      return [savedPost, ...prev];
    });
    if (!wasEditing) setTotalCount((c) => c + 1);
    if (savedPost?.category) {
      setAvailableCategories((prev) =>
        prev.includes(savedPost.category) ? prev : [...prev, savedPost.category]
      );
    }
    fetchTrendingWikiPosts(3).then(setTrendingPosts).catch(() => {});
    loadCategories();
    loadFeed({ reset: true, offset: 0 });
  };

  const handlePostDeleted = (postId) => {
    showToast('Post removed.', 'info');
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setTrendingPosts((prev) => prev.filter((p) => p.id !== postId));
    setTotalCount((c) => Math.max(0, c - 1));
  };

  const handleCommentCountSync = (postId, nextCount) => {
    const patch = (list) =>
      list.map((p) =>
        p.id === postId && p.commentsCount !== nextCount
          ? { ...p, commentsCount: nextCount }
          : p
      );
    setPosts(patch);
    setTrendingPosts(patch);
  };

  const cleanRoute = String(wikiRoute || '/wiki').replace(/\/+$/, '') || '/wiki';

  if (cleanRoute === '/wiki/new') {
    return (
      <WikiEditorPage
        currentActor={currentActor}
        categories={availableCategories}
        onNavigate={navigateWiki}
        onPostSaved={handlePostSaved}
      />
    );
  }

  if (cleanRoute.startsWith('/wiki/edit/')) {
    const editPostId = decodeURIComponent(cleanRoute.slice('/wiki/edit/'.length));
    const existingPost =
      posts.find((p) => p.id === editPostId) ||
      trendingPosts.find((p) => p.id === editPostId) ||
      null;
    return (
      <WikiEditorPage
        editPostId={editPostId}
        initialPost={existingPost}
        currentActor={currentActor}
        categories={availableCategories}
        onNavigate={navigateWiki}
        onPostSaved={handlePostSaved}
      />
    );
  }

  if (cleanRoute.startsWith('/wiki/') && cleanRoute !== '/wiki') {
    const postId = decodeURIComponent(cleanRoute.slice('/wiki/'.length));
    const existingPost =
      posts.find((p) => p.id === postId) ||
      trendingPosts.find((p) => p.id === postId) ||
      null;

    return (
      <WikiPostPage
        postId={postId}
        initialPost={existingPost}
        isLiked={likedPostIds.has(postId)}
        likePop={likePopId === postId}
        currentActor={currentActor}
        onToggleLike={handleToggleLike}
        onNavigate={navigateWiki}
        onPostDeleted={handlePostDeleted}
        onCommentCountSync={handleCommentCountSync}
      />
    );
  }

  return (
    <WikiHomePage
      posts={posts}
      trendingPosts={trendingPosts}
      totalCount={totalCount}
      hasMore={hasMore}
      loading={loading}
      loadingMore={loadingMore}
      error={error}
      search={search}
      onSearchChange={setSearch}
      selectedCategory={selectedCategory}
      onCategoryChange={setSelectedCategory}
      categories={availableCategories}
      myPostsOnly={myPostsOnly}
      onToggleMyPosts={() => setMyPostsOnly((prev) => !prev)}
      likedPostIds={likedPostIds}
      likePopId={likePopId}
      currentActor={currentActor}
      onToggleLike={handleToggleLike}
      onLoadMore={() => loadFeed({ reset: false, offset: posts.length })}
      onNavigate={navigateWiki}
      onPostDeleted={handlePostDeleted}
      onCommentCountSync={handleCommentCountSync}
    />
  );
}
