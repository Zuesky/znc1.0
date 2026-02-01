// =====================================
// ZANECO Department Dashboard JavaScript
// =====================================

// =====================================
// SECURITY & AUTHENTICATION
// =====================================
// 1. Auth Check & Admin Mode Validation
if (!localStorage.getItem('department-logged-in')) {
    // Exception: If we are not logged in, we must leave.
    window.location.replace('index.html');
}

// 2. Prevent Back Navigation (History Manipulation)
window.history.pushState(null, "", window.location.href);
window.onpopstate = function () {
    window.history.pushState(null, "", window.location.href);
};

// 3. Global ESC Key Logout
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        navigateToPage('logoutSection');
    }
});

async function performDeptLogout() {
    const sessionId = localStorage.getItem("dept-session-id");
    if (sessionId) {
        try {
            await fetch('/api/logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ session_id: sessionId })
            });
        } catch (e) { console.warn(e); }
    }
    localStorage.removeItem("department-logged-in");
    localStorage.removeItem("dept-session-id");
    localStorage.removeItem("currentDepartment");
    localStorage.removeItem("admin-viewing-mode"); // Clean up
    localStorage.removeItem("prevUnreadCount"); // Reset notification count so next login triggers alert

    // Redirect cleanly
    window.location.replace("index.html");
}


// --- DOM ELEMENTS ---
const dashboardSection = document.getElementById("dashboardSection");
const receiveSection = document.getElementById("receiveSection");
const sentSection = document.getElementById("sentSection");
const trackSection = document.getElementById("trackSection");
const archiveSection = document.getElementById("archiveSection");
const notificationSection = document.getElementById("notificationSection");
const menuItems = document.querySelectorAll(".menu-item");
const addFileBtn = document.getElementById('addFileBtn');

// =====================================
// ADMIN VIEW MODE CHECK
// =====================================
const backToAdminBtn = document.getElementById('backToAdminBtn');
if (localStorage.getItem('admin-viewing-mode') === 'true') {
    if (backToAdminBtn) {
        // Show the button with a nice slide-down effect
        backToAdminBtn.style.display = 'flex';

        // Add click handler
        backToAdminBtn.onclick = (e) => {
            e.preventDefault();

            // Animation for leaving
            document.body.style.transition = "transform 0.5s ease-in, opacity 0.5s ease-in";
            document.body.style.transform = "scale(0.8)";
            document.body.style.opacity = "0";

            setTimeout(() => {
                // Clear department session logic
                localStorage.removeItem('currentDepartment');
                localStorage.removeItem('department-logged-in');

                // IMPORTANT: Remove the admin flag so they don't get stuck
                localStorage.removeItem('admin-viewing-mode');

                // Redirect back to Admin Home
                window.location.href = 'adminhome.html';
            }, 500);
        };
    }

    // Disable Logout Button for Admin
    const logoutBtn = document.querySelector('.menu-item[data-page="logoutSection"]');
    if (logoutBtn) {
        logoutBtn.style.pointerEvents = "none";
        logoutBtn.style.opacity = "0.5";
        logoutBtn.style.filter = "grayscale(100%)";
        logoutBtn.title = "Logout disabled in Admin View Mode";
    }
} else {
    // Double check it's hidden if not admin
    if (backToAdminBtn) backToAdminBtn.style.display = 'none';
}

let selectedFiles = []; // Store selected files

const newFileInput = document.getElementById('newFile');
if (newFileInput) {
    newFileInput.addEventListener('change', () => {
        const list = document.getElementById('fileList');
        // Add new files to the array (max 5 total)
        Array.from(newFileInput.files).forEach(file => {
            if (selectedFiles.length < 5) {
                // Prevent duplicates by name (optional but good UX)
                if (!selectedFiles.some(f => f.name === file.name)) {
                    selectedFiles.push(file);
                }
            } else {
                showNotification("Maximum 5 files allowed.", true);
            }
        });

        // Clear input to allow re-selecting same file if deleted
        newFileInput.value = "";

        // RENDER LIST
        if (list) {
            list.innerHTML = "";
            selectedFiles.forEach((file, index) => {
                const li = document.createElement("li");
                li.style.display = 'flex';
                li.style.alignItems = 'center';
                li.style.gap = '10px';
                li.style.color = "var(--accent)";
                li.style.fontWeight = "bold";
                li.className = "file-item";

                const nameSpan = document.createElement("span");
                nameSpan.textContent = file.name;
                li.appendChild(nameSpan);

                const removeBtn = document.createElement("button");
                removeBtn.textContent = "✖";
                removeBtn.className = "remove-file-btn";
                removeBtn.title = "Remove file";
                removeBtn.style.color = "#ff4444";
                removeBtn.style.background = "none";
                removeBtn.style.border = "none";
                removeBtn.style.cursor = "pointer";
                removeBtn.style.fontSize = "1.2rem";

                removeBtn.onclick = (e) => {
                    e.preventDefault();
                    selectedFiles.splice(index, 1); // Remove from array
                    // Re-render
                    // Triggering change event manually or just calling logic? 
                    // Better to just update UI here by re-triggering render mostly, 
                    // but for now let's just remove the element and update array? 
                    // No, re-render is safest to keep index sync.
                    li.remove();
                    // Actually, simple remove is fine if we don't rely on index in other listeners.
                    // But to be safe, let's re-render the whole list to keep indices correct for future deletes
                    // Or I can recursively call a render function. 
                    // For simplicity, I will copy this render logic to a function in next step or just duplicate simple logic.
                    // Let's just remove from array. The next render will be correct. 
                    // Actually, if I delete item 0, item 1 becomes 0. If I don't re-render, the next delete button for item "1" might still refer to index 1?
                    // Ah, the closure captures `index`. `index` is fixed at creation. 
                    // So if I delete 0, the next one is still 1. 
                    // PROBLEM: `selectedFiles` shifts. `selectedFiles.splice(1, 1)` is wrong if I already deleted 0.
                    // SOLUTION: Re-render list immediately.
                    updateFileListUI();
                };

                li.appendChild(removeBtn);
                list.appendChild(li);
            });
        }
    });
}

