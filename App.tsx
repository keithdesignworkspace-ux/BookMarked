
import React, { useState, useEffect, useRef } from 'react';
import { Book, BookmarkStyle, ReadingStatus, UserProfile, Recommendation } from './types';
import { analyzeBookCover, getVibeSuggestions } from './services/geminiService';
import { searchBooks } from './services/googleBooksService';
import { BookmarkOverlay } from './components/BookmarkOverlays';
import { BookmarkModal } from './components/BookmarkModal';

// Standardized Design System Icons (Lucide React Style)
const Icons = {
  Library: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m16 6 4 14" /><path d="M12 6v14" /><path d="M8 8v12" /><path d="M4 4v16" />
    </svg>
  ),
  FileText: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  ),
  Award: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="7" />
      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
    </svg>
  ),
  User: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Scan: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Plus: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  ChevronRight: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  ),
  Trash: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  ),
  Cloud: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.5 19c.5 0 1-.5 1-1s-.5-1-1-1a3 3 0 0 0-3-3 3 3 0 0 0-3 3c0 .5.5 1 1 1" />
      <path d="M12 10V3" />
      <path d="M16 7l-4-4-4 4" />
    </svg>
  )
};

const Logo = () => (
  <div className="flex items-center space-x-2">
    <div className="w-8 h-8 flex items-center justify-center bg-black rounded-xl shadow-lg">
      <div className="w-1.5 h-4 bg-[#FFED4B] rounded-full"></div>
    </div>
    <span className="text-lg font-bold tracking-tighter uppercase text-black">BookMarked</span>
  </div>
);

const navItems = [
  { id: 'Shelf', label: 'Shelf', icon: Icons.Library },
  { id: 'eBooks', label: 'Search', icon: Icons.FileText },
  { id: 'Scan', label: 'Scan', icon: Icons.Scan },
  { id: 'Stats', label: 'Stats', icon: Icons.Award },
  { id: 'User', label: 'User', icon: Icons.User },
];

