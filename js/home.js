import { database } from "./firebase.js";
import { escapeHtml, safeWebUrl, setStatus, getErrorMessage } from "./shared.js";
import { get, ref } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const list = document.querySelector("#book-list");
const status = document.querySelector("#books-status");
const search = document.querySelector("#book-search");
let books = [];

function renderBooks() {
  const query = search.value.trim().toLowerCase();
  const filtered = books.filter(({ book, author }) => [
    book.Book_Title,
    author?.Author_Name,
    book.Genre,
    book.Series_Name
  ].some((value) => String(value || "").toLowerCase().includes(query)));

  if (!filtered.length) {
    list.innerHTML = `<p class="empty-state">${books.length ? "No books match your search." : "No books have been added yet."}</p>`;
    return;
  }

  list.innerHTML = filtered.map(({ id, book, author }) => {
    const imageUrl = safeWebUrl(book.url);
    const title = escapeHtml(book.Book_Title || "Untitled book");
    const image = imageUrl
      ? `<img src="${escapeHtml(imageUrl)}" alt="Cover of ${title}" loading="lazy">`
      : `<span class="cover-placeholder">${title}</span>`;
    const year = book.Publication_Year ? `<p>${escapeHtml(book.Publication_Year)}</p>` : "";
    const authorName = author?.Author_Name || "Unknown author";
    const series = book.Series_Name
      ? `<span class="tag">${escapeHtml(book.Series_Name)}${book.Book_Number ? ` #${escapeHtml(book.Book_Number)}` : ""}</span>`
      : "";
    const genre = book.Genre ? `<span class="tag">${escapeHtml(book.Genre)}</span>` : "";
    const rating = book.Goodreads_Rating ? `<span class="tag">Rating: ${escapeHtml(book.Goodreads_Rating)}</span>` : "";
    return `<article class="book-card" data-id="${escapeHtml(id)}">
      <div class="book-cover">${image}</div>
      <div class="book-info">
        <h3>${title}</h3>
        <p>by ${escapeHtml(authorName)}</p>
        ${year}
        <div class="book-meta">${genre}${series}${rating}</div>
      </div>
    </article>`;
  }).join("");
}

async function loadBooks() {
  setStatus(status, "Loading books...");
  try {
    const [booksSnapshot, authorsSnapshot] = await Promise.all([
      get(ref(database, "Books")),
      get(ref(database, "Authors"))
    ]);
    const authors = authorsSnapshot.val() || {};
    books = Object.entries(booksSnapshot.val() || {}).map(([id, book]) => ({
      id,
      book,
      author: authors[book.Author_ID] || null
    })).sort((a, b) => String(a.book.Book_Title || "").localeCompare(String(b.book.Book_Title || "")));
    setStatus(status, books.length ? `${books.length} book${books.length === 1 ? "" : "s"} in the collection.` : "");
    renderBooks();
  } catch (error) {
    setStatus(status, `Could not load the collection. ${getErrorMessage(error)}`, "error");
  }
}

search.addEventListener("input", renderBooks);
loadBooks();
