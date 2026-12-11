// The menu for words picked in a line (LineHit's onSelectWords): their SCTA ids, with links to read them in the
// Reading Room and to edit their transcription on GitHub. One menu at a time; it closes on Escape or a click outside.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { goToGitHubEdit, isWord } from 'lbp-components';
import type { LineWordSelection, WordSegment } from 'lbp-components';

const WIDTH = 340;

/** The transcription resource of a paragraph in a witness, as the Reading Room and the graph name it. */
export const transcriptionId = (s: WordSegment): string =>
  `http://scta.info/resource/${s.paragraph}/${s.witness}/transcription`;

/** The words in the SCTA Reading Room (scta.lombardpress.org), as its own paragraph menu links them. */
export const readingRoomUrl = (s: WordSegment): string =>
  `https://scta.lombardpress.org/res?resourceid=${transcriptionId(s)}@${s.first}-${s.last}`;

/** The first picked word in each segment (to find its place in the transcription file), without punctuation. */
export const firstWords = (selection: Pick<LineWordSelection, 'text' | 'segments' | 'exact'>): string[] => {
  const picked = selection.text.split(/\s+/).filter(isWord).map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''));
  let at = 0;
  return selection.segments.map((s) => {
    const word = picked[selection.exact ? at : 0] ?? '';
    at += s.last - s.first + 1;
    return word;
  });
};

interface Props {
  selection: LineWordSelection;
  onClose: () => void;
}

export const WordMenu = ({ selection, onClose }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const { text, segments, exact, rect, hit } = selection;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [onClose]);

  useEffect(() => { ref.current?.focus(); }, [selection]);

  const copy = (id: string) => {
    navigator.clipboard?.writeText(id).then(() => setCopied(id), () => setCopied(null));
  };

  // below the words, kept on the screen
  const width = Math.min(WIDTH, document.documentElement.clientWidth - 16);
  const left = rect ? Math.max(8, Math.min(rect.left, document.documentElement.clientWidth - width - 8)) : 8;
  const top = rect ? rect.bottom + 8 : 80;
  const words = firstWords(selection);

  return createPortal(
    <div className="word-menu" ref={ref} role="dialog" aria-label={`The words “${text}”`} tabIndex={-1}
         style={{ left: left + window.scrollX, top: top + window.scrollY, width }}>
      <div className="word-menu-head">
        <q>{text}</q>
        <button type="button" className="word-menu-close" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <div className="word-menu-where">{hit.id}</div>
      {!segments.length && <p className="word-menu-note">The lines API couldn’t be reached to look up these words.</p>}
      {segments.length > 0 && !exact && (
        <p className="word-menu-note">
          These ids cover the whole line: its text and its word count don’t agree, so the picked words can’t be
          placed exactly.
        </p>
      )}
      {segments.map((s, i) => (
        <div className="word-menu-segment" key={s.id}>
          <div className="word-menu-id">
            <code>{s.id}</code>
            <button type="button" onClick={() => copy(s.id)}>{copied === s.id ? 'Copied' : 'Copy'}</button>
          </div>
          <div className="word-menu-actions">
            <a href={readingRoomUrl(s)} target="_blank" rel="noreferrer">Read in the Reading Room ↗</a>
            <button type="button" onClick={() => goToGitHubEdit(transcriptionId(s), words[i], s.paragraph)}>
              Edit on GitHub ↗
            </button>
          </div>
        </div>
      ))}
    </div>,
    document.body,
  );
};
