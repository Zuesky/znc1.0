// =====================================
// FULL JS: THEME, NAV, LOGIN, AND ULTRA-SMOOTH BACKGROUND
// Entire system optimized for 60FPS smoothness
// =====================================

// ---------- BASIC DOM / THEME / NAV ----------
const container = document.getElementById("container");
const adminContainer = document.getElementById("adminContainer");
const themeToggle = document.getElementById("themeToggle");
const body = document.body;

// Theme
let currentTheme = localStorage.getItem("theme") || "dark";
setTheme(currentTheme);

themeToggle && themeToggle.addEventListener("click", () => {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    setTheme(currentTheme);
    localStorage.setItem("theme", currentTheme);
});

function setTheme(theme) {
    body.classList.toggle("light-theme", theme === "light");
    body.classList.toggle("dark-theme", theme === "dark");
    if (themeToggle) themeToggle.textContent = theme === "light" ? "☀️" : "🌙";
    // NOTE: This call is important for pages other than index.html
    if (typeof updateThemeStyles === 'function') {
        updateThemeStyles(theme);
    }
}

// Fade page
window.addEventListener("DOMContentLoaded", () => {
    document.body.style.opacity = "0";
    document.body.style.transition = "opacity 0.5s ease";
    setTimeout(() => document.body.style.opacity = "1", 50);
});

// Page transitions
function fadeOutIn(hideEl, showEl) {
    if (!hideEl || !showEl) return;
    hideEl.classList.add("hide");
    // Ensure all children elements are also faded
    hideEl.querySelectorAll("h1, input, button, a").forEach(el => el.classList.add("hide"));

    setTimeout(() => {
        hideEl.style.display = "none";
        showEl.style.display = "flex";

        setTimeout(() => {
            showEl.classList.remove("hide");
            showEl.querySelectorAll("h1, input, button, a").forEach(el => el.classList.remove("hide"));
        }, 40);
    }, 420);
}

const goAdmin = document.getElementById("goAdmin");
const goDepartment = document.getElementById("goDepartment");

function playBubblePopSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const oscillators = [];

        // Create multiple sine waves for a "wet" bubble sound
        [400, 600, 1000].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            // Quick frequency slide up = "pop"
            osc.frequency.exponentialRampToValueAtTime(freq * 2.5, ctx.currentTime + 0.1);

            gain.gain.setValueAtTime(0.3 / (i + 1), ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.15);
        });

    } catch (e) {
        console.warn("Audio error", e);
    }
}

if (goAdmin) goAdmin.onclick = () => {
    playBubblePopSound();
    fadeOutIn(container, adminContainer);
};
if (goDepartment) goDepartment.onclick = () => {
    playBubblePopSound();
    fadeOutIn(adminContainer, container);
};


// ===========================================
// GLOBAL KEYBOARD HANDLERS
// ===========================================
document.addEventListener("keydown", (e) => {
    // 1. ENTER KEY: Trigger Login
    if (e.key === "Enter") {
        const active = document.activeElement;
        const isInteractive = active.tagName === 'BUTTON' || active.tagName === 'A';

        if (!isInteractive) {
            const isAdminVisible = adminContainer &&
                window.getComputedStyle(adminContainer).display !== 'none' &&
                !adminContainer.classList.contains('hide');

            const isDeptVisible = container &&
                window.getComputedStyle(container).display !== 'none' &&
                !container.classList.contains('hide');

            if (isAdminVisible && adminLoginBtn) {
                e.preventDefault();
                adminLoginBtn.click();
            } else if (isDeptVisible && deptLoginBtn) {
                e.preventDefault();
                deptLoginBtn.click();
            }
        }
    }

    // 2. CTRL KEY: Switch Between Admin / Department
    if (e.key === "Control") {
        const isAdminVisible = adminContainer &&
            window.getComputedStyle(adminContainer).display !== 'none' &&
            !adminContainer.classList.contains('hide');

        const isDeptVisible = container &&
            window.getComputedStyle(container).display !== 'none' &&
            !container.classList.contains('hide');

        if (isAdminVisible) {
            // Already on Admin -> Switch to Dept
            if (goDepartment) goDepartment.click();
        } else if (isDeptVisible) {
            // Already on Dept -> Switch to Admin
            if (goAdmin) goAdmin.click();
        }
    }
});


