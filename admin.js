import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// 1. FIREBASE CONFIG
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyD7CuoqYPykquvWUkksThUZSh9AeoOtUPU",
    authDomain: "gadget-kade.firebaseapp.com",
    projectId: "gadget-kade",
    storageBucket: "gadget-kade.firebasestorage.app",
    messagingSenderId: "995407570655",
    appId: "1:995407570655:web:27ca2e0b2515ea5e54eb6a",
    measurementId: "G-L0SS9VFVBM"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let products = [];

// XSS ආරක්ෂාව සඳහා HTML Escape Function
function escapeHtml(str = "") {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// HTTPS Image URL Validation
function isSafeImageUrl(url) {
    try {
        const parsed = new URL(url);
        return parsed.protocol === "https:";
    } catch {
        return false;
    }
}

function formatImageUrl(url) {
    const fallback = "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=200&q=80";
    if (!url) return fallback;
    let finalUrl = url.trim();
    if (finalUrl.includes("drive.google.com")) {
        const match = finalUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || finalUrl.match(/id=([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
            finalUrl = `https://lh3.googleusercontent.com/d/${match[1]}`;
        }
    }
    return isSafeImageUrl(finalUrl) ? finalUrl : fallback;
}

// Login Screen Banner Helper
function showAuthBanner(message, isSuccess = false) {
    const box = document.getElementById("login-error");
    if (!box) {
        alert(message);
        return;
    }
    box.textContent = message;
    box.style.background = isSuccess
        ? "rgba(0, 255, 136, 0.12)"
        : "rgba(239, 68, 68, 0.14)";
    box.style.borderColor = isSuccess
        ? "rgba(0, 255, 136, 0.45)"
        : "rgba(239, 68, 68, 0.45)";
    box.style.color = isSuccess ? "#86efac" : "#fca5a5";
    box.classList.add("show");
}

function clearAuthBanner() {
    const box = document.getElementById("login-error");
    if (!box) return;
    box.textContent = "";
    box.classList.remove("show");
}

// Initialize Dashboard Data
async function initAdmin() {
    await Promise.all([loadAdminProducts(), loadStoreSettings()]);
}

// Auth State Listener
onAuthStateChanged(auth, (user) => {
    const loginScreen = document.getElementById("admin-login-screen");
    const dashboard = document.getElementById("admin-dashboard");
    if (user) {
        clearAuthBanner();
        if (loginScreen) loginScreen.style.display = "none";
        if (dashboard) dashboard.style.display = "block";
        initAdmin();
    } else {
        if (loginScreen) loginScreen.style.display = "flex";
        if (dashboard) dashboard.style.display = "none";
    }
});

// Login with Firebase Email & Password
window.adminLogin = async function() {
    clearAuthBanner();
    const email = document.getElementById("admin-email")?.value.trim() || "";
    const pass = document.getElementById("admin-pass")?.value || "";
    if (!email || !pass) {
        const msg = "Please enter both Email and Password.";
        showAuthBanner(msg);
        throw new Error(msg);
    }
    try {
        await signInWithEmailAndPassword(auth, email, pass);
    } catch (err) {
        const friendly = err?.code === "auth/invalid-credential"
            ? "Invalid email or password."
            : (err?.message || "Login failed.");
        showAuthBanner("Login failed: " + friendly);
        throw err;
    }
};

// Send Password Reset Email via Firebase Auth
window.sendPassResetEmail = async function() {
    clearAuthBanner();
    const email = document.getElementById("admin-email")?.value.trim() || "";
    if (!email) {
        const msg = "Please enter your Admin Email in the email box first.";
        showAuthBanner(msg);
        throw new Error(msg);
    }
    try {
        await sendPasswordResetEmail(auth, email);
        showAuthBanner("Password reset link sent to your email! Check Inbox/Spam.", true);
    } catch (err) {
        const msg = "Could not send reset email: " + (err?.message || "Unknown error");
        showAuthBanner(msg);
        throw err;
    }
};

// Logout
window.adminLogout = async function() {
    await signOut(auth);
};

// Tabs
window.switchTab = function(tabId, btn) {
    document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.getElementById(tabId).classList.add("active");
    btn.classList.add("active");
};

// Load Store Settings into Form
async function loadStoreSettings() {
    try {
        const snap = await getDoc(doc(db, "settings", "storeConfig"));
        if (!snap.exists()) return;
        const s = snap.data();
        if (s.storeName) document.getElementById("set-store-name").value = s.storeName;
        if (s.tagline) document.getElementById("set-tagline").value = s.tagline;
        if (s.whatsapp) document.getElementById("set-whatsapp").value = s.whatsapp;
        if (s.email) document.getElementById("set-email").value = s.email;
        if (s.address) document.getElementById("set-address").value = s.address;
        if (s.facebook) document.getElementById("set-fb").value = s.facebook;
        if (s.instagram) document.getElementById("set-ig").value = s.instagram;
        if (s.tiktok) document.getElementById("set-tiktok").value = s.tiktok;
    } catch (err) {
        console.error("Error loading settings:", err);
    }
}

// Load Products in Admin
async function loadAdminProducts() {
    const listEl = document.getElementById("admin-product-list");
    try {
        const querySnapshot = await getDocs(collection(db, "products"));
        products = [];
        querySnapshot.forEach((d) => {
            products.push({ id: d.id, ...d.data() });
        });

        document.getElementById("total-prod-count").innerText = products.length;

        if (products.length === 0) {
            listEl.innerHTML = `<p style="color:#94a3b8;">No products in Firestore yet. Add one or click "Load 8 Sample Gadgets".</p>`;
            return;
        }

        listEl.innerHTML = products.map(p => `
            <div class="admin-prod-item">
                <div class="admin-prod-left">
                    <img src="${formatImageUrl(p.image)}" alt="${escapeHtml(p.name)}">
                    <div>
                        <h4>${escapeHtml(p.name)}</h4>
                        <small style="color:#94a3b8;">${escapeHtml(p.category)} • <strong style="color:#00ff88;">Rs. ${Number(p.price).toLocaleString()}</strong></small>
                    </div>
                </div>
                <div class="admin-prod-actions">
                    <button class="btn btn-outline btn-sm" onclick="editProduct('${escapeHtml(p.id)}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn btn-danger btn-sm" onclick="deleteProduct('${escapeHtml(p.id)}')"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `).join("");
    } catch (err) {
        listEl.innerHTML = `<p style="color:#ef4444;">Error loading products. Check Firebase Config & Firestore Rules.</p>`;
        console.error(err);
    }
}

// Add or Update Product
window.saveProduct = async function(e) {
    e.preventDefault();
    const id = document.getElementById("prod-id").value;
    const productData = {
        name: document.getElementById("prod-name").value.trim(),
        category: document.getElementById("prod-category").value,
        price: Number(document.getElementById("prod-price").value),
        oldPrice: document.getElementById("prod-old-price").value ? Number(document.getElementById("prod-old-price").value) : null,
        image: document.getElementById("prod-image").value.trim(),
        description: document.getElementById("prod-desc").value.trim(),
        updatedAt: Date.now()
    };

    const btn = document.getElementById("save-btn");
    btn.disabled = true;
    btn.innerText = "Saving...";

    try {
        if (id) {
            await updateDoc(doc(db, "products", id), productData);
            alert("Product updated successfully!");
        } else {
            await addDoc(collection(db, "products"), productData);
            alert("New gadget added!");
        }
        resetForm();
        loadAdminProducts();
    } catch (err) {
        alert("Failed to save product: " + err.message);
    } finally {
        btn.disabled = false;
        btn.innerText = "Save Product";
    }
};

window.editProduct = function(id) {
    const item = products.find(p => p.id === id);
    if (!item) return;

    document.getElementById("prod-id").value = item.id;
    document.getElementById("prod-name").value = item.name;
    document.getElementById("prod-category").value = item.category;
    document.getElementById("prod-price").value = item.price;
    document.getElementById("prod-old-price").value = item.oldPrice || "";
    document.getElementById("prod-image").value = item.image;
    document.getElementById("prod-desc").value = item.description;

    document.getElementById("form-title").innerText = "Edit Gadget";
    document.getElementById("cancel-edit-btn").style.display = "inline-flex";
};

window.resetForm = function() {
    document.getElementById("product-form").reset();
    document.getElementById("prod-id").value = "";
    document.getElementById("form-title").innerText = "Add New Gadget";
    document.getElementById("cancel-edit-btn").style.display = "none";
};

window.deleteProduct = async function(id) {
    if (!confirm("Are you sure you want to delete this gadget?")) return;
    try {
        await deleteDoc(doc(db, "products", id));
        loadAdminProducts();
    } catch (err) {
        alert("Delete failed: " + err.message);
    }
};

// Load 8 Sample Gadgets at once
window.loadSampleProducts = async function() {
    if (!confirm("Add 8 sample gadgets to Firestore?")) return;
    const samples = [
        { name: "Pro ANC Wireless Headphones", category: "Audio", price: 14500, oldPrice: 18000, image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=500&q=80", description: "Active Noise Cancellation, 40H Battery life, Bluetooth 5.3." },
        { name: "Ultra AMOLED Smart Watch", category: "Smart Watches", price: 9800, oldPrice: 12500, image: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=500&q=80", description: "Always-On AMOLED display, Bluetooth Calling, Health sensors." },
        { name: "RGB Mechanical Gaming Keyboard", category: "Gaming", price: 11200, oldPrice: 13500, image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=500&q=80", description: "Tactile switches, 18 RGB lighting modes, compact build." },
        { name: "20,000mAh 65W Fast Power Bank", category: "Accessories", price: 8900, oldPrice: 10500, image: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=500&q=80", description: "PD Fast Charging for Laptops & Phones with LED readout." },
        { name: "True Wireless ENC Earbuds", category: "Audio", price: 5400, oldPrice: 6800, image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=500&q=80", description: "Clear call noise reduction, low latency gaming mode, 30H case." },
        { name: "Ergonomic Wireless Gaming Mouse", category: "Gaming", price: 4600, oldPrice: 5500, image: "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=500&q=80", description: "Up to 16000 DPI, lightweight shell, rechargeable battery." },
        { name: "10-in-1 USB-C Hub Adapter", category: "Accessories", price: 7200, oldPrice: 8500, image: "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=500&q=80", description: "4K HDMI, USB 3.0 ports, SD/TF card reader & 100W PD pass-through." },
        { name: "Fitness & Sleep Smart Band", category: "Smart Watches", price: 6300, oldPrice: 7500, image: "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?auto=format&fit=crop&w=500&q=80", description: "Water resistant, 14-day battery, workout & sleep tracking." }
    ];

    try {
        for (const item of samples) {
            await addDoc(collection(db, "products"), item);
        }
        alert("8 Sample Gadgets added successfully!");
        loadAdminProducts();
    } catch (err) {
        alert("Error adding samples: " + err.message);
    }
};

// Save Store Settings
window.saveSettings = async function(e) {
    e.preventDefault();
    const settingsData = {
        storeName: document.getElementById("set-store-name").value.trim(),
        tagline: document.getElementById("set-tagline").value.trim(),
        whatsapp: document.getElementById("set-whatsapp").value.trim(),
        email: document.getElementById("set-email").value.trim(),
        address: document.getElementById("set-address").value.trim(),
        facebook: document.getElementById("set-fb").value.trim(),
        instagram: document.getElementById("set-ig").value.trim(),
        tiktok: document.getElementById("set-tiktok").value.trim(),
    };

    try {
        await setDoc(doc(db, "settings", "storeConfig"), settingsData);
        alert("Store & WhatsApp settings saved!");
    } catch (err) {
        alert("Error saving settings: " + err.message);
    }
};