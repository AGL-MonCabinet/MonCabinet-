import React from 'react';
import { Link } from 'react-router-dom';

interface ChatMarkdownProps {
  content: string;
  onNavigate?: () => void;
}

function renderInline(text: string, keyPrefix: string, onNavigate?: () => void): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(\/[a-zA-Z0-9\-_/?=&]*\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key} className="font-semibold text-zinc-950 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key}
          className="rounded bg-zinc-200/70 px-1 py-0.5 font-mono text-[12px] text-zinc-900 dark:bg-white/10 dark:text-zinc-100"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\((\/[a-zA-Z0-9\-_/?=&]*)\)$/.exec(token);
      if (linkMatch) {
        parts.push(
          <Link
            key={key}
            to={linkMatch[2]}
            onClick={onNavigate}
            className="font-medium text-[#1B787B] underline decoration-[#1B787B]/40 underline-offset-2 hover:decoration-[#1B787B] dark:text-[#76dcb4] dark:decoration-[#76dcb4]/40 dark:hover:decoration-[#76dcb4]"
          >
            {linkMatch[1]}
          </Link>
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export const ChatMarkdown: React.FC<ChatMarkdownProps> = ({ content, onNavigate }) => {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: { ordered: boolean; text: string }[] = [];
  let keyCounter = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const ListTag = isOrdered ? 'ol' : 'ul';
    blocks.push(
      <ListTag
        key={`list-${keyCounter++}`}
        className={`my-1.5 space-y-1 pl-4 ${isOrdered ? 'list-decimal' : 'list-disc'}`}
      >
        {listItems.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInline(item.text, `li-${keyCounter}-${i}`, onNavigate)}
          </li>
        ))}
      </ListTag>
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const bulletMatch = /^[-*•]\s+(.+)$/.exec(line);
    if (bulletMatch) {
      if (listItems.length > 0 && listItems[0].ordered) flushList();
      listItems.push({ ordered: false, text: bulletMatch[1] });
      continue;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(line);
    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) flushList();
      listItems.push({ ordered: true, text: orderedMatch[1] });
      continue;
    }

    flushList();
    blocks.push(
      <p key={`p-${keyCounter++}`} className="my-1 leading-relaxed first:mt-0 last:mb-0">
        {renderInline(line, `p-${keyCounter}`, onNavigate)}
      </p>
    );
  }

  flushList();

  return <div className="space-y-1 text-[13.5px] leading-relaxed">{blocks}</div>;
};