function updateFileListUI() {
    const list = document.getElementById('fileList');
    if (!list) return;
    list.innerHTML = "";
    selectedFiles.forEach((file, index) => {
        const li = document.createElement("li");
        li.style.display = 'flex';
        li.style.alignItems = 'center';
        li.style.gap = '10px';
        li.style.marginBottom = '5px';
        li.style.color = "var(--accent)";

        const nameSpan = document.createElement("span");
        nameSpan.textContent = file.name;
        li.appendChild(nameSpan);

        const removeBtn = document.createElement("button");
        removeBtn.textContent = "✖";
        removeBtn.style.color = "#ff4444";
        removeBtn.style.background = "none";
        removeBtn.style.border = "none";
        removeBtn.style.cursor = "pointer";

        removeBtn.onclick = (e) => {
            e.preventDefault();
            selectedFiles.splice(index, 1);
            updateFileListUI();
        };
        li.appendChild(removeBtn);
        list.appendChild(li);
    });
}
const fileList = document.getElementById('fileList');
const sendBtn = document.getElementById('sendBtn');
const trackSearchInputEl = document.getElementById("trackSearchInput");
const trackClearBtn = document.getElementById("trackClearSearch");
const archiveSearchInput = document.getElementById('archiveSearch');
const receiveTableBody = document.getElementById('receiveTableBody');
const searchInput = document.getElementById('searchInput');
const clearSearch = document.getElementById('clearSearch');
const trackTableBody = document.getElementById('trackTableBody');
const receiveArchiveTableBody = document.getElementById('receiveArchiveTableBody');

// --- UTILITY: NOTIFICATION ---
function showNotification(message, isError = false) {
    // Create notification element if it doesn't exist
    let notificationEl = document.getElementById('notification');
    if (!notificationEl) {
        notificationEl = document.createElement('div');
        notificationEl.id = 'notification';
        notificationEl.style.position = 'fixed';
        notificationEl.style.bottom = '20px';
        notificationEl.style.right = '20px';
        notificationEl.style.padding = '15px 25px';
        notificationEl.style.borderRadius = '8px';
        notificationEl.style.color = '#fff';
        notificationEl.style.fontWeight = 'bold';
        notificationEl.style.zIndex = '1000';
        notificationEl.style.transition = 'opacity 0.3s ease';
        document.body.appendChild(notificationEl);
    }

    notificationEl.textContent = message;
    notificationEl.style.backgroundColor = isError ? '#ff6b6b' : '#49d17d';
    notificationEl.style.opacity = '1';

    setTimeout(() => {
        notificationEl.style.opacity = '0';
    }, 5000);
}


// ===== STATE MANAGEMENT =====
let state = {
    receiveItems: [],
    trackItems: [],
    archiveItems: [],
    receiveQuery: "",
    trackQuery: "",
    archiveQuery: ""
};

// ====================== RECEIVE LOGIC & RENDERING ======================

// ====================== SEARCH LOGIC (UNIFIED) ======================

// Helper to check if item matches query
function matchesQuery(item, query) {
    if (!query) return true;
    const q = query.toLowerCase().trim();

    // Aggregate all searchable text
    let searchableText = "";

    // 1. Add raw primitive values (Strings, Numbers, Booleans)
    for (const key in item) {
        const val = item[key];
        if (val !== null && val !== undefined && typeof val !== 'object') {
            searchableText += String(val) + " ";
        }
    }

    // 2. Add formatted dates (to match what user sees)
    // We check common date fields or try to detect if a value is a date string? 
    // Explicit Key check is safer.
    const dateFields = ['date_sent', 'date_archived', 'timestamp'];
    dateFields.forEach(field => {
        if (item[field]) {
            try {
                const d = new Date(item[field]);
                if (!isNaN(d.getTime())) {
                    searchableText += d.toLocaleDateString() + " ";
                    searchableText += d.toLocaleTimeString() + " ";
                    // Add Month names explicitly
                    searchableText += d.toLocaleString('default', { month: 'long' }) + " ";
                    searchableText += d.toLocaleString('default', { month: 'short' }) + " ";
                }
            } catch (e) { }
        }
    });

    return searchableText.toLowerCase().includes(q);
}

function filteredReceiveItems() {
    return state.receiveItems.filter(item => matchesQuery(item, state.receiveQuery));
}

function filteredTrackItems() {
    return state.trackItems.filter(item => matchesQuery(item, state.trackQuery));
}

function filteredArchiveItems() {
    const month = document.getElementById("archiveFilterMonth")?.value;
    const day = document.getElementById("archiveFilterDay")?.value;
    const year = document.getElementById("archiveFilterYear")?.value;

    return state.archiveItems.filter(item => {
        // 1. Text Search
        const matchesText = matchesQuery(item, state.archiveQuery);
        if (!matchesText) return false;

        // 2. Date Filter
        if (!month && !day && !year) return true; // No date filter

        // Check date_sent AND date_archived
        const datesToCheck = [item.date_sent, item.date_archived].filter(d => d);

        return datesToCheck.some(dateStr => {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return false;

            const mMatch = !month || (d.getMonth() + 1) == parseInt(month);
            const dMatch = !day || d.getDate() == parseInt(day);
            const yMatch = !year || d.getFullYear() == parseInt(year);

            return mMatch && dMatch && yMatch;
        });
    });
}

