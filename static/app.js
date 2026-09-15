import * as pdfjsLib from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs';

let pdfDoc = null;
let pdfBytes = null;
let pdfName = '';
let pagesInfo = [];
let pageWrappers = [];
let placedSignatures = [];
let selectedSignature = null;

const container = document.getElementById('pdf-container');
const pdfScroll = document.getElementById('pdf-scroll');

// Prevent browser from opening dropped files (WebKit requires dragenter too)
document.addEventListener('dragenter', (e) => e.preventDefault());
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());
const status = document.getElementById('status');
const saveBtn = document.getElementById('save-btn');
const pdfNameEl = document.getElementById('pdf-name');
const sigLibrary = document.getElementById('sig-library');

// Load saved signatures on startup
loadSignatureLibrary();

// Re-render PDF on window resize
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        if (pdfDoc) renderAllPages();
    }, 250);
});

async function loadPdf(file) {
    pdfName = file.name;
    status.textContent = 'Cargando PDF...';

    const formData = new FormData();
    formData.append('pdf', file);

    const res = await fetch('/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    pagesInfo = data.pages;

    // The PDF stays in the browser: the server only measures its pages and
    // gets it again when saving, without storing it.
    pdfBytes = new Uint8Array(await file.arrayBuffer());
    // pdf.js takes over the buffer it receives, so it gets a copy.
    pdfDoc = await pdfjsLib.getDocument({ data: pdfBytes.slice() }).promise;

    pdfNameEl.textContent = pdfName;
    saveBtn.disabled = false;

    await renderAllPages();
    status.textContent = `PDF cargado: ${pdfDoc.numPages} página(s)`;
}

document.getElementById('pdf-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
        await loadPdf(file);
    } catch (err) {
        status.textContent = 'Error: ' + err.message;
    }
    e.target.value = '';
});

// Empty state click -> open file picker (fallback for broken D&D)
const pdfEmptyState = document.getElementById('pdf-empty-state');
if (pdfEmptyState) {
    pdfEmptyState.addEventListener('click', () => {
        document.getElementById('pdf-input').click();
    });
}

// Drag & drop PDF from external window
const dropOverlay = document.getElementById('drop-overlay');
let dragCounter = 0;

function hasFileDrag(e) {
    const types = e.dataTransfer.types;
    const has = (t) => types.contains ? types.contains(t) : types.includes(t);

    // Standard: Chrome/Firefox
    if (has('Files')) return true;

    // GTK file managers may use text/uri-list instead of Files.
    // Internal signature drags use text/plain (line 254), so exclude those.
    if (has('text/uri-list') && !has('text/plain')) return true;

    // Flatpak portal types
    for (const t of types) {
        if (t.startsWith('application/vnd.portal.')) return true;
    }

    // WebKitGTK may empty types for security; accept optimistically —
    // the drop handler validates the actual file.
    if (types.length === 0 && e.dataTransfer) return true;

    return false;
}

pdfScroll.addEventListener('dragenter', (e) => {
    e.preventDefault();
    if (!hasFileDrag(e)) return;
    dragCounter++;
    dropOverlay.classList.add('visible');
});

pdfScroll.addEventListener('dragleave', (e) => {
    if (!hasFileDrag(e)) return;
    dragCounter--;
    if (dragCounter <= 0) {
        dragCounter = 0;
        dropOverlay.classList.remove('visible');
    }
});

pdfScroll.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (!hasFileDrag(e)) return;
    e.dataTransfer.dropEffect = 'copy';
});

pdfScroll.addEventListener('drop', async (e) => {
    e.preventDefault();
    dragCounter = 0;
    dropOverlay.classList.remove('visible');

    let file = e.dataTransfer.files[0];

    // Fallback: try dataTransfer.items (WebKitGTK post-CVE-2025-13947)
    if (!file && e.dataTransfer.items) {
        for (const item of e.dataTransfer.items) {
            if (item.kind === 'file') {
                file = item.getAsFile();
                if (file) break;
            }
        }
    }

    if (!file) {
        status.textContent = 'No se pudo leer el archivo. Usa el botón "Abrir PDF".';
        return;
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
        status.textContent = 'Solo se aceptan archivos PDF';
        return;
    }

    try {
        await loadPdf(file);
    } catch (err) {
        status.textContent = 'Error: ' + err.message;
    }
});

