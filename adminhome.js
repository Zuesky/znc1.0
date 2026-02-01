// =====================================
// ZANECO Admin Dashboard - Backend Integration
// =====================================

// =====================================
// SECURITY & AUTHENTICATION
// =====================================
// 1. Auth Check
if (!localStorage.getItem('admin-logged-in')) {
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
        performLogout();
    }
});

async function performLogout() {
    if (logoutInProgress) return;
    logoutInProgress = true;

    // Update UI if button exists (Simulate button click effect)
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.innerHTML = '<span class="login-spinner" style="width:12px;height:12px;border-width:2px;margin-right:5px;"></span> Logging out...';
    }

    const sessionId = localStorage.getItem("admin-session-id");
    if (sessionId) {
        try {
            await fetch('/api/logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ session_id: sessionId })
            });
        } catch (e) { console.warn(e); }
    }
    localStorage.removeItem("admin-logged-in");
    localStorage.removeItem("admin-session-id");

    // Animation: Power Down Effect
    document.body.style.transition = "opacity .8s ease-in-out";
    document.body.style.opacity = "0";

    setTimeout(() => {
        window.location.replace("index.html");
    }, 800);
}


// --- GLOBAL VARIABLES ---
let archiveChart;
let deptAccounts = [];
let adminAccounts = [];
let logoutInProgress = false; // Flag to prevent double triggers

// --- DOM ELEMENTS ---
const deptTable = document.querySelector("#deptTable tbody");
const adminTable = document.querySelector("#adminTable tbody");
const logTableBody = document.querySelector("#logTable tbody");

const idInput = document.getElementById("idInput");
const departmentUserInput = document.getElementById("departmentUserInput");
const passwordInput = document.getElementById("passwordInput");
const addBtn = document.getElementById("addBtn");
const editBtn = document.getElementById("editBtn");
const removeBtn = document.getElementById("removeBtn");
const searchInput = document.getElementById("searchInput");
const clearBtn = document.getElementById("clearBtn");
const deptDropdown = document.getElementById("deptDropdown");
const radioButtons = document.querySelectorAll('input[name="accountType"]');

// =====================================
// THEME HANDLING
// =====================================
const bgToggle = document.getElementById("bgToggle");
if (bgToggle) {
    bgToggle.addEventListener("change", () => {
        if (bgToggle.checked) {
            document.documentElement.setAttribute("data-bg", "image");
        } else {
            document.documentElement.removeAttribute("data-bg");
        }
    });
}

const themeToggle = document.getElementById("themeToggle");
const body = document.body;
let currentTheme = localStorage.getItem("theme") || "dark";
setTheme(currentTheme);

if (themeToggle) {
    themeToggle.addEventListener("click", () => {
        currentTheme = currentTheme === "dark" ? "light" : "dark";
        setTheme(currentTheme);
        localStorage.setItem("theme", currentTheme);
    });
}

function setTheme(theme) {
    body.classList.toggle("light-theme", theme === "light");
    body.classList.toggle("dark-theme", theme === "dark");
    if (themeToggle) themeToggle.textContent = theme === "light" ? "☀️" : "🌙";
    if (archiveChart) createArchiveChart();
    updateNotificationAndModalButtons();
}

// =====================================
// INPUT TOGGLE LOGIC
// =====================================
function toggleInputDisplay() {
    const type = document.querySelector('input[name="accountType"]:checked').value;
    if (type === 'department') {
        deptDropdown.style.display = 'block';
        departmentUserInput.style.display = 'none';
    } else {
        deptDropdown.style.display = 'none';
        departmentUserInput.style.display = 'block';
    }
}

radioButtons.forEach(radio => {
    radio.addEventListener('change', toggleInputDisplay);
});

// Initialize display
toggleInputDisplay();


// =====================================
// CHART: ARCHIVE STORAGE
// =====================================
const TARGET_DEPTS = ['OGM', 'CPD', 'DAS', 'BAC', 'FSD', 'HR', 'ISD', 'AUD', 'TSD'];