// Event Listeners for Search Inputs
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        state.receiveQuery = e.target.value;
        renderReceiveTable(filteredReceiveItems());
    });
}

if (clearSearch) {
    clearSearch.addEventListener('click', () => {
        state.receiveQuery = "";
        searchInput.value = "";
        renderReceiveTable(filteredReceiveItems());
    });
}

if (trackSearchInputEl) {
    trackSearchInputEl.addEventListener('input', (e) => {
        state.trackQuery = e.target.value;
        renderTrackTable(filteredTrackItems());
    });
}

if (trackClearBtn) {
    trackClearBtn.addEventListener('click', () => {
        state.trackQuery = "";
        trackSearchInputEl.value = "";
        renderTrackTable(filteredTrackItems());
    });
}

// ARCHIVE SEARCH & FILTERS
if (archiveSearchInput) {
    archiveSearchInput.addEventListener('input', (e) => {
        state.archiveQuery = e.target.value;
        renderArchiveTables(filteredArchiveItems());
    });
}

// Archive Date Filters
const archiveFilterMonth = document.getElementById("archiveFilterMonth");
const archiveFilterDay = document.getElementById("archiveFilterDay");
const archiveFilterYear = document.getElementById("archiveFilterYear");
const clearArchiveBtn = document.getElementById("clearArchiveFilters");

[archiveFilterMonth, archiveFilterDay, archiveFilterYear].forEach(el => {
    if (el) {
        el.addEventListener("input", () => renderArchiveTables(filteredArchiveItems()));
    }
});

if (clearArchiveBtn) {
    clearArchiveBtn.addEventListener("click", () => {
        if (archiveSearchInput) archiveSearchInput.value = "";
        if (archiveFilterMonth) archiveFilterMonth.value = "";
        if (archiveFilterDay) archiveFilterDay.value = "";
        if (archiveFilterYear) archiveFilterYear.value = "";

        state.archiveQuery = "";
        renderArchiveTables(filteredArchiveItems());
    });
}



// ====================== HELPERS & RENDERERS ======================

function statusCell(status) {
    const cls = { Accepted: "status-accepted", Declined: "status-declined", Pending: "status-pending", Received: "status-received", Sent: "status-pending" }[status] || "status-pending";
    return `<span class="status-pill ${cls}">${status}</span>`;
}

function actionButtons(index, status) {
    const div = document.createElement("div");
    div.style.display = "flex";
    div.style.gap = "8px";
    div.style.marginTop = "8px";

    if (status === "Pending" || status === "Sent") {
        const accept = document.createElement("button");
        accept.className = "btn accept";
        accept.textContent = "Accept";
        accept.style.backgroundColor = "var(--success)";
        accept.style.padding = "5px 10px";
        accept.style.fontSize = "12px";
        accept.onclick = () => setStatus(index, "Accepted");

        const decline = document.createElement("button");
        decline.className = "btn decline";
        decline.textContent = "Decline";
        decline.style.backgroundColor = "var(--danger)";
        decline.style.padding = "5px 10px";
        decline.style.fontSize = "12px";
        decline.onclick = () => setStatus(index, "Declined");

        div.append(accept, decline);
    } else {
        // If already accepted/declined, show Archive button
        const archive = document.createElement("button");
        archive.className = "btn archive";
        archive.textContent = "Archive";
        archive.style.backgroundColor = "var(--accent)";
        archive.style.padding = "5px 10px";
        archive.style.fontSize = "12px";
        archive.onclick = () => archiveDocument(index);
        div.append(archive);
    }
    return div;
}

// ====================== RECEIVE SECTION ======================

