import { create } from 'zustand';
import { Book, Highlight, Note, ReadingRecord } from '../types/domain';

type LibraryState = {
  books: Book[];
  notes: Note[];
  highlights: Highlight[];
  readingRecords: ReadingRecord[];
  theme: 'light' | 'dark';
  load: () => Promise<void>;
  toggleTheme: () => void;
  addSampleData: () => Promise<void>;
  addReadingRecord: (record: Omit<ReadingRecord, 'id'>) => Promise<void>;
};

export const useLibraryStore = create<LibraryState>((set, get) => ({
  books: [],
  notes: [],
  highlights: [],
  readingRecords: [],
  theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'light',
  async load() {
    const [books, notes, highlights, readingRecords] = await Promise.all([
      window.readingApi.listBooks(),
      window.readingApi.listNotes(),
      window.readingApi.listHighlights(),
      window.readingApi.listReadingRecords(),
    ]);
    set({ books, notes, highlights, readingRecords });
  },
  toggleTheme() {
    const theme = get().theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', theme);
    set({ theme });
  },
  async addSampleData() {
    const now = new Date();
    const day1 = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const day2 = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
    const day3 = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000);
    await window.readingApi.createBook({ title: '人类群星闪耀时', author: '斯蒂芬·茨威格', publisher: '生活读书新知三联书店', isbn: '9787108062437', tags: ['文学/传记'], status: 'reading', progress: 42 });
    await window.readingApi.saveNote({ bookId: 1, title: '历史片段笔记', markdown: '## 摘要\n命运常在短时间内压缩成决定性瞬间。', tags: ['历史'] });
    await window.readingApi.createHighlight({ bookId: 1, page: 32, quote: '一个真正具有世界历史意义的时刻。', annotation: '可作为开篇摘录。' });
    await window.readingApi.createReadingRecord({ bookId: 1, startAt: new Date(day1.getTime() - 45 * 60 * 1000).toISOString(), endAt: day1.toISOString(), startPage: 1, endPage: 20, minutes: 45 });
    await window.readingApi.createReadingRecord({ bookId: 1, startAt: new Date(day2.getTime() - 30 * 60 * 1000).toISOString(), endAt: day2.toISOString(), startPage: 20, endPage: 35, minutes: 30 });
    await window.readingApi.createReadingRecord({ bookId: 1, startAt: new Date(day3.getTime() - 60 * 60 * 1000).toISOString(), endAt: day3.toISOString(), startPage: 35, endPage: 60, minutes: 60 });
    await get().load();
  },
  async addReadingRecord(record: Omit<ReadingRecord, 'id'>) {
    await window.readingApi.createReadingRecord(record);
    await get().load();
  },
}));