async function fetchChartData() {
    try {
        const response = await fetch('/api/admin/accounts');
        if (!response.ok) throw new Error('Failed to fetch chart data');
        const data = await response.json();



        // Process API data to match strict order
        const apiLabels = data.chartData ? data.chartData.labels : [];
        const apiData = data.chartData ? data.chartData.data : [];

        // Create a map for easy lookup
        const dataMap = {};
        apiLabels.forEach((label, index) => {
            dataMap[label] = apiData[index];
        });

        // Generate sorted data based on TARGET_DEPTS
        const sortedLabels = TARGET_DEPTS;
        const sortedData = TARGET_DEPTS.map(dept => dataMap[dept] || 0);

        return { labels: sortedLabels, data: sortedData };
    } catch (error) {
        console.error("Error fetching chart data:", error);
        // Fallback with same order
        return {
            labels: TARGET_DEPTS,
            data: [4000, 1800, 800, 900, 1500, 1100, 3200, 2000, 4000] // Adjusted dummy values to match list positions approx
        };
    }
}



async function createArchiveChart() {
    const canvas = document.getElementById("archiveChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (archiveChart && archiveChart.destroy) archiveChart.destroy();

    const chartData = await fetchChartData();

    const theme = body.classList.contains("dark-theme") ? "dark" : "light";
    const fontColor = theme === "dark" ? "#fff" : "#000";
    const gridColor = theme === "dark" ? "rgba(255, 255, 255, 0.15)" : "rgba(0,0,0,0.25)";

    archiveChart = new Chart(ctx, {
        type: "bar",
        data: {
            labels: chartData.labels,
            datasets: [{
                label: "Archive Storage",
                data: chartData.data,
                backgroundColor: 'rgba(59, 130, 246, 0.6)', // Modern Blue with opacity
                hoverBackgroundColor: '#3b82f6', // Solid Blue on Hover
                borderColor: '#3b82f6',
                borderWidth: 1,
                borderRadius: 4, // Rounded bars
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: fontColor },
                    grid: { color: gridColor }
                },
                x: {
                    ticks: { color: fontColor },
                    grid: { color: gridColor }
                }
            },
            plugins: {
                legend: { labels: { color: fontColor } }
            }
        }
    });
}

// =====================================
// ACCOUNT MANAGEMENT
// =====================================

async function fetchAccountData() {
    try {
        const response = await fetch('/api/admin/accounts');
        if (!response.ok) throw new Error('Failed to fetch accounts');

        const data = await response.json();
        deptAccounts = data.departments || [];
        adminAccounts = data.admins || [];
        renderTables();
    } catch (error) {
        console.error("Error fetching account data:", error);
        showNotification("Failed to load accounts.", 'error');
    }
}

function renderTables() {
    // Render Department Table
    if (deptTable) {
        deptTable.innerHTML = '';
        deptAccounts.forEach(account => {
            const row = deptTable.insertRow();
            row.innerHTML = `
                <td>${account.id}</td>
                <td>${account.username}</td>
                <td>${account.password}</td>
            `;
            row.onclick = () => populateForm(account, 'department');
            row.style.cursor = 'pointer';
        });
    }

    // Render Admin Table
    if (adminTable) {
        adminTable.innerHTML = '';
        adminAccounts.forEach(account => {
            const row = adminTable.insertRow();
            row.innerHTML = `
                <td>${account.id}</td>
                <td>${account.username}</td>
                <td>${account.password}</td>
            `;
            row.onclick = () => populateForm(account, 'admin');
            row.style.cursor = 'pointer';
        });
    }
}

function populateForm(account, type) {
    idInput.value = account.id;
    passwordInput.value = account.password;

    const radio = document.querySelector(`input[name="accountType"][value="${type}"]`);
    if (radio) radio.checked = true;
    toggleInputDisplay();

    if (type === 'department') {
        deptDropdown.value = account.username;
    } else {
        departmentUserInput.value = account.username;
    }
}

