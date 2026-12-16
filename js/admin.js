import { auth, database } from "./firebase.js";
import { escapeHtml, safeWebUrl, setStatus, getErrorMessage } from "./shared.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { get, push, ref, remove, set, update } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const dashboard = document.querySelector("#dashboard");
const status = document.querySelector("#admin-status");
const booksList = document.querySelector("#books-management-list");
const authorsList = document.querySelector("#authors-management-list");
const dialog = document.querySelector("#record-dialog");
const form = document.querySelector("#record-form");
const fields = document.querySelector("#record-fields");
const formStatus = document.querySelector("#form-status");
const saveButton = document.querySelector("#save-record");
const records = { Books: {}, Authors: {} };
let activeType = "";
let activeId = "";
let currentUser = null;

const bookFields = [
  { name: "Book_Title", label: "Book title", required: true, wide: true },
  { name: "Author_ID", label: "Author", type: "author", required: true, wide: true },
  { name: "Publication_Year", label: "Publication year", type: "number", min: 0 },
  { name: "Genre", label: "Genre" },
  { name: "Series_Name", label: "Series name" },
  { name: "Book_Number", label: "Book number", type: "number", min: 0 },
  { name: "Goodreads_Rating", label: "Goodreads rating", type: "number", min: 0, max: 5, step: "0.1" },
  { name: "url", label: "Book image URL", type: "url", wide: true, hint: "Paste the image URL from your GitHub Pages site." }
];

const authorFields = [
  { name: "Author_Name", label: "Author name", required: true, wide: true },
  { name: "Nationality", label: "Nationality" }
];

function renderAuthors() {
  const entries = Object.entries(records.Authors);
  authorsList.innerHTML = entries.length ? entries.map(([id, author]) => `
    <article class="record-row">
      <div><h3>${escapeHtml(author.Author_Name || "Unnamed author")}</h3><p>${escapeHtml(author.Nationality || "Nationality not set")}</p></div>
      <div class="record-actions">
        <button type="button" data-action="edit" data-type="Authors" data-id="${escapeHtml(id)}">Edit</button>
        <button type="button" class="delete-button" data-action="delete" data-type="Authors" data-id="${escapeHtml(id)}">Delete</button>
      </div>
    </article>`).join("") : `<p class="empty-state">No authors yet. Add an author before creating a book.</p>`;
}

function renderBooks() {
  const entries = Object.entries(records.Books);
  booksList.innerHTML = entries.length ? entries.map(([id, book]) => {
    const authorName = records.Authors[book.Author_ID]?.Author_Name || "Unknown author";
    return `<article class="record-row">
      <div><h3>${escapeHtml(book.Book_Title || "Untitled book")}</h3><p>${escapeHtml(authorName)}${book.Publication_Year ? ` | ${escapeHtml(book.Publication_Year)}` : ""}${book.Genre ? ` | ${escapeHtml(book.Genre)}` : ""}</p></div>
      <div class="record-actions">
        <button type="button" data-action="edit" data-type="Books" data-id="${escapeHtml(id)}">Edit</button>
        <button type="button" class="delete-button" data-action="delete" data-type="Books" data-id="${escapeHtml(id)}">Delete</button>
      </div>
    </article>`;
  }).join("") : `<p class="empty-state">No books have been added yet.</p>`;
}

async function loadRecords() {
  setStatus(status, "Loading your collection...");
  try {
    const [booksSnapshot, authorsSnapshot] = await Promise.all([
      get(ref(database, "Books")),
      get(ref(database, "Authors"))
    ]);
    records.Books = booksSnapshot.val() || {};
    records.Authors = authorsSnapshot.val() || {};
    renderBooks();
    renderAuthors();
    setStatus(status, `Signed in as ${currentUser.email || "admin"}.`);
    status.hidden = false;
  } catch (error) {
    setStatus(status, `Could not load records. ${getErrorMessage(error)}`, "error");
    status.hidden = false;
  }
}