const App: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('Shelf');
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isBookmarkModalOpen, setIsBookmarkModalOpen] = useState(false);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const searchTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    let guestId = localStorage.getItem('bm_guest_id');
    if (!guestId) {
      guestId = 'guest_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('bm_guest_id', guestId);
    }
    const savedBooksStr = localStorage.getItem(`bm_books_${guestId}`);
    const savedBooks = savedBooksStr ? JSON.parse(savedBooksStr) : [];
    setBooks(savedBooks);
    setUser({ 
      display_name: 'Guest Curator', 
      account_created_date: Date.now(), 
      total_books_read: savedBooks.filter((b: Book) => b.reading_status === ReadingStatus.FINISHED).length 
    });
  }, []);

  useEffect(() => {
    const guestId = localStorage.getItem('bm_guest_id');
    if (!guestId) return;
    setIsSyncing(true);
    localStorage.setItem(`bm_books_${guestId}`, JSON.stringify(books));
    const timeout = setTimeout(() => setIsSyncing(false), 800);
    if (books.length > 0) {
      const genres = Array.from(new Set(books.map(b => b.genre)));
      const titles = books.map(b => b.title).slice(-3);
      getVibeSuggestions(genres, titles).then(setRecommendations).catch(console.warn);
    }
    return () => clearTimeout(timeout);
  }, [books]);

  useEffect(() => {
    if (activeTab !== 'eBooks') return;
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (searchQuery.length < 3) {
      setSuggestions([]);
      return;
    }
    searchTimeoutRef.current = window.setTimeout(async () => {
      try {
        const results = await searchBooks(searchQuery);
        setSuggestions(results.slice(0, 5));
      } catch (e) {
        console.warn("Suggestion fetch failed", e);
      }
    }, 400);
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery, activeTab]);

  const handleTabClick = (tabId: string) => {
    if (tabId === 'Scan') {
      openCamera();
    } else {
      setActiveTab(tabId);
    }
  };

  const openCamera = async () => {
    try {
      const constraints = { 
        video: { facingMode: { ideal: 'environment' } as ConstrainDOMString, width: { ideal: 1280 }, height: { ideal: 720 } } 
      };
      const s = await navigator.mediaDevices.getUserMedia(constraints);
      setCameraStream(s);
      setIsCameraOpen(true);
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = s; }, 100);
    } catch (e) {
      alert("Could not access camera.");
    }
  };

  const closeCamera = () => {
    if (cameraStream) cameraStream.getTracks().forEach(t => t.stop());
    setCameraStream(null);
    setIsCameraOpen(false);
  };

  const scanCover = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setLoading(true);
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, 640, 480);
      const b64 = canvasRef.current.toDataURL('image/jpeg').split(',')[1];
      closeCamera();
      try {
        const data = await analyzeBookCover(b64);
        if (data && data.title) {
          addBook({
            book_id: 'scan_' + Math.random().toString(36).substr(2, 9),
            title: data.title,
            author: data.author,
            genre: data.genre,
            high_res_cover_url: `https://picsum.photos/seed/${encodeURIComponent(data.title)}/400/600`,
            total_pages: data.total_pages || 250,
            description: data.description,
            preview_link: data.preview_link
          });
        }
      } catch (e) {
        alert("Scan failed.");
      } finally {
        setLoading(false);
      }
    }
  };

  const addBook = (m: any) => {
    const b: Book = {
      id: Math.random().toString(36).substr(2, 9),
      book_id: m.book_id,
      title: m.title,
      author: m.author,
      genre: m.genre || "General",
      high_res_cover_url: m.high_res_cover_url,
      reading_status: ReadingStatus.CURRENTLY_READING,
      current_page: 0,
      total_pages: m.total_pages || 200,
      custom_bookmark_style: BookmarkStyle.NONE,
      scanned_at: Date.now(),
      preview_link: m.preview_link,
      description: m.description
    };
    setBooks(prev => [b, ...prev]);
    setActiveTab('Shelf');
    setSuggestions([]);
    setSearchQuery('');
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setLoading(true);
    setSuggestions([]);
    try {
      const res = await searchBooks(searchQuery);
      setSearchResults(res);
    } catch (e) {
      alert("Search failed.");
    } finally {
      setLoading(false);
    }
  };

  const updateBook = (updates: Partial<Book>) => {
    if (!selectedBook) return;
    const newBooks = books.map(b => b.id === selectedBook.id ? { ...b, ...updates } : b);
    setBooks(newBooks);
    setSelectedBook({ ...selectedBook, ...updates });
  };

  const deleteBook = (id: string) => {
    if (confirm("Remove this book?")) {
      setBooks(prev => prev.filter(b => b.id !== id));
      setIsDetailOpen(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#F3F3EF] text-[#1A1A1B] overflow-hidden">
      <header className="px-6 pt-12 pb-6 flex justify-between items-center shrink-0">
        <Logo />
        <div className="flex items-center space-x-3">
          <div className={`flex items-center space-x-1 px-2 py-1 rounded-full transition-all duration-300 ${isSyncing ? 'bg-black text-white' : 'bg-transparent text-black/40'}`}>
            <Icons.Cloud />
            <span className="text-[8px] font-bold uppercase tracking-tighter">{isSyncing ? 'Syncing' : 'Saved'}</span>
          </div>
          <button onClick={() => setActiveTab('User')} className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-black/5 active:scale-95 transition-transform overflow-hidden">
             <div className="w-full h-full bg-[#FFED4B] flex items-center justify-center font-black text-xs">G</div>
          </button>
        </div>
      </header>

      <main className="flex-1 px-6 overflow-hidden">
        {activeTab === 'Shelf' && (
          <div className="flex flex-col h-full">
            <div className="flex justify-between items-baseline mb-3 shrink-0">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A]">The Virtual Rack</h3>
              <span className="text-[9px] font-bold opacity-30 tracking-tight uppercase">Swipe for library</span>
            </div>

            {/* ENHANCED BOOK RACK SHELF */}
            <div className="relative mb-10 shrink-0">
              <div className="absolute inset-0 bg-gradient-to-b from-black/[0.03] to-transparent rounded-[40px] pointer-events-none"></div>
              
              <div className="flex overflow-x-auto shelf-scroll space-x-5 pb-8 pt-4 px-3 items-end min-h-[180px]">
                {books.length === 0 ? (
                  <div className="w-full flex flex-col items-center justify-center py-10 opacity-20 border-2 border-dashed border-black/10 rounded-[40px] bg-white/50">
                    <Icons.Library />
                    <span className="text-[9px] font-bold uppercase mt-2 tracking-widest">Rack Empty</span>
                  </div>
                ) : (
                  books.map(book => (
                    <div 
                      key={`rack-${book.id}`}
                      onClick={() => { setSelectedBook(book); setIsDetailOpen(true); }}
                      className="relative shrink-0 w-28 h-40 rounded-xl overflow-hidden shadow-[0_15px_30px_rgba(0,0,0,0.12)] active:scale-95 transition-all duration-300 cursor-pointer group hover:-translate-y-2"
                    >
                      <img src={book.high_res_cover_url} className="w-full h-full object-cover" alt="" />
                      <BookmarkOverlay style={book.custom_bookmark_style} />
                      <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-r from-black/20 to-transparent"></div>
                      <div className="absolute inset-y-0 left-0 w-px bg-white/10"></div>
                      <div className="absolute inset-0 bg-black/5 opacity-0 group-active:opacity-100 transition-opacity"></div>
                    </div>
                  ))
                )}
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-4 bg-[#EBEDE4] rounded-full shadow-[0_-1px_2px_rgba(255,255,255,0.8),_0_5px_15px_rgba(0,0,0,0.05)] border-t border-black/5 flex items-center justify-center">
                 <div className="w-2/3 h-px bg-black/5"></div>
              </div>
            </div>

            <div className="flex justify-between items-baseline mb-4 shrink-0">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A]">Collection Archive</h3>
              <span className="text-[9px] font-bold opacity-30 tracking-tight uppercase">{books.length} Volumes</span>
            </div>
            
            <div className="flex-1 overflow-y-auto shelf-scroll space-y-4 pb-32">
              {books.length === 0 ? (
                <div className="soft-card p-12 border border-dashed border-black/5 flex flex-col items-center justify-center text-center bg-transparent shadow-none cursor-pointer" onClick={openCamera}>
                  <div className="w-16 h-16 bg-[#FFED4B] rounded-full flex items-center justify-center mb-4 shadow-sm">
                    <Icons.Scan />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest opacity-40 text-center">Scan Cover to Begin</p>
                </div>
              ) : (
                books.map(book => (
                  <div 
                    key={book.id} 
                    onClick={() => { setSelectedBook(book); setIsDetailOpen(true); }} 
                    className="soft-card p-4 flex items-center space-x-4 bg-white active:bg-[#FDFDFB] border border-black/[0.02] hover:shadow-md transition-all"
                  >
                    <div className="w-16 h-24 rounded-xl overflow-hidden shadow-sm relative flex-shrink-0 bg-[#EBEDE4]">
                      <img src={book.high_res_cover_url} className="w-full h-full object-cover" alt="" />
                      <BookmarkOverlay style={book.custom_bookmark_style} />
                    </div>
                    <div className="flex-grow">
                      <h4 className="font-bold text-[13px] leading-tight line-clamp-1">{book.title}</h4>
                      <p className="text-[10px] font-bold text-[#71717A] uppercase mt-0.5 tracking-wide">{book.author}</p>
                      <div className="mt-4 flex flex-col space-y-1.5">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black">{Math.round((book.current_page / book.total_pages) * 100)}%</span>
                          <span className={`text-[10px] font-bold uppercase ${book.reading_status === ReadingStatus.FINISHED ? 'text-green-600' : 'text-blue-600'}`}>
                            {book.reading_status}
                          </span>
                        </div>
                        <div className="w-full h-1 bg-black/5 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-black transition-all duration-1000" 
                            style={{ width: `${(book.current_page / book.total_pages) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {/* Recommendations Section */}
              {recommendations.length > 0 && (
                <div className="pt-8">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A] mb-4">Curated Vibes</h3>
                  <div className="space-y-4">
                    {recommendations.map((rec, i) => (
                      <a 
                        key={i} 
                        href={rec.link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="soft-card p-4 block bg-white border border-black/5 hover:-translate-y-1 transition-all"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-bold text-xs">{rec.title}</h4>
                          <Icons.ChevronRight />
                        </div>
                        <p className="text-[9px] font-bold text-[#71717A] uppercase mb-2">{rec.author}</p>
                        <p className="text-[10px] text-black/60 line-clamp-2 leading-relaxed">{rec.blurb}</p>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'eBooks' && (
          <div className="pt-4 h-full flex flex-col">
            <form onSubmit={handleSearch} className="relative mb-6">
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Library of Babel..."
                className="w-full py-4 px-6 rounded-full bg-white shadow-sm border border-black/5 text-sm focus:outline-none focus:ring-2 focus:ring-black/5"
              />
              <button type="submit" className="absolute right-4 top-1/2 -translate-y-1/2 p-2">
                <Icons.Plus />
              </button>
            </form>
            
            <div className="flex-1 overflow-y-auto pb-32 space-y-4">
               {(searchResults.length > 0 ? searchResults : suggestions).map((book: any) => (
                 <div key={book.book_id} className="soft-card p-4 flex items-center space-x-4 bg-white" onClick={() => addBook(book)}>
                   <img src={book.high_res_cover_url} className="w-12 h-18 object-cover rounded shadow-sm" alt="" />
                   <div>
                     <h4 className="font-bold text-xs">{book.title}</h4>
                     <p className="text-[10px] opacity-50 uppercase font-bold">{book.author}</p>
                   </div>
                 </div>
               ))}
            </div>
          </div>
        )}

        {activeTab === 'Stats' && (
          <div className="pt-4 h-full flex flex-col">
             <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A] mb-8">Reading Achievement</h3>
             <div className="soft-card p-10 flex flex-col items-center bg-black text-white rounded-[40px]">
                <div className="w-24 h-24 bg-[#FFED4B] rounded-full flex items-center justify-center mb-6 text-black shadow-lg">
                   <Icons.Award />
                </div>
                <h4 className="text-4xl font-black mb-2">{user?.total_books_read || 0}</h4>
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Volumes Completed</p>
             </div>
          </div>
        )}
      </main>

      {/* NAVIGATION BAR */}
      <nav className="fixed bottom-0 left-0 right-0 px-6 pb-10 pt-4 bg-gradient-to-t from-[#F3F3EF] via-[#F3F3EF] to-transparent pointer-events-none">
        <div className="max-w-md mx-auto h-20 bg-black rounded-[32px] shadow-2xl flex items-center justify-around px-4 pointer-events-auto">
          {navItems.map(item => (
            <button 
              key={item.id} 
              onClick={() => handleTabClick(item.id)}
              className={`flex flex-col items-center justify-center space-y-1 transition-all duration-300 ${activeTab === item.id ? 'text-[#FFED4B] scale-110' : 'text-white/40 hover:text-white'}`}
            >
              <item.icon />
              <span className="text-[7px] font-black uppercase tracking-widest">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* CAMERA OVERLAY */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col">
          <div className="flex-1 relative">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            <div className="absolute inset-0 border-[40px] border-black/40 flex items-center justify-center">
              <div className="w-64 h-96 border-2 border-[#FFED4B] rounded-2xl shadow-[0_0_0_1000px_rgba(0,0,0,0.5)]"></div>
            </div>
          </div>
          <div className="h-40 bg-black flex items-center justify-around px-10 shrink-0">
            <button onClick={closeCamera} className="text-white/50 font-bold uppercase text-[10px] tracking-widest">Cancel</button>
            <button onClick={scanCover} className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform border-4 border-white/20">
              <div className="w-16 h-16 rounded-full border-2 border-black"></div>
            </button>
            <div className="w-10"></div>
          </div>
        </div>
      )}

      {/* DETAIL DRAWER */}
      {isDetailOpen && selectedBook && (
        <div className="fixed inset-0 z-[150] flex items-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsDetailOpen(false)}></div>
          <div className="relative w-full max-w-2xl mx-auto bg-white rounded-t-[44px] shadow-2xl p-8 max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom duration-500">
            <div className="w-12 h-1.5 bg-black/10 rounded-full mx-auto mb-8"></div>
            <div className="flex space-x-6 mb-8">
              <div className="w-32 h-48 rounded-2xl overflow-hidden shadow-xl relative shrink-0 bg-[#EBEDE4]">
                <img src={selectedBook.high_res_cover_url} className="w-full h-full object-cover" alt="" />
                <BookmarkOverlay style={selectedBook.custom_bookmark_style} />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-2xl font-black leading-tight mb-1">{selectedBook.title}</h2>
                    <p className="text-sm font-bold text-[#71717A] uppercase tracking-wide">{selectedBook.author}</p>
                  </div>
                  <button onClick={() => deleteBook(selectedBook.id)} className="p-3 bg-red-50 text-red-500 rounded-full">
                    <Icons.Trash />
                  </button>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                   <span className="px-3 py-1 bg-[#EBEDE4] rounded-full text-[9px] font-black uppercase tracking-widest">{selectedBook.genre}</span>
                   <span className="px-3 py-1 bg-[#FFED4B]/20 text-[#1A1A1B] rounded-full text-[9px] font-black uppercase tracking-widest">{selectedBook.total_pages} Pages</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-6 mb-10">
              <p className="text-sm leading-relaxed text-black/70 italic">"{selectedBook.description || 'No description provided.'}"</p>
              
              <div className="flex items-center justify-between p-6 bg-[#FDFDFB] border border-black/5 rounded-[32px] soft-widget">
                <div>
                   <p className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest mb-1">Aura Design</p>
                   <p className="text-xs font-black">{selectedBook.custom_bookmark_style}</p>
                </div>
                <button 
                  onClick={() => setIsBookmarkModalOpen(true)}
                  className="px-6 py-3 bg-black text-white rounded-full text-[9px] font-bold uppercase tracking-widest active:scale-95 transition-transform"
                >
                  Change Style
                </button>
              </div>
            </div>

            {selectedBook.preview_link && (
               <a 
                 href={selectedBook.preview_link} 
                 target="_blank" 
                 rel="noopener noreferrer" 
                 className="block w-full py-4 bg-[#FFED4B] text-center text-black rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg mb-8"
               >
                 Open Digital Preview
               </a>
            )}
          </div>
        </div>
      )}

      <BookmarkModal 
        isOpen={isBookmarkModalOpen} 
        onClose={() => setIsBookmarkModalOpen(false)} 
        currentStyle={selectedBook?.custom_bookmark_style || BookmarkStyle.NONE}
        onSelect={(style) => {
          updateBook({ custom_bookmark_style: style });
          setIsBookmarkModalOpen(false);
        }}
      />

      {loading && (
        <div className="fixed inset-0 z-[200] bg-white/80 backdrop-blur-md flex flex-col items-center justify-center">
          <div className="w-16 h-16 border-4 border-black/5 border-t-black rounded-full animate-spin"></div>
          <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] animate-pulse">Consulting the Archives...</p>
        </div>
      )}

      <canvas ref={canvasRef} width="640" height="480" className="hidden" />
    </div>
  );
};

export default App;
