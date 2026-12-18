import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ==========================================
// 1. ඔබේ FIREBASE CONFIG එක මෙතනට දමන්න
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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Global State
let allProducts = [];
let cart = JSON.parse(localStorage.getItem("gadgetKadeCart")) || [];
let currentCategory = "All";
let storeSettings = {
    storeName: "Gadget Kade.lk",
    tagline: "Smart Gadgets, Premium Audio, Computer Accessories & Innovative Electronics delivered straight to your doorstep.",
    whatsapp: "94771234567", // Sample WhatsApp Number
    email: "info@gadgetkade.lk",
    address: "Colombo, Sri Lanka",
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    tiktok: "https://tiktok.com"
};

// Auto-convert Google Drive Links to Direct Image URLs
function formatImageUrl(url) {
    if (!url) return "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=80";
    if (url.includes("drive.google.com")) {
        const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
            return `https://lh3.googleusercontent.com/d/${match[1]}`;
        }
    }
    return url;
}

function escapeHtml(str = "") {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
// Load Store Settings from Firebase
async function loadSettings() {
    try {
        const docRef = doc(db, "settings", "storeConfig");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            storeSettings = { ...storeSettings, ...docSnap.data() };
        }
        applySettingsToUI();
    } catch (e) {
        console.log("Using default settings:", e.message);
        applySettingsToUI();
    }
}

function applySettingsToUI() {
    document.getElementById("hero-tagline").innerText = storeSettings.tagline;
    document.getElementById("contact-address").innerText = storeSettings.address;
    document.getElementById("contact-phone").innerText = "+" + storeSettings.whatsapp;
    document.getElementById("contact-email").innerText = storeSettings.email;
    document.getElementById("footer-brand").innerText = storeSettings.storeName;

    document.getElementById("link-facebook").href = storeSettings.facebook || "#";
    document.getElementById("link-instagram").href = storeSettings.instagram || "#";
    document.getElementById("link-tiktok").href = storeSettings.tiktok || "#";
    
    const waLink = `https://wa.me/${storeSettings.whatsapp}`;
    document.getElementById("link-whatsapp").href = waLink;
    document.getElementById("floating-wa").href = waLink;
}

// Default Sample Gadgets (Shown if Firebase is not configured yet)
const fallbackProducts = [
    {
        id: "sample1",
        name: "Pro ANC Wireless Headphones",
        category: "Audio",
        price: 14500,
        oldPrice: 18000,
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=500&q=80",
        description: "Active Noise Cancellation, 40H Battery life, Deep Bass & Bluetooth 5.3."
    },
    {
        id: "sample2",
        name: "Ultra AMOLED Smart Watch",
        category: "Smart Watches",
        price: 9800,
        oldPrice: 12500,
        image: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=500&q=80",
        description: "Always-On AMOLED display, Bluetooth Calling, Heart Rate & SpO2 Monitor."
    },
    {
        id: "sample3",
        name: "RGB Mechanical Gaming Keyboard",
        category: "Gaming",
        price: 11200,
        oldPrice: 13500,
        image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=500&q=80",
        description: "Blue tactile switches, 18 RGB lighting modes, compact 65% layout."
    },
    {
        id: "sample4",
        name: "20,000mAh 65W Fast Power Bank",
        category: "Accessories",
        price: 8900,
        oldPrice: 10500,
        image: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=500&q=80",
        description: "PD Fast Charging for Laptops & Smartphones with LED Digital Display."
    }
];

// Load Products from Firebase Firestore
async function loadProducts() {
    try {
        const querySnapshot = await getDocs(collection(db, "products"));
        allProducts = [];
        querySnapshot.forEach((doc) => {
            allProducts.push({ id: doc.id, ...doc.data() });
        });

        if (allProducts.length === 0) {
            allProducts = fallbackProducts;
        }
        renderProducts(allProducts);
    } catch (error) {
        console.warn("Firebase not connected yet, showing sample products:", error);
        allProducts = fallbackProducts;
        renderProducts(allProducts);
    }
}

