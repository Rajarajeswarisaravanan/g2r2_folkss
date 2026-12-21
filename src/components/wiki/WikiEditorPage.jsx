import React, { useEffect, useRef, useState } from 'react';
import {
  ALLOWED_ATTACHMENT_EXTS,
  WIKI_CATEGORIES,
  createWikiPost,
  fetchWikiPostById,
  formatFileSize,
  friendlyWikiError,
  htmlToPlainText,
  updateWikiPost,
  validateAttachmentFile,
} from '../../lib/wikiService';
import { MaterialIcon, ModalWrapper } from '../SharedUI';
import WikiRichEditor from './WikiRichEditor';

export default function WikiEditorPage({
  editPostId = null,
  initialPost = null,
  currentActor,
  categories = [],
  onNavigate,
  onPostSaved,
}) {
  const isEditing = Boolean(editPostId);
  const [loadingPost, setLoadingPost] = useState(Boolean(isEditing && !initialPost));
  const [loadedPost, setLoadedPost] = useState(initialPost || null);

  const categoryOptions = React.useMemo(() => {
    const list = [...WIKI_CATEGORIES.map((c) => c.name)];
    for (const c of categories || []) {
      const clean = String(c || '').trim();
      if (clean && !list.includes(clean)) list.push(clean);
    }
    return list;
  }, [categories]);

  const isKnownCategory = (val) => categoryOptions.includes(val);
  const [title, setTitle] = useState(initialPost?.title || '');
  const [category, setCategory] = useState(
    initialPost?.category || WIKI_CATEGORIES[0].name
  );
  const [useCustomCategory, setUseCustomCategory] = useState(
    Boolean(initialPost?.category && !isKnownCategory(initialPost.category))
  );
  const [customCategory, setCustomCategory] = useState(
    initialPost?.category && !isKnownCategory(initialPost.category) ? initialPost.category : ''
  );
  const [content, setContent] = useState(initialPost?.content || '');
  const contentRef = useRef(initialPost?.content || '');
  const editorRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [removeExistingAttachment, setRemoveExistingAttachment] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  useEffect(() => {
    if (!isEditing) return;
    if (initialPost && initialPost.id === editPostId) {
      setLoadedPost(initialPost);
      setTitle(initialPost.title || '');
      const nextCat = initialPost.category || WIKI_CATEGORIES[0].name;
      setCategory(nextCat);
      const isCustom = !isKnownCategory(nextCat);
      setUseCustomCategory(isCustom);
      setCustomCategory(isCustom ? nextCat : '');
      setContent(initialPost.content || '');
      contentRef.current = initialPost.content || '';
      setLoadingPost(false);
      return;
    }

    let cancelled = false;
    setLoadingPost(true);
    fetchWikiPostById(editPostId)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setError('Post not found.');
          return;
        }
        setLoadedPost(found);
        setTitle(found.title || '');
        setCategory(found.category || WIKI_CATEGORIES[0].name);
        setContent(found.content || '');
        contentRef.current = found.content || '';
      })
      .catch((err) => {
        if (!cancelled) setError(friendlyWikiError(err, 'Could not load post for editing.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingPost(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEditing, editPostId, initialPost]);

  const handleFilePicked = (file) => {
    if (!file) return;
    setError('');
    const check = validateAttachmentFile(file);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setSelectedFile(file);
    setRemoveExistingAttachment(false);
  };

  const executeSave = async () => {
    if (saving) return;
    setError('');

    const latestContent =
      editorRef.current?.getHTML?.() || contentRef.current || content;
    if (!title.trim()) {
      setError('Please enter a post title.');
      return;
    }
    const finalCategory = (useCustomCategory ? customCategory : category).trim();
    if (!finalCategory) {
      setError('Please enter a category name.');
      return;
    }
    if (!htmlToPlainText(latestContent)) {
      setError('Please write your post content before publishing.');
      return;
    }

    setSaving(true);
    try {
      let saved;
      if (isEditing && loadedPost) {
        saved = await updateWikiPost({
          postId: loadedPost.id,
          title,
          content: latestContent,
          category: finalCategory,
          newFile: selectedFile,
          removeExistingAttachment,
          existingAttachmentUrl: loadedPost.attachmentUrl,
          existingAttachmentName: loadedPost.attachmentName,
          existingAttachmentSize: loadedPost.attachmentSize,
          existingAttachmentMime: loadedPost.attachmentMime,
          actor: currentActor,
        });
      } else {
        saved = await createWikiPost({
          title,
          content: latestContent,
          category: finalCategory,
          file: selectedFile,
          actor: currentActor,
        });
      }
      setConfirmSaveOpen(false);
      onPostSaved?.(saved, isEditing);
      onNavigate(isEditing ? `/wiki/${saved.id}` : '/wiki');
    } catch (err) {
      setConfirmSaveOpen(false);
      setError(friendlyWikiError(err, 'Could not save post.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (saving) return;
    setError('');

    const latestContent =
      editorRef.current?.getHTML?.() || contentRef.current || content;
    if (!title.trim()) {
      setError('Please enter a post title.');
      return;
    }
    const finalCategory = (useCustomCategory ? customCategory : category).trim();
    if (!finalCategory) {
      setError('Please enter a category name.');
      return;
    }
    if (!htmlToPlainText(latestContent)) {
      setError('Please write your post content before publishing.');
      return;
    }

    if (isEditing) {
      setConfirmSaveOpen(true);
      return;
    }
    await executeSave();
  };

  if (loadingPost) {
    return (
      <div className="wiki-shell space-y-4">
        <div className="h-12 w-56 rounded-2xl bg-white animate-pulse" />
        <div className="h-80 rounded-2xl bg-white animate-pulse" />
      </div>
    );
  }

  return (
    <div className="wiki-shell space-y-5 animate-surface-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            onNavigate(isEditing && loadedPost ? `/wiki/${loadedPost.id}` : '/wiki')
          }
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#F0E4D2] text-xs sm:text-sm font-bold text-[#11324D] hover:border-[#0E7C86] transition"
        >
          <MaterialIcon name="arrow_back" className="text-[18px]" />
          Back
        </button>
      </div>

      <div className="rounded-2xl bg-[#F4ECFC] border border-purple-300/60 p-5 sm:p-8 shadow-xl space-y-5 max-w-4xl mx-auto">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#11324D]">
            {isEditing ? 'Edit Post' : 'Add Post'}
          </h1>
          <p className="text-sm text-[#5B7186]">
            Share something that would have helped you a month ago.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label
                htmlFor="wiki-post-title"
                className="block text-xs font-bold uppercase tracking-wider text-[#5B7186] mb-1.5"
              >
                Post Title *
              </label>
              <input
                id="wiki-post-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., How to debug CORS errors in 3 minutes"
                className="w-full rounded-2xl border border-[#F0E4D2] bg-[#FFF8EE]/50 px-4 py-3 text-sm sm:text-base font-semibold text-[#11324D] focus:outline-none focus:border-[#0E7C86]"
              />
            </div>

            <div className="md:col-span-4 space-y-2">
              <label
                htmlFor="wiki-post-category"
                className="block text-xs font-bold uppercase tracking-wider text-[#5B7186] mb-1.5"
              >
                Category *
              </label>
              <select
                id="wiki-post-category"
                value={useCustomCategory ? '__custom__' : category}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__custom__') {
                    setUseCustomCategory(true);
                  } else {
                    setUseCustomCategory(false);
                    setCategory(val);
                  }
                }}
                className="w-full rounded-2xl border border-[#F0E4D2] bg-[#FFF8EE]/50 px-3.5 py-3 text-sm font-semibold text-[#11324D] focus:outline-none focus:border-[#0E7C86]"
              >
                {categoryOptions.map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
                <option value="__custom__">+ Add Custom Category</option>
              </select>
              {useCustomCategory && (
                <input
                  type="text"
                  required
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter your category..."
                  aria-label="Custom category name"
                  className="w-full rounded-2xl border border-[#F0E4D2] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#11324D] focus:outline-none focus:border-[#0E7C86]"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#5B7186] mb-1.5">
              Post Content *
            </label>
            <WikiRichEditor
              key={loadedPost?.id || 'new-post'}
              initialContent={content}
              onEditorReady={(ed) => {
                editorRef.current = ed;
              }}
              onChange={(html) => {
                contentRef.current = html;
                setContent(html);
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#5B7186] mb-1.5">
              Attachment (Optional)
            </label>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFilePicked(e.dataTransfer.files?.[0]);
              }}
              className={`rounded-2xl border-2 border-dashed p-4 sm:p-5 transition ${
                dragActive
                  ? 'border-[#FF7A3D] bg-[#FFF8EE]'
                  : 'border-[#F0E4D2] bg-[#FFF8EE]/50'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold text-[#11324D]">
                    Attach an image or document
                  </p>
                  <p className="text-xs text-[#5B7186]">
                    Allowed: {ALLOWED_ATTACHMENT_EXTS.join(', ')} · Max 50 KB
                  </p>
                </div>

                <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white border border-[#F0E4D2] hover:border-[#0E7C86] text-xs font-bold text-[#11324D] shrink-0 transition">
                  <MaterialIcon name="attach_file" className="text-[18px]" />
                  <span>Choose File</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.pptx,.txt"
                    onChange={(e) => {
                      handleFilePicked(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {selectedFile && (
                <div className="mt-3 rounded-xl bg-white border border-[#F0E4D2] px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#11324D] truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-[11px] text-[#5B7186]">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="text-xs font-bold text-[#C2255C] hover:underline shrink-0"
                  >
                    Remove
                  </button>
                </div>
              )}

              {!selectedFile &&
                isEditing &&
                loadedPost?.attachmentUrl &&
                !removeExistingAttachment && (
                  <div className="mt-3 rounded-xl bg-white border border-[#F0E4D2] px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#11324D] truncate">
                        Current file: {loadedPost.attachmentName}
                      </p>
                      {loadedPost.attachmentSize ? (
                        <p className="text-[11px] text-[#5B7186]">
                          {formatFileSize(loadedPost.attachmentSize)}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => setRemoveExistingAttachment(true)}
                      className="text-xs font-bold text-[#C2255C] hover:underline shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                )}
            </div>
          </div>

          {error && (
            <div className="rounded-2xl bg-[#FCE9F0] border border-[#C2255C]/30 px-4 py-3 text-xs sm:text-sm font-semibold text-[#9E1B49]">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#F0E4D2]">
            <button
              type="button"
              onClick={() =>
                onNavigate(isEditing && loadedPost ? `/wiki/${loadedPost.id}` : '/wiki')
              }
              className="min-h-[44px] px-5 rounded-xl border border-[#F0E4D2] bg-white text-sm font-bold text-[#5B7186] hover:text-[#11324D] transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-xl bg-[#FFC500] hover:bg-[#FFD233] text-[#3D003C] text-sm font-extrabold shadow-md transition disabled:opacity-55"
            >
              <MaterialIcon name={isEditing ? 'save' : 'publish'} className="text-[18px]" />
              {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>

      <ModalWrapper
        open={confirmSaveOpen}
        onClose={() => !saving && setConfirmSaveOpen(false)}
        title="Confirm Edit"
        maxWidth="max-w-sm"
      >
        <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
          Save these edited changes? Your updates will be reflected to all users in the wiki.
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <button
            type="button"
            disabled={saving}
            onClick={() => setConfirmSaveOpen(false)}
            className="px-4 py-2 rounded-xl border border-outline-variant bg-white text-xs sm:text-sm font-bold text-on-surface-variant hover:text-on-surface transition"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={executeSave}
            className="px-4 py-2 rounded-xl bg-[#FFC500] hover:bg-[#FFD233] text-[#3D003C] text-xs sm:text-sm font-extrabold shadow-sm transition disabled:opacity-55"
          >
            {saving ? 'Saving...' : 'Confirm & Save'}
          </button>
        </div>
      </ModalWrapper>
    </div>
  );
}