// --- SOUND FX ---
function playAdminActionSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        // "Confirm" blip
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);

        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.2);
    } catch (e) {
        console.warn("Audio error", e);
    }
}

// --- CRUD ACTIONS ---

// ADD
if (addBtn) {
    addBtn.addEventListener('click', async () => {
        playAdminActionSound();
        const type = document.querySelector('input[name="accountType"]:checked').value;
        let username;

        if (type === 'department') {
            username = deptDropdown.value;
        } else {
            username = departmentUserInput.value;
        }

        const password = passwordInput.value;

        if (!username || !password) {
            showNotification("Please select/enter username and password.", 'warning');
            return;
        }

        // Animation Start
        const originalText = addBtn.innerHTML;
        addBtn.innerHTML = '<span class="login-spinner" style="width:14px;height:14px;border-width:2px;margin-right:5px;"></span> Adding...';
        addBtn.disabled = true;

        try {
            const response = await fetch('/api/admin/account', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type, username, password })
            });
            const data = await response.json();
            if (response.ok) {
                showNotification(data.message);
                fetchAccountData();
                clearForm();
                // Success indicator temporarily? or just reset
                addBtn.innerHTML = '✔ Added';
                setTimeout(() => {
                    addBtn.innerHTML = originalText;
                    addBtn.disabled = false;
                }, 1500);
            } else {
                showNotification(data.message, 'error');
                addBtn.innerHTML = originalText;
                addBtn.disabled = false;
            }
        } catch (e) {
            console.error(e);
            showNotification("Error adding account.", 'error');
            addBtn.innerHTML = originalText;
            addBtn.disabled = false;
        }
    });
}

// EDIT
if (editBtn) {
    editBtn.addEventListener('click', async () => {
        playAdminActionSound();
        const id = idInput.value;
        const type = document.querySelector('input[name="accountType"]:checked').value;
        const password = passwordInput.value;

        if (!id) {
            showNotification("Please select an account to edit.", 'warning');
            return;
        }

        // Animation Start
        const originalText = editBtn.innerHTML;
        editBtn.innerHTML = '<span class="login-spinner" style="width:14px;height:14px;border-width:2px;margin-right:5px;"></span> Updating...';
        editBtn.disabled = true;

        try {
            const response = await fetch('/api/admin/account', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, type, password })
            });
            const data = await response.json();
            if (response.ok) {
                showNotification(data.message);
                fetchAccountData();
                clearForm();

                editBtn.innerHTML = '✔ Updated';
                setTimeout(() => {
                    editBtn.innerHTML = originalText;
                    editBtn.disabled = false;
                }, 1500);
            } else {
                showNotification(data.message, 'error');
                editBtn.innerHTML = originalText;
                editBtn.disabled = false;
            }
        } catch (e) {
            console.error(e);
            showNotification("Error updating account.", 'error');
            editBtn.innerHTML = originalText;
            editBtn.disabled = false;
        }
    });
}

// REMOVE
if (removeBtn) {
    removeBtn.addEventListener('click', async () => {
        playAdminActionSound();
        const id = idInput.value;
        const type = document.querySelector('input[name="accountType"]:checked').value;

        if (!id) {
            showNotification("Please select an account to remove.", 'warning');
            return;
        }

        if (!confirm(`Are you sure you want to delete this ${type} account?`)) return;

        // Animation Start
        const originalText = removeBtn.innerHTML;
        removeBtn.innerHTML = '<span class="login-spinner" style="width:14px;height:14px;border-width:2px;margin-right:5px;"></span> Removing...';
        removeBtn.disabled = true;

        try {
            const response = await fetch('/api/admin/account', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, type })
            });
            const data = await response.json();
            if (response.ok) {
                showNotification(data.message);
                fetchAccountData();
                clearForm();

                removeBtn.innerHTML = '✔ Removed';
                setTimeout(() => {
                    removeBtn.innerHTML = originalText;
                    removeBtn.disabled = false;
                }, 1500);
            } else {
                showNotification(data.message, 'error');
                removeBtn.innerHTML = originalText;
                removeBtn.disabled = false;
            }
        } catch (e) {
            console.error(e);
            showNotification("Error deleting account.", 'error');
            removeBtn.innerHTML = originalText;
            removeBtn.disabled = false;
        }
    });
}