// Render Products Grid
function renderProducts(productsList) {
    const grid = document.getElementById("products-grid");
    if (productsList.length === 0) {
        grid.innerHTML = `<p style="grid-column: 1/-1; text-align:center; color:#94a3b8;">No gadgets found matching your search.</p>`;
        return;
    }

    grid.innerHTML = productsList.map(item => `
        <div class="product-card">
            <div class="product-img-wrap">
                <span class="cat-tag">${escapeHtml(item.category)}</span>
                ${item.oldPrice ? `<span class="discount-tag">SALE</span>` : ""}
                <img src="${formatImageUrl(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" onclick="openProductModal('${item.id}')">
            </div>
            <div class="product-body">
                <h3 onclick="openProductModal('${item.id}')">${escapeHtml(item.name)}</h3>
                <p class="product-desc">${escapeHtml(item.description)}</p>
                <div class="price-row">
                    <span class="price">Rs. ${Number(item.price).toLocaleString()}</span>
                    ${item.oldPrice ? `<span class="old-price">Rs. ${Number(item.oldPrice).toLocaleString()}</span>` : ""}
                </div>
                <button class="btn btn-primary w-100" onclick="addToCart('${item.id}')">
                    <i class="fa-solid fa-cart-plus"></i> Add to Cart
                </button>
            </div>
        </div>
    `).join("");
}

// Filter & Search
window.filterCategory = function(category, btnElement) {
    currentCategory = category;
    document.querySelectorAll(".pill").forEach(btn => btn.classList.remove("active"));
    btnElement.classList.add("active");
    filterProducts();
};

window.filterProducts = function() {
    const query = document.getElementById("search-input").value.toLowerCase();
    const filtered = allProducts.filter(item => {
        const matchesCat = currentCategory === "All" || item.category === currentCategory;
        const matchesSearch = item.name.toLowerCase().includes(query) || item.description.toLowerCase().includes(query);
        return matchesCat && matchesSearch;
    });
    renderProducts(filtered);
};

// Cart Functions
window.addToCart = function(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ ...product, qty: 1 });
    }
    saveCart();
    updateCartUI();
    toggleCart(true);
};

window.updateQty = function(productId, change) {
    const item = cart.find(i => i.id === productId);
    if (!item) return;
    item.qty += change;
    if (item.qty <= 0) {
        cart = cart.filter(i => i.id !== productId);
    }
    saveCart();
    updateCartUI();
};

function saveCart() {
    localStorage.setItem("gadgetKadeCart", JSON.stringify(cart));
}

function updateCartUI() {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    document.getElementById("cart-count").innerText = totalCount;

    const cartContainer = document.getElementById("cart-items");
    if (cart.length === 0) {
        cartContainer.innerHTML = `<p style="text-align:center; color:#94a3b8; margin-top:40px;">Your cart is empty!</p>`;
        document.getElementById("cart-total").innerText = "Rs. 0";
        return;
    }

    let totalAmount = 0;
    cartContainer.innerHTML = cart.map(item => {
        const subtotal = item.price * item.qty;
        totalAmount += subtotal;
        return `
            <div class="cart-item">
                <img src="${formatImageUrl(item.image)}" alt="${item.name}">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <span>Rs. ${Number(item.price).toLocaleString()} x ${item.qty}</span>
                </div>
                <div class="qty-controls">
                    <button onclick="updateQty('${item.id}', -1)">-</button>
                    <span>${item.qty}</span>
                    <button onclick="updateQty('${item.id}', 1)">+</button>
                </div>
            </div>
        `;
    }).join("");

    document.getElementById("cart-total").innerText = `Rs. ${totalAmount.toLocaleString()}`;
}

window.toggleCart = function(forceOpen = null) {
    const drawer = document.getElementById("cart-drawer");
    const overlay = document.getElementById("cart-overlay");
    if (forceOpen === true) {
        drawer.classList.add("open");
        overlay.classList.add("open");
    } else {
        drawer.classList.toggle("open");
        overlay.classList.toggle("open");
    }
};

window.toggleMenu = function() {
    document.getElementById("nav-links").classList.toggle("active");
};

