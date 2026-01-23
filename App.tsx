
import React, { useState, useEffect, useRef } from 'react';
import { Book, BookmarkStyle, ReadingStatus, UserProfile, Recommendation } from './types';
import { analyzeBookCover, getVibeSuggestions } from './services/geminiService';
import { searchBooks } from './services/googleBooksService';
import { BookmarkOverlay } from './components/BookmarkOverlays';
import { BookmarkModal } from './components/BookmarkModal';

// Standardized Design System Icons
const Icons = {
  Library: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m16 6 4 14" /><path d="M12 6v14" /><path d="M8 8v12" /><path d="M4 4v16" />
    </svg>
  ),
  Search: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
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
      <path d="M3 7V5a2 2 0 0 1 2-2h2" /><path d="M17 3h2a2 2 0 0 1 2 2v2" /><path d="M21 17v2a2 2 0 0 1-2 2h-2" /><path d="M7 21H5a2 2 0 0 1-2-2v-2" /><path d="M7 12h10" />
    </svg>
  ),
  Info: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />
    </svg>
  ),
  Palette: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.5-.5 1.5-1.3 0-.4-.1-.8-.4-1.1-.3-.3-.5-.7-.5-1.1 0-.9.7-1.5 1.5-1.5H16c3.3 0 6-2.7 6-6 0-5.5-4.5-10-10-10z" />
    </svg>
  ),
  CheckCircle: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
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
      <path d="M12 10V3" /><path d="M16 7l-4-4-4 4" />
    </svg>
  ),
  Phone: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12" y2="18" />
    </svg>
  ),
  Edit: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
    </svg>
  )
};

const LogoHorizontal = ({ size = "small" }: { size?: "small" | "large" }) => (
  <div className={`flex items-center ${size === 'large' ? 'space-x-4' : 'space-x-2'}`}>
    <div className={`${size === 'large' ? 'w-12 h-12' : 'w-8 h-8'} flex items-center justify-center bg-black rounded-[25%] shadow-lg`}>
      <div className={`${size === 'large' ? 'w-2 h-6' : 'w-1.5 h-4'} bg-[#FFED4B] rounded-full`}></div>
    </div>
    <span className={`${size === 'large' ? 'text-3xl' : 'text-lg'} font-black tracking-tighter uppercase text-black`}>BookMarked</span>
  </div>
);

const navItems = [
  { id: 'Shelf', label: 'Shelf', icon: Icons.Library },
  { id: 'Search', label: 'Search', icon: Icons.Search },
  { id: 'Scan', label: 'Scan', icon: Icons.Scan },
  { id: 'Stats', label: 'Stats', icon: Icons.Award },
  { id: 'User', label: 'User', icon: Icons.User },
];