// CLEAR
if (clearBtn) {
    clearBtn.addEventListener('click', clearForm);
}

function clearForm() {
    idInput.value = '';
    departmentUserInput.value = '';
    passwordInput.value = '';
}

// SEARCH
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();

        // Filter Depts
        const filteredDepts = deptAccounts.filter(acc =>
            acc.username.toLowerCase().includes(term) ||
            acc.id.toLowerCase().includes(term)
        );

        // Filter Admins
        const filteredAdmins = adminAccounts.filter(acc =>
            acc.username.toLowerCase().includes(term) ||
            acc.id.toLowerCase().includes(term)
        );

        renderFilteredTables(filteredDepts, filteredAdmins);
    });
}

function renderFilteredTables(depts, admins) {
    if (deptTable) {
        deptTable.innerHTML = '';
        depts.forEach(account => {
            const row = deptTable.insertRow();
            row.innerHTML = `<td>${account.id}</td><td>${account.username}</td><td>${account.password}</td>`;
            row.onclick = () => populateForm(account, 'department');
            row.style.cursor = 'pointer';
        });
    }
    if (adminTable) {
        adminTable.innerHTML = '';
        admins.forEach(account => {
            const row = adminTable.insertRow();
            row.innerHTML = `<td>${account.id}</td><td>${account.username}</td><td>${account.password}</td>`;
            row.onclick = () => populateForm(account, 'admin');
            row.style.cursor = 'pointer';
        });
    }
}


// =====================================
// NAVIGATION
// =====================================
const navLinks = document.querySelectorAll(".navLink");
const pages = document.querySelectorAll(".page");

navLinks.forEach(link => {
    link.addEventListener("click", async function (e) {
        e.preventDefault();

        // Handle Logout specifically
        if (this.id === 'logoutBtn') {
            // Handle Logout specifically
            if (this.id === 'logoutBtn') {
                await performLogout();
                return;
            }
        }

        // Normal Navigation
        navLinks.forEach(l => l.classList.remove("active"));
        this.classList.add("active");

        const targetPage = this.getAttribute("data-page");

        // Hide all pages by adding 'hidden' class and removing inline display style
        pages.forEach(p => {
            p.classList.add("hidden");
            p.style.display = ""; // Clear inline style to let CSS take over
        });

        const pageToShow = document.getElementById(targetPage);
        if (pageToShow) {
            pageToShow.classList.remove("hidden");
            if (targetPage === 'homePage' && archiveChart) {
                archiveChart.resize();
                createArchiveChart(); // Refresh chart to get latest data
            } else if (targetPage === 'logPage') {
                fetchLoginLogs();
            }
        }
    });
});

// =====================================
// LOG RECORDS
// =====================================
// =====================================
// LOG RECORDS UPGRADED (Date Filter + Stats)
// =====================================
let allLogs = []; // Store logs for searching
let currentFilteredLogs = []; // Store filtered logs for export

// Date Filters
const filterMonth = document.getElementById("filterMonth");
const filterDay = document.getElementById("filterDay");
const filterYear = document.getElementById("filterYear");
const clearDateFilter = document.getElementById("clearDateFilter");
const exportLogsBtn = document.getElementById("exportLogsBtn");