// Place Order via WhatsApp
window.placeOrderWhatsApp = function() {
    if (cart.length === 0) {
        alert("Please add at least one gadget to your cart!");
        return;
    }

    const name = document.getElementById("order-name").value.trim();
    const address = document.getElementById("order-address").value.trim();
    const note = document.getElementById("order-note").value.trim();

    if (!name || !address) {
        alert("Please enter your Name and Delivery Address!");
        return;
    }

    let total = 0;
    let itemsText = "";
    cart.forEach((item, index) => {
        const sub = item.price * item.qty;
        total += sub;
        itemsText += `${index + 1}. *${item.name}* (x${item.qty}) - Rs. ${sub.toLocaleString()}\n`;
    });

    const message = `🛒 *NEW ORDER - ${storeSettings.storeName.toUpperCase()}*\n\n` +
                    `👤 *Customer:* ${name}\n` +
                    `📍 *Address:* ${address}\n` +
                    (note ? `📝 *Note:* ${note}\n` : "") +
                    `\n*Ordered Items:*\n${itemsText}\n` +
                    `💰 *Total Amount: Rs. ${total.toLocaleString()}*\n\n` +
                    `Please confirm my order!`;

    const waUrl = `https://wa.me/${storeSettings.whatsapp}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank");
};

// Contact Form via WhatsApp
window.sendContactWhatsApp = function(e) {
    e.preventDefault();
    const name = document.getElementById("c-name").value;
    const phone = document.getElementById("c-phone").value;
    const msg = document.getElementById("c-message").value;

    const text = `📩 *INQUIRY - ${storeSettings.storeName}*\n\n*Name:* ${name}\n*Phone:* ${phone}\n*Message:* ${msg}`;
    window.open(`https://wa.me/${storeSettings.whatsapp}?text=${encodeURIComponent(text)}`, "_blank");
};

// Initialize App
loadSettings();
loadProducts();
updateCartUI();

// ==========================================
// PRODUCT FULL DESCRIPTION MODAL FUNCTIONS
// ==========================================
window.openProductModal = function(productId) {
    const item = allProducts.find(p => p.id === productId);
    if (!item) return;

    document.getElementById("m-img").src = formatImageUrl(item.image);
    document.getElementById("m-cat").innerText = item.category;
    document.getElementById("m-title").innerText = item.name;
    document.getElementById("m-price").innerText = "Rs. " + Number(item.price).toLocaleString();
    document.getElementById("m-old-price").innerText = item.oldPrice ? "Rs. " + Number(item.oldPrice).toLocaleString() : "";
    document.getElementById("m-desc").innerText = item.description;

    document.getElementById("m-add-btn").onclick = function() {
        addToCart(item.id);
        closeProductModal();
    };

    document.getElementById("product-modal").classList.add("open");
};

window.closeProductModal = function(e) {
    if (!e || e.target.id === "product-modal") {
        document.getElementById("product-modal").classList.remove("open");
    }
};

document.addEventListener("DOMContentLoaded", () => {
    const showcaseCards = document.querySelectorAll(
        ".showcase-card, .gallery-card, .showcase-grid > div, .gallery-grid > div"
    );

    const categoryMap = {
        "smart wearables": "Smart Watches",
        "gaming peripherals": "Gaming",
        "true wireless audio": "Audio",
        "pro gaming gear": "Gaming"
    };

    showcaseCards.forEach((card) => {
        card.style.cursor = "pointer";
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");

        const triggerCategory = () => {
            const label = (
                card.dataset.category ||
                card.textContent ||
                ""
            ).trim().toLowerCase();

            const matchedKey = Object.keys(categoryMap).find((k) =>
                label.includes(k)
            );
            const targetCategory = matchedKey ? categoryMap[matchedKey] : "All";

            // පවතින category filter function / buttons තිබේ නම් ඒවා trigger කරන්න
            if (typeof window.filterByCategory === "function") {
                window.filterByCategory(targetCategory);
            } else {
                const filterBtn = Array.from(
                    document.querySelectorAll("[data-category], .filter-btn, .category-btn")
                ).find((btn) =>
                    (btn.dataset.category || btn.textContent || "")
                        .toLowerCase()
                        .includes(targetCategory.toLowerCase())
                );
                if (filterBtn) filterBtn.click();
            }

            // Products section එකට smooth scroll කරන්න
            const productsSection =
                document.getElementById("products") ||
                document.querySelector(".products-section, #products-grid");

            if (productsSection) {
                productsSection.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        };

        card.addEventListener("click", triggerCategory);
        card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                triggerCategory();
            }
        });
    });
});