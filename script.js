// Base URL API
const API_BASE_URL = 'https://notes-api.dicoding.dev/v2';

// --- Komponen Loading Indicator (Web Component) ---
class LoadingIndicator extends HTMLElement {
  connectedCallback() {
    this.render();
  }
  render() {
    this.innerHTML = '<div class="loading">Memuat...</div>';
  }
}
customElements.define('loading-indicator', LoadingIndicator);

// --- Fungsi untuk mengambil dan menampilkan catatan dari API ---
async function renderNotes() {
  const container = document.getElementById('notesContainer');
  if (!container) return;

  // Tampilkan loading
  container.innerHTML = '<loading-indicator></loading-indicator>';

  try {
    const response = await fetch(`${API_BASE_URL}/notes`);
    if (!response.ok) throw new Error('Gagal mengambil data');
    const result = await response.json();
    const notes = result.data; // data adalah array catatan (non-archived)

    if (notes.length === 0) {
      container.innerHTML = '<div class="error-message">📭 Belum ada catatan. Tambahkan catatan baru!</div>';
      return;
    }

    // Bersihkan container dan isi dengan note-item
    container.innerHTML = '';
    notes.forEach(note => {
      const noteItem = document.createElement('note-item');
      noteItem.setAttribute('id', note.id);
      noteItem.setAttribute('title', note.title || '');
      noteItem.setAttribute('body', note.body || '');
      noteItem.setAttribute('createdat', note.createdAt || '');
      noteItem.setAttribute('archived', note.archived ? 'true' : 'false');
      container.appendChild(noteItem);
    });
  } catch (error) {
    container.innerHTML = `<div class="error-message">Error: ${error.message}</div>`;
  }
}

// --- Fungsi untuk menghapus catatan ---
async function deleteNote(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/notes/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Gagal menghapus catatan');
    // Refresh daftar catatan
    renderNotes();
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

// --- Web Component: AppBar ---
class AppBar extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <header>
        <h1>📝 Notes App</h1>
        <span>Tulis & Simpan Catatanmu</span>
      </header>
    `;
  }
}
customElements.define('app-bar', AppBar);

// --- Web Component: NoteItem (menampilkan satu catatan dengan tombol hapus) ---
class NoteItem extends HTMLElement {
  static get observedAttributes() {
    return ['id', 'title', 'body', 'createdat', 'archived'];
  }

  constructor() {
    super();
    this._id = '';
    this._title = '';
    this._body = '';
    this._createdat = '';
    this._archived = 'false';
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue) {
      this[`_${name}`] = newValue;
      this.render();
    }
  }

  connectedCallback() {
    this.render();
  }

  render() {
    const isArchived = this._archived === 'true';
    const cardBg = isArchived ? '#f5f5f5' : '#ffffff';
    const borderColor = isArchived ? '#9e9e9e' : '#e0e0e0';

    let dateText = '';
    if (this._createdat) {
      const date = new Date(this._createdat);
      dateText = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    this.innerHTML = `
      <div class="note-card" style="--card-bg: ${cardBg}; --border-color: ${borderColor};">
        <h3>${this._title || 'Tanpa Judul'}</h3>
        <p>${this._body || ''}</p>
        ${dateText ? `<small>${dateText}</small>` : ''}
        <div class="meta">
          <span>${isArchived ? '📦 Diarsipkan' : '📄 Aktif'}</span>
          <button class="delete-btn" data-id="${this._id}">Hapus</button>
        </div>
      </div>
    `;

    // Tambahkan event listener ke tombol hapus
    const deleteBtn = this.querySelector('.delete-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (confirm('Yakin ingin menghapus catatan ini?')) {
          await deleteNote(this._id);
        }
      });
    }
  }
}
customElements.define('note-item', NoteItem);

// --- Web Component: NoteForm (form untuk menambah catatan) ---
class NoteForm extends HTMLElement {
  connectedCallback() {
    this.render();
    this.attachEvents();
  }

  render() {
    this.innerHTML = `
      <div>
        <h2>➕ Tambah Catatan Baru</h2>
        <form id="noteForm">
          <div class="form-group">
            <label for="title">Judul</label>
            <input type="text" id="title" name="title" placeholder="Contoh: Ide liburan" required>
            <div class="error-message" id="titleError">Judul harus diisi (minimal 3 karakter)</div>
          </div>
          <div class="form-group">
            <label for="body">Isi Catatan</label>
            <textarea id="body" name="body" rows="4" placeholder="Tuliskan detail catatan..." required></textarea>
            <div class="error-message" id="bodyError">Isi catatan harus diisi (minimal 5 karakter)</div>
          </div>
          <div class="form-group">
            <label for="archived">Status</label>
            <select id="archived" name="archived">
              <option value="false">Aktif</option>
              <option value="true">Arsipkan</option>
            </select>
          </div>
          <button type="submit" id="submitBtn">Simpan Catatan</button>
        </form>
      </div>
    `;
  }

  attachEvents() {
    const form = this.querySelector('#noteForm');
    const titleInput = this.querySelector('#title');
    const bodyInput = this.querySelector('#body');
    const titleError = this.querySelector('#titleError');
    const bodyError = this.querySelector('#bodyError');
    const submitBtn = this.querySelector('#submitBtn');
    const archivedSelect = this.querySelector('#archived');

    // Validasi realtime
    titleInput.addEventListener('input', () => {
      const isValid = titleInput.value.trim().length >= 3;
      titleError.style.display = isValid ? 'none' : 'block';
      titleInput.style.borderColor = isValid ? '#4caf50' : '#d32f2f';
    });

    bodyInput.addEventListener('input', () => {
      const isValid = bodyInput.value.trim().length >= 5;
      bodyError.style.display = isValid ? 'none' : 'block';
      bodyInput.style.borderColor = isValid ? '#4caf50' : '#d32f2f';
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const title = titleInput.value.trim();
      const body = bodyInput.value.trim();
      const archived = archivedSelect.value === 'true';

      if (title.length < 3 || body.length < 5) {
        alert('Periksa kembali inputan Anda');
        return;
      }

      // Nonaktifkan tombol dan ubah teks
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';

      try {
        // 1. Buat catatan (selalu aktif dulu)
        const createRes = await fetch(`${API_BASE_URL}/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, body }),
        });
        if (!createRes.ok) throw new Error('Gagal membuat catatan');
        const createResult = await createRes.json();
        const newNote = createResult.data;

        // 2. Jika user memilih arsip, lakukan archive pada catatan yang baru dibuat
        if (archived) {
          await fetch(`${API_BASE_URL}/notes/${newNote.id}/archive`, {
            method: 'POST',
          });
          // Tidak perlu menunggu respons, lanjutkan
        }

        // Refresh daftar catatan
        renderNotes();

        // Reset form
        form.reset();
        titleInput.style.borderColor = '#e2e8f0';
        bodyInput.style.borderColor = '#e2e8f0';
        titleError.style.display = 'none';
        bodyError.style.display = 'none';
      } catch (error) {
        alert('Error: ' + error.message);
      } finally {
        // Aktifkan kembali tombol
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Catatan';
      }
    });
  }
}
customElements.define('note-form', NoteForm);

// --- Mulai aplikasi saat DOM siap ---
document.addEventListener('DOMContentLoaded', renderNotes);