function renderForm(type, record = {}) {
  const schema = type === "Books" ? bookFields : authorFields;
  fields.innerHTML = schema.map((field) => {
    const value = record[field.name] ?? "";
    const className = field.wide ? "full-width" : "";
    if (field.type === "author") {
      const options = Object.entries(records.Authors).map(([id, author]) =>
        `<option value="${escapeHtml(id)}" ${id === value ? "selected" : ""}>${escapeHtml(author.Author_Name || "Unnamed author")}</option>`
      ).join("");
      return `<label class="${className}">${field.label}
        <select name="${field.name}" ${field.required ? "required" : ""}>
          <option value="">Select an author</option>${options}
        </select>
      </label>`;
    }

    const inputType = field.type || "text";
    const safeValue = inputType === "url" ? safeWebUrl(value) : String(value);
    const hint = field.hint ? `<small>${escapeHtml(field.hint)}</small>` : "";
    return `<label class="${className}">${field.label}
      <input name="${field.name}" type="${inputType}" value="${escapeHtml(safeValue)}"
        ${field.required ? "required" : ""}
        ${field.min !== undefined ? `min="${field.min}"` : ""}
        ${field.max !== undefined ? `max="${field.max}"` : ""}
        ${field.step ? `step="${field.step}"` : ""}>
      ${hint}
    </label>`;
  }).join("");
}

function openEditor(type, id = "") {
  if (type === "Books" && Object.keys(records.Authors).length === 0) {
    setStatus(status, "Add an author before creating a book.", "error");
    return;
  }
  activeType = type;
  activeId = id;
  const record = id ? records[type][id] : {};
  const noun = type === "Books" ? "book" : "author";
  document.querySelector("#dialog-title").textContent = `${id ? "Edit" : "Add"} ${noun}`;
  document.querySelector("#dialog-eyebrow").textContent = type === "Books" ? "Book record" : "Author record";
  renderForm(type, record);
  setStatus(formStatus, "");
  saveButton.disabled = false;
  dialog.showModal();
}

async function saveRecord(event) {
  event.preventDefault();
  if (!currentUser) return;
  saveButton.disabled = true;
  setStatus(formStatus, "Saving...");

  const values = Object.fromEntries(new FormData(form).entries());
  const schema = activeType === "Books" ? bookFields : authorFields;
  const record = {};
  for (const field of schema) {
    const value = String(values[field.name] || "").trim();
    if (value !== "") record[field.name] = field.type === "number" ? Number(value) : value;
  }

  try {
    const id = activeId || push(ref(database, activeType)).key;
    if (!id) throw new Error("Firebase could not create a record ID.");
    const idField = activeType === "Books" ? "Book_ID" : "Author_ID";
    record[idField] = id;
    const recordRef = ref(database, `${activeType}/${id}`);
    if (activeId) {
      await update(recordRef, record);
    } else {
      await set(recordRef, record);
    }
    dialog.close();
    await loadRecords();
  } catch (error) {
    setStatus(formStatus, `Could not save this record. ${getErrorMessage(error)}`, "error");
    saveButton.disabled = false;
  }
}

async function deleteRecord(type, id) {
  const record = records[type][id];
  const name = type === "Books" ? record.Book_Title : record.Author_Name;
  if (type === "Authors" && Object.values(records.Books).some((book) => book.Author_ID === id)) {
    setStatus(status, "This author is linked to one or more books. Reassign or delete those books before deleting the author.", "error");
    return;
  }
  if (!window.confirm(`Delete "${name || "this record"}"? This cannot be undone.`)) return;
  try {
    await remove(ref(database, `${type}/${id}`));
    setStatus(status, "Record deleted.", "success");
    await loadRecords();
  } catch (error) {
    setStatus(status, `Could not delete this record. ${getErrorMessage(error)}`, "error");
  }
}

document.querySelector("#add-book").addEventListener("click", () => openEditor("Books"));
document.querySelector("#add-author").addEventListener("click", () => openEditor("Authors"));
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#cancel-dialog").addEventListener("click", () => dialog.close());
form.addEventListener("submit", saveRecord);
document.querySelector("#sign-out").addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    setStatus(status, `Could not sign out. ${getErrorMessage(error)}`, "error");
  }
});

document.querySelector("#books-tab").addEventListener("click", () => {
  document.querySelector("#books-tab").setAttribute("aria-selected", "true");
  document.querySelector("#authors-tab").setAttribute("aria-selected", "false");
  document.querySelector("#books-panel").hidden = false;
  document.querySelector("#authors-panel").hidden = true;
});
document.querySelector("#authors-tab").addEventListener("click", () => {
  document.querySelector("#books-tab").setAttribute("aria-selected", "false");
  document.querySelector("#authors-tab").setAttribute("aria-selected", "true");
  document.querySelector("#books-panel").hidden = true;
  document.querySelector("#authors-panel").hidden = false;
});

document.querySelector("#dashboard").addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, type, id } = button.dataset;
  if (action === "edit") openEditor(type, id);
  if (action === "delete") await deleteRecord(type, id);
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.replace("login.html");
    return;
  }
  currentUser = user;
  dashboard.hidden = false;
  document.querySelector("#sign-out").hidden = false;
  await loadRecords();
});
