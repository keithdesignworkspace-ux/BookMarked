
import React from 'react';
import { BookmarkStyle } from '../types';

interface BookmarkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (style: BookmarkStyle) => void;
  currentStyle: BookmarkStyle;
}

export const BookmarkModal: React.FC<BookmarkModalProps> = ({ isOpen, onClose, onSelect, currentStyle }) => {
  if (!isOpen) return null;

  const styles = [
    { id: BookmarkStyle.NONE, name: 'Minimal', color: 'bg-zinc-100' },
    { id: BookmarkStyle.GOLD_TASSEL, name: 'Royal Tassel', color: 'bg-yellow-400' },
    { id: BookmarkStyle.PRESSED_PETAL, name: 'Wild Petal', color: 'bg-pink-300' },
    { id: BookmarkStyle.LEATHER_STRIP, name: 'Raw Leather', color: 'bg-amber-900' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/5 backdrop-blur-sm transition-opacity duration-500">
      <div className="w-full max-w-md bg-[#FDFDFB] rounded-t-[44px] p-10 shadow-2xl animate-in slide-in-from-bottom duration-500 border-t border-black/5">
        <div className="w-12 h-1.5 bg-black/10 rounded-full mx-auto mb-10"></div>
        
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-xl font-medium text-black">Aura Style</h2>
            <p className="text-xs text-[#71717A] font-medium mt-1">Select your physical bookmark vibe</p>
          </div>
          <button onClick={onClose} className="p-2.5 rounded-full bg-[#F3F3EF] shadow-sm">
            <svg className="w-5 h-5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        <div className="grid grid-cols-2 gap-5 mb-10">
          {styles.map((s) => (
            <button
              key={s.id}
              onClick={() => onSelect(s.id)}
              className={`p-6 rounded-[32px] flex flex-col items-center justify-center space-y-4 soft-widget border-2 transition-all duration-300 ${
                currentStyle === s.id ? 'border-black' : 'border-transparent'
              }`}
            >
              <div className={`w-14 h-14 rounded-full ${s.color} shadow-inner flex items-center justify-center`}>
                 <div className="w-2 h-2 bg-white/20 rounded-full"></div>
              </div>
              <span className="font-bold text-[10px] text-black uppercase tracking-widest">{s.name}</span>
            </button>
          ))}
        </div>
        
        <button 
          onClick={onClose}
          className="w-full py-4 bg-black text-white rounded-full text-[10px] font-bold tracking-[0.2em] uppercase shadow-lg active:scale-95 transition-transform"
        >
          Confirm Vibe
        </button>
      </div>
    </div>
  );
};