function renderReceiveTable(items) {
    if (!receiveTableBody) return;
    receiveTableBody.innerHTML = "";

    items.forEach((item, index) => {
        // Extract numbers from "1 MOA", "2 Take Action" -> "1", "2"
        const cleanCode = item.consider
            ? item.consider.split(',').map(s => s.trim().split(' ')[0]).join(', ')
            : '';

        const hasFile = item.file_content && item.file_content !== "No File";
        let pdfLink = hasFile
            ? `<a href="/uploaded_files/${item.file_content}" target="_blank" download>View PDF</a>`
            : '<span style="color:#666;">No File</span>';

        if (item.file_content && item.file_content !== "No File") {
            const files = item.file_content.split('|||');
            pdfLink = files.map(f =>
                `<a href="/uploaded_files/${f}" target="_blank" download class="file-link" style="display:block; margin-bottom:4px;">📄 ${f}</a>`
            ).join('');
        }

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${item.sent_by}</td>
            <td>${new Date(item.date_sent).toLocaleDateString()}</td>
            <td>${new Date(item.date_sent).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
            <td>${cleanCode}</td>
            <td>${item.doc_name}</td>
            <td>${pdfLink}</td>
            <td>${statusCell(item.status)}</td>
            <td>${item.received_by}</td>
            <td></td> 
        `;
        // The last cell for actions
        const actionCell = tr.lastElementChild;
        actionCell.appendChild(actionButtons(state.receiveItems.indexOf(item), item.status));

        receiveTableBody.appendChild(tr);
    });
}

async function setStatus(index, status) {
    const item = state.receiveItems[index];
    if (!item.id) return;

    try {
        const currentDept = localStorage.getItem("currentDepartment") || "OGM";
        const res = await fetch('/api/dept/receive', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                document_id: item.id,
                dept_name: currentDept,
                status: status
            })
        });
        if (!res.ok) throw new Error('API update failed');

        showNotification(`Document ${item.tracking_code} marked as ${status}.`);
        fetchReceiveDocuments(); // Refresh data
    } catch (err) {
        console.error("Failed to update status", err);
        showNotification("Error: Failed to save status update.", true);
    }
}

async function archiveDocument(index) {
    const item = state.receiveItems[index];
    if (!item.id) return;

    if (!confirm("Are you sure you want to archive this document?")) return;

    try {
        const res = await fetch('/api/dept/archive', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ document_id: item.id })
        });
        if (!res.ok) throw new Error('Archive failed');

        showNotification(`Document ${item.tracking_code} archived.`);
        fetchReceiveDocuments(); // Refresh to remove from list
    } catch (err) {
        console.error("Failed to archive", err);
        showNotification("Error: Failed to archive document.", true);
    }
}

async function fetchReceiveDocuments() {
    try {
        const currentDept = localStorage.getItem("currentDepartment") || "OGM";
        const response = await fetch(`/api/dept/receive?dept=${currentDept}`);
        if (!response.ok) throw new Error("Failed to fetch documents");

        const data = await response.json();
        state.receiveItems = data.items;
        renderReceiveTable(filteredReceiveItems());
    } catch (error) {
        console.error("Error loading documents:", error);
        showNotification("Error fetching received documents.", true);
    }
}

// ====================== TRACK SECTION ======================

function renderTrackTable(items) {
    if (!trackTableBody) return;
    trackTableBody.innerHTML = "";

    items.forEach(item => {
        const cleanCode = item.consider
            ? item.consider.split(',').map(s => s.trim().split(' ')[0]).join(', ')
            : '';

        const hasFile = item.file_content && item.file_content !== "No File";
        let pdfLink = hasFile
            ? `<a href="/uploaded_files/${item.file_content}" target="_blank" download>View PDF</a>`
            : '<span style="color:#666;">No File</span>';

        if (item.file_content && item.file_content !== "No File") {
            const files = item.file_content.split('|||');
            pdfLink = files.map(f =>
                `<a href="/uploaded_files/${f}" target="_blank" download class="file-link" style="display:block; margin-bottom:4px;">📄 ${f}</a>`
            ).join('');
        }

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${item.tracking_code}</td>
            <td>${new Date(item.date_sent).toLocaleDateString()}</td>
            <td>${new Date(item.date_sent).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
            <td>${cleanCode}</td>
            <td>${item.doc_name}</td>
            <td>${pdfLink}</td>
            <td>${statusCell(item.status)}</td>
            <td>${item.received_by}</td>
            <td>${item.status === 'Received' || item.status === 'Accepted' ? 'Yes' : 'No'}</td>
        `;
        trackTableBody.appendChild(tr);
    });
}

async function fetchTrackDocuments() {
    try {
        const currentDept = localStorage.getItem("currentDepartment") || "OGM";
        const response = await fetch(`/api/dept/track?dept=${currentDept}`);
        if (!response.ok) throw new Error("Failed to fetch track documents");

        const data = await response.json();
        state.trackItems = data.items;
        renderTrackTable(filteredTrackItems());
    } catch (error) {
        console.error("Error loading track documents:", error);
        showNotification("Error fetching tracking data.", true);
    }
}

// ====================== ARCHIVE SECTION ======================

function renderArchiveTables(items) {
    if (!receiveArchiveTableBody) return;
    receiveArchiveTableBody.innerHTML = "";

    const currentDept = localStorage.getItem("currentDepartment") || "OGM";

    items.forEach(item => {
        // Show ALL archived items (Sent and Received)

        const cleanCode = item.consider
            ? item.consider.split(',').map(s => s.trim().split(' ')[0]).join(', ')
            : '';

        const hasFile = item.file_content && item.file_content !== "No File";
        let pdfLink = hasFile
            ? `<a href="/uploaded_files/${item.file_content}" target="_blank" download>Download PDF</a>`
            : '<span style="color:#666;">No File</span>';

        if (item.file_content && item.file_content !== "No File") {
            const files = item.file_content.split('|||');
            pdfLink = files.map(f =>
                `<a href="/uploaded_files/${f}" target="_blank" download class="file-link" style="display:block; margin-bottom:4px;">📄 ${f}</a>`
            ).join('');
        }

        // Archive Date or '-'
        const dateArchived = item.date_archived
            ? new Date(item.date_archived).toLocaleDateString()
            : '-';

        const tr = document.createElement('tr');

        // Receive Archive
        tr.innerHTML = `
            <td>${item.tracking_code}</td>
            <td>${item.sent_by}</td>
            <td>${new Date(item.date_sent).toLocaleDateString()}</td>
            <td>${new Date(item.date_sent).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
            <td>${cleanCode}</td>
            <td>${item.doc_name}</td>
            <td>${pdfLink}</td>
            <td>${item.status}</td>
            <td>${dateArchived}</td>
        `;
        receiveArchiveTableBody.appendChild(tr);
    });
}

async function fetchArchiveDocuments() {
    try {
        const currentDept = localStorage.getItem("currentDepartment") || "OGM";
        const response = await fetch(`/api/dept/archive?dept=${currentDept}`);
        if (!response.ok) throw new Error("Failed to fetch archive documents");

        const data = await response.json();
        state.archiveItems = data.items;
        renderArchiveTables(filteredArchiveItems());
    } catch (error) {
        console.error("Error loading archive documents:", error);
        showNotification("Error fetching archive data.", true);
    }
}

// ====================== SEND LOGIC ======================
if (sendBtn) {
    sendBtn.addEventListener('click', async () => {
        const description = document.getElementById('description').value;
        const currentDept = localStorage.getItem("currentDepartment") || "OGM";
        const selectedDepts = Array.from(document.querySelectorAll('#departments input:checked')).map(cb => cb.value);
        const selectedCodes = Array.from(document.querySelectorAll('#codes input:checked')).map(cb => cb.value);
        const fileInput = document.getElementById('newFile');
        const file = fileInput.files.length > 0 ? fileInput.files[0] : null;

        if (selectedDepts.length === 0) {
            showNotification("Please select at least one department.", true);
            return;
        }

        if (selectedDepts.length === 0) {
            showNotification("Please select at least one department.", true);
            return;
        }

        // Use FormData to send file and list of departments
        const formData = new FormData();
        formData.append('sender_dept', currentDept);
        formData.append('receiver_depts', JSON.stringify(selectedDepts)); // Send Array
        formData.append('consider', selectedCodes.join(", "));
        formData.append('doc_name', description);

        // Append all selected files
        selectedFiles.forEach(file => {
            formData.append('files', file);
        });

        try {
            const res = await fetch('/api/dept/send', {
                method: 'POST',
                body: formData
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.message || "Failed to send");

            showNotification("Documents sent successfully!");
            document.getElementById('description').value = "";
            document.querySelectorAll('#departments input:checked').forEach(cb => cb.checked = false);
            document.querySelectorAll('#codes input:checked').forEach(cb => cb.checked = false);
            document.getElementById('newFile').value = "";
            selectedFiles = []; // Clear array
            if (fileList) fileList.innerHTML = ''; // Clear file list UI

            // Refresh "Sent" view if we are on it, or update counts
            if (typeof fetchTrackDocuments === 'function') fetchTrackDocuments();

        } catch (e) {
            console.error(e);
            showNotification(`Error sending documents.`, true);
        }
    });
}

// ====================== NOTIFICATION LOGIC ======================
// --- SOUND FX ---
function playNotificationSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        // Bell / Chime Sound
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(500, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.1); // Ding up
        osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.3); // Ding down

        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5); // Long ring

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 1.6);
    } catch (e) {
        console.warn("Audio error", e);
    }
}

