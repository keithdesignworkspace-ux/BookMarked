
export enum ReadingStatus {
  TO_READ = 'To-Read',
  CURRENTLY_READING = 'Reading',
  FINISHED = 'Finished'
}

export enum BookmarkStyle {
  NONE = 'None',
  GOLD_TASSEL = 'Gold Tassel',
  PRESSED_PETAL = 'Pressed Petal',
  LEATHER_STRIP = 'Leather Strip'
}

export interface Book {
  id: string;
  book_id: string; // Google Books ID
  title: string;
  author: string;
  genre: string;
  high_res_cover_url: string;
  reading_status: ReadingStatus;
  current_page: number;
  total_pages: number;
  custom_bookmark_style: BookmarkStyle;
  scanned_at: number;
  preview_link?: string;
  description?: string;
}

export interface UserProfile {
  display_name: string;
  account_created_date: number;
  total_books_read: number;
  phone_number?: string;
  avatar_url?: string;
}

export interface Recommendation {
  title: string;
  author: string;
  blurb: string;
  link: string;
}
