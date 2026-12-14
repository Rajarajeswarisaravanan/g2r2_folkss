import React, { useEffect, useState } from 'react';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { MaterialIcon } from '../SharedUI';

export default function WikiRichEditor({ initialContent = '', onChange, onEditorReady }) {
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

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
        placeholder: 'Write your explanation, code tips, or key takeaways here...',
      }),
    ],
    content: initialContent || '',
    onUpdate: ({ editor: instance }) => {
      onChange?.(instance.getHTML());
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
    e.preventDefault();
    const raw = linkUrl.trim();
    if (!raw) {
      editor.chain().focus().unsetLink().run();
      setLinkModalOpen(false);
      setLinkUrl('');
      return;
    }
    const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    setLinkModalOpen(false);
    setLinkUrl('');
  };

  const ToolbarButton = ({ active, onClick, label, icon, textLabel }) => (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center min-w-[36px] min-h-[36px] px-2 rounded-xl text-xs font-extrabold transition ${
        active
          ? 'bg-[#0E7C86] text-white'
          : 'bg-white text-[#11324D] border border-[#F0E4D2] hover:border-[#FF7A3D]'
      }`}
    >
      {icon ? <MaterialIcon name={icon} className="text-[18px]" /> : textLabel}
    </button>
  );

  return (
    <div className="rounded-2xl border border-[#F0E4D2] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 bg-[#FFF8EE] border-b border-[#F0E4D2]">
        <ToolbarButton
          label="Bold"
          textLabel="B"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          label="Italic"
          icon="format_italic"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          label="Heading"
          textLabel="H2"
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        />
        <ToolbarButton
          label="Bullet List"
          icon="format_list_bulleted"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          label="Numbered List"
          icon="format_list_numbered"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <ToolbarButton
          label="Insert Link"
          icon="link"
          active={editor.isActive('link') || linkModalOpen}
          onClick={() => {
            const existingHref = editor.getAttributes('link')?.href || '';
            setLinkUrl(existingHref);
            setLinkModalOpen((o) => !o);
          }}
        />
      </div>

      {linkModalOpen && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-[#FFF8EE]/70 border-b border-[#F0E4D2]">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyLink(e);
            }}
            placeholder="https://example.com/resource"
            className="flex-1 min-w-[180px] rounded-xl border border-[#F0E4D2] bg-white px-3 py-1.5 text-xs sm:text-sm text-[#11324D]"
          />
          <button
            type="button"
            onClick={applyLink}
            className="px-3 py-1.5 rounded-xl bg-[#0E7C86] text-white text-xs font-bold"
          >
            Apply Link
          </button>
          {editor.isActive('link') && (
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().unsetLink().run();
                setLinkModalOpen(false);
                setLinkUrl('');
              }}
              className="px-3 py-1.5 rounded-xl bg-white border border-[#F0E4D2] text-xs font-bold text-[#C2255C]"
            >
              Remove
            </button>
          )}
        </div>
      )}

      <div className="wiki-tiptap-editor wiki-prose">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
