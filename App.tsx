
import React, { useState, useEffect, useRef } from 'react';
import { Book, BookmarkStyle, ReadingStatus, UserProfile, Recommendation } from './types';
import { analyzeBookCover, getVibeSuggestions } from './services/geminiService';
import { fetchBookMetadata, searchBooks } from './services/googleBooksService';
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
  
  // Use number type instead of NodeJS.Timeout for browser environments to avoid namespace issues.
  const searchTimeoutRef = useRef<number | null>(null);

  // Initialize Guest Session and Persistence
  useEffect(() => {
    let guestId = localStorage.getItem('bm_guest_id');
    if (!guestId) {
      guestId = 'guest_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('bm_guest_id', guestId);
    }

    const savedBooks = localStorage.getItem(`bm_books_${guestId}`);
    if (savedBooks) setBooks(JSON.parse(savedBooks));

    setUser({ 
      display_name: 'Guest Curator', 
      account_created_date: Date.now(), 
      total_books_read: books.filter(b => b.reading_status === ReadingStatus.FINISHED).length 
    });
  }, []);

  // Sync Logic
  useEffect(() => {
    const guestId = localStorage.getItem('bm_guest_id');
    if (!guestId) return;

    setIsSyncing(true);
    localStorage.setItem(`bm_books_${guestId}`, JSON.stringify(books));
    
    // Simulate cloud sync delay
    const timeout = setTimeout(() => setIsSyncing(false), 800);

    if (books.length > 0) {
      const genres = Array.from(new Set(books.map(b => b.genre)));
      const titles = books.map(b => b.title).slice(-3);
      getVibeSuggestions(genres, titles).then(setRecommendations).catch(console.warn);
    }

    return () => clearTimeout(timeout);
  }, [books]);

  // Handle Search Suggestions (Debounced)
  useEffect(() => {
    if (activeTab !== 'eBooks') return;
    
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    if (searchQuery.length < 3) {
      setSuggestions([]);
      return;
    }

    // Use window.setTimeout for browser-specific return type (number)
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

  // Handle Tab Changes (Special handling for Scan)
  const handleTabClick = (tabId: string) => {
    if (tabId === 'Scan') {
      openCamera();
    } else {
      setActiveTab(tabId);
    }
  };

  // Camera Logic - Optimized for Laptops
  const openCamera = async () => {
    try {
      const constraints = { 
        video: { 
          facingMode: { ideal: 'environment' }, 
          width: { ideal: 1280 }, 
          height: { ideal: 720 } 
        } 
      };
      const s = await navigator.mediaDevices.getUserMedia(constraints);
      setCameraStream(s);
      setIsCameraOpen(true);
      // Wait for the video element to be available in the overlay
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = s;
      }, 100);
    } catch (e) {
      console.error("Camera error:", e);
      alert("Could not access camera. Please check permissions.");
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
      // Draw frame to canvas for Gemini processing
      ctx.drawImage(videoRef.current, 0, 0, 640, 480);
      const b64 = canvasRef.current.toDataURL('image/jpeg').split(',')[1];
      closeCamera();
      
      try {
        // Fast-track: Gemini identifies AND retrieves full metadata in one search step
        const data = await analyzeBookCover(b64);
        
        if (data && data.title) {
          // Add the book immediately using the enriched data from Gemini's global search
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
        } else {
          throw new Error("Invalid search result");
        }
      } catch (e) {
        alert("Scan timed out or recognition failed. Please try again with better lighting.");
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
      alert("Search failed. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  const updateBook = (updates: Partial<Book>) => {
    if (!selectedBook) return;
    
    if (updates.current_page !== undefined) {
      if (updates.current_page >= selectedBook.total_pages) {
        updates.reading_status = ReadingStatus.FINISHED;
      } else if (updates.current_page > 0) {
        updates.reading_status = ReadingStatus.CURRENTLY_READING;
      }
    }

    const newBooks = books.map(b => b.id === selectedBook.id ? { ...b, ...updates } : b);
    setBooks(newBooks);
    setSelectedBook({ ...selectedBook, ...updates });
  };

  const deleteBook = (id: string) => {
    if (confirm("Remove this book from your shelf?")) {
      setBooks(prev => prev.filter(b => b.id !== id));
      setIsDetailOpen(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#F3F3EF] text-[#1A1A1B] overflow-hidden">
      {/* HEADER */}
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

      {/* MAIN VIEW */}
      <main className="flex-1 px-6 overflow-hidden">
        {activeTab === 'Shelf' && (
          <div className="flex flex-col h-full">
            <div className="flex justify-between items-baseline mb-4 shrink-0">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A]">The Virtual Rack</h3>
              <span className="text-[9px] font-bold opacity-30 tracking-tight">Scroll horizontally</span>
            </div>

            {/* NEW: BOOK RACK SHELF */}
            <div className="relative mb-8 shrink-0">
              <div className="flex overflow-x-auto shelf-scroll space-x-4 pb-4 pt-2 px-1 items-end min-h-[160px]">
                {books.length === 0 ? (
                  <div className="w-full flex flex-col items-center justify-center py-8 opacity-20 border-2 border-dashed border-black/10 rounded-[32px]">
                    <Icons.Library />
                    <span className="text-[9px] font-bold uppercase mt-2">Rack is empty</span>
                  </div>
                ) : (
                  books.map(book => (
                    <div 
                      key={`rack-${book.id}`}
                      onClick={() => { setSelectedBook(book); setIsDetailOpen(true); }}
                      className="relative shrink-0 w-24 h-36 rounded-lg overflow-hidden shadow-xl active:scale-95 transition-transform cursor-pointer border-r border-black/10 bg-[#EBEDE4]"
                    >
                      <img src={book.high_res_cover_url} className="w-full h-full object-cover" alt="" />
                      <BookmarkOverlay style={book.custom_bookmark_style} />
                      <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-r from-black/20 to-transparent"></div>
                    </div>
                  ))
                )}
              </div>
              {/* The Shelf Ledge */}
              <div className="absolute bottom-0 left-0 right-0 h-2 bg-white/40 rounded-full shadow-sm border-t border-black/5"></div>
            </div>

            <div className="flex justify-between items-baseline mb-4 shrink-0">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A]">Detailed List</h3>
            </div>
            
            <div className="flex-1 overflow-y-auto shelf-scroll space-y-4 pb-32">
              {books.length === 0 ? (
                <div className="soft-card p-12 border border-dashed border-black/5 flex flex-col items-center justify-center text-center bg-transparent shadow-none cursor-pointer" onClick={openCamera}>
                  <div className="w-16 h-16 bg-[#FFED4B] rounded-full flex items-center justify-center mb-4 shadow-sm">
                    <Icons.Scan />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest opacity-40 text-center">Tap to search global libraries<br/>via camera scan</p>
                </div>
              ) : (
                books.map(book => (
                  <div 
                    key={book.id} 
                    onClick={() => { setSelectedBook(book); setIsDetailOpen(true); }} 
                    className="soft-card p-4 flex items-center space-x-4 bg-white/60 active:bg-white transition-all"
                  >
                    <div className="w-16 h-24 rounded-xl overflow-hidden shadow-sm relative flex-shrink-0 bg-[#EBEDE4]">
                      <img src={book.high_res_cover_url} className="w-full h-full object-cover" alt="" />
                      <BookmarkOverlay style={book.custom_bookmark_style} />
                    </div>
                    <div className="flex-grow">
                      <h4 className="font-bold text-xs line-clamp-1">{book.title}</h4>
                      <p className="text-[9px] font-bold text-[#71717A] uppercase mt-0.5">{book.author}</p>
                      <div className="mt-4 flex flex-col space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold">{Math.round((book.current_page / book.total_pages) * 100)}%</span>
                          <span className={`text-[9px] font-bold uppercase tracking-widest ${book.reading_status === ReadingStatus.FINISHED ? 'text-green-600' : 'opacity-40'}`}>
                            {book.reading_status}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-black/5 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-1000 ${book.reading_status === ReadingStatus.FINISHED ? 'bg-green-500' : 'bg-black'}`} style={{ width: `${(book.current_page / book.total_pages) * 100}%` }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {recommendations.length > 0 && (
                <div className="pt-8">
                   <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A] mb-4">Suggested Vibe</h3>
                   <div className="space-y-3">
                      {recommendations.slice(0, 3).map((rec, i) => (
                        <div key={i} className="soft-card p-4 flex justify-between items-center bg-white/30 border border-black/5">
                          <div className="max-w-[75%]">
                            <h4 className="font-bold text-[11px] line-clamp-1">{rec.title}</h4>
                            <p className="text-[9px] opacity-50 line-clamp-1">{rec.author}</p>
                          </div>
                          <a href={rec.link} target="_blank" className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm active:scale-90 transition-transform">
                             <Icons.ChevronRight />
                          </a>
                        </div>
                      ))}
                   </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'eBooks' && (
          <div className="flex flex-col h-full relative">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A] mb-4 shrink-0">Digital Library</h2>
            <div className="relative mb-6 shrink-0 z-20">
              <form onSubmit={handleSearch} className="flex space-x-2">
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Type to see suggestions..."
                  className="flex-1 bg-white rounded-2xl px-5 py-4 text-xs outline-none shadow-sm border border-black/5"
                />
                <button type="submit" className="w-14 h-14 bg-black text-white rounded-2xl flex items-center justify-center active:scale-95 transition-transform shadow-lg">
                  <Icons.FileText />
                </button>
              </form>
              
              {/* SUGGESTIONS DROPDOWN */}
              {suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-[24px] shadow-xl border border-black/5 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="px-4 py-2 bg-black/[0.02] border-b border-black/5">
                    <span className="text-[8px] font-bold uppercase tracking-widest opacity-30">Quick Matches</span>
                  </div>
                  {suggestions.map((item, idx) => (
                    <button 
                      key={idx}
                      onClick={() => addBook(item)}
                      className="w-full text-left px-5 py-4 flex items-center space-x-3 active:bg-black/5 transition-colors border-b border-black/5 last:border-0"
                    >
                      <div className="w-8 h-10 bg-zinc-100 rounded overflow-hidden flex-shrink-0">
                        <img src={item.high_res_cover_url} className="w-full h-full object-cover" />
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-xs font-bold truncate">{item.title}</p>
                        <p className="text-[9px] font-bold opacity-40 uppercase truncate">{item.author}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto shelf-scroll space-y-4 pb-32">
              {searchResults.length === 0 && suggestions.length === 0 && !loading && (
                <div className="soft-card p-12 border border-dashed border-black/5 flex flex-col items-center justify-center text-center opacity-30 bg-transparent shadow-none">
                  <Icons.FileText />
                  <p className="text-xs font-bold uppercase tracking-widest mt-4">Start typing to search global catalogs</p>
                </div>
              )}
              {searchResults.map((item, i) => (
                <div key={i} className="soft-card p-4 flex space-x-4 bg-white/60">
                  <div className="w-14 h-20 bg-zinc-200 rounded-lg overflow-hidden flex-shrink-0 shadow-inner">
                    <img src={item.high_res_cover_url} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-xs font-bold line-clamp-1">{item.title}</h4>
                      <p className="text-[9px] opacity-40 font-bold uppercase">{item.author}</p>
                    </div>
                    <div className="flex space-x-2 mt-2">
                      <button onClick={() => addBook(item)} className="flex-1 py-2 bg-black text-white text-[8px] font-bold uppercase tracking-widest rounded-lg">Add to Shelf</button>
                      {item.preview_link && <a href={item.preview_link} target="_blank" className="flex-1 py-2 bg-white text-black border border-black/10 text-[8px] font-bold uppercase tracking-widest rounded-lg text-center">eBook</a>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'Stats' && (
          <div className="flex flex-col h-full space-y-6">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A] mb-2 shrink-0">Statistics</h2>
            <div className="grid grid-cols-2 gap-4">
               <div className="soft-card p-6 flex flex-col items-center">
                  <span className="text-4xl font-light tracking-tighter text-black">{books.length}</span>
                  <span className="text-[9px] font-bold text-[#71717A] uppercase mt-1">Volumes</span>
               </div>
               <div className="soft-card p-6 flex flex-col items-center">
                  <span className="text-4xl font-light tracking-tighter text-black">{books.filter(b => b.reading_status === ReadingStatus.FINISHED).length}</span>
                  <span className="text-[9px] font-bold text-[#71717A] uppercase mt-1">Finished</span>
               </div>
            </div>
            <div className="soft-card p-8 h-48 bg-white border border-black/5 flex items-end justify-between px-6">
                {[30, 60, 45, 90, 60, 80, 50].map((h, i) => (
                  <div key={i} className="w-2.5 bg-black rounded-full" style={{ height: `${h}%` }}></div>
                ))}
            </div>
            <p className="text-[10px] text-center opacity-30 font-bold uppercase tracking-widest">Reading Aura Consistency</p>
          </div>
        )}

        {activeTab === 'User' && (
          <div className="flex flex-col h-full space-y-6">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A] mb-2 shrink-0">Profile</h2>
            <div className="soft-card p-8 flex flex-col items-center text-center">
              <div className="w-24 h-24 bg-[#FFED4B] rounded-full flex items-center justify-center mb-6 shadow-xl border-4 border-white">
                <span className="text-4xl font-black">G</span>
              </div>
              <h4 className="text-xl font-bold">Guest Curator</h4>
              <p className="text-[8px] font-bold uppercase tracking-[0.2em] bg-black text-white px-3 py-1 rounded-full mt-4">Active Local Session</p>
            </div>
          </div>
        )}
      </main>

      {/* REFINED NAVIGATION BAR (5 ITEMS) */}
      <nav className="h-28 glass-blur border-t border-black/5 flex items-center justify-around px-2 shrink-0 pb-6 relative">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const isScan = item.id === 'Scan';
          const IconComp = item.icon;
          return (
            <button 
              key={item.id} 
              onClick={() => handleTabClick(item.id)} 
              className={`relative flex flex-col items-center justify-center w-14 transition-colors duration-300 ${isActive ? 'text-black' : 'text-black/20'}`}
            >
              <div 
                className={`
                  w-11 h-11 flex items-center justify-center rounded-2xl mb-1 transition-all duration-300 ease-in-out
                  ${isScan ? 'bg-[#FFED4B] text-black shadow-lg scale-110 -translate-y-1' : (isActive ? 'bg-white shadow-md border border-black/5' : 'hover:bg-black/5')}
                `}
              >
                <IconComp />
              </div>
              <span className={`
                nav-text transition-opacity duration-300
                ${isActive && !isScan ? 'opacity-100 font-black' : (isScan ? 'opacity-100 text-black/40' : 'opacity-0')}
              `}>
                {item.label}
              </span>
              {isActive && !isScan && (
                <div className="absolute -bottom-1 w-1 h-1 bg-black rounded-full"></div>
              )}
            </button>
          );
        })}
      </nav>

      {/* CAMERA OVERLAY */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-[60] bg-[#F3F3EF] flex flex-col p-6 animate-in fade-in duration-300">
          <header className="flex justify-between items-center mb-8 shrink-0">
            <button onClick={closeCamera} className="px-4 py-2 bg-white rounded-full text-[10px] font-bold uppercase tracking-widest shadow-sm border border-black/5">Abort</button>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#71717A]">Align Cover Page</span>
            <div className="w-12"></div>
          </header>
          <div className="flex-1 bg-black rounded-[48px] overflow-hidden shadow-2xl relative">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover opacity-95"></video>
            <div className="absolute inset-8 border-2 border-white/20 rounded-[36px] pointer-events-none">
              <div className="absolute top-1/2 left-0 w-full h-px bg-white/5"></div>
              <div className="absolute top-0 left-1/2 w-px h-full bg-white/5"></div>
            </div>
          </div>
          <div className="h-40 flex items-center justify-center shrink-0">
            <button onClick={scanCover} className="w-20 h-20 bg-white rounded-full p-2 shadow-2xl active:scale-95 transition-transform">
               <div className="w-full h-full border-4 border-black rounded-full flex items-center justify-center bg-black/5">
                  <div className="w-4 h-4 bg-black rounded-full shadow-inner"></div>
               </div>
            </button>
          </div>
        </div>
      )}

      {/* BOOK DETAIL MODAL */}
      {isDetailOpen && selectedBook && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm transition-opacity duration-300">
          <div className="w-full max-w-md bg-[#FDFDFB] rounded-t-[48px] p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="w-12 h-1.5 bg-black/10 rounded-full mx-auto mb-8"></div>
            <div className="flex space-x-6 mb-8">
              <div className="w-28 h-40 rounded-2xl overflow-hidden shadow-lg shrink-0 relative">
                <img src={selectedBook.high_res_cover_url} className="w-full h-full object-cover" />
                <BookmarkOverlay style={selectedBook.custom_bookmark_style} />
              </div>
              <div className="flex-grow pt-2">
                <h2 className="text-xl font-bold leading-tight mb-1">{selectedBook.title}</h2>
                <p className="text-xs font-bold text-[#71717A] uppercase tracking-widest mb-4">{selectedBook.author}</p>
                <div className="flex flex-wrap gap-2">
                   <span className="px-3 py-1 bg-[#F3F3EF] rounded-full text-[9px] font-bold uppercase text-[#71717A] border border-black/5">{selectedBook.genre}</span>
                   <span className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase ${selectedBook.reading_status === ReadingStatus.FINISHED ? 'bg-green-100 text-green-700' : 'bg-black text-white'}`}>
                     {selectedBook.reading_status}
                   </span>
                </div>
              </div>
            </div>
            <div className="space-y-8 mb-10">
              <div className="soft-card p-6 bg-[#F3F3EF]/50">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A]">Reading Progress</h4>
                  <span className="text-sm font-black">{selectedBook.current_page} / {selectedBook.total_pages}</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max={selectedBook.total_pages} 
                  value={selectedBook.current_page}
                  onChange={(e) => updateBook({ current_page: parseInt(e.target.value) })}
                  className="w-full h-2 bg-black/5 rounded-full appearance-none cursor-pointer accent-black"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setIsBookmarkModalOpen(true)}
                  className="soft-card p-4 flex flex-col items-center justify-center space-y-2 border border-black/5 bg-white"
                >
                  <span className="text-[10px] font-bold uppercase opacity-40">Style</span>
                  <span className="text-xs font-bold">Custom Bookmark</span>
                </button>
                {selectedBook.preview_link ? (
                  <a href={selectedBook.preview_link} target="_blank" className="soft-card p-4 flex flex-col items-center justify-center space-y-2 border border-black/5 bg-black text-white">
                    <span className="text-[10px] font-bold uppercase opacity-60">Digital</span>
                    <span className="text-xs font-bold">Read eBook</span>
                  </a>
                ) : (
                  <div className="soft-card p-4 flex flex-col items-center justify-center space-y-2 opacity-30 bg-zinc-100 border border-black/5">
                    <span className="text-[10px] font-bold uppercase">Digital</span>
                    <span className="text-xs font-bold">No eBook Found</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex space-x-4">
               <button onClick={() => setIsDetailOpen(false)} className="flex-1 py-4 bg-[#F3F3EF] text-black rounded-full text-[10px] font-bold tracking-widest uppercase">Done</button>
              <button onClick={() => deleteBook(selectedBook.id)} className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center"><Icons.Trash /></button>
            </div>
          </div>
        </div>
      )}

      <BookmarkModal 
        isOpen={isBookmarkModalOpen} 
        currentStyle={selectedBook?.custom_bookmark_style || BookmarkStyle.NONE}
        onSelect={s => { updateBook({ custom_bookmark_style: s }); setIsBookmarkModalOpen(false); }}
        onClose={() => setIsBookmarkModalOpen(false)}
      />

      {loading && (
        <div className="fixed inset-0 z-[100] bg-[#F3F3EF]/95 backdrop-blur-md flex flex-col items-center justify-center">
          <div className="relative w-24 h-24 mb-10">
             <div className="absolute inset-10 bg-black rounded-full flex items-center justify-center shadow-lg">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
             </div>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-[#71717A]">Syncing Global Data</p>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" width="640" height="480"></canvas>
    </div>
  );
};

export default App;
