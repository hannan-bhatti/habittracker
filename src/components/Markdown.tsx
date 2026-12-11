import type React from 'react';
import { useMemo } from 'react';
import { parseMarkdown, type Inline } from '../utils/markdown';

function renderInline(nodes: Inline[], keyPrefix: string): React.ReactNode[] {
  return nodes.map((node, i) => {
    const key = `${keyPrefix}-${i}`;
    switch (node.type) {
      case 'bold':
        return <strong key={key} className="font-bold">{renderInline(node.children, key)}</strong>;
      case 'italic':
        return <em key={key}>{renderInline(node.children, key)}</em>;
      case 'code':
        return (
          <code key={key} className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 text-[0.9em] font-mono">
            {node.text}
          </code>
        );
      default:
        return <span key={key}>{node.text}</span>;
    }
  });
}

export const Markdown: React.FC<{ text: string }> = ({ text }) => {
  const blocks = useMemo(() => parseMarkdown(text), [text]);
  return (
    <div className="space-y-2">
      {blocks.map((block, i) => {
        const key = `b${i}`;
        switch (block.type) {
          case 'heading':
            return (
              <p key={key} className={`font-semibold text-slate-900 dark:text-slate-100 ${block.level <= 2 ? 'text-base' : 'text-sm'}`}>
                {renderInline(block.children, key)}
              </p>
            );
          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
              <ListTag key={key} className={`pl-5 space-y-1 ${block.ordered ? 'list-decimal' : 'list-disc'}`}>
                {block.items.map((item, j) => (
                  <li key={`${key}-${j}`}>{renderInline(item, `${key}-${j}`)}</li>
                ))}
              </ListTag>
            );
          }
          case 'quote':
            return (
              <blockquote key={key} className="border-l-2 border-teal-500 pl-3 italic text-slate-600 dark:text-slate-300">
                {renderInline(block.children, key)}
              </blockquote>
            );
          default:
            return <p key={key}>{renderInline(block.children, key)}</p>;
        }
      })}
    </div>
  );
};
