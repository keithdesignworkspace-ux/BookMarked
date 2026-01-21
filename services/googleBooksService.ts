
export const fetchBookMetadata = async (title: string, author: string) => {
  try {
    const query = encodeURIComponent(`intitle:${title}+inauthor:${author}`);
    const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${query}&maxResults=1`);
    const data = await response.json();

    if (data.items && data.items.length > 0) {
      const item = data.items[0];
      return mapGoogleBookToApp(item);
    }
    return null;
  } catch (error) {
    console.error("Error fetching Google Books metadata:", error);
    return null;
  }
};

export const searchBooks = async (query: string) => {
  try {
    const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=10`);
    const data = await response.json();
    if (data.items) {
      return data.items.map(mapGoogleBookToApp);
    }
    return [];
  } catch (error) {
    console.error("Error searching books:", error);
    return [];
  }
};

const mapGoogleBookToApp = (item: any) => {
  const info = item.volumeInfo;
  return {
    book_id: item.id,
    title: info.title,
    author: info.authors ? info.authors[0] : "Unknown Author",
    genre: info.categories ? info.categories[0] : "General",
    high_res_cover_url: info.imageLinks?.extraLarge || info.imageLinks?.large || info.imageLinks?.thumbnail || `https://picsum.photos/seed/${item.id}/400/600`,
    total_pages: info.pageCount || 200,
    preview_link: info.previewLink || null,
    info_link: info.infoLink || null,
    description: info.description || "No description available."
  };
};
