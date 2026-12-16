import React, { useEffect, useMemo, useState } from 'react';
import {
  deleteWikiPost,
  fetchWikiPostById,
  formatFileSize,
  formatPostedDate,
  friendlyWikiError,
  getAuthorAvatarColor,
  getCategoryMeta,
  getCommunityAttachmentSignedUrl,
  getInitials,
  sanitizeWikiHtml,
} from '../../lib/wikiService';
import { MaterialIcon, ModalWrapper, WikiMoreMenu } from '../SharedUI';
import WikiComments from './WikiComments';

/**
 * Extracts h1-h3 headings from sanitized HTML and injects deterministic anchor IDs
 * so the Fandom-style Table of Contents can jump smoothly to any section.
 */
function buildArticleWithToc(sanitizedHtml) {
  if (!sanitizedHtml || typeof DOMParser === 'undefined') {
    return { html: sanitizedHtml || '', toc: [] };
  }
  const doc = new DOMParser().parseFromString(sanitizedHtml, 'text/html');
  const headings = doc.querySelectorAll('h1, h2, h3');
  const toc = [];
  const usedIds = new Set();

  headings.forEach((el, idx) => {
    const text = (el.textContent || '').trim();
    if (!text) return;
    let slug = text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug) slug = `section-${idx + 1}`;
    let uniqueId = slug;
    let suffix = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = `${slug}-${suffix++}`;
    }
    usedIds.add(uniqueId);
    el.setAttribute('id', uniqueId);
    toc.push({
      id: uniqueId,
      text,
      level: Number(el.tagName.slice(1)) || 2,
    });
  });

  return { html: doc.body.innerHTML, toc };
}