// ===========================================
// BACKEND-CONNECTED LOGIN (REPLACES OLD HARDCODED LOGIC)
// ===========================================

// --- Admin Login ---
const adminLoginBtn = document.getElementById("adminLogin");
const adminNameInput = adminContainer ? adminContainer.querySelector("input[type='text']") : null;
const adminPassInput = adminContainer ? adminContainer.querySelector("input[type='password']") : null;



if (adminLoginBtn) {
    adminLoginBtn.addEventListener("click", async () => {
        const username = adminNameInput.value.trim();
        const password = adminPassInput.value.trim();

        if (!username || !password) {
            playWarningSound();
            showCenterNotification("Please fill in all fields.");
            return;
        }

        // --- ANIMATION START ---
        const originalText = adminLoginBtn.innerHTML;
        adminLoginBtn.innerHTML = '<span class="login-spinner"></span> Authenticating...';
        adminLoginBtn.classList.add('btn-loading');

        try {
            // POST request to the Flask API's admin login endpoint
            const response = await fetch('/api/login/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Successful Admin login
                triggerLoginSuccessSound(); // PLAY SOUND
                adminLoginBtn.innerHTML = '✔ Access Granted';
                adminLoginBtn.style.background = '#00e676'; // Success Green
                adminLoginBtn.style.borderColor = '#00e676';
                adminLoginBtn.style.boxShadow = '0 0 30px #00e676';

                localStorage.setItem("admin-logged-in", "true");
                localStorage.setItem("admin-session-id", data.session_id);
                setTimeout(() => window.location.href = data.redirect || "adminhome.html", 800); // Slight delay to see success
            } else {
                playWarningSound();
                showCenterNotification(data.message || "Invalid Admin credentials! User/Password incorrect.");
                // Reset Button
                adminLoginBtn.innerHTML = originalText;
                adminLoginBtn.classList.remove('btn-loading');
            }
        } catch (error) {
            console.error('Admin Login failed:', error);
            playWarningSound();
            showCenterNotification("Login failed. Check server connection.");
            // Reset Button
            adminLoginBtn.innerHTML = originalText;
            adminLoginBtn.classList.remove('btn-loading');
        }
    });
}


// --- Department Login ---
const deptLoginBtn = document.getElementById("deptLogin");
const deptUserInput = container ? container.querySelector("input[type='text']") : null;
const deptPassInput = container ? container.querySelector("input[type='password']") : null;



if (deptLoginBtn) {
    deptLoginBtn.addEventListener("click", async () => {
        const username = deptUserInput.value.trim();
        const password = deptPassInput.value.trim();

        if (!username || !password) {
            playWarningSound();
            showCenterNotification("Please fill in all fields.");
            return;
        }

        // --- ANIMATION START ---
        const originalText = deptLoginBtn.innerHTML;
        deptLoginBtn.innerHTML = '<span class="login-spinner"></span> Authenticating...';
        deptLoginBtn.classList.add('btn-loading');

        try {
            // POST request to the Flask API's department login endpoint
            const response = await fetch('/api/login/department', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Successful Department login: Save department name and redirect
                triggerLoginSuccessSound(); // PLAY SOUND
                deptLoginBtn.innerHTML = '✔ Success';
                deptLoginBtn.style.background = '#00e676'; // Success Green
                deptLoginBtn.style.borderColor = '#00e676';
                deptLoginBtn.style.boxShadow = '0 0 30px #00e676';

                localStorage.setItem("currentDepartment", data.department); // Store dept name for dept dashboard
                localStorage.setItem("department-logged-in", "true");
                localStorage.setItem("dept-session-id", data.session_id);
                setTimeout(() => window.location.href = data.redirect || "department.html", 800);
            } else {
                playWarningSound();
                showCenterNotification(data.message || "Invalid Department credentials! User/Password incorrect.");
                // Reset Button
                deptLoginBtn.innerHTML = originalText;
                deptLoginBtn.classList.remove('btn-loading');
            }
        } catch (error) {
            console.error('Department Login failed:', error);
            playWarningSound();
            showCenterNotification("Login failed. Check server connection.");
            // Reset Button
            deptLoginBtn.innerHTML = originalText;
            deptLoginBtn.classList.remove('btn-loading');
        }
    });
}

// --- Password Toggle ---
const togglePassword = document.getElementById('togglePassword');
const deptPassword = document.getElementById('deptPassword');