// ====================== NOTIFICATION LOGIC ======================
function renderNotifications() {
    if (!notificationSection) return;
    let list = notificationSection.querySelector('.notification-list');
    if (!list) {
        list = document.createElement('ul');
        list.className = 'notification-list';
        if (!notificationSection.querySelector('h2')) {
            const h2 = document.createElement('h2');
            h2.textContent = 'Notifications';
            notificationSection.prepend(h2);
        }
        notificationSection.appendChild(list);
    }
    list.innerHTML = '';

    const allNotifications = [];
    const currentDept = localStorage.getItem("currentDepartment") || "OGM";

    let hasUnread = false;

    // 1. Inbox / Active Receive Items
    if (state.receiveItems) {
        state.receiveItems.forEach(item => {
            if (item.status === 'Pending' || item.status === 'Sent') {
                allNotifications.push({
                    msg: `New document from ${item.sent_by}: ${item.doc_name}`,
                    time: item.date_sent,
                    link: 'receiveSection',
                    unread: true
                });
                hasUnread = true;
            } else if (['Received', 'Accepted', 'Declined'].includes(item.status)) {
                allNotifications.push({
                    msg: `Document from ${item.sent_by}: ${item.doc_name} is ${item.status}`,
                    time: item.date_sent,
                    link: 'receiveSection',
                    unread: false
                });
            }
        });
    }

    // 2. Archive Items
    if (state.archiveItems) {
        state.archiveItems.forEach(item => {
            if (item.received_by === currentDept) {
                allNotifications.push({
                    msg: `Archived document from ${item.sent_by}: ${item.doc_name}`,
                    time: item.date_archived || item.date_sent,
                    link: 'archiveSection',
                    unread: false
                });
            }
        });
    }

    if (allNotifications.length === 0) {
        list.innerHTML = '<li class="notification-item">No new notifications</li>';
        return;
    }

    // Check if we should play sound (only if new unread count > prev known count)
    const prevUnreadCount = parseInt(localStorage.getItem('prevUnreadCount') || '0');
    const currentUnreadCount = allNotifications.filter(n => n.unread).length;

    if (currentUnreadCount > prevUnreadCount) {
        playNotificationSound();
        showNotification("You have new notifications!");
    }
    localStorage.setItem('prevUnreadCount', currentUnreadCount);


    // Sort by time descending and render
    allNotifications.sort((a, b) => new Date(b.time) - new Date(a.time));

    allNotifications.forEach(notif => {
        const li = document.createElement('li');
        li.className = `notification-item ${notif.unread ? 'unread' : 'read'}`;

        const msgSpan = document.createElement('span');
        msgSpan.className = 'message';
        msgSpan.textContent = notif.msg;

        const timeSpan = document.createElement('span');
        timeSpan.className = 'time';
        timeSpan.textContent = new Date(notif.time).toLocaleString();

        li.append(msgSpan, timeSpan);

        li.style.cursor = 'pointer';
        li.addEventListener('click', () => {
            navigateToPage(notif.link);
        });
        list.appendChild(li);
    });
}

// ====================== CHART SETUP ======================
const chartCanvas = document.getElementById('departmentChart');
let departmentChart = null;
const TARGET_DEPTS = ['OGM', 'CPD', 'DAS', 'BAC', 'FSD', 'HR', 'ISD', 'AUD', 'TSD'];

