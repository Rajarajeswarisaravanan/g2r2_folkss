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
          if (!loaded) setError('This post could not be found.');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(friendlyWikiError(err, 'Could not load post.'));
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
          text: `Check out "${post.title}" on Community Wiki`,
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
      setError(friendlyWikiError(err, 'Could not remove post.'));
      setDeleteBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="wiki-shell space-y-4">
        <div className="h-10 w-44 rounded-xl bg-white animate-pulse" />
        <div className="rounded-2xl bg-white border border-[#F0E4D2] p-6 space-y-4 animate-pulse">
          <div className="h-7 w-2/3 bg-[#FFF8EE] rounded-lg" />
          <div className="h-4 w-48 bg-[#FFF8EE] rounded-lg" />
          <div className="h-40 bg-[#FFF8EE] rounded-xl" />
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="wiki-shell">
        <div className="wiki-card text-center space-y-3 py-10" style={{ borderLeftColor: '#0E7C86' }}>
          <h2 className="text-lg font-extrabold text-[#11324D]">Post not found</h2>
          <p className="text-sm text-[#5B7186]">
            {error || 'This post may have been removed.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/wiki')}
            className="wiki-btn-lagoon"
          >
            Back to Wiki
          </button>
        </div>
      </div>
    );
  }

  const catMeta = getCategoryMeta(post.category);

  return (
    <div
      className={
        inModal
          ? 'space-y-4'
          : 'max-w-5xl mx-auto rounded-2xl p-4 sm:p-6 bg-gradient-to-br from-[#0B2545] via-[#133C6D] to-[#0E2F59] border border-sky-300/25 shadow-2xl space-y-4 animate-surface-enter'
      }
    >
      {!inModal && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/wiki')}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition"
          >
            <MaterialIcon name="arrow_back" className="text-[18px]" />
            Back to Wiki
          </button>

          {shareMsg && (
            <span className="px-3 py-1.5 rounded-full bg-[#C6E84A] text-[#11324D] text-xs font-extrabold">
              {shareMsg}
            </span>
          )}
        </div>
      )}

      {inModal && shareMsg && (
        <div className="flex justify-end">
          <span className="px-3 py-1 rounded-full bg-[#C6E84A] text-[#11324D] text-xs font-extrabold">
            {shareMsg}
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-[#FCE9F0] border border-[#C2255C]/30 px-4 py-3 text-xs sm:text-sm font-semibold text-[#9E1B49]">
          {error}
        </div>
      )}

      <article
        className={
          inModal
            ? 'rounded-xl bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border border-sky-200 p-4 space-y-4'
            : 'rounded-2xl bg-gradient-to-br from-[#EFF6FF] via-[#E6F1FF] to-[#DBEAFE] border border-sky-200/90 overflow-hidden shadow-2xl'
        }
      >
        <div
          className={inModal ? 'space-y-4' : 'p-5 sm:p-7 space-y-4 text-white'}
          style={
            inModal
              ? undefined
              : {
                  background: 'linear-gradient(135deg, #1D4ED8 0%, #0284C7 55%, #0F294A 100%)',
                }
          }
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="h-11 w-11 rounded-full text-white text-sm font-bold flex items-center justify-center shrink-0 ring-2 ring-white/30"
                style={{ backgroundColor: getAuthorAvatarColor(post.authorName) }}
              >
                {getInitials(post.authorName)}
              </span>
              <div className="min-w-0">
                <p className={`text-sm sm:text-base font-bold truncate ${inModal ? 'text-[#1E0C1B]' : 'text-white'}`}>
                  {post.authorName}
                </p>
                <p className={`text-xs ${inModal ? 'text-[#5B7186]' : 'text-purple-100/85'}`}>
                  {formatPostedDate(post.createdAt, post.updatedAt)}
                </p>
              </div>
            </div>

            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold shrink-0 shadow-sm"
              style={{ backgroundColor: '#FFC500', color: '#3D003C' }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: catMeta.color }}
              />
              {catMeta.name}
            </span>
          </div>

          <h1 className={`text-xl sm:text-3xl font-extrabold leading-tight break-words ${inModal ? 'text-[#1E0C1B]' : 'text-white'}`}>
            {post.title}
          </h1>
        </div>

        <div className={inModal ? 'space-y-4' : 'p-5 sm:p-7 space-y-5'}>
          <div
            className="wiki-prose"
            onClick={(e) => {
              const anchor = e.target.closest?.('a');
              if (!anchor) return;
              const rawHref = anchor.getAttribute('href') || '';
              if (!rawHref) return;
              e.preventDefault();
              const targetUrl = /^(https?:\/\/|mailto:|tel:|#)/i.test(rawHref)
                ? rawHref
                : `https://${rawHref}`;
              window.open(targetUrl, '_blank', 'noopener,noreferrer');
            }}
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />

        <div className="pt-3 border-t border-[#F0E4D2] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleLike(post)}
              className={`wiki-action-btn min-h-[44px] ${isLiked ? 'is-liked' : ''}`}
            >
              <MaterialIcon
                name={isLiked ? 'favorite' : 'favorite_border'}
                className={`text-[19px] ${likePop ? 'wiki-heart-pop' : ''}`}
              />
              <span>{post.likesCount}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="wiki-action-btn min-h-[44px]"
            >
              <MaterialIcon name="share" className="text-[18px]" />
              <span>Share</span>
            </button>

            {post.attachmentUrl && (
              <button
                type="button"
                onClick={handleOpenPreview}
                title={post.attachmentName || 'Preview attachment'}
                aria-label="Preview attachment"
                className="wiki-action-btn min-h-[44px] !px-3"
              >
                <MaterialIcon name="image" className="text-[19px] text-[#0E7C86]" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (inModal) onClose?.();
                onNavigate(`/wiki/edit/${post.id}`);
              }}
              className="wiki-action-btn min-h-[44px]"
            >
              <MaterialIcon name="edit" className="text-[18px]" />
              <span>Edit</span>
            </button>

            {!confirmDelete && (
              <WikiMoreMenu
                ariaLabel="Post options"
                buttonClassName="!h-10 !w-10 !rounded-xl !bg-[#5A0852] !border-purple-300/50 !text-white hover:!bg-[#7C148E]"
                items={[
                  {
                    label: 'Edit',
                    icon: 'edit',
                    onClick: () => {
                      if (inModal) onClose?.();
                      onNavigate(`/wiki/edit/${post.id}`);
                    },
                  },
                  ...(isAuthor
                    ? [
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
                ? 'Remove this post as Admin? Comments and likes will also be deleted.'
                : 'Delete this post permanently?'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#F0E4D2] text-xs font-bold text-[#11324D]"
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
        </div>
      </article>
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
            <div className="h-52 rounded-xl bg-[#FFF8EE] animate-pulse flex items-center justify-center text-xs font-semibold text-[#5B7186]">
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
                  <div className="rounded-xl border border-[#F0E4D2] bg-[#FFF8EE]/50 p-2 flex justify-center">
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
                    className="w-full h-80 rounded-xl border border-[#F0E4D2] bg-white"
                  />
                );
              }
              return (
                <div className="rounded-xl border border-[#F0E4D2] bg-[#FFF8EE]/70 p-6 text-center space-y-2">
                  <MaterialIcon name="description" className="text-[36px] text-[#0E7C86]" />
                  <p className="text-sm font-bold text-[#11324D]">
                    {post.attachmentName || 'Attached file'}
                  </p>
                  <p className="text-xs text-[#5B7186]">
                    Preview is not available for this file type. Use Download below to open it.
                  </p>
                </div>
              );
            })()
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#F0E4D2]">
            <button
              type="button"
              onClick={() => {
                setPreviewOpen(false);
                setPreviewUrl('');
              }}
              className="px-4 py-2 rounded-xl border border-[#F0E4D2] bg-white text-xs font-bold text-[#5B7186]"
            >
              Close
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownload}
              className="wiki-btn-lagoon min-h-[40px] disabled:opacity-50"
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