if (togglePassword && deptPassword) {
    togglePassword.addEventListener('click', function () {
        // Toggle attribute
        const type = deptPassword.getAttribute('type') === 'password' ? 'text' : 'password';
        deptPassword.setAttribute('type', type);

        // Toggle icon
        this.textContent = type === 'password' ? '👁️' : '❌';
    });
}

// --- FORGOT PASSWORD ---
const forgotLink = document.getElementById("forgot");
if (forgotLink) {
    forgotLink.addEventListener("click", (e) => {
        e.preventDefault();
        playSoundByKey('forgotPass', playCyberNotificationSound);
        showCenterNotification("If you like to forgot your accout, Please contact the admin immediately.", 8000);
    });
}


function playCyberNotificationSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        // Ship Horn Upgrade: Two detuned oscillators for a richer, massive sound
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        // Deep Foghorn settings
        osc1.type = 'sawtooth';
        osc1.frequency.value = 65; // Low bass

        osc2.type = 'sawtooth';
        osc2.frequency.value = 67; // Slightly detuned for chorus effect

        // Filter to remove harshness (muffled horn sound)
        filter.type = 'lowpass';
        filter.frequency.value = 300;

        // Connect graph
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        // Heavy envelope
        const now = ctx.currentTime;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.4, now + 0.1); // Attack
        gain.gain.linearRampToValueAtTime(0.3, now + 1.2); // Sustain
        gain.gain.exponentialRampToValueAtTime(0.01, now + 2.0); // Release

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 2.0);
        osc2.stop(now + 2.0);

    } catch (e) {
        console.warn("Audio error", e);
    }
}

function playWarningSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        // Warning Buzzer: Sawtooth wave with pitch drop
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        // Start at 150Hz and drop to 100Hz quickly
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(100, ctx.currentTime + 0.4);

        // Volume envelope: start sounding, then fade out
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.4);

    } catch (e) {
        console.warn("Audio error", e);
    }
}

function showCenterNotification(message, duration = 5000) {
    let notif = document.getElementById("center-notification");
    if (!notif) {
        notif = document.createElement("div");
        notif.id = "center-notification";
        notif.style.position = "fixed";
        notif.style.top = "50%";
        notif.style.left = "50%";
        notif.style.transform = "translate(-50%, -50%)";
        notif.style.background = "rgba(0, 0, 0, 0.9)";
        notif.style.color = "#fff";
        notif.style.padding = "20px 40px";
        notif.style.borderRadius = "12px";
        notif.style.border = "2px solid #7a00ff";
        notif.style.boxShadow = "0 0 30px rgba(122, 0, 255, 0.6)";
        notif.style.zIndex = "10000";
        notif.style.fontSize = "1.2rem";
        notif.style.textAlign = "center";
        notif.style.pointerEvents = "none";
        notif.style.opacity = "0";
        notif.style.transition = "opacity 0.4s ease";
        document.body.appendChild(notif);
    }

    notif.textContent = message;
    // Trigger reflow
    void notif.offsetWidth;
    notif.style.opacity = "1";

    setTimeout(() => {
        notif.style.opacity = "0";
    }, duration);
}


// ---------- CANVAS BACKGROUND ----------
// ... (Your existing, unchanged canvas/particle animation code follows) ...
// ===========================================
// SOUND CONFIGURATION (SYSTEM WIDE)
// ===========================================
let globalSoundConfig = {};

async function loadSoundConfiguration() {
    try {
        const response = await fetch('/api/sounds/config');
        if (response.ok) {
            globalSoundConfig = await response.json();
            console.log("Sound config loaded:", globalSoundConfig);
        }
    } catch (e) {
        console.warn("Could not load sound config", e);
    }
}

// Global Sound Player
function playSoundByKey(key, fallbackFn) {
    const setting = globalSoundConfig[key];
    if (setting && setting.type === 'custom' && setting.file) {
        new Audio(setting.file).play().catch(e => {
            console.warn(`Custom sound ${key} failed.`, e);
            if (fallbackFn) fallbackFn();
        });
    } else {
        if (fallbackFn) fallbackFn();
    }
}

// Load on start
loadSoundConfiguration();

// ---------- CANVAS BACKGROUND ----------
// ... (Your existing, unchanged canvas/particle animation code follows) ...
const canvas = document.getElementById("particles");