function initChart(textColor) {
    if (!chartCanvas) return;

    // Safety: If canvas is hidden (e.g. on another tab), don't init chart
    if (chartCanvas.offsetWidth === 0 || chartCanvas.offsetHeight === 0) return;

    const chartCtx = chartCanvas.getContext('2d');
    if (departmentChart) departmentChart.destroy();

    Chart.defaults.color = textColor;
    Chart.defaults.borderColor = textColor === '#ffffff50' ? '#e6e9ef' : '#ffffff78';

    departmentChart = new Chart(chartCtx, {
        type: 'line',
        data: {
            labels: TARGET_DEPTS,
            datasets: [
                {
                    label: 'Receive',
                    data: [4, 2, 1, 5, 3, 4, 3, 2, 4],
                    borderColor: '#28a745',
                    backgroundColor: 'rgba(40,167,69,0.2)',
                    fill: true,
                    tension: 0.3
                },
                {
                    label: 'Sent',
                    data: [3, 4, 2, 3, 2, 3, 1, 3, 2],
                    borderColor: '#6f42c1',
                    backgroundColor: 'rgba(111,66,193,0.2)',
                    fill: true,
                    tension: 0.3
                },
                {
                    label: 'Archive',
                    data: [1, 2, 1, 2, 1, 1, 0, 1, 1],
                    borderColor: '#fd7e14',
                    backgroundColor: 'rgba(253,126,20,0.2)',
                    fill: true,
                    tension: 0.3
                }
            ]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// ====================== THEME TOGGLE ======================
// ====================== THEME LOGIC ======================
const themeModal = document.getElementById('themeModal');
const themeToggleBtn = document.getElementById('themeToggle'); // Sidebar button
const closeModalBtn = document.querySelector('.close-modal');
const themeBtns = document.querySelectorAll('.theme-btn');
const customSettingsDiv = document.getElementById('customSettings');
const customBgInput = document.getElementById('customBgInput');
const customTextColor = document.getElementById('customTextColor');
const colorValueDisplay = document.getElementById('colorValue');
const applyCustomBtn = document.getElementById('applyCustomThemeBtn');

// Open Modal
if (themeToggleBtn) {
    themeToggleBtn.onclick = (e) => {
        e.preventDefault();
        if (themeModal) themeModal.style.display = 'flex';

        // Highlight current theme
        const dept = localStorage.getItem("currentDepartment") || "default";
        const currentTheme = localStorage.getItem(`${dept}-theme`) || "dark";
        updateThemeUI(currentTheme);
    };
}

// Close Modal
if (closeModalBtn) {
    closeModalBtn.onclick = (e) => {
        if (e) e.preventDefault();
        themeModal.style.display = 'none';
    };
}

window.onclick = (e) => {
    if (e.target === themeModal) themeModal.style.display = 'none';
};

// Theme Selection (Button Click)
themeBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault(); // Prevent accidental reloads
        const theme = btn.getAttribute('data-theme');
        const dept = localStorage.getItem("currentDepartment") || "default";

        if (theme === 'custom') {
            customSettingsDiv.style.display = 'block';
            // Load saved custom values for this user
            const savedColor = localStorage.getItem(`${dept}-custom-color`) || '#ffffff';
            if (customTextColor) {
                customTextColor.value = savedColor;
                if (colorValueDisplay) colorValueDisplay.textContent = savedColor;
            }
        } else {
            if (customSettingsDiv) customSettingsDiv.style.display = 'none';
            applyTheme(theme);
        }

        // visual update of active button
        themeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    });
});

// Color Picker Change
if (customTextColor) {
    customTextColor.addEventListener('input', (e) => {
        if (colorValueDisplay) colorValueDisplay.textContent = e.target.value;
    });
}

// Apply Custom Theme
if (applyCustomBtn) {
    applyCustomBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const dept = localStorage.getItem("currentDepartment") || "default";
        const color = customTextColor.value;
        const file = customBgInput.files[0];

        // Save Color
        localStorage.setItem(`${dept}-custom-color`, color);
        document.documentElement.style.setProperty('--text-color-custom', color);

        // Save Image (if new one selected)
        if (file) {
            const reader = new FileReader();
            reader.onload = function (e) {
                const bgData = e.target.result;
                localStorage.setItem(`${dept}-custom-bg`, bgData);
                document.documentElement.style.setProperty('--bg-image-custom', `url(${bgData})`);
                applyTheme('custom');
                themeModal.style.display = 'none';
                // STAY ON CURRENT PAGE, DO NOT REDIRECT
            };
            reader.readAsDataURL(file);
        } else {
            // Apply existing if no new file
            const existingBg = localStorage.getItem(`${dept}-custom-bg`);
            if (existingBg) {
                document.documentElement.style.setProperty('--bg-image-custom', `url(${existingBg})`);
            }
            applyTheme('custom');
            themeModal.style.display = 'none';
            // STAY ON CURRENT PAGE, DO NOT REDIRECT
        }
    });
}

