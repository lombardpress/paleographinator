import { fireEvent, render, screen } from '@testing-library/react';
import { goToGitHubEdit } from 'lbp-components';
import type { LineWordSelection } from 'lbp-components';
import { WordMenu, firstWords, readingRoomUrl } from './WordMenu';

vi.mock('lbp-components', () => ({
  isWord: (t: string) => /[\p{L}\p{N}]/u.test(t),
  goToGitHubEdit: vi.fn(),
}));

const hit = { id: 'vatlat955/95r/21' } as LineWordSelection['hit'];
// "unita. ¶ Secundo" on vatlat955/95r/21: the end of one paragraph and the start of the next
const twoParagraphs: LineWordSelection = {
  hit, text: 'unita. ¶ Secundo', tokens: [2, 4], exact: true, rect: null,
  segments: [
    { paragraph: 'aw98wa-xg1657-d1e252', witness: 'vatlat955', first: 139, last: 139, id: 'aw98wa-xg1657-d1e252/vatlat955@139-139' },
    { paragraph: 'aw98wa-xg1657-d1e255', witness: 'vatlat955', first: 1, last: 1, id: 'aw98wa-xg1657-d1e255/vatlat955@1-1' },
  ],
};

describe('WordMenu', () => {
  it('links the words to the Reading Room by their transcription', () => {
    expect(readingRoomUrl(twoParagraphs.segments[0])).toBe(
      'https://scta.lombardpress.org/res?resourceid=http://scta.info/resource/aw98wa-xg1657-d1e252/vatlat955/transcription@139-139');
  });

  it('finds the first picked word of each paragraph, without punctuation or ¶', () => {
    expect(firstWords(twoParagraphs)).toEqual(['unita', 'Secundo']);
    expect(firstWords({ ...twoParagraphs, exact: false })).toEqual(['unita', 'unita']);
  });

  it('shows an id and links for each paragraph, and edits on GitHub at the right word', () => {
    render(<WordMenu selection={twoParagraphs} onClose={() => {}} />);
    expect(screen.getByText('aw98wa-xg1657-d1e252/vatlat955@139-139')).toBeInTheDocument();
    expect(screen.getByText('aw98wa-xg1657-d1e255/vatlat955@1-1')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Reading Room/ })).toHaveLength(2);
    fireEvent.click(screen.getAllByRole('button', { name: /Edit on GitHub/ })[1]);
    expect(goToGitHubEdit).toHaveBeenCalledWith(
      'http://scta.info/resource/aw98wa-xg1657-d1e255/vatlat955/transcription', 'Secundo', 'aw98wa-xg1657-d1e255');
  });

  it('says when the ids are the whole line, or could not be looked up', () => {
    const { rerender } = render(<WordMenu selection={{ ...twoParagraphs, exact: false }} onClose={() => {}} />);
    expect(screen.getByText(/cover the whole line/)).toBeInTheDocument();
    rerender(<WordMenu selection={{ ...twoParagraphs, exact: false, segments: [] }} onClose={() => {}} />);
    expect(screen.getByText(/couldn’t be reached/)).toBeInTheDocument();
  });

  it('closes on Escape, on its button and on a click outside', () => {
    const onClose = vi.fn();
    render(<WordMenu selection={twoParagraphs} onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.mouseDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
