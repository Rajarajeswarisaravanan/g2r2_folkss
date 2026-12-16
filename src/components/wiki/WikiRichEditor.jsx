import React, { useEffect, useRef, useState } from 'react';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { MaterialIcon } from '../SharedUI';

export default function WikiRichEditor({ initialContent = '', onChange, onEditorReady }) {
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const savedSelectionRef = useRef(null);
  const [selectionBar, setSelectionBar] = useState(null);
  const wrapperRef = useRef(null);

  const updateSelectionBar = (instance, isLinkOpen = linkModalOpen) => {
    if (!instance || !wrapperRef.current) return;
    const { empty, from, to } = instance.state.selection;
    if (empty) {
      if (!isLinkOpen) setSelectionBar(null);
      return;
    }
    try {
      const start = instance.view.coordsAtPos(from);
      const end = instance.view.coordsAtPos(to);
      const rect = wrapperRef.current.getBoundingClientRect();
      const centerX = (start.left + end.right) / 2 - rect.left;
      const topY = Math.min(start.top, end.top) - rect.top;
      const barHeight = isLinkOpen ? 94 : 46;
      setSelectionBar({
        left: Math.max(140, Math.min(Math.max(140, rect.width - 140), centerX)),
        top: topY - barHeight - 10,
      });
    } catch {
      setSelectionBar(null);
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      Placeholder.configure({
        placeholder: 'Write your explanation, code tips, or key takeaways here... (Select text to format)',
      }),
    ],
    content: initialContent || '',
    onUpdate: ({ editor: instance }) => {
      onChange?.(instance.getHTML());
    },
    onSelectionUpdate: ({ editor: instance }) => {
      updateSelectionBar(instance);
    },
    onBlur: () => {
      if (!linkModalOpen) {
        window.setTimeout(() => {
          if (!wrapperRef.current?.contains(document.activeElement)) {
            setSelectionBar(null);
          }
        }, 120);
      }
    },
  });

  useEffect(() => {
    if (editor) onEditorReady?.(editor);
  }, [editor, onEditorReady]);

  if (!editor) {
    return (
      <div className="rounded-2xl border border-[#F0E4D2] bg-white min-h-[260px] animate-pulse" />
    );
  }

  const applyLink = (e) => {
    e?.preventDefault?.();
    const raw = linkUrl.trim();
    const saved = savedSelectionRef.current;
    if (!raw) {
      const chain = editor.chain().focus();
      if (saved) chain.setTextSelection(saved);
      chain.unsetLink().run();
      setLinkModalOpen(false);
      setLinkUrl('');
      setSelectionBar(null);
      return;
    }
    const href = /^(https?:\/\/|mailto:|tel:)/i.test(raw) ? raw : `https://${raw}`;
    const chain = editor.chain().focus();
    if (saved) chain.setTextSelection(saved);
    if (saved && saved.from === saved.to) {
      chain
        .insertContent({
          type: 'text',
          text: href,
          marks: [{ type: 'link', attrs: { href } }],
        })
        .run();
    } else {
      chain.extendMarkRange('link').setLink({ href }).run();
    }
    setLinkModalOpen(false);
    setLinkUrl('');
    setSelectionBar(null);
  };

  const PopButton = ({ active, onClick, label, icon, textLabel }) => (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center min-w-[30px] h-[30px] px-1.5 rounded-lg text-xs font-extrabold transition ${
        active
          ? 'bg-[#0E7C86] text-white'
          : 'bg-transparent text-[#11324D] hover:bg-[#FFF8EE]'
      }`}
    >
      {icon ? <MaterialIcon name={icon} className="text-[16px]" /> : textLabel}
    </button>
  );

  return (
    <div ref={wrapperRef} className="relative rounded-2xl border border-[#F0E4D2] bg-white">
      {selectionBar && (
        <div
          style={{ left: `${selectionBar.left}px`, top: `${selectionBar.top}px` }}
          className="absolute -translate-x-1/2 z-30 rounded-xl bg-white border border-[#E5D4BA] shadow-xl px-2 py-1.5 flex flex-col gap-1.5 animate-surface-enter"
        >
          <div className="flex items-center gap-0.5">
            <PopButton
              label="Bold"
              textLabel="B"
              active={editor.isActive('bold')}
              onClick={() => editor.chain().focus().toggleBold().run()}
            />
            <PopButton
              label="Italic"
              icon="format_italic"
              active={editor.isActive('italic')}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            />
            <PopButton
              label="Heading"
              textLabel="H2"
              active={editor.isActive('heading', { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            />
            <PopButton
              label="Bullet List"
              icon="format_list_bulleted"
              active={editor.isActive('bulletList')}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            />
            <PopButton
              label="Numbered List"
              icon="format_list_numbered"
              active={editor.isActive('orderedList')}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            />
            <PopButton
              label="Insert Link"
              icon="link"
              active={editor.isActive('link') || linkModalOpen}
              onClick={() => {
                savedSelectionRef.current = {
                  from: editor.state.selection.from,
                  to: editor.state.selection.to,
                };
                const existingHref = editor.getAttributes('link')?.href || '';
                setLinkUrl(existingHref);
                const nextOpen = !linkModalOpen;
                setLinkModalOpen(nextOpen);
                updateSelectionBar(editor, nextOpen);
              }}
            />
          </div>

          {linkModalOpen && (
            <div className="flex items-center gap-1.5 pt-1 border-t border-[#F0E4D2]">
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyLink(e);
                }}
                placeholder="example.com or https://..."
                className="w-44 rounded-lg border border-[#F0E4D2] bg-[#FFF8EE]/50 px-2 py-1 text-xs text-[#11324D]"
              />
              <button
                type="button"
                onClick={applyLink}
                className="px-2.5 py-1 rounded-lg bg-[#0E7C86] text-white text-[11px] font-bold"
              >
                Apply
              </button>
              {editor.isActive('link') && (
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().unsetLink().run();
                    setLinkModalOpen(false);
                    setLinkUrl('');
                  }}
                  className="px-2 py-1 rounded-lg bg-[#FCE9F0] text-[#C2255C] text-[11px] font-bold"
                >
                  Unlink
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="wiki-tiptap-editor wiki-prose">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