async function fetchLoginLogs() {
    try {
        const response = await fetch('/api/admin/logs');
        if (!response.ok) throw new Error('Failed to fetch logs');
        const data = await response.json();
        allLogs = data.logs || [];
        renderLogTable(allLogs);
    } catch (e) {
        console.error("Error fetching logs:", e);
        showNotification("Failed to load logs.", 'error');
    }
}

// Export Button Logic
if (exportLogsBtn) {
    exportLogsBtn.addEventListener("click", () => {
        if (!currentFilteredLogs || currentFilteredLogs.length === 0) {
            showNotification("No logs to export.", "warning");
            return;
        }

        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentFilteredLogs, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", `login_logs_archive_${new Date().getTime()}.json`);
        document.body.appendChild(downloadAnchorNode); // required for firefox
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
        showNotification(`Archived ${currentFilteredLogs.length} logs successfully!`);
    });
}

// Reset Logs Logic (New)
const resetLogsBtn = document.getElementById("resetLogsBtn");
if (resetLogsBtn) {
    resetLogsBtn.addEventListener("click", async () => {
        if (confirm("WARNING: Are you sure you want to DELETE ALL log records? This cannot be undone.")) {
            try {
                const response = await fetch('/api/admin/logs', {
                    method: 'DELETE'
                });
                const data = await response.json();

                if (response.ok) {
                    showNotification(data.message, 'success');
                    fetchLoginLogs(); // Refresh table (will be empty)
                } else {
                    showNotification("Failed to reset logs.", 'error');
                }
            } catch (e) {
                console.error("Error resetting logs:", e);
                showNotification("Error resetting logs.", 'error');
            }
        }
    });
}

// Search Logic
const logSearchInput = document.getElementById('logSearchInput');
if (logSearchInput) {
    logSearchInput.addEventListener('input', () => renderLogTable(allLogs));
}

// Attach listeners to filters
[filterMonth, filterDay, filterYear].forEach(el => {
    if (el) el.addEventListener("input", () => renderLogTable(allLogs));
});

if (clearDateFilter) {
    clearDateFilter.addEventListener("click", () => {
        if (filterMonth) filterMonth.value = "";
        if (filterDay) filterDay.value = "";
        if (filterYear) filterYear.value = "";
        renderLogTable(allLogs);
    });
}

function renderLogTable(logs) {
    if (!logTableBody) return;
    logTableBody.innerHTML = '';

    // 1. Text Filter
    const filterTerm = logSearchInput ? logSearchInput.value.toLowerCase() : "";
    let filteredLogs = logs;

    if (filterTerm) {
        filteredLogs = logs.filter(log =>
            log.username.toLowerCase().includes(filterTerm) ||
            log.role.toLowerCase().includes(filterTerm)
        );
    }

    // 2. Date Filter
    const m = filterMonth ? parseInt(filterMonth.value) : null;
    const d = filterDay ? parseInt(filterDay.value) : null;
    const y = filterYear ? parseInt(filterYear.value) : null;

    if (m || d || y) {
        filteredLogs = filteredLogs.filter(log => {
            const date = new Date(log.login_time || log.timestamp);
            if (isNaN(date.getTime())) return false; // Invalid date

            const matchesMonth = m ? (date.getMonth() + 1) === m : true;
            const matchesDay = d ? date.getDate() === d : true;
            const matchesYear = y ? date.getFullYear() === y : true;

            return matchesMonth && matchesDay && matchesYear;
        });
    }

    currentFilteredLogs = filteredLogs; // Update global for export

    // Update count
    const logCountEl = document.getElementById('logCount');
    if (logCountEl) logCountEl.textContent = filteredLogs.length;

    filteredLogs.forEach(log => {
        const row = logTableBody.insertRow();
        const loginDateObj = new Date(log.login_time || log.timestamp);
        const loginStr = formatDateTime(loginDateObj);

        let logoutStr = '-';
        let durationStr = '-';
        let statusHtml = '';

        if (log.logout_time) {
            const logoutDateObj = new Date(log.logout_time);
            logoutStr = formatDateTime(logoutDateObj);
            statusHtml = '<span class="badge offline">Offline</span>';

            // Calculate Duration
            const diffMs = logoutDateObj - loginDateObj;
            durationStr = formatDuration(diffMs);
        } else {
            // Check if session is arguably "stale" (e.g., > 24 hours old)
            // This fixes "forever online" records
            const now = new Date();
            const hoursDiff = (now - loginDateObj) / (1000 * 60 * 60);

            if (hoursDiff > 24) {
                statusHtml = '<span class="badge offline" style="background:#4a4a4a; color:#ccc; border:1px solid #666;">Expired</span>';
                durationStr = formatDuration(now - loginDateObj) + " (Timeout)";
            } else {
                statusHtml = '<span class="badge online">● Online</span>';
                durationStr = formatDuration(now - loginDateObj) + " (Active)";
            }
        }

        row.innerHTML = `
            <td>${statusHtml}</td>
            <td style="font-weight:bold;">${log.username}</td>
            <td style="text-transform: capitalize;">${log.role}</td>
            <td>${loginStr}</td>
            <td>${logoutStr}</td>
            <td style="color: var(--accent);">${durationStr}</td>
        `;
    });
}