export default function WikiPostPage({
  postId,
  initialPost,
  isLiked,
  likePop,
  currentActor,
  onToggleLike,
  onNavigate,
  onPostDeleted,
  onCommentCountSync,
  inModal = false,
  onClose,
}) {
  const [post, setPost] = useState(initialPost || null);
  const [loading, setLoading] = useState(!initialPost);
  const [error, setError] = useState('');
  const [shareMsg, setShareMsg] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [tocOpen, setTocOpen] = useState(true);

  const isAdmin = currentActor?.role?.toLowerCase() === 'admin';
  const isAuthor = Boolean(post && currentActor?.id && post.userId === currentActor.id);
  const canAdminRemove = Boolean(isAdmin && !isAuthor);

  useEffect(() => {
    if (initialPost && initialPost.id === postId) {
      setPost(initialPost);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchWikiPostById(postId)
      .then((loaded) => {
        if (!cancelled) {
          setPost(loaded);
          if (!loaded) setError('This article could not be found.');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(friendlyWikiError(err, 'Could not load article.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [postId, initialPost]);

  const sanitizedHtml = useMemo(
    () => sanitizeWikiHtml(post?.content || ''),
    [post?.content]
  );

  const { html: articleHtml, toc } = useMemo(
    () => buildArticleWithToc(sanitizedHtml),
    [sanitizedHtml]
  );

  const handleOpenPreview = async () => {
    if (!post?.attachmentUrl || previewLoading) return;
    setPreviewOpen(true);
    setPreviewLoading(true);
    setError('');
    try {
      const signedUrl = await getCommunityAttachmentSignedUrl(post.attachmentUrl);
      if (!signedUrl) {
        setError('Attachment preview could not be loaded.');
        setPreviewOpen(false);
        return;
      }
      setPreviewUrl(signedUrl);
    } catch (err) {
      setError(friendlyWikiError(err, 'Could not load attachment preview.'));
      setPreviewOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!post?.attachmentUrl || downloading) return;
    setDownloading(true);
    setError('');
    try {
      const signedUrl = await getCommunityAttachmentSignedUrl(
        post.attachmentUrl,
        post.attachmentName
      );
      if (!signedUrl) {
        setError('Attachment URL could not be generated.');
        return;
      }
      const a = document.createElement('a');
      a.href = signedUrl;
      a.download = post.attachmentName || 'attachment';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      setError(friendlyWikiError(err, 'Could not download attachment.'));
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    if (!post) return;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: `Check out "${post.title}" on EagleX Assemble Wiki`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareMsg('Link copied!');
      window.setTimeout(() => setShareMsg(''), 2500);
    } catch {
      setShareMsg('Copy the URL from your browser address bar.');
      window.setTimeout(() => setShareMsg(''), 3000);
    }
  };

  const handleConfirmDelete = async () => {
    if (!post || deleteBusy) return;
    setDeleteBusy(true);
    setError('');
    try {
      await deleteWikiPost(post.id, post.attachmentUrl);
      onPostDeleted?.(post.id);
      if (inModal) onClose?.();
      else onNavigate('/wiki');
    } catch (err) {
      setError(friendlyWikiError(err, 'Could not remove article.'));
      setDeleteBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="fandom-wiki-root max-w-6xl mx-auto space-y-4">
        <div className="h-10 w-44 rounded-xl bg-white animate-pulse" />
        <div className="rounded-2xl bg-white border border-[#E2DCE6] p-6 space-y-4 animate-pulse">
          <div className="h-7 w-2/3 bg-[#F3EEF6] rounded-lg" />
          <div className="h-4 w-48 bg-[#F3EEF6] rounded-lg" />
          <div className="h-40 bg-[#F3EEF6] rounded-xl" />
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="fandom-wiki-root max-w-4xl mx-auto">
        <div className="rounded-2xl bg-white border border-[#E2DCE6] text-center space-y-3 py-10 px-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-[#1E0C1B]">Article not found</h2>
          <p className="text-sm text-[#5B7186]">
            {error || 'This article may have been removed.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/wiki')}
            className="px-4 py-2 rounded-xl bg-[#520044] text-white text-xs sm:text-sm font-bold"
          >
            Back to Wiki Home
          </button>
        </div>
      </div>
    );
  }

  const catMeta = getCategoryMeta(post.category);

  const mainArticleContent = (
    <article
      className={
        inModal
          ? 'space-y-4'
          : 'rounded-2xl bg-white border border-[#E2DCE6] shadow-sm p-4 sm:p-6 lg:p-7 space-y-5'
      }
    >
      {/* Category + Actions Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="h-11 w-11 rounded-full text-white text-sm font-bold flex items-center justify-center shrink-0"
            style={{ backgroundColor: getAuthorAvatarColor(post.authorName) }}
          >
            {getInitials(post.authorName)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-sm sm:text-base font-bold text-[#1E0C1B] truncate">
                {post.authorName}
              </p>
              {post.authorRole && (
                <span className="px-2 py-0.5 rounded-full bg-[#F7F2FA] text-[#520044] text-[10px] font-bold uppercase tracking-wide">
                  {post.authorRole}
                </span>
              )}
            </div>
            <p className="text-xs text-[#5B7186]">
              {formatPostedDate(post.createdAt, post.updatedAt)}
            </p>
          </div>
        </div>

        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shrink-0"
          style={{ backgroundColor: catMeta.bgTint, color: catMeta.textColor }}
        >
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: catMeta.color }}
          />
          {catMeta.name}
        </span>
      </div>

      <h1 className="text-xl sm:text-3xl font-extrabold text-[#1E0C1B] leading-tight break-words">
        {post.title}
      </h1>

      {/* Fandom-style Collapsible Table of Contents */}
      {toc.length > 0 && (
        <div className="fandom-toc space-y-2">
          <button
            type="button"
            onClick={() => setTocOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider text-[#3D003C]"
          >
            <span className="inline-flex items-center gap-1.5">
              <MaterialIcon name="toc" className="text-[16px] text-[#520044]" />
              Contents ({toc.length})
            </span>
            <MaterialIcon
              name={tocOpen ? 'expand_less' : 'expand_more'}
              className="text-[18px]"
            />
          </button>
          {tocOpen && (
            <ol className="space-y-1 text-xs">
              {toc.map((item, idx) => (
                <li
                  key={item.id}
                  style={{ paddingLeft: `${Math.max(0, item.level - 1) * 12}px` }}
                >
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const target = document.getElementById(item.id);
                      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="inline-flex items-baseline gap-1.5 text-[#520044] hover:text-[#FA005A] font-semibold hover:underline"
                  >
                    <span className="text-[11px] font-mono text-[#5B7186]">{idx + 1}.</span>
                    <span>{item.text}</span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {/* Article Body */}
      <div
        className="fandom-article-prose"
        dangerouslySetInnerHTML={{ __html: articleHtml }}
      />

      {/* Action Toolbar */}
      <div className="pt-3 border-t border-[#E2DCE6] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleLike(post)}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border text-xs sm:text-sm font-bold transition ${
              isLiked
                ? 'border-[#FA005A]/40 bg-[#FCE9F0] text-[#C2255C]'
                : 'border-[#E2DCE6] bg-white text-[#5B7186] hover:border-[#520044]/40'
            }`}
          >
            <MaterialIcon
              name={isLiked ? 'favorite' : 'favorite_border'}
              className={`text-[18px] ${likePop ? 'scale-125 transition-transform' : ''}`}
            />
            <span>{post.likesCount}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#E2DCE6] bg-white text-[#3D003C] hover:border-[#520044] text-xs sm:text-sm font-bold transition"
          >
            <MaterialIcon name="share" className="text-[17px]" />
            <span>Share</span>
          </button>

          {post.attachmentUrl && (
            <button
              type="button"
              onClick={handleOpenPreview}
              title={post.attachmentName || 'Preview attachment'}
              aria-label="Preview attachment"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#E2DCE6] bg-[#FAF7FC] text-[#520044] hover:border-[#520044] text-xs sm:text-sm font-bold transition"
            >
              <MaterialIcon name="attach_file" className="text-[18px]" />
              <span className="truncate max-w-[140px]">{post.attachmentName || 'Attachment'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(isAuthor || canAdminRemove) && !confirmDelete && (
            <WikiMoreMenu
              ariaLabel="Post options"
              buttonClassName="!h-10 !w-10 !rounded-xl"
              items={[
                ...(isAuthor
                  ? [
                      {
                        label: 'Edit',
                        icon: 'edit',
                        onClick: () => {
                          if (inModal) onClose?.();
                          onNavigate(`/wiki/edit/${post.id}`);
                        },
                      },
                      {
                        label: 'Delete',
                        icon: 'delete_outline',
                        danger: true,
                        onClick: () => setConfirmDelete(true),
                      },
                    ]
                  : []),
                ...(canAdminRemove
                  ? [
                      {
                        label: 'Remove',
                        icon: 'delete_outline',
                        danger: true,
                        onClick: () => setConfirmDelete(true),
                      },
                    ]
                  : []),
              ]}
            />
          )}
        </div>
      </div>

      {confirmDelete && (
        <div className="rounded-2xl bg-[#FCE9F0] border border-[#C2255C]/35 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-bold text-[#9E1B49]">
            {canAdminRemove
              ? 'Remove this article as Admin? Comments and likes will also be deleted.'
              : 'Delete this article permanently?'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3.5 py-2 rounded-xl bg-white border border-[#E2DCE6] text-xs font-bold text-[#1E0C1B]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleteBusy}
              onClick={handleConfirmDelete}
              className="px-4 py-2 rounded-xl bg-[#C2255C] text-white text-xs font-bold disabled:opacity-50"
            >
              {deleteBusy ? 'Deleting...' : canAdminRemove ? 'Confirm Remove' : 'Confirm Delete'}
            </button>
          </div>
        </div>
      )}

      <WikiComments
        postId={post.id}
        currentActor={currentActor}
        onCountSync={(nextCount) => {
          setPost((prev) =>
            prev && prev.commentsCount !== nextCount
              ? { ...prev, commentsCount: nextCount }
              : prev
          );
          onCommentCountSync?.(post.id, nextCount);
        }}
      />
    </article>
  );

  return (
    <div
      className={
        inModal
          ? 'fandom-wiki-root space-y-4'
          : 'fandom-wiki-root max-w-6xl mx-auto space-y-4 animate-surface-enter'
      }
    >
      {!inModal && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#5B7186] min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('/wiki')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#E2DCE6] text-[#3D003C] hover:border-[#520044] font-bold transition"
            >
              <MaterialIcon name="arrow_back" className="text-[16px]" />
              <span>Wiki Home</span>
            </button>
            <span>/</span>
            <span className="truncate max-w-[160px] text-[#520044] font-bold">
              {catMeta.name}
            </span>
          </div>

          {shareMsg && (
            <span className="px-3 py-1.5 rounded-full bg-[#FFC500] text-[#3D003C] text-xs font-extrabold">
              {shareMsg}
            </span>
          )}
        </div>
      )}

      {inModal && shareMsg && (
        <div className="flex justify-end">
          <span className="px-3 py-1 rounded-full bg-[#FFC500] text-[#3D003C] text-xs font-extrabold">
            {shareMsg}
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-[#FCE9F0] border border-[#C2255C]/30 px-4 py-3 text-xs sm:text-sm font-semibold text-[#9E1B49]">
          {error}
        </div>
      )}

      {inModal ? (
        mainArticleContent
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 xl:col-span-9 min-w-0">{mainArticleContent}</div>

          {/* FANDOM ARTICLE INFOBOX RAIL */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
            <div className="fandom-infobox">
              <div className="fandom-infobox-header flex items-center justify-between gap-2">
                <span className="truncate">Article Details</span>
                <MaterialIcon name="info" className="text-[16px] text-[#FFC500]" />
              </div>
              <div className="p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-[#EFEAF2] pb-2">
                  <span className="text-[#5B7186] font-semibold">Category</span>
                  <span
                    className="px-2 py-0.5 rounded-md font-bold"
                    style={{ backgroundColor: catMeta.bgTint, color: catMeta.textColor }}
                  >
                    {catMeta.name}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-[#EFEAF2] pb-2">
                  <span className="text-[#5B7186] font-semibold">Author</span>
                  <span className="font-bold text-[#1E0C1B] truncate">{post.authorName}</span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-[#EFEAF2] pb-2">
                  <span className="text-[#5B7186] font-semibold">Likes</span>
                  <span className="font-bold text-[#1E0C1B] tabular-nums">{post.likesCount || 0}</span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-[#EFEAF2] pb-2">
                  <span className="text-[#5B7186] font-semibold">Comments</span>
                  <span className="font-bold text-[#1E0C1B] tabular-nums">
                    {post.commentsCount || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5B7186] font-semibold">Updated</span>
                  <span className="font-semibold text-[#1E0C1B] text-right">
                    {formatPostedDate(post.createdAt, post.updatedAt)}
                  </span>
                </div>
              </div>
            </div>

            {isAuthor && (
              <button
                type="button"
                onClick={() => onNavigate(`/wiki/edit/${post.id}`)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFC500] hover:bg-[#FFD233] text-[#3D003C] text-xs font-extrabold shadow-sm transition"
              >
                <MaterialIcon name="edit" className="text-[16px]" />
                <span>Edit Article</span>
              </button>
            )}
          </aside>
        </div>
      )}

      {/* ATTACHMENT PREVIEW MODAL */}
      <ModalWrapper
        open={previewOpen}
        onClose={() => {
          setPreviewOpen(false);
          setPreviewUrl('');
        }}
        title={post.attachmentName || 'Attachment Preview'}
        subtitle={post.attachmentSize ? formatFileSize(post.attachmentSize) : ''}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          {previewLoading ? (
            <div className="h-52 rounded-xl bg-[#FAF7FC] animate-pulse flex items-center justify-center text-xs font-semibold text-[#5B7186]">
              Loading preview...
            </div>
          ) : (
            (() => {
              const mime = String(post.attachmentMime || '').toLowerCase();
              const name = String(post.attachmentName || '').toLowerCase();
              const isImg =
                mime.startsWith('image/') ||
                /\.(png|jpe?g|webp|gif)$/i.test(name);
              const isPdf = mime === 'application/pdf' || /\.pdf$/i.test(name);
              const isTxt = mime.startsWith('text/') || /\.txt$/i.test(name);

              if (isImg && previewUrl) {
                return (
                  <div className="rounded-xl border border-[#E2DCE6] bg-[#FAF7FC] p-2 flex justify-center">
                    <img
                      src={previewUrl}
                      alt={post.attachmentName || 'Attachment'}
                      className="max-h-80 rounded-lg object-contain"
                    />
                  </div>
                );
              }
              if ((isPdf || isTxt) && previewUrl) {
                return (
                  <iframe
                    src={previewUrl}
                    title={post.attachmentName || 'Attachment preview'}
                    className="w-full h-80 rounded-xl border border-[#E2DCE6] bg-white"
                  />
                );
              }
              return (
                <div className="rounded-xl border border-[#E2DCE6] bg-[#FAF7FC] p-6 text-center space-y-2">
                  <MaterialIcon name="description" className="text-[36px] text-[#520044]" />
                  <p className="text-sm font-bold text-[#1E0C1B]">
                    {post.attachmentName || 'Attached file'}
                  </p>
                  <p className="text-xs text-[#5B7186]">
                    Preview is not available for this file type. Use Download below to open it.
                  </p>
                </div>
              );
            })()
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2DCE6]">
            <button
              type="button"
              onClick={() => {
                setPreviewOpen(false);
                setPreviewUrl('');
              }}
              className="px-4 py-2 rounded-xl border border-[#E2DCE6] bg-white text-xs font-bold text-[#5B7186]"
            >
              Close
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#520044] hover:bg-[#3D003C] text-white text-xs font-bold min-h-[40px] disabled:opacity-50"
            >
              <MaterialIcon name="download" className="text-[17px]" />
              {downloading ? 'Preparing...' : 'Download'}
            </button>
          </div>
        </div>
      </ModalWrapper>
    </div>
  );
}
