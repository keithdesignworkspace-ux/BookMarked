
import React from 'react';
import { BookmarkStyle } from '../types';

interface OverlayProps {
  style: BookmarkStyle;
}

export const BookmarkOverlay: React.FC<OverlayProps> = ({ style }) => {
  if (style === BookmarkStyle.NONE) return null;

  if (style === BookmarkStyle.GOLD_TASSEL) {
    return (
      <div className="absolute top-0 right-4 w-1 h-20 bg-yellow-500 rounded-b shadow-lg z-10 flex flex-col items-center">
        <div className="mt-auto w-4 h-4 rounded-full bg-yellow-600 shadow-inner"></div>
        <div className="w-6 h-10 -mb-6">
            <div className="flex justify-center space-x-0.5">
                {[1,2,3].map(i => <div key={i} className="w-0.5 h-6 bg-yellow-400"></div>)}
            </div>
        </div>
      </div>
    );
  }

  if (style === BookmarkStyle.PRESSED_PETAL) {
    return (
      <div className="absolute top-8 left-1/2 -translate-x-1/2 w-24 h-24 opacity-60 z-10 pointer-events-none rotate-12">
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M50 20C55 40 80 50 50 80C20 50 45 40 50 20Z" fill="#F472B6" />
          <path d="M50 20C50 20 65 45 50 60C35 45 50 20 50 20Z" fill="#BE185D" />
          <path d="M48 30L52 30M50 28L50 32" stroke="white" strokeWidth="0.5" />
        </svg>
      </div>
    );
  }

  if (style === BookmarkStyle.LEATHER_STRIP) {
    return (
      <div className="absolute top-0 right-8 w-6 h-full bg-[#5C4033] shadow-lg z-10 opacity-90 border-x border-[#3E2723] flex flex-col items-center pt-2">
        <div className="w-4 h-0.5 bg-[#3E2723] opacity-30 my-2"></div>
        <div className="w-4 h-0.5 bg-[#3E2723] opacity-30 my-2"></div>
        <div className="w-4 h-0.5 bg-[#3E2723] opacity-30 my-2"></div>
      </div>
    );
  }

  return null;
};