function formatDateTime(date) {
    if (isNaN(date.getTime())) return "Invalid Date";
    return date.toLocaleString('en-US', {
        month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true
    });
}

function formatDuration(ms) {
    if (ms < 0) return "0m";
    const minutes = Math.floor(ms / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    return `${minutes}m`;
}

// =====================================
// DEPT VIEW SWITCHER (SIDEBAR)
// =====================================
const adminViewDept = document.getElementById("adminViewDept");
if (adminViewDept) {
    adminViewDept.addEventListener("change", (e) => {
        const dept = e.target.value;
        if (dept) {
            // Play Animation: Zoom In + Fade Out (Portal Effect)
            document.body.style.transition = "transform 0.6s cubic-bezier(0.7, 0, 0.3, 1), opacity 0.6s ease-in";
            document.body.style.transform = "scale(1.5)";
            document.body.style.opacity = "0";

            setTimeout(() => {
                // Set credentials to simulate department login
                localStorage.setItem("currentDepartment", dept);
                localStorage.setItem("department-logged-in", "true");

                // CRITICAL VALIDATION FLAG: Tells department.html to show "Back to Admin"
                localStorage.setItem("admin-viewing-mode", "true");

                // Redirect
                window.location.href = "department.html";
            }, 600);
        }
    });
}

// =====================================
// NOTIFICATIONS & UTILS
// =====================================
function showNotification(message, type = 'success') {
    const notif = document.getElementById("notification");
    if (!notif) return;

    notif.textContent = message;
    notif.className = `notification ${type}`;
    notif.classList.remove("hidden");
    notif.style.opacity = "1";

    setTimeout(() => {
        notif.style.opacity = "0";
        setTimeout(() => notif.classList.add("hidden"), 400);
    }, 2500);
}

function updateNotificationAndModalButtons() {
    const isDark = document.body.classList.contains("dark-theme");
    const notif = document.getElementById("notification");
    if (notif) notif.style.color = isDark ? "#fff" : "#000";
    document.querySelectorAll(".modal button, .modal-action").forEach(btn => {
        btn.style.color = isDark ? "#fff" : "#000";
    });
}

// =====================================
// SOUND SETTINGS LOGIC
// =====================================
const saveAllSoundsBtn = document.getElementById('saveAllSoundsBtn');

// Helper: Toggle panel visibility within a group
function toggleGroupPanel(group) {
    if (!group) return;
    const key = group.getAttribute('data-key');
    const checkedRadio = group.querySelector(`input[name="${key}_choice"]:checked`);
    const customPanel = group.querySelector('.custom-panel');

    if (customPanel && checkedRadio) {
        customPanel.style.display = checkedRadio.value === 'custom' ? 'block' : 'none';
        if (checkedRadio.value === 'custom') customPanel.classList.add('fade-in');
    }
}

// Attach listeners to all groups
document.querySelectorAll('.sound-group').forEach(group => {
    // Radio Change
    const radios = group.querySelectorAll('input[type="radio"]');
    radios.forEach(r => {
        r.addEventListener('change', () => toggleGroupPanel(group));
    });

    // Test Button
    const testBtn = group.querySelector('.test-btn');
    if (testBtn) {
        testBtn.addEventListener('click', () => {
            const key = group.getAttribute('data-key');
            const choice = group.querySelector(`input[name="${key}_choice"]:checked`).value;
            const fileInput = group.querySelector('.sound-upload');

            if (choice === 'default') {
                playDefaultSoundGeneric(key);
            } else {
                // Try playing uploaded file immediately
                if (fileInput && fileInput.files.length > 0) {
                    const file = fileInput.files[0];
                    const url = URL.createObjectURL(file);
                    new Audio(url).play();
                } else {
                    // Fallback to stored
                    const stored = localStorage.getItem(`soundData_${key}`);
                    if (stored) {
                        new Audio(stored).play();
                    } else {
                        showNotification("No custom sound uploaded.", 'warning');
                    }
                }
            }
        });
    }
});

// SAVE ALL
if (saveAllSoundsBtn) {
    saveAllSoundsBtn.addEventListener('click', () => {
        const groups = document.querySelectorAll('.sound-group');
        let successCount = 0;

        groups.forEach(group => {
            const key = group.getAttribute('data-key');
            const choice = group.querySelector(`input[name="${key}_choice"]:checked`).value;
            const fileInput = group.querySelector('.sound-upload');

            localStorage.setItem(`soundPref_${key}`, choice);

            if (choice === 'custom' && fileInput.files.length > 0) {
                const file = fileInput.files[0];
                if (file.size > 2000000) {
                    showNotification(`File for ${key} too large!`, 'error');
                    return;
                }
                const reader = new FileReader();
                reader.onload = function (e) {
                    localStorage.setItem(`soundData_${key}`, e.target.result);
                };
                reader.readAsDataURL(file);
            } else if (choice === 'default') {
                // Maybe clear custom data to save space? Optional.
                // localStorage.removeItem(`soundData_${key}`);
            }
            successCount++;
        });

        if (successCount > 0) showNotification("All sound settings saved!", 'success');
    });
}

// Load Preferences on Start
function loadSoundPreferences() {
    document.querySelectorAll('.sound-group').forEach(group => {
        const key = group.getAttribute('data-key');
        const pref = localStorage.getItem(`soundPref_${key}`) || 'default';
        const radio = group.querySelector(`input[value="${pref}"]`);
        if (radio) radio.checked = true;
        toggleGroupPanel(group);
    });
}

// =====================================
// SOUND PLAYBACK HELPERS
// =====================================

function playAdminActionSound() {
    playSoundByKey('adminAction');
}

function playSoundByKey(key) {
    const pref = localStorage.getItem(`soundPref_${key}`) || 'default';
    if (pref === 'custom') {
        const stored = localStorage.getItem(`soundData_${key}`);
        if (stored) {
            new Audio(stored).play().catch(e => console.warn(e));
        } else {
            playDefaultSoundGeneric(key);
        }
    } else {
        playDefaultSoundGeneric(key);
    }
}

function playDefaultSoundGeneric(key) {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;

        if (key === 'adminAction') {
            // Blip
            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
            osc.start();
            osc.stop(now + 0.2);
        } else if (key === 'loginSuccess') {
            // Success Chime
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.linearRampToValueAtTime(600, now + 0.1);
            osc.frequency.linearRampToValueAtTime(1000, now + 0.3);
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.2, now + 0.1);
            gain.gain.linearRampToValueAtTime(0, now + 0.6);
            osc.start();
            osc.stop(now + 0.6);
        } else if (key === 'forgotPass') {
            // Alert
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.linearRampToValueAtTime(150, now + 0.2);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.3);
            osc.start();
            osc.stop(now + 0.3);
        } else if (key === 'typingSound') {
            // Click
            osc.type = 'square';
            osc.frequency.setValueAtTime(800, now);
            gain.gain.setValueAtTime(0.02, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            osc.start();
            osc.stop(now + 0.05);
        } else {
            // Default fallback
            osc.start();
            osc.stop(now + 0.1);
        }
    } catch (e) {
        console.warn("Audio error", e);
    }
}

