import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createWikiComment,
  deleteWikiComment,
  fetchCommentsForPost,
  formatCommentTime,
  friendlyWikiError,
  getAuthorAvatarColor,
  getInitials,
  updateWikiComment,
} from '../../lib/wikiService';
import { MaterialIcon } from '../SharedUI';

function CommentItem({
  comment,
  repliesMap,
  depth = 0,
  currentActor,
  isAdmin,
  onReply,
  onEdit,
  onDelete,
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editText, setEditText] = useState(comment.content);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const isAuthor = Boolean(currentActor?.id && comment.userId === currentActor.id);
  const canAdminRemove = Boolean(isAdmin && !isAuthor);
  const children = repliesMap.get(comment.id) || [];

  const wasEdited =
    comment.updatedAt &&
    comment.createdAt &&
    new Date(comment.updatedAt).getTime() - new Date(comment.createdAt).getTime() > 60 * 1000;

  const submitReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || busy) return;
    setBusy(true);
    try {
      await onReply(comment.id, replyText.trim());
      setReplyText('');
      setReplyOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    if (!editText.trim() || busy) return;
    setBusy(true);
    try {
      await onEdit(comment.id, editText.trim());
      setEditOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onDelete(comment.id);
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={
        depth > 0
          ? 'ml-4 sm:ml-7 pl-3 sm:pl-4 border-l-2 border-[#F0E4D2] space-y-2.5'
          : 'space-y-2.5'
      }
    >
      <div className="rounded-2xl bg-[#FFF8EE]/75 border border-[#F0E4D2] p-3 sm:p-3.5 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-8 w-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
              style={{ backgroundColor: getAuthorAvatarColor(comment.authorName) }}
            >
              {getInitials(comment.authorName)}
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#11324D] truncate">
                {comment.authorName}
              </p>
              <p className="text-[11px] text-[#5B7186]">
                {formatCommentTime(comment.createdAt)}
                {wasEdited ? ' (edited)' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            {isAuthor && !editOpen && (
              <button
                type="button"
                onClick={() => {
                  setEditText(comment.content);
                  setEditOpen(true);
                }}
                className="text-xs font-semibold text-[#0E7C86] hover:underline px-1.5 py-1"
              >
                Edit
              </button>
            )}
            {isAuthor && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-xs font-semibold text-[#C2255C] hover:underline px-1.5 py-1"
              >
                Delete
              </button>
            )}
            {canAdminRemove && !confirmDelete && (
              <>
                <button
                  type="button"
                  onClick={() => setAdminMenuOpen((o) => !o)}
                  aria-label="Comment options"
                  className="h-7 w-7 rounded-lg text-[#5B7186] hover:bg-white hover:text-[#11324D] inline-flex items-center justify-center transition"
                >
                  <MaterialIcon name="more_vert" className="text-[16px]" />
                </button>
                {adminMenuOpen && (
                  <div className="absolute right-0 top-7 w-28 rounded-xl bg-white border border-[#F0E4D2] shadow-lg py-1 z-20">
                    <button
                      type="button"
                      onClick={() => {
                        setAdminMenuOpen(false);
                        setConfirmDelete(true);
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
        </div>

        {editOpen ? (
          <form onSubmit={submitEdit} className="space-y-2">
            <textarea
              rows={2}
              required
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full rounded-xl border border-[#F0E4D2] bg-white px-3 py-2 text-sm text-[#11324D]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-3 py-1.5 rounded-xl border border-[#F0E4D2] bg-white text-xs font-semibold text-[#5B7186]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-3 py-1.5 rounded-xl bg-[#0E7C86] text-white text-xs font-bold disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </form>
        ) : (
          <p className="text-xs sm:text-sm text-[#11324D] whitespace-pre-wrap break-words">
            {comment.content}
          </p>
        )}

        {confirmDelete && (
          <div className="rounded-xl bg-white border border-[#C2255C]/30 p-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#11324D]">
              {canAdminRemove ? 'Remove this comment as Admin?' : 'Delete this comment?'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1 rounded-lg border border-[#F0E4D2] text-xs font-semibold text-[#5B7186]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="px-2.5 py-1 rounded-lg bg-[#C2255C] text-white text-xs font-bold disabled:opacity-50"
              >
                {canAdminRemove ? 'Remove' : 'Delete'}
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 pt-0.5">
          <button
            type="button"
            onClick={() => setReplyOpen((o) => !o)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0E7C86] hover:text-[#FF7A3D] transition"
          >
            <MaterialIcon name="reply" className="text-[15px]" />
            Reply
          </button>
        </div>

        {replyOpen && (
          <form onSubmit={submitReply} className="space-y-2 pt-1">
            <textarea
              rows={2}
              required
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${comment.authorName}...`}
              className="w-full rounded-xl border border-[#F0E4D2] bg-white px-3 py-2 text-sm text-[#11324D]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReplyOpen(false);
                  setReplyText('');
                }}
                className="px-3 py-1.5 rounded-xl border border-[#F0E4D2] bg-white text-xs font-semibold text-[#5B7186]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-3.5 py-1.5 rounded-xl bg-[#FF7A3D] text-[#11324D] text-xs font-extrabold disabled:opacity-50"
              >
                Reply
              </button>
            </div>
          </form>
        )}
      </div>

      {children.length > 0 && (
        <div className="space-y-2.5">
          {children.map((child) => (
            <CommentItem
              key={child.id}
              comment={child}
              repliesMap={repliesMap}
              depth={Math.min(depth + 1, 3)}
              currentActor={currentActor}
              isAdmin={isAdmin}
              onReply={onReply}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function WikiComments({ postId, currentActor, onCountSync }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = currentActor?.role?.toLowerCase() === 'admin';
  const onCountSyncRef = useRef(onCountSync);
  useEffect(() => {
    onCountSyncRef.current = onCountSync;
  }, [onCountSync]);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchCommentsForPost(postId);
      setComments(list);
      onCountSyncRef.current?.(list.length);
    } catch (err) {
      setError(friendlyWikiError(err, 'Could not load comments.'));
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const { topLevel, repliesMap } = useMemo(() => {
    const map = new Map();
    const roots = [];
    for (const c of comments) {
      if (c.parentId) {
        if (!map.has(c.parentId)) map.set(c.parentId, []);
        map.get(c.parentId).push(c);
      } else {
        roots.push(c);
      }
    }
    return { topLevel: roots, repliesMap: map };
  }, [comments]);

  const handleAddTopLevel = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const created = await createWikiComment({
        postId,
        parentId: null,
        content: newComment.trim(),
        actor: currentActor,
      });
      setComments((prev) => {
        const next = [...prev, created];
        onCountSync?.(next.length);
        return next;
      });
      setNewComment('');
    } catch (err) {
      setError(friendlyWikiError(err, 'Could not post comment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (parentId, content) => {
    setError('');
    try {
      const created = await createWikiComment({
        postId,
        parentId,
        content,
        actor: currentActor,
      });
      setComments((prev) => {
        const next = [...prev, created];
        onCountSync?.(next.length);
        return next;
      });
    } catch (err) {
      setError(friendlyWikiError(err, 'Could not add reply.'));
      throw err;
    }
  };

  const handleEdit = async (commentId, content) => {
    setError('');
    try {
      const updated = await updateWikiComment(commentId, content);
      setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)));
    } catch (err) {
      setError(friendlyWikiError(err, 'Could not update comment.'));
      throw err;
    }
  };

  const handleDelete = async (commentId) => {
    setError('');
    try {
      await deleteWikiComment(commentId);
      await loadComments();
    } catch (err) {
      setError(friendlyWikiError(err, 'Could not delete comment.'));
      throw err;
    }
  };

  return (
    <div className="space-y-3.5 pt-3 border-t border-[#F0E4D2]">
      {error && (
        <div className="rounded-xl bg-[#FCE9F0] border border-[#C2255C]/30 px-3 py-2 text-xs font-semibold text-[#9E1B49]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-2.5 animate-pulse">
          <div className="h-14 rounded-2xl bg-[#FFF8EE]" />
          <div className="h-14 rounded-2xl bg-[#FFF8EE]" />
        </div>
      ) : topLevel.length === 0 ? (
        <p className="text-xs sm:text-sm text-[#5B7186] bg-[#FFF8EE] rounded-2xl border border-[#F0E4D2] px-4 py-3 text-center">
          No comments yet. Start the conversation!
        </p>
      ) : (
        <div className="space-y-3">
          {topLevel.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              repliesMap={repliesMap}
              currentActor={currentActor}
              isAdmin={isAdmin}
              onReply={handleReply}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <form onSubmit={handleAddTopLevel} className="space-y-2">
        <textarea
          rows={2}
          required
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a helpful comment or follow-up question..."
          className="w-full rounded-2xl border border-[#F0E4D2] bg-white px-3.5 py-2.5 text-sm text-[#11324D] focus:outline-none focus:border-[#0E7C86]"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || !newComment.trim()}
            className="wiki-btn-lagoon min-h-[44px] disabled:opacity-50"
          >
            <MaterialIcon name="send" className="text-[17px]" />
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </div>
      </form>
    </div>
  );
}