async function renderAllPages() {
    container.innerHTML = '';
    pageWrappers = [];
    placedSignatures = [];

    // Calculate available width (container width minus padding)
    const availableWidth = pdfScroll.clientWidth - 40; // 20px padding on each side

    for (let i = 1; i <= pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i);

        // Calculate scale to fit width
        const defaultViewport = page.getViewport({ scale: 1 });
        const scale = availableWidth / defaultViewport.width;
        const viewport = page.getViewport({ scale });

        const wrapper = document.createElement('div');
        wrapper.className = 'pdf-page-wrapper';
        wrapper.dataset.page = i - 1;
        wrapper.dataset.scale = scale; // Store scale for coordinate calculations
        wrapper.style.width = viewport.width + 'px';
        wrapper.style.height = viewport.height + 'px';

        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');

        await page.render({ canvasContext: ctx, viewport }).promise;

        wrapper.appendChild(canvas);
        container.appendChild(wrapper);
        pageWrappers.push(wrapper);

        // Allow dropping signatures from library (dragenter preventDefault needed for WebKit)
        wrapper.addEventListener('dragenter', (e) => {
            e.preventDefault();
        });

        wrapper.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
        });

        wrapper.addEventListener('drop', async (e) => {
            e.preventDefault();
            const sigId = e.dataTransfer.getData('text/plain');
            if (!sigId) return;

            const res = await fetch('/signatures');
            const sigs = await res.json();
            const sigData = sigs.find(s => s.id === sigId);
            if (!sigData) return;

            const rect = wrapper.getBoundingClientRect();
            const x = e.clientX - rect.left - 50;
            const y = e.clientY - rect.top - 25;

            addSignatureToPage(sigData, parseInt(wrapper.dataset.page), x, y);
        });
    }
}

document.getElementById('sig-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const saveToLibrary = document.getElementById('save-sig-checkbox').checked;
    let sigName = file.name.replace(/\.[^/.]+$/, ''); // Remove extension

    if (saveToLibrary) {
        const inputName = prompt('Nombre para la firma:', sigName);
        if (inputName === null) {
            e.target.value = '';
            return; // User cancelled
        }
        sigName = inputName.trim() || sigName;
    }

    status.textContent = 'Cargando firma...';
    const formData = new FormData();
    formData.append('signature', file);
    formData.append('name', sigName);
    formData.append('save', saveToLibrary ? 'true' : 'false');

    try {
        const res = await fetch('/signature', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.error) throw new Error(data.error);

        if (saveToLibrary) {
            loadSignatureLibrary();
        }

        // Add to first visible page
        if (pageWrappers.length > 0) {
            addSignatureToPage(data, 0, 50, 50);
            status.textContent = 'Firma agregada - arrástrala para posicionarla';
        } else {
            status.textContent = 'Firma guardada. Abre un PDF para usarla.';
        }
    } catch (err) {
        status.textContent = 'Error: ' + err.message;
    }
    e.target.value = '';
});

async function loadSignatureLibrary() {
    try {
        const res = await fetch('/signatures');
        const sigs = await res.json();

        if (sigs.length === 0) {
            sigLibrary.innerHTML = '<div class="empty-state">Sin firmas guardadas</div>';
            return;
        }

        sigLibrary.innerHTML = '';
        for (const sig of sigs) {
            const item = document.createElement('div');
            item.className = 'sig-item';
            item.draggable = true;
            item.dataset.id = sig.id;

            item.innerHTML = `
                <img src="/signature/${sig.id}" alt="${sig.name}">
                <span class="sig-name">${sig.name}</span>
                <button class="sig-delete" title="Eliminar">×</button>
            `;

            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', sig.id);
                e.dataTransfer.effectAllowed = 'copy';
            });

            item.querySelector('.sig-delete').addEventListener('click', async () => {
                if (confirm('¿Eliminar esta firma de la biblioteca?')) {
                    await fetch(`/signature/${sig.id}`, { method: 'DELETE' });
                    loadSignatureLibrary();
                }
            });

            // Click to add to first page
            item.addEventListener('click', (e) => {
                if (e.target.classList.contains('sig-delete')) return;
                if (pageWrappers.length > 0) {
                    addSignatureToPage(sig, 0, 50, 50);
                    status.textContent = 'Firma agregada - arrástrala para posicionarla';
                }
            });

            sigLibrary.appendChild(item);
        }
    } catch (err) {
        console.error('Error loading signatures:', err);
    }
}