const App: React.FC = () => {
  // Navigation & Flow State
  const [currentView, setCurrentView] = useState<'splash' | 'login' | 'username' | 'app'>('splash');
  const [loginStep, setLoginStep] = useState<'options' | 'google-auth' | 'phone' | 'otp'>('options');
  
  // User Data State
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [tempUsername, setTempUsername] = useState('');
  
  // App Content State
  const [books, setBooks] = useState<Book[]>([]);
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
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState('');
  const [detailMode, setDetailMode] = useState<'About' | 'Style' | 'Progress'>('Progress');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const searchTimeoutRef = useRef<number | null>(null);

  // 1. Splash Animation Logic
  useEffect(() => {
    const splashTimeout = setTimeout(() => {
      const savedUser = localStorage.getItem('bm_user');
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        setIsAuthenticated(true);
        setCurrentView('app');
        setEditNameValue(parsedUser.display_name);
      } else {
        setCurrentView('login');
      }
    }, 2500); 
    return () => clearTimeout(splashTimeout);
  }, []);

  // 2. Load Book Data
  useEffect(() => {
    let guestId = localStorage.getItem('bm_guest_id');
    if (!guestId) {
      guestId = 'guest_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('bm_guest_id', guestId);
    }
    const savedBooksStr = localStorage.getItem(`bm_books_${guestId}`);
    const savedBooks = savedBooksStr ? JSON.parse(savedBooksStr) : [];
    setBooks(savedBooks);
  }, []);

  // 3. Sync State Persistence
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const guestId = localStorage.getItem('bm_guest_id');
    if (!guestId) return;
    
    setIsSyncing(true);
    localStorage.setItem(`bm_books_${guestId}`, JSON.stringify(books));
    localStorage.setItem('bm_user', JSON.stringify(user));
    const timeout = setTimeout(() => setIsSyncing(false), 800);
    
    if (books.length > 0) {
      const genres: string[] = Array.from(new Set(books.map(b => b.genre)));
      const titles: string[] = books.map(b => b.title).slice(-3);
      getVibeSuggestions(genres, titles).then(setRecommendations).catch(console.warn);
    }
    return () => clearTimeout(timeout);
  }, [books, user, isAuthenticated]);

  // 4. Global Search Logic
  useEffect(() => {
    if (activeTab !== 'Search') return;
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

  // Auth Handlers
  const handleGoogleSelect = (account: { name: string, email: string }) => {
    setLoading(true);
    setTimeout(() => {
      setTempUsername(account.name);
      setLoading(false);
      setCurrentView('username');
    }, 1200);
  };

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber.length < 8) return;
    setLoading(true);
    // Simulate sending OTP
    setTimeout(() => {
      setLoading(false);
      setLoginStep('otp');
    }, 1500);
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length < 4) return;
    setLoading(true);
    // Simulate OTP verification
    setTimeout(() => {
      setLoading(false);
      setCurrentView('username');
    }, 1000);
  };

  const handleUsernameFinalize = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempUsername.trim()) return;
    setLoading(true);
    setTimeout(() => {
      const newUser: UserProfile = {
        display_name: tempUsername.trim(),
        phone_number: phoneNumber || undefined,
        account_created_date: Date.now(),
        total_books_read: books.filter(b => b.reading_status === ReadingStatus.FINISHED).length
      };
      setUser(newUser);
      setEditNameValue(newUser.display_name);
      setIsAuthenticated(true);
      setCurrentView('app');
      setLoading(false);
    }, 1000);
  };

  const handleNameSave = () => {
    if (!user) return;
    const updatedUser = { ...user, display_name: editNameValue };
    setUser(updatedUser);
    setIsEditingName(false);
  };

  // App Functionality Handlers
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
          const newBook = addBook({
            book_id: 'scan_' + Math.random().toString(36).substr(2, 9),
            title: data.title,
            author: data.author,
            genre: data.genre,
            high_res_cover_url: `https://picsum.photos/seed/${encodeURIComponent(data.title)}/400/600`,
            total_pages: data.total_pages || 250,
            description: data.description,
            preview_link: data.preview_link
          });
          setSelectedBook(newBook);
          setDetailMode('Style');
          setIsDetailOpen(true);
        }
      } catch (e) {
        alert("Scan failed.");
      } finally {
        setLoading(false);
      }
    }
  };

  const addBook = (m: any): Book => {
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
    return b;
  };

  const updateBook = (updates: Partial<Book>) => {
    if (!selectedBook) return;
    const merged = { ...selectedBook, ...updates };
    if (updates.current_page !== undefined || updates.total_pages !== undefined) {
      if (merged.current_page >= merged.total_pages) {
        merged.reading_status = ReadingStatus.FINISHED;
        merged.current_page = merged.total_pages;
      } else if (merged.current_page > 0) {
        merged.reading_status = ReadingStatus.CURRENTLY_READING;
      } else {
        merged.reading_status = ReadingStatus.TO_READ;
      }
    }
    const newBooks = books.map(b => b.id === selectedBook.id ? merged : b);
    setBooks(newBooks);
    setSelectedBook(merged);
  };

  const markAsFinished = () => {
    if (!selectedBook) return;
    updateBook({ 
      current_page: selectedBook.total_pages,
      reading_status: ReadingStatus.FINISHED 
    });
  };

  const deleteBook = (id: string) => {
    if (confirm("Remove this book?")) {
      setBooks(prev => prev.filter(b => b.id !== id));
      setIsDetailOpen(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const results = await searchBooks(searchQuery);
      setSearchResults(results);
    } catch (e) {
      console.warn("Search failed", e);
    } finally {
      setLoading(false);
    }
  };

  const handleTabClick = (id: string) => {
    if (id === 'Scan') {
      openCamera();
    } else {
      setActiveTab(id);
      if (id !== 'Search') {
        setSearchResults([]);
      }
    }
  };

  // --- RENDERING VIEWS ---

  if (currentView === 'splash') {
    return (
      <div className="flex flex-col h-screen bg-[#F3F3EF] items-center justify-center p-8 overflow-hidden">
        <div className="animate-in fade-in slide-in-from-bottom duration-1000 flex flex-col items-center">
          <div className="w-16 h-16 bg-black rounded-[20px] shadow-2xl flex items-center justify-center mb-6">
            <div className="w-2.5 h-8 bg-[#FFED4B] rounded-full"></div>
          </div>
          <h1 className="text-2xl font-black tracking-tighter uppercase text-black">BookMarked</h1>
          <div className="mt-6 w-32 h-1 bg-black/5 rounded-full overflow-hidden">
            <div className="h-full bg-black animate-[progress_2.5s_ease-in-out]"></div>
          </div>
        </div>
        <style>{`
          @keyframes progress {
            0% { width: 0%; }
            100% { width: 100%; }
          }
        `}</style>
      </div>
    );
  }

  if (currentView === 'login') {
    return (
      <div className="flex flex-col h-screen bg-[#F3F3EF] items-center justify-center p-8 overflow-hidden relative">
        <div className="absolute top-[-5%] right-[-5%] w-80 h-80 bg-[#FFED4B] rounded-full filter blur-[120px] opacity-10"></div>
        <div className="z-10 w-full max-w-sm flex flex-col items-center">
          <div className="mb-12 animate-in slide-in-from-bottom duration-700">
             <LogoHorizontal size="large" />
          </div>

          <div className="w-full liquid-glass rounded-[48px] p-8 shadow-2xl border border-white/50 backdrop-blur-3xl min-h-[340px] flex flex-col">
            {loginStep === 'options' && (
              <div className="flex flex-col space-y-4 animate-in fade-in duration-500">
                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-center mb-6 text-black/40">Secure Access</h3>
                <button 
                  onClick={() => setLoginStep('google-auth')}
                  className="w-full flex items-center justify-center space-x-3 bg-white text-black py-5 rounded-full shadow-sm border border-black/5 active:scale-95 transition-all font-bold text-[10px] uppercase tracking-widest"
                >
                  <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
                  <span>Sign in with Google</span>
                </button>
                <button 
                  onClick={() => setLoginStep('phone')}
                  className="w-full flex items-center justify-center space-x-3 bg-black text-white py-5 rounded-full shadow-lg active:scale-95 transition-all font-bold text-[10px] uppercase tracking-widest"
                >
                  <Icons.Phone />
                  <span>Use Phone Number</span>
                </button>
              </div>
            )}

            {loginStep === 'google-auth' && (
              <div className="flex flex-col space-y-4 animate-in slide-in-from-right duration-500">
                <h3 className="text-[10px] font-black uppercase tracking-widest mb-6 text-center">Select Account</h3>
                {[
                  { name: 'Alex Rivers', email: 'alex.r@gmail.com' },
                  { name: 'Jamie Thorne', email: 'j.thorne@work.com' }
                ].map((account, idx) => (
                  <button 
                    key={idx}
                    onClick={() => handleGoogleSelect(account)}
                    className="flex items-center space-x-4 p-4 rounded-3xl bg-white/50 border border-black/5 hover:bg-white active:scale-95 transition-all"
                  >
                    <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-white font-black text-xs">{account.name.charAt(0)}</div>
                    <div className="text-left">
                      <p className="text-xs font-bold">{account.name}</p>
                      <p className="text-[9px] opacity-40">{account.email}</p>
                    </div>
                  </button>
                ))}
                <button onClick={() => setLoginStep('options')} className="text-[9px] font-black uppercase tracking-widest text-center mt-4 opacity-30">Cancel</button>
              </div>
            )}

            {loginStep === 'phone' && (
              <form onSubmit={handlePhoneSubmit} className="flex flex-col space-y-6 animate-in slide-in-from-right duration-500">
                <div className="flex flex-col space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-black/30 px-2">Phone Number</label>
                  <input 
                    autoFocus
                    type="tel" 
                    placeholder="+1 (000) 000-0000"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full bg-white px-6 py-4 rounded-3xl text-sm font-bold border border-black/5 outline-none focus:ring-2 focus:ring-black/5"
                  />
                </div>
                <div className="flex space-x-3">
                  <button type="button" onClick={() => setLoginStep('options')} className="p-4 rounded-full bg-black/5 text-black"><Icons.ChevronRight className="rotate-180" /></button>
                  <button type="submit" className="flex-1 bg-black text-white py-4 rounded-full font-bold text-[10px] uppercase tracking-widest shadow-lg">Send OTP</button>
                </div>
              </form>
            )}

            {loginStep === 'otp' && (
              <form onSubmit={handleOtpSubmit} className="flex flex-col space-y-6 animate-in slide-in-from-right duration-500">
                <div className="text-center">
                  <h4 className="text-[10px] font-black uppercase tracking-widest mb-1">Verify Device</h4>
                  <p className="text-[9px] text-black/40 font-bold uppercase tracking-tighter">Enter the 4-digit code sent to your mobile</p>
                </div>
                <div className="flex justify-center space-x-2">
                  <input 
                    autoFocus
                    type="text" 
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0000"
                    value={otp}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, ''); 
                      if (val.length <= 4) setOtp(val);
                    }}
                    className="w-40 bg-white text-center py-4 rounded-3xl text-2xl font-black border border-black/5 outline-none tracking-[0.5em]"
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={otp.length !== 4}
                  className={`w-full py-4 rounded-full font-bold text-[10px] uppercase tracking-widest shadow-lg transition-all ${otp.length === 4 ? 'bg-black text-white' : 'bg-black/10 text-black/30'}`}
                >
                  Verify & Proceed
                </button>
                <button type="button" onClick={() => setLoginStep('phone')} className="text-[8px] font-black uppercase tracking-widest text-black/20 text-center">Wrong number?</button>
              </form>
            )}
          </div>
          
          <p className="mt-12 text-[8px] font-bold text-black/10 uppercase tracking-[0.5em] text-center max-w-[200px] leading-loose">
            Curated Archives for Modern Readers.
          </p>
        </div>
      </div>
    );
  }

  if (currentView === 'username') {
    return (
      <div className="flex flex-col h-screen bg-[#F3F3EF] items-center justify-center p-8 overflow-hidden relative">
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
          <LogoHorizontal size="large" />
        </div>
        
        <div className="z-10 w-full max-w-sm flex flex-col items-center">
          <div className="mb-12">
            <h2 className="text-2xl font-black uppercase tracking-tight text-center">Choose your handle</h2>
            <p className="text-[10px] font-bold text-black/30 uppercase tracking-widest mt-2 text-center">This will be your curator ID</p>
          </div>

          <form onSubmit={handleUsernameFinalize} className="w-full liquid-glass rounded-[48px] p-8 shadow-2xl border border-white/50 backdrop-blur-3xl animate-in fade-in duration-500">
            <div className="flex flex-col space-y-8">
              <div className="flex flex-col space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-black/30 px-4">Desired Alias</label>
                <input 
                  autoFocus
                  type="text" 
                  placeholder="e.g. bibliophile_01"
                  value={tempUsername}
                  onChange={(e) => setTempUsername(e.target.value)}
                  className="w-full bg-white px-6 py-5 rounded-[32px] text-lg font-black border border-black/5 outline-none focus:ring-4 focus:ring-black/5"
                />
              </div>
              <button 
                type="submit" 
                className="w-full bg-black text-white py-6 rounded-full font-bold text-[11px] uppercase tracking-widest shadow-xl active:scale-95 transition-all"
              >
                Complete Setup
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // --- MAIN APP RENDER ---

  return (
    <div className="flex flex-col h-screen bg-[#F3F3EF] text-[#1A1A1B] overflow-hidden">
      <header className="px-6 pt-12 pb-6 flex justify-between items-center shrink-0">
        <LogoHorizontal />
        <div className="flex items-center space-x-3">
          <div className={`flex items-center space-x-1 px-2 py-1 rounded-full transition-all duration-300 ${isSyncing ? 'bg-black text-white' : 'bg-transparent text-black/40'}`}>
            <Icons.Cloud />
            <span className="text-[8px] font-bold uppercase tracking-tighter">{isSyncing ? 'Syncing' : 'Saved'}</span>
          </div>
          <button onClick={() => setActiveTab('User')} className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-black/5 active:scale-95 transition-transform overflow-hidden relative group">
             <div className="w-full h-full bg-[#FFED4B] flex items-center justify-center font-black text-xs">
               {user?.display_name?.charAt(0).toUpperCase() || '?'}
             </div>
          </button>
        </div>
      </header>

      <main className="flex-1 px-6 overflow-hidden">
        {activeTab === 'Shelf' && (
          <div className="flex flex-col h-full">
            <div className="flex justify-between items-baseline mb-3 shrink-0">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A]">The Virtual Rack</h3>
              <span className="text-[9px] font-bold opacity-30 tracking-tight uppercase">Curated Archives</span>
            </div>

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
                      onClick={() => { setSelectedBook(book); setDetailMode('Progress'); setIsDetailOpen(true); }}
                      className="relative shrink-0 w-28 h-40 rounded-xl overflow-hidden shadow-[0_15px_30px_rgba(0,0,0,0.12)] active:scale-95 transition-all duration-300 cursor-pointer group hover:-translate-y-2"
                    >
                      <img src={book.high_res_cover_url} className="w-full h-full object-cover" alt="" />
                      <BookmarkOverlay style={book.custom_bookmark_style} />
                      <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-r from-black/20 to-transparent"></div>
                      <div className="absolute inset-y-0 left-0 w-px bg-white/10"></div>
                      {book.reading_status === ReadingStatus.FINISHED && (
                        <div className="absolute top-2 left-2 p-1 bg-green-500 rounded-full shadow-lg text-white">
                          <Icons.CheckCircle />
                        </div>
                      )}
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
                    onClick={() => { setSelectedBook(book); setDetailMode('Progress'); setIsDetailOpen(true); }} 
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

        {activeTab === 'Search' && (
          <div className="pt-4 h-full flex flex-col">
            <form onSubmit={handleSearch} className="relative mb-6">
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Library of Babel..."
                className="w-full py-4 px-6 rounded-full bg-white shadow-sm border border-black/5 text-sm focus:outline-none focus:ring-2 focus:ring-black/5"
              />
              <button type="submit" className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-black/40">
                <Icons.Search />
              </button>
            </form>
            
            <div className="flex-1 overflow-y-auto pb-32 space-y-4">
               {(searchResults.length > 0 ? searchResults : suggestions).map((book: any) => (
                 <div 
                   key={book.book_id} 
                   className="soft-card p-4 flex items-center space-x-4 bg-white cursor-pointer active:scale-95 transition-all" 
                   onClick={() => {
                     const added = addBook(book);
                     setSelectedBook(added);
                     setDetailMode('Style');
                     setIsDetailOpen(true);
                   }}
                 >
                   <img src={book.high_res_cover_url} className="w-12 h-18 object-cover rounded shadow-sm bg-[#EBEDE4]" alt="" />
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
             <div className="soft-card p-10 flex flex-col items-center bg-black text-white rounded-[40px] shadow-xl">
                <div className="w-24 h-24 bg-[#FFED4B] rounded-full flex items-center justify-center mb-6 text-black shadow-lg">
                   <Icons.Award />
                </div>
                <h4 className="text-4xl font-black mb-2">{user?.total_books_read || 0}</h4>
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Volumes Completed</p>
             </div>
             
             <div className="mt-10 grid grid-cols-2 gap-4">
                <div className="soft-card p-6 bg-white flex flex-col items-center">
                   <span className="text-xl font-bold">{books.length}</span>
                   <span className="text-[8px] font-bold opacity-40 uppercase mt-1 tracking-widest">Total Books</span>
                </div>
                <div className="soft-card p-6 bg-white flex flex-col items-center">
                   <span className="text-xl font-bold">{books.filter(b => b.reading_status === ReadingStatus.CURRENTLY_READING).length}</span>
                   <span className="text-[8px] font-bold opacity-40 uppercase mt-1 tracking-widest">In Progress</span>
                </div>
             </div>
          </div>
        )}

        {activeTab === 'User' && (
          <div className="pt-4 h-full flex flex-col items-center text-center overflow-y-auto shelf-scroll">
             <div className="w-24 h-24 rounded-full bg-[#FFED4B] flex items-center justify-center text-3xl font-black mb-6 shadow-lg border-4 border-white">
               {user?.display_name?.charAt(0).toUpperCase() || '?'}
             </div>
             
             {isEditingName ? (
               <div className="flex flex-col items-center space-y-4 animate-in fade-in duration-300">
                  <input 
                    autoFocus
                    type="text"
                    value={editNameValue}
                    onChange={(e) => setEditNameValue(e.target.value)}
                    className="text-2xl font-black text-center bg-transparent border-b-2 border-black outline-none px-4 py-1"
                  />
                  <div className="flex space-x-2">
                    <button onClick={handleNameSave} className="px-6 py-2 bg-black text-white rounded-full text-[9px] font-bold uppercase tracking-widest">Save</button>
                    <button onClick={() => { setIsEditingName(false); setEditNameValue(user?.display_name || ''); }} className="px-6 py-2 bg-black/5 text-black rounded-full text-[9px] font-bold uppercase tracking-widest">Cancel</button>
                  </div>
               </div>
             ) : (
               <div className="group cursor-pointer" onClick={() => setIsEditingName(true)}>
                  <div className="flex items-center justify-center space-x-2">
                    <h2 className="text-2xl font-black">{user?.display_name}</h2>
                    <Icons.Edit />
                  </div>
                  <p className="text-xs font-bold text-[#71717A] uppercase tracking-widest mt-1">Curator of the Void</p>
               </div>
             )}
             
             <div className="w-full mt-12 space-y-4">
                <div className="soft-card p-6 bg-white flex flex-col text-left space-y-2">
                   <label className="text-[8px] font-black uppercase tracking-widest text-black/30">Authenticated Contact</label>
                   <p className="text-xs font-bold">{user?.phone_number || 'Linked with Account'}</p>
                </div>

                <button className="soft-card w-full py-5 px-8 flex justify-between items-center text-left bg-white font-bold text-xs uppercase tracking-widest active:scale-95 transition-all">
                   Network & Friends <Icons.ChevronRight />
                </button>
                <button 
                  onClick={() => { localStorage.removeItem('bm_user'); window.location.reload(); }}
                  className="soft-card w-full py-5 px-8 flex justify-between items-center text-left bg-red-50 text-red-500 font-bold text-xs uppercase tracking-widest active:scale-95 transition-all"
                >
                   Sign Out <Icons.Trash />
                </button>
             </div>
             <div className="h-32"></div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 px-6 pb-12 pt-4 flex justify-center z-[50] pointer-events-none">
        <div className="w-full max-w-[340px] h-18 liquid-glass rounded-full flex items-center justify-around px-2 pointer-events-auto relative overflow-hidden py-2">
          <div 
            className="absolute h-10 w-10 active-liquid-blob rounded-full"
            style={{ 
              left: `${navItems.findIndex(i => i.id === activeTab) * (100 / navItems.length) + (100 / navItems.length / 2)}%`,
              transform: 'translateX(-50%)'
            }}
          />
          {navItems.map(item => (
            <button 
              key={item.id} 
              onClick={() => handleTabClick(item.id)}
              className={`relative z-10 flex flex-col items-center justify-center space-y-1 w-full transition-all duration-300 ${activeTab === item.id ? 'text-black scale-105' : 'text-black/30 hover:text-black/60'}`}
            >
              <item.icon />
              <span className="text-[7px] font-black uppercase tracking-widest">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Detail Overlay */}
      {isDetailOpen && selectedBook && (
        <div className="fixed inset-0 z-[150] flex items-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsDetailOpen(false)}></div>
          <div className="relative w-full max-w-2xl mx-auto bg-[#FDFDFB] rounded-t-[44px] shadow-2xl p-8 max-h-[95vh] overflow-y-auto animate-in slide-in-from-bottom duration-500">
            <div className="w-12 h-1.5 bg-black/10 rounded-full mx-auto mb-8"></div>
            <div className="flex space-x-6 mb-8">
              <div className="w-28 h-40 rounded-2xl overflow-hidden shadow-xl relative shrink-0 bg-[#EBEDE4]">
                <img src={selectedBook.high_res_cover_url} className="w-full h-full object-cover" alt="" />
                <BookmarkOverlay style={selectedBook.custom_bookmark_style} />
              </div>
              <div className="flex-1 pt-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-black leading-tight mb-1">{selectedBook.title}</h2>
                    <p className="text-xs font-bold text-[#71717A] uppercase tracking-wide">{selectedBook.author}</p>
                  </div>
                  <button onClick={() => deleteBook(selectedBook.id)} className="p-2 bg-red-50 text-red-500 rounded-full ml-2 shrink-0">
                    <Icons.Trash />
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                   <span className="px-3 py-1 bg-[#EBEDE4] rounded-full text-[8px] font-black uppercase tracking-widest">{selectedBook.genre}</span>
                   <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${selectedBook.reading_status === ReadingStatus.FINISHED ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                    {selectedBook.reading_status}
                   </span>
                </div>
              </div>
            </div>

            <div className="flex bg-[#F3F3EF] rounded-2xl p-1 mb-8">
               {[
                 { id: 'Progress', icon: Icons.Award, label: 'Reading' },
                 { id: 'Style', icon: Icons.Palette, label: 'Aura' },
                 { id: 'About', icon: Icons.Info, label: 'About' }
               ].map(tab => (
                 <button 
                  key={tab.id}
                  onClick={() => setDetailMode(tab.id as any)}
                  className={`flex-1 flex items-center justify-center space-x-2 py-3 rounded-xl transition-all font-bold text-[9px] uppercase tracking-widest ${detailMode === tab.id ? 'bg-white shadow-sm text-black' : 'text-black/30'}`}
                 >
                   <tab.icon />
                   <span>{tab.label}</span>
                 </button>
               ))}
            </div>
            
            <div className="min-h-[260px] mb-8">
              {detailMode === 'Style' && (
                <div className="animate-in fade-in duration-300">
                  <div className="flex items-center justify-between p-6 bg-white border border-black/5 rounded-[32px] soft-widget mb-6">
                    <div>
                      <p className="text-[10px] font-bold text-[#71717A] uppercase tracking-widest mb-1">Current Bookmark</p>
                      <p className="text-sm font-black">{selectedBook.custom_bookmark_style}</p>
                    </div>
                    <button 
                      onClick={() => setIsBookmarkModalOpen(true)}
                      className="px-6 py-3 bg-[#FFED4B] text-black rounded-full text-[9px] font-bold uppercase tracking-widest active:scale-95 transition-transform shadow-sm"
                    >
                      Swap Style
                    </button>
                  </div>
                  <p className="text-center text-[10px] text-black/30 font-bold uppercase tracking-widest px-10">Choose a physical representation for this volume in your virtual rack.</p>
                </div>
              )}

              {detailMode === 'About' && (
                <div className="animate-in fade-in duration-300">
                  <div className="p-6 bg-white border border-black/5 rounded-[32px] soft-widget">
                    <p className="text-xs leading-relaxed text-black/70 italic mb-4">"{selectedBook.description || 'No summary available.'}"</p>
                  </div>
                </div>
              )}

              {detailMode === 'Progress' && (
                <div className="animate-in fade-in duration-300">
                  <div className="soft-card p-6 bg-[#F3F3EF]/40 border border-black/[0.03]">
                    <div className="flex justify-between items-center mb-6">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#71717A]">Reader Metrics</h4>
                      <div className="flex items-center space-x-1">
                        <span className="text-sm font-black">{Math.round((selectedBook.current_page / selectedBook.total_pages) * 100)}%</span>
                        <span className="text-[8px] font-bold opacity-30 uppercase tracking-tighter">Explored</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="flex flex-col space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-widest text-[#71717A]">Cur. Page</label>
                        <input 
                          type="number" 
                          value={selectedBook.current_page}
                          onChange={(e) => updateBook({ current_page: parseInt(e.target.value) || 0 })}
                          className="bg-white px-4 py-3 rounded-2xl text-sm font-bold outline-none border border-black/5 shadow-inner"
                        />
                      </div>
                      <div className="flex flex-col space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-widest text-[#71717A]">End Page</label>
                        <input 
                          type="number" 
                          value={selectedBook.total_pages}
                          onChange={(e) => updateBook({ total_pages: Math.max(1, parseInt(e.target.value) || 1) })}
                          className="bg-white px-4 py-3 rounded-2xl text-sm font-bold outline-none border border-black/5 shadow-inner"
                        />
                      </div>
                    </div>
                    <div className="relative h-2 bg-black/5 rounded-full overflow-hidden mb-8">
                      <div className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out ${selectedBook.reading_status === ReadingStatus.FINISHED ? 'bg-green-500' : 'bg-black'}`} style={{ width: `${Math.min(100, (selectedBook.current_page / selectedBook.total_pages) * 100)}%` }} />
                    </div>
                    {selectedBook.reading_status !== ReadingStatus.FINISHED ? (
                      <button onClick={markAsFinished} className="w-full py-4 bg-black text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest shadow-lg flex items-center justify-center space-x-2 active:scale-95 transition-all">
                        <Icons.CheckCircle /><span>Mark as Finished</span>
                      </button>
                    ) : (
                      <div className="py-4 bg-green-50 text-green-700 rounded-2xl text-[10px] font-bold uppercase tracking-widest flex items-center justify-center space-x-2 border border-green-100">
                        <Icons.CheckCircle /><span>Successfully Completed</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button onClick={() => setIsDetailOpen(false)} className="w-full py-5 bg-[#F3F3EF] text-black rounded-3xl text-[10px] font-bold uppercase tracking-[0.2em] shadow-sm active:scale-95 transition-transform">Close Volume</button>
          </div>
        </div>
      )}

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

      <BookmarkModal isOpen={isBookmarkModalOpen} onClose={() => setIsBookmarkModalOpen(false)} currentStyle={selectedBook?.custom_bookmark_style || BookmarkStyle.NONE} onSelect={(style) => { updateBook({ custom_bookmark_style: style }); setIsBookmarkModalOpen(false); }} />

      {loading && (
        <div className="fixed inset-0 z-[200] bg-white/80 backdrop-blur-md flex flex-col items-center justify-center">
          <div className="w-16 h-16 border-4 border-black/5 border-t-black rounded-full animate-spin"></div>
          <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] animate-pulse">Requesting Data...</p>
        </div>
      )}

      <canvas ref={canvasRef} width="640" height="480" className="hidden" />
    </div>
  );
};

export default App;
