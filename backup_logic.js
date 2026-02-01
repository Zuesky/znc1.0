
// =====================================
// BACKUP LOGIC
// =====================================
const backupSelect = document.getElementById("backupSelect");
const backupDeptBtn = document.querySelector("#backupDeptBtn button");
const backupAdminBtn = document.querySelector("#backupAdminBtn button");
const backupAllBtn = document.querySelector("#backupAllBtn button");

function triggerBackup(type) {
    if (!type) return;

    // Play sound if configured
    playAdminActionSound();

    // Trigger download
    // Using iframe or window.location for file download to avoid replacing page
    const link = document.createElement('a');
    link.href = `/api/admin/backup?type=${type}`;
    link.download = ''; // Browser handles filename from header
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showNotification(`Downloading ${type} backup...`, 'success');
}

if (backupSelect) {
    backupSelect.addEventListener("change", (e) => {
        const type = e.target.value;
        if (type) {
            triggerBackup(type);
            e.target.value = ""; // Reset to default
        }
    });
}

if (backupDeptBtn) {
    backupDeptBtn.addEventListener("click", () => triggerBackup('dept'));
}

if (backupAdminBtn) {
    backupAdminBtn.addEventListener("click", () => triggerBackup('admin'));
}

if (backupAllBtn) {
    backupAllBtn.addEventListener("click", () => triggerBackup('all'));
}