// Updated Play Function to use Preference
function playAdminActionSound() {
    const pref = localStorage.getItem('adminSoundPreference') || 'default';
    if (pref === 'custom') {
        const stored = localStorage.getItem('adminCustomSoundData');
        if (stored) {
            try {
                new Audio(stored).play();
            } catch (e) { console.warn("Custom sound error", e); }
        } else {
            playDefaultSound(); // Fallback
        }
    } else {
        playDefaultSound();
    }
}

function playDefaultSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);

        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.2);
    } catch (e) {
        console.warn("Audio error", e);
    }
}

// INITIALIZATION
document.addEventListener("DOMContentLoaded", () => {
    createArchiveChart();
    fetchAccountData();
    loadSoundPreferences(); // Load saved sound settings

    // Set default page
    const homeLink = document.querySelector('.navLink[data-page="homePage"]');
    if (homeLink) homeLink.click();
});

// =====================================
// BACKUP & RESTORE LOGIC
// =====================================
const backupDeptBtn = document.querySelector("#backupDeptBtn button");
const backupAdminBtn = document.querySelector("#backupAdminBtn button");
const backupAllBtn = document.querySelector("#backupAllBtn button");

const restoreDeptBtn = document.getElementById("restoreDeptBtn");
const restoreAdminBtn = document.getElementById("restoreAdminBtn");
const restoreAllBtn = document.getElementById("restoreAllBtn");