function addSignatureToPage(sigData, pageNum, x, y) {
    const wrapper = pageWrappers[pageNum];
    if (!wrapper) return;

    const div = document.createElement('div');
    div.className = 'signature';
    div.dataset.id = sigData.id;
    div.dataset.ext = sigData.ext;
    div.dataset.page = pageNum;

    const uid = Date.now() + Math.random();
    div.dataset.uid = uid;

    const img = document.createElement('img');
    img.src = `/signature/${sigData.id}`;
    img.draggable = false;

    const sigWidth = Math.min(sigData.width, 150);
    const sigHeight = (sigData.height / sigData.width) * sigWidth;
    div.style.width = sigWidth + 'px';
    div.style.height = sigHeight + 'px';
    div.style.left = x + 'px';
    div.style.top = y + 'px';

    const resizeHandle = document.createElement('div');
    resizeHandle.className = 'resize-handle';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '×';
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        div.remove();
        placedSignatures = placedSignatures.filter(s => s.uid !== uid);
        if (selectedSignature === div) selectedSignature = null;
    });

    div.appendChild(img);
    div.appendChild(resizeHandle);
    div.appendChild(deleteBtn);
    wrapper.appendChild(div);

    const sigRecord = {
        uid: uid,
        id: sigData.id,
        ext: sigData.ext,
        page: pageNum,
        element: div
    };
    placedSignatures.push(sigRecord);

    // Click to select
    div.addEventListener('click', (e) => {
        if (e.target === resizeHandle || e.target === deleteBtn) return;
        selectSignature(div);
    });

    makeDraggable(div);
    makeResizable(div, resizeHandle);
    selectSignature(div);
}

function selectSignature(el) {
    if (selectedSignature) {
        selectedSignature.classList.remove('selected');
    }
    selectedSignature = el;
    el.classList.add('selected');
}

// Deselect when clicking elsewhere
document.addEventListener('click', (e) => {
    if (!e.target.closest('.signature') && selectedSignature) {
        selectedSignature.classList.remove('selected');
        selectedSignature = null;
    }
});

function makeDraggable(el) {
    let isDragging = false;
    let startX, startY, startLeft, startTop;

    el.addEventListener('mousedown', (e) => {
        if (e.target.classList.contains('resize-handle') || e.target.classList.contains('delete-btn')) return;
        e.preventDefault();

        isDragging = true;
        el.classList.add('dragging');
        selectSignature(el);

        startX = e.clientX;
        startY = e.clientY;
        startLeft = el.offsetLeft;
        startTop = el.offsetTop;

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    });

    function onMouseMove(e) {
        if (!isDragging) return;

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        const newLeft = startLeft + dx;
        const newTop = startTop + dy;

        // Keep within page bounds
        const wrapper = el.parentElement;
        const maxX = wrapper.offsetWidth - el.offsetWidth;
        const maxY = wrapper.offsetHeight - el.offsetHeight;

        el.style.left = Math.max(0, Math.min(maxX, newLeft)) + 'px';
        el.style.top = Math.max(0, Math.min(maxY, newTop)) + 'px';
    }

    function onMouseUp() {
        isDragging = false;
        el.classList.remove('dragging');
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
    }
}

function makeResizable(el, handle) {
    handle.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        e.preventDefault();

        const startX = e.clientX;
        const startY = e.clientY;
        const startW = el.offsetWidth;
        const startH = el.offsetHeight;
        const aspectRatio = startW / startH;

        function onMove(e) {
            const newW = Math.max(30, startW + e.clientX - startX);
            const newH = newW / aspectRatio;
            el.style.width = newW + 'px';
            el.style.height = newH + 'px';
        }

        function onUp() {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
        }

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    });
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedSignature && !e.target.matches('input, textarea')) {
            e.preventDefault();
            const uid = selectedSignature.dataset.uid;
            selectedSignature.remove();
            placedSignatures = placedSignatures.filter(s => s.uid != uid);
            selectedSignature = null;
        }
    }
});

saveBtn.addEventListener('click', async () => {
    if (!pdfBytes || placedSignatures.length === 0) {
        status.textContent = 'No hay firmas para guardar';
        return;
    }

    status.textContent = 'Guardando PDF...';

    const sigData = placedSignatures.map(sig => {
        const el = sig.element;
        const wrapper = el.parentElement;
        const pageNum = parseInt(wrapper.dataset.page);
        const pageInfo = pagesInfo[pageNum];

        const canvas = wrapper.querySelector('canvas');
        const scaleX = pageInfo.width / canvas.width;
        const scaleY = pageInfo.height / canvas.height;

        return {
            id: sig.id,
            ext: sig.ext,
            page: pageNum,
            x: el.offsetLeft * scaleX,
            y: el.offsetTop * scaleY,
            width: el.offsetWidth * scaleX,
            height: el.offsetHeight * scaleY
        };
    });

    try {
        const formData = new FormData();
        formData.append('pdf', new Blob([pdfBytes], { type: 'application/pdf' }), pdfName);
        formData.append('signatures', JSON.stringify(sigData));

        const res = await fetch('/save', { method: 'POST', body: formData });

        if (!res.ok) throw new Error('Error al guardar');

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = pdfName.replace('.pdf', '_firmado.pdf');
        a.click();
        URL.revokeObjectURL(url);

        status.textContent = '¡PDF guardado exitosamente!';
    } catch (err) {
        status.textContent = 'Error: ' + err.message;
    }
});
