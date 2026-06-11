import { useEffect, useMemo, useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useLibraryStore } from '../stores/libraryStore';
import { SearchBar } from '../components/SearchBar';
import { TagTree } from '../components/TagTree';
import { MarkdownEditor } from '../components/MarkdownEditor';
import { useSearch } from '../hooks/useSearch';

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getWeekKey(iso: string): string {
  const d = new Date(iso);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return formatDate(d.toISOString());
}

export function LibraryPage() {
  const { books, notes, highlights, readingRecords, theme, load, toggleTheme, addSampleData, addReadingRecord } = useLibraryStore();
  const [keyword, setKeyword] = useState('');
  const [draft, setDraft] = useState('## 今日笔记\n');
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [startPage, setStartPage] = useState('');
  const [endPage, setEndPage] = useState('');
  const [minutes, setMinutes] = useState('');
  const results = useSearch(books, notes, highlights, keyword);
  useEffect(() => { void load(); }, [load]);

  const bookMap = useMemo(() => {
    const map = new Map<number, string>();
    books.forEach((book) => { if (book.id !== undefined) map.set(book.id, book.title); });
    return map;
  }, [books]);

  const weeklyStats = useMemo(() => {
    const groups = new Map<string, number>();
    readingRecords.forEach((record) => {
      const week = getWeekKey(record.startAt);
      groups.set(week, (groups.get(week) ?? 0) + record.minutes);
    });
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [readingRecords]);

  const handleAddRecord = () => {
    if (selectedBookId === null || !minutes) return;
    const now = new Date();
    const start = new Date(now.getTime() - Number(minutes) * 60 * 1000);
    void addReadingRecord({
      bookId: selectedBookId,
      startAt: start.toISOString(),
      endAt: now.toISOString(),
      startPage: startPage ? Number(startPage) : undefined,
      endPage: endPage ? Number(endPage) : undefined,
      minutes: Number(minutes),
    });
    setStartPage('');
    setEndPage('');
    setMinutes('');
  };

  return <main className={theme === 'dark' ? 'dark min-h-screen p-6' : 'min-h-screen bg-gray-50 p-6 text-gray-900'}>
    <header className="mb-5 flex items-center justify-between">
      <div><h1 className="text-2xl font-semibold">读书笔记</h1><p className="text-sm text-gray-500">本地书库、笔记、摘录和全文搜索</p></div>
      <div className="flex gap-2"><button className="rounded bg-emerald-600 px-3 py-2 text-white" onClick={() => void addSampleData()}>示例数据</button><button className="rounded border px-3 py-2" onClick={toggleTheme}>切换主题</button></div>
    </header>
    <SearchBar value={keyword} onChange={setKeyword} />
    <div className="mt-5 grid grid-cols-[240px_1fr] gap-5">
      <aside className="space-y-4"><h2 className="font-medium">标签树</h2><TagTree /></aside>
      <Tabs.Root defaultValue="books" className="rounded border bg-white p-4 text-gray-900">
        <Tabs.List className="mb-4 flex gap-2"><Tabs.Trigger value="books">书籍</Tabs.Trigger><Tabs.Trigger value="notes">笔记</Tabs.Trigger><Tabs.Trigger value="highlights">摘录</Tabs.Trigger><Tabs.Trigger value="reading-records">阅读记录</Tabs.Trigger><Tabs.Trigger value="stats">统计</Tabs.Trigger></Tabs.List>
        <Tabs.Content value="books" className="grid gap-3">{books.map((book) => <section key={book.id} className="rounded border p-3"><b>{book.title}</b><p>{book.author} · {book.status}</p></section>)}</Tabs.Content>
        <Tabs.Content value="notes"><MarkdownEditor value={draft} onChange={setDraft} /><div className="mt-4 space-y-2">{notes.map((note) => <article key={note.id} className="rounded border p-3"><b>{note.title}</b><pre className="whitespace-pre-wrap text-sm">{note.markdown}</pre></article>)}</div></Tabs.Content>
        <Tabs.Content value="highlights" className="space-y-2">{highlights.map((item) => <blockquote key={item.id} className="rounded border-l-4 border-emerald-500 bg-emerald-50 p-3">{item.quote}<p className="text-sm">{item.annotation}</p></blockquote>)}</Tabs.Content>
        <Tabs.Content value="reading-records" className="space-y-4">
          <div className="rounded border p-3">
            <h3 className="mb-2 font-medium">新增阅读记录</h3>
            <div className="flex flex-wrap gap-2">
              <select className="rounded border px-2 py-1" value={selectedBookId ?? ''} onChange={(e) => setSelectedBookId(e.target.value ? Number(e.target.value) : null)}>
                <option value="">选择书籍</option>
                {books.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}
              </select>
              <input className="w-20 rounded border px-2 py-1" placeholder="起始页" value={startPage} onChange={(e) => setStartPage(e.target.value)} />
              <input className="w-20 rounded border px-2 py-1" placeholder="结束页" value={endPage} onChange={(e) => setEndPage(e.target.value)} />
              <input className="w-24 rounded border px-2 py-1" placeholder="分钟" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
              <button className="rounded bg-emerald-600 px-3 py-1 text-white" onClick={handleAddRecord}>保存</button>
            </div>
          </div>
          <div className="space-y-2">
            {readingRecords.map((record) => (
              <section key={record.id} className="rounded border p-3">
                <div className="flex justify-between">
                  <b>{bookMap.get(record.bookId) ?? '未知书籍'}</b>
                  <span className="text-sm text-gray-500">{record.minutes} 分钟</span>
                </div>
                <p className="text-sm">{formatDateTime(record.startAt)} — {formatDateTime(record.endAt)}</p>
                {record.startPage !== undefined && record.endPage !== undefined && <p className="text-sm text-gray-600">第 {record.startPage} — {record.endPage} 页</p>}
              </section>
            ))}
          </div>
        </Tabs.Content>
        <Tabs.Content value="stats" className="space-y-4">
          <p>已读 {books.filter((book) => book.status === 'read').length} 本，在读 {books.filter((book) => book.status === 'reading').length} 本，累计阅读 {readingRecords.reduce((sum, r) => sum + r.minutes, 0)} 分钟。</p>
          <div>
            <h3 className="mb-2 font-medium">按周汇总</h3>
            <div className="space-y-2">
              {weeklyStats.map(([week, mins]) => (
                <div key={week} className="flex items-center gap-3 rounded border p-2">
                  <span className="w-32">{week} 起</span>
                  <div className="flex-1">
                    <div className="h-5 rounded bg-gray-100">
                      <div className="h-5 rounded bg-emerald-500" style={{ width: `${Math.min(100, (mins / 600) * 100)}%` }} />
                    </div>
                  </div>
                  <span className="w-20 text-right">{mins} 分钟</span>
                </div>
              ))}
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
    {keyword && <section className="mt-5 rounded border bg-white p-4 text-gray-900"><h2 className="font-medium">搜索结果</h2><pre className="mt-2 overflow-auto text-xs">{JSON.stringify(results, null, 2)}</pre></section>}
  </main>;
}