function triggerBackup(type) {
    playAdminActionSound();
    const link = document.createElement('a');
    link.href = `/api/admin/backup?type=${type}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification(`Downloading ${type} backup...`, 'success');
}

async function triggerRestore(type, fileInputId) {
    const fileInput = document.getElementById(fileInputId);
    if (!fileInput || fileInput.files.length === 0) {
        showNotification("Please select a valid JSON backup file.", "warning");
        return;
    }

    if (!confirm("WARNING: This will overwrite existing data. Continue?")) return;

    const file = fileInput.files[0];
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    playAdminActionSound();
    showNotification("Restoring data...", "success"); // Optimistic UI

    try {
        const response = await fetch('/api/admin/restore', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();

        if (response.ok) {
            showNotification(data.message, 'success');
            setTimeout(() => location.reload(), 1500); // Reload to reflect changes
        } else {
            showNotification(data.message, 'error');
        }
    } catch (e) {
        console.error(e);
        showNotification("Restore failed. Check console.", 'error');
    }
}

// Attach Listeners
if (backupDeptBtn) backupDeptBtn.addEventListener("click", () => triggerBackup('dept'));
if (backupAdminBtn) backupAdminBtn.addEventListener("click", () => triggerBackup('admin'));
if (backupAllBtn) backupAllBtn.addEventListener("click", () => triggerBackup('all'));

if (restoreDeptBtn) restoreDeptBtn.addEventListener("click", () => triggerRestore('dept', 'restoreDeptFile'));
if (restoreAdminBtn) restoreAdminBtn.addEventListener("click", () => triggerRestore('admin', 'restoreAdminFile'));
if (restoreAllBtn) restoreAllBtn.addEventListener("click", () => triggerRestore('all', 'restoreAllFile'));