function updateThemeUI(theme) {
    themeBtns.forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`.theme-btn[data-theme="${theme}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    if (theme === 'custom') {
        const dept = localStorage.getItem("currentDepartment") || "default";
        customSettingsDiv.style.display = 'block';
        const savedColor = localStorage.getItem(`${dept}-custom-color`) || '#ffffff';
        if (customTextColor) {
            customTextColor.value = savedColor;
            colorValueDisplay.textContent = savedColor;
        }
    } else {
        if (customSettingsDiv) customSettingsDiv.style.display = 'none';
    }
}

function applyTheme(theme) {
    const dept = localStorage.getItem("currentDepartment") || "default";
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(`${dept}-theme`, theme);

    // Custom theme specific application
    if (theme === 'custom') {
        const savedColor = localStorage.getItem(`${dept}-custom-color`) || '#ffffff';
        const savedBg = localStorage.getItem(`${dept}-custom-bg`);

        document.documentElement.style.setProperty('--text-color-custom', savedColor);
        if (savedBg) {
            document.documentElement.style.setProperty('--bg-image-custom', `url(${savedBg})`);
        }
        // Force refresh chart color
        initChart(savedColor);
    } else {
        const textColor = theme === 'light' ? '#000000' : '#e6ebf2';
        initChart(textColor);
    }
}

// Load Saved State based on current user
const currentDept = localStorage.getItem("currentDepartment") || "default";
const savedTheme = localStorage.getItem(`${currentDept}-theme`) || "dark";
applyTheme(savedTheme);


// ====================== BACKGROUND ANIMATION SETUP ======================
const largeHeader = document.getElementById('large-header');
if (largeHeader) largeHeader.classList.remove('hidden'); // Ensure visible by default


// ====================== PAGE NAVIGATION ======================

// =====================================
// PAGE NAVIGATION
// =====================================

// ====================== DASHBOARD STATS ======================
async function updateDashboardStats() {
    const currentDept = localStorage.getItem("currentDepartment") || "OGM";

    // Update Chart Label
    const chartLabel = document.getElementById("chartLabel");
    if (chartLabel) {
        chartLabel.textContent = `Data Chart OF (${currentDept})`;
    }

    // Fetch latest data to ensure stats are accurate
    // We run these in parallel
    await Promise.all([
        fetchReceiveDocuments(),
        fetchTrackDocuments(),
        fetchArchiveDocuments()
    ]);

    // Update Counts (using state lengths)
    const countReceived = document.getElementById("countReceived");
    const countSent = document.getElementById("countSent");
    const countArchive = document.getElementById("countArchive");

    if (countReceived) countReceived.textContent = state.receiveItems.length;
    if (countSent) countSent.textContent = state.trackItems.length;
    if (countArchive) countArchive.textContent = state.archiveItems.length;

    // NOTE: Disabled broken update logic that tried to map scalar counts to array data
    /*
    if (departmentChart) {
        departmentChart.data.datasets[0].data = [
            state.receiveItems.length,
            state.trackItems.length,
            state.archiveItems.length
        ];
        departmentChart.update();
    }
    */

    // Check notifications immediately on update
    renderNotifications();
}

async function navigateToPage(page) {
    if (page === 'logoutSection') {
        // --- LOGOUT ANIMATION ---
        const logoutBtn = document.querySelector('.menu-item[data-page="logoutSection"] span');
        if (logoutBtn) logoutBtn.innerHTML = '<span class="login-spinner" style="width:12px;height:12px;border-width:2px;"></span> Logging out...';

        const sessionId = localStorage.getItem("dept-session-id");
        if (sessionId) {
            try {
                await fetch('/api/logout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ session_id: sessionId })
                });
            } catch (e) { console.warn(e); }
        }
        localStorage.removeItem("department-logged-in");
        localStorage.removeItem("dept-session-id");
        document.body.style.transition = "opacity .8s";
        document.body.style.opacity = "0";
        setTimeout(() => { window.location.href = "index.html"; }, 800);
        return;
    }

    const sectionMap = {
        'dashboardSection': dashboardSection,
        'receiveSection': receiveSection,
        'sentSection': sentSection,
        'trackSection': trackSection,
        'archiveSection': archiveSection,
        'notificationSection': notificationSection
    };
    const targetSection = sectionMap[page];

    // Update Active Menu
    menuItems.forEach(i => i.classList.remove('active'));
    const activeMenuItem = document.querySelector(`.menu-item[data-page="${page}"]`);
    if (activeMenuItem) activeMenuItem.classList.add('active');

    // Hide All & Reset Animation Classes
    [dashboardSection, receiveSection, sentSection, trackSection, archiveSection, notificationSection].forEach(sec => {
        if (sec) {
            sec.style.display = 'none';
            sec.classList.remove('page-enter-active');
        }
    });

    // Switch Content & Fetch Data
    if (targetSection) {
        targetSection.style.display = 'block';

        // Trigger Reflow to restart animation
        void targetSection.offsetWidth;

        // Add Modern Animation Class
        targetSection.classList.add('page-enter-active');

        if (page === 'dashboardSection') {
            updateDashboardStats();
            if (departmentChart) departmentChart.resize();
        } else if (page === 'receiveSection') {
            fetchReceiveDocuments();
        } else if (page === 'trackSection') {
            fetchTrackDocuments();
        } else if (page === 'archiveSection') {
            fetchArchiveDocuments();
        } else if (page === 'notificationSection') {
            Promise.all([fetchReceiveDocuments(), fetchTrackDocuments(), fetchArchiveDocuments()]).then(() => renderNotifications());
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    menuItems.forEach((item) => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.getAttribute('data-page');
            navigateToPage(page);
        });
    });

    // Initialize with saved department
    let currentDept = localStorage.getItem("currentDepartment");
    if (!currentDept || currentDept === "undefined") {
        currentDept = "OGM";
    }
    const header = document.querySelector("#dashboardSection h1");
    if (header) header.textContent = `Welcome (${currentDept})`;

    // Fetch data immediately to populate Notifications and Cache
    updateDashboardStats(); // This fetches all and updates dashboard

    navigateToPage('dashboardSection');
});

// Set Real Time Logic
function setRealTime() {
    const now = new Date();
    const dateInput = document.getElementById('date');
    const timeInput = document.getElementById('time');

    if (dateInput) {
        // YYYY-MM-DD
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        dateInput.value = `${yyyy}-${mm}-${dd}`;
    }

    if (timeInput) {
        // HH:MM
        const hh = String(now.getHours()).padStart(2, '0');
        const min = String(now.getMinutes()).padStart(2, '0');
        timeInput.value = `${hh}:${min}`;
    }
}

// Initialize on load
setRealTime();

const setRealTimeBtn = document.getElementById('setRealTimeBtn');
if (setRealTimeBtn) {
    setRealTimeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        setRealTime();
    });
}

// ====================== BACKGROUND ANIMATION ======================
(function () {
    var width, height, largeHeader, canvas, ctx, points, target, animateHeader = true;
    initHeader();
    initAnimation();
    addListeners();
    function initHeader() {
        largeHeader = document.getElementById('large-header');
        if (!largeHeader) return;
        width = window.innerWidth;
        height = window.innerHeight;
        target = { x: width / 2, y: height / 2 };
        largeHeader.style.height = height + 'px';
        canvas = document.getElementById('demo-canvas');
        if (!canvas) return;
        canvas.width = width;
        canvas.height = height;
        ctx = canvas.getContext('2d');
        points = [];
        for (var x = 0; x < width; x = x + width / 20) {
            for (var y = 0; y < height; y = y + height / 20) {
                var px = x + Math.random() * width / 20;
                var py = y + Math.random() * height / 20;
                var p = { x: px, originX: px, y: py, originY: py };
                points.push(p);
            }
        }
        for (var i = 0; i < points.length; i++) {
            var closest = [];
            var p1 = points[i];
            for (var j = 0; j < points.length; j++) {
                var p2 = points[j]
                if (!(p1 == p2)) {
                    var placed = false;
                    for (var k = 0; k < 5; k++) {
                        if (!placed) {
                            if (closest[k] == undefined) {
                                closest[k] = p2;
                                placed = true;
                            }
                        }
                    }
                    for (var k = 0; k < 5; k++) {
                        if (!placed) {
                            if (getDistance(p1, p2) < getDistance(p1, closest[k])) {
                                closest[k] = p2;
                                placed = true;
                            }
                        }
                    }
                }
            }
            p1.closest = closest;
        }
        for (var i in points) {
            var c = new Circle(points[i], 2 + Math.random() * 2, 'rgba(255,255,255,0.3)');
            points[i].circle = c;
        }
    }
    function addListeners() {
        if (!('ontouchstart' in window)) {
            window.addEventListener('mousemove', mouseMove);
        }
        window.addEventListener('scroll', scrollCheck);
        window.addEventListener('resize', resize);
    }
    function mouseMove(e) {
        var posx = posy = 0;
        if (e.pageX || e.pageY) {
            posx = e.pageX;
            posy = e.pageY;
        }
        else if (e.clientX || e.clientY) {
            posx = e.clientX + document.body.scrollLeft + document.documentElement.scrollLeft;
            posy = e.clientY + document.body.scrollTop + document.documentElement.scrollTop;
        }
        target.x = posx;
        target.y = posy;
    }
    function scrollCheck() {
        if (!largeHeader) return;
        if (document.body.scrollTop > height) animateHeader = false;
        else animateHeader = true;
    }
    function resize() {
        if (!largeHeader || !canvas) return;
        width = window.innerWidth;
        height = window.innerHeight;
        largeHeader.style.height = height + 'px';
        canvas.width = width;
        canvas.height = height;
    }
    function initAnimation() {
        if (!canvas) return;
        animate();
        for (var i in points) {
            shiftPoint(points[i]);
        }
    }
    function animate() {
        if (animateHeader) {
            ctx.clearRect(0, 0, width, height);
            for (var i in points) {
                if (Math.abs(getDistance(target, points[i])) < 4000) {
                    points[i].active = 0.3;
                    points[i].circle.active = 0.6;
                } else if (Math.abs(getDistance(target, points[i])) < 20000) {
                    points[i].active = 0.1;
                    points[i].circle.active = 0.3;
                } else if (Math.abs(getDistance(target, points[i])) < 40000) {
                    points[i].active = 0.02;
                    points[i].circle.active = 0.1;
                } else {
                    points[i].active = 0;
                    points[i].circle.active = 0;
                }
                drawLines(points[i]);
                points[i].circle.draw();
            }
        }
        requestAnimationFrame(animate);
    }
    function shiftPoint(p) {
        if (typeof TweenLite === 'undefined') return;
        TweenLite.to(p, 1 + 1 * Math.random(), {
            x: p.originX - 50 + Math.random() * 100,
            y: p.originY - 50 + Math.random() * 100, ease: Circ.easeInOut,
            onComplete: function () {
                shiftPoint(p);
            }
        });
    }
    function drawLines(p) {
        if (!p.active) return;
        for (var i in p.closest) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.closest[i].x, p.closest[i].y);
            ctx.strokeStyle = 'rgba(156,217,249,' + p.active + ')';
            ctx.stroke();
        }
    }
    function Circle(pos, rad, color) {
        var _this = this;
        (function () {
            _this.pos = pos || null;
            _this.radius = rad || null;
            _this.color = color || null;
        })();
        this.draw = function () {
            if (!_this.active) return;
            ctx.beginPath();
            ctx.arc(_this.pos.x, _this.pos.y, _this.radius, 0, 2 * Math.PI, false);
            ctx.fillStyle = 'rgba(156,217,249,' + _this.active + ')';
            ctx.fill();
        };
    }
    function getDistance(p1, p2) {
        return Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2);
    }
})();