if (!canvas) {
    console.warn("Canvas#particles not found.");
} else {
    // ... Canvas logic ...
    // (Rest of the canvas code is preserved effectively by replacing the end block)
    const ctx = canvas.getContext("2d", { alpha: true });

    function fitCanvas() {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = "100vw";
        canvas.style.height = "100vh";
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fitCanvas();
    window.addEventListener("resize", fitCanvas);

    let backgroundMode = localStorage.getItem("bgMode") || "full"; // "full" or "glass"

    // ---------- LIQUID BLOBS ----------
    const blobs = [];
    // Reduced count for optimization
    for (let i = 0; i < 12; i++) {
        blobs.push({
            x: Math.random() * innerWidth,
            y: Math.random() * innerHeight,
            r: Math.random() * 80 + 40,
            vx: (Math.random() - 0.5) * 0.25,
            vy: (Math.random() - 0.5) * 0.25,
            hue: Math.random() * 360,
            sat: 60 + Math.random() * 20,
            light: 55 + Math.random() * 20,
            alpha: 0.25 + Math.random() * 0.2
        });
    }

    // ---------- FLOATING BUBBLES ----------
    const bubbles = [];
    // Reduced count
    for (let i = 0; i < 30; i++) {
        bubbles.push({
            x: Math.random() * innerWidth,
            y: Math.random() * innerHeight,
            r: Math.random() * 12 + 4,
            vy: 0.1 + Math.random() * 0.5,
            vx: (Math.random() - 0.5) * 0.1,
            opacity: 0.1 + Math.random() * 0.25,
            phase: Math.random() * Math.PI * 2
        });
    }

    // ---------- PARTICLES (snow + circles + moon + lightning) ----------
    const particles = [];
    const colors = ["#a200ff", "#d8f68d", "#00ffff"];

    // Reduced count
    for (let i = 0; i < 50; i++) {
        particles.push({
            type: "circle",
            x: Math.random() * innerWidth,
            y: Math.random() * innerHeight,
            s: Math.random() * 2 + 1,
            v: 0.15 + Math.random() * 1,
            color: colors[Math.floor(Math.random() * 3)]
        });
    }

    // Reduced count
    for (let i = 0; i < 15; i++) {
        particles.push({
            type: "snow",
            x: Math.random() * innerWidth,
            y: Math.random() * innerHeight,
            s: Math.random() * 10 + 8,
            v: 0.1 + Math.random() * 0.4
        });
    }

    for (let i = 0; i < 3; i++) {
        particles.push({
            type: "moon",
            x: Math.random() * innerWidth,
            y: Math.random() * innerHeight,
            s: Math.random() * 24 + 18,
            v: 0.04 + Math.random() * 0.2,
            hue: 40 + Math.random() * 40
        });
    }

    for (let i = 0; i < 5; i++) {
        particles.push({
            type: "lightning",
            x: Math.random() * innerWidth,
            y: Math.random() * innerHeight,
            s: Math.random() * 16 + 12,
            v: 0.15 + Math.random() * 0.5
        });
    }

    // ---------- ULTRA-SMOOTH ANIMATION ----------
    let last = 0;

    function animate(t) {
        const dt = Math.min(32, t - last);
        last = t;

        const w = innerWidth;
        const h = innerHeight;

        ctx.clearRect(0, 0, w, h);

        // Background shade
        ctx.fillStyle =
            currentTheme === "dark" ?
                "rgba(10,10,18,0.28)" :
                "rgba(255,255,255,0.25)";
        ctx.fillRect(0, 0, w, h);

        // ---------- SMOOTH BLOBS (No Filter for Performance) ----------
        // Removed ctx.filter and composite operations for speed
        blobs.forEach(b => {
            // Soft gradient to simulate blur without cost
            const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
            grad.addColorStop(0, `hsla(${b.hue}, ${b.sat}%, ${b.light}%, ${b.alpha})`);
            grad.addColorStop(1, "rgba(0,0,0,0)");

            ctx.beginPath();
            ctx.fillStyle = grad;
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();

            // smoother flow
            b.x += b.vx * (dt * 0.05);
            b.y += b.vy * (dt * 0.05);

            b.x += Math.sin(t * 0.00025 + b.hue) * 0.04;
            b.y += Math.cos(t * 0.00018 + b.hue) * 0.04;

            if (b.x < -200) b.x = w + 150;
            if (b.x > w + 200) b.x = -150;
            if (b.y < -200) b.y = h + 150;
            if (b.y > h + 200) b.y = -150;
        });

        const isFull = backgroundMode === "full";

        // ---------- PARTICLES ----------
        particles.forEach(p => {
            if (p.type === "circle") {
                ctx.globalAlpha = isFull ? 0.9 : 0.3;
                ctx.beginPath();
                ctx.fillStyle = p.color;
                ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;

                p.y += p.v * (dt * 0.04);
                if (p.y > h) {
                    p.y = -10;
                    p.x = Math.random() * w;
                }

            } else if (p.type === "snow") {
                ctx.font = `${p.s}px Arial`;
                ctx.globalAlpha = isFull ? 0.9 : 0.25;
                ctx.fillStyle = "#ffffff";
                ctx.fillText("❄", p.x, p.y);
                ctx.globalAlpha = 1;

                p.y += p.v * (dt * 0.035);
                p.x += Math.sin(t * 0.0004 + p.s) * 0.25;

                if (p.y > h) {
                    p.y = -20;
                    p.x = Math.random() * w;
                }

            } else if (p.type === "moon") {
                ctx.font = `${p.s}px Arial`;
                ctx.globalAlpha = isFull ? 0.95 : 0.45;
                ctx.fillStyle = `hsl(${p.hue}, 60%, 75%)`;
                ctx.fillText("🌓", p.x, p.y);
                ctx.globalAlpha = 1;

                p.y += p.v * (dt * 0.025);
                if (p.y > h) {
                    p.y = -40;
                    p.x = Math.random() * w;
                }

            } else if (p.type === "lightning" && isFull) {
                ctx.font = `${p.s}px Arial`;
                ctx.fillStyle = "#fff9c4";
                ctx.fillText("⚡", p.x, p.y);

                p.y += p.v * (dt * 0.04);
                if (p.y > h) {
                    p.y = -30;
                    p.x = Math.random() * w;
                }
            }
        });

        // ---------- SMOOTH BUBBLES ----------
        bubbles.forEach(b => {
            b.phase += 0.0035 * dt;
            b.x += Math.sin(b.phase) * 0.4;
            b.y -= b.vy * (dt * 0.04);

            if (b.y < -20) {
                b.y = h + 20;
                b.x = Math.random() * w;
            }

            ctx.globalAlpha = b.opacity;
            ctx.lineWidth = 1 + b.r / 15;
            ctx.strokeStyle = `rgba(255,255,255,${b.opacity})`;

            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.stroke();

            // highlight
            ctx.beginPath();
            ctx.fillStyle = `rgba(255,255,255,${b.opacity * 0.9})`;
            ctx.arc(b.x - b.r / 3, b.y - b.r / 3, b.r / 3, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 1;
        });

        requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);

    // Mode toggle export
    window.setBackgroundMode = function (mode) {
        if (mode === "full" || mode === "glass") {
            backgroundMode = mode;
            localStorage.setItem("bgMode", mode);
        }
    };

    window.__bgState = {
        mode: () => backgroundMode,
        setMode: window.setBackgroundMode
    };
}

// --------------------------------------------------------
// PLAYBACK TRIGGERS (Updated to use playSoundByKey)
// --------------------------------------------------------

function triggerLoginSuccessSound() {
    playSoundByKey('loginSuccess', () => {
        // Fallback: Success Chime
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(400, ctx.currentTime);
            osc.frequency.linearRampToValueAtTime(1000, ctx.currentTime + 0.3);
            gain.gain.setValueAtTime(0, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.1);
            gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
            osc.start();
            osc.stop(ctx.currentTime + 0.6);
        } catch (e) { }
    });
}

// TYPING SOUNDS
document.addEventListener('keydown', (e) => {
    // Only play if interacting with inputs and key is character
    if (e.target.tagName === 'INPUT' && e.key.length === 1) {
        playSoundByKey('typingSound', () => {
            // Fallback soft click
            try {
                const ctx = new (window.AudioContext || window.webkitAudioContext)();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.type = 'square';
                osc.frequency.setValueAtTime(800, ctx.currentTime);
                gain.gain.setValueAtTime(0.01, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
                osc.start();
                osc.stop(ctx.currentTime + 0.05);
            } catch (e) { }
        });
    }
});