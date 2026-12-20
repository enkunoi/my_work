const THEME_STORAGE_KEY = "techshop_theme";
const CART_STORAGE_KEY = "techshop_cart";
const FAVORITES_STORAGE_KEY = "techshop_favorites";
const DRAFT_ORDER_KEY = "techshop_order_draft";

function loadCartFromStorage() {
    const rawData = localStorage.getItem(CART_STORAGE_KEY);
    if (!rawData) return [];
    try {
        const parsedCart = JSON.parse(rawData);
        return Array.isArray(parsedCart) ? parsedCart : [];
    } catch (error) {
        console.error("Помилка парсингу кошика з localStorage:", error);
        localStorage.removeItem(CART_STORAGE_KEY);
        return [];
    }
}

function saveCartToStorage() {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
        console.error("Помилка збереження кошика у Web Storage:", error);
    }
}

function loadFavoritesFromStorage() {
    try {
        const rawData = localStorage.getItem(FAVORITES_STORAGE_KEY);
        return rawData ? JSON.parse(rawData) : [];
    } catch (error) {
        console.error("Помилка завантаження Favorites:", error);
        return [];
    }
}

function saveFavoritesToStorage() {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteProductIds));
}

const products = [
    {
        id: 1,
        title: "Ноутбук Apple MacBook Pro 16",
        price: 99999,
        category: "laptops",
        image: "img/apple-macBook-pro16.jpg",
    },
    {
        id: 2,
        title: "Смартфон Iphone 13",
        price: 46000,
        category: "smartphones",
        image: "img/iphone13.jpg",
    },
    {
        id: 3,
        title: "Ігрова клавіатура AULA F75",
        price: 2200,
        category: "keybords",
        image: "img/aulaF75.jpg",
    },
    {
        id: 4,
        title: "Ігрова клавіатура HATOR Rockfall 3TKL",
        price: 3399,
        category: "keybords",
        image: "img/hator3TklWireless.jpg",
    },
    {
        id: 5,
        title: "Смарт-телевізор LG OLED55C3RLA",
        price: 184999,
        category: "smarttv",
        image: "img/LG-OLED55C3RLA.jpg",
    },
    {
        id: 6,
        title: "Навушники Sony WH-1000XM5",
        price: 13999,
        category: "headphones",
        image: "img/Sony-WH-1000XM5.jpg",
    },
    {
        id: 7,
        title: "Док-станція для ноутбука Dell WD19S",
        price: 8999,
        category: "stations",
        image: "img/station-Dell-WD19S.jpg",
    },
    {
        id: 8,
        title: "Ігрова мика HATOR Pulsar 3",
        price: 1569,
        category: "computermouses",
        image: "img/hatorPulsar3.jpg",
    },
    {
        id: 9,
        title: "Килим для миші EVOLVE OnePadd",
        price: 599,
        category: "mousepads",
        image: "img/evolveMousePad.jpg",
    },
];

let cart = loadCartFromStorage();
let globalStoreProducts = [];
let favoriteProductIds = loadFavoritesFromStorage();
let closeCartModal = null;

async function fetchProducts() {
    try {
        const response = await fetch("https://fakestoreapi.com/products?limit=8");
        if (!response.ok) {
            throw new Error(`HTTP помилка: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error("Помилка завантаження товарів:", error.message);
        throw error;
    }
}

const container = document.querySelector(".products-grid");

if (container) {
    container.addEventListener("click", (event) => {
        const buyButton = event.target.closest(".btn-buy");
        if (buyButton) {
            const productId = Number(buyButton.dataset.id);
            const selectedProduct = globalStoreProducts.find((p) => p.id === productId);
            addToCart(selectedProduct);
        }
    });

    container.addEventListener("dragstart", (event) => {
        const card = event.target.closest(".product-card");
        if (card) {
            event.dataTransfer.setData("text/plain", card.dataset.id);
            card.classList.add("dragging");
        }
    });

    container.addEventListener("dragend", (event) => {
        const card = event.target.closest(".product-card");
        if (card) {
            card.classList.remove("dragging");
        }
    });
}

const favoritesZone = document.getElementById("dropZone");

if (favoritesZone) {
    favoritesZone.addEventListener("dragover", (event) => {
        event.preventDefault();
        favoritesZone.classList.add("drag-over");
    });

    favoritesZone.addEventListener("dragleave", () => {
        favoritesZone.classList.remove("drag-over");
    });

    favoritesZone.addEventListener("drop", (event) => {
        event.preventDefault();
        favoritesZone.classList.remove("drag-over");

        const productId = Number(event.dataTransfer.getData("text/plain"));
        if (productId && !favoriteProductIds.includes(productId)) {
            favoriteProductIds.push(productId);
            saveFavoritesToStorage();
            renderFavoritesZone();
        }
    });

    favoritesZone.addEventListener("click", (event) => {
        const removeBtn = event.target.closest(".btn-remove-fav");
        if (!removeBtn) return;
        const idToRemove = Number(removeBtn.dataset.id);
        favoriteProductIds = favoriteProductIds.filter((id) => id !== idToRemove);
        saveFavoritesToStorage();
        renderFavoritesZone();
    });
}

function calculateTotal() {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function updateCartSummary() {
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    const subtotalSum = calculateTotal();

    const cartBadge =
        document.querySelector(".cart-counter") ||
        document.getElementById("num") ||
        document.getElementById("cartCountBadge");
    const cartPriceElement =
        document.getElementById("total") || document.getElementById("cartTotalPrice");
    const modalTotalElement = document.getElementById("cartTotalSum");

    if (cartBadge) cartBadge.textContent = totalItems;
    if (cartPriceElement) cartPriceElement.textContent = `${subtotalSum.toFixed(2)} грн`;
    if (modalTotalElement) modalTotalElement.textContent = `${subtotalSum.toFixed(2)} грн`;

    return subtotalSum;
}

function renderCartItems() {
    const cartContainer = document.querySelector("#cartItemsContainer");
    if (!cartContainer) return;

    updateCartSummary();

    if (cart.length === 0) {
        cartContainer.innerHTML = "<p>Кошик порожній</p>";
        return;
    }

    cartContainer.innerHTML = cart
        .map(
            (item) => `
                <div class="cart-item">
                    <img src="${item.image}" alt="${item.title}">
                    <h4>${item.title}</h4>
                    <p>$${item.price}</p>
                    <div>
                        <button type="button" data-id="${item.id}" data-action="minus">−</button>
                        <span>${item.quantity}</span>
                        <button type="button" data-id="${item.id}" data-action="plus">+</button>
                    </div>
                </div>
            `,
        )
        .join("");
}

function updateUI() {
    const cartCounter = document.querySelector(".cart-counter");
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

    if (cartCounter) {
        cartCounter.textContent = totalItems;
    }

    console.log("Поточний кошик:", cart);
    console.log("Загальна сума:", calculateTotal(), "грн");
    updateCartSummary();
    renderCartItems();
}

function addToCart(product) {
    if (!product) return;

    const existingItem = cart.find((item) => item.id === product.id);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    saveCartToStorage();
    updateUI();
}

function changeCartQuantity(productId, delta) {
    const itemIndex = cart.findIndex((item) => item.id === Number(productId));
    if (itemIndex === -1) return;

    cart[itemIndex].quantity += delta;
    if (cart[itemIndex].quantity <= 0) {
        cart.splice(itemIndex, 1);
    }

    saveCartToStorage();
    updateUI();
}

function clearCart() {
    cart = [];
    localStorage.removeItem(CART_STORAGE_KEY);
    updateUI();
}

const cartItemsDelegation = document.querySelector("#cartItemsContainer");
if (cartItemsDelegation) {
    cartItemsDelegation.addEventListener("click", (event) => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;
        const id = Number(btn.dataset.id);
        if (btn.dataset.action === "plus") changeCartQuantity(id, 1);
        if (btn.dataset.action === "minus") changeCartQuantity(id, -1);
    });
}

function initCartModal() {
    const cartButton = document.querySelector("#cartBtn");
    const cartOverlay = document.getElementById("cartOverlay");
    const closeBtn = document.getElementById("closeCartBtn");
    if (!cartButton || !cartOverlay || !closeBtn) return;

    function openCartModal(event) {
        event.preventDefault();
        cartOverlay.classList.remove("hidden");
        renderCartItems();
    }

    closeCartModal = function () {
        cartOverlay.classList.add("hidden");
    };

    cartButton.addEventListener("click", openCartModal);
    closeBtn.addEventListener("click", closeCartModal);
    cartOverlay.addEventListener("click", (event) => {
        if (event.target === cartOverlay) closeCartModal();
    });
}

function renderProducts(productsToDisplay) {
    const grid = document.querySelector(".products-grid");
    if (!grid) return;

    if (!productsToDisplay || productsToDisplay.length === 0) {
        grid.innerHTML = '<p class="no-products">Товарів не знайдено</p>';
        return;
    }

    grid.innerHTML = productsToDisplay
        .map(
            (product) => `
                <article class="product-card" draggable="true" data-id="${product.id}">
                    <img src="${product.image}" alt="${product.title}" draggable="false">
                    <h3>${product.title}</h3>
                    <p class="price">$${product.price}</p>
                    <button class="btn btn-buy" data-id="${product.id}">Купити</button>
                </article>
            `,
        )
        .join("");
}

function renderFavoritesZone() {
    const zone = document.getElementById("dropZone");
    if (!zone) return;

    if (favoriteProductIds.length === 0) {
        zone.innerHTML =
            '<h2>Зона перетягування</h2><p class="empty-fav">Перетягніть сюди товари в Улюблене</p>';
        return;
    }

    const favoriteItems = globalStoreProducts.filter((p) => favoriteProductIds.includes(p.id));
    zone.innerHTML = `
        <h4>Обрані товари (${favoriteItems.length}):</h4>
        <div class="fav-chips" style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px;">
            ${favoriteItems
                .map(
                    (item) => `
                <span class="fav-chip" style="background: var(--bg-primary); border: 1px solid var(--border-color); padding: 4px 10px; border-radius: 20px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
                    ${item.title.substring(0, 18)}...
                    <button type="button" class="btn-remove-fav" data-id="${item.id}" style="border:none; background:none; cursor:pointer; color:red;">×</button>
                </span>
            `,
                )
                .join("")}
        </div>
    `;
}

const searchInput = document.getElementById("searchInput");
const searchResultCount = document.getElementById("searchResultCount");

if (searchInput) {
    searchInput.addEventListener("input", (event) => {
        const searchQuery = event.target.value.trim().toLowerCase();

        const matchedProducts = globalStoreProducts.filter((product) =>
            product.title.toLowerCase().includes(searchQuery),
        );

        if (searchResultCount) {
            searchResultCount.textContent =
                searchQuery.length > 0 ? `Знайдено товарів: ${matchedProducts.length}` : "";
        }

        renderProducts(matchedProducts);
    });
}

function validateCheckoutForm(name, phone, email) {
    let isValid = true;

    const nameError = document.getElementById("nameError");
    const phoneError = document.getElementById("phoneError");
    const emailError = document.getElementById("emailError");

    if (nameError) nameError.textContent = "";
    if (phoneError) phoneError.textContent = "";
    if (emailError) emailError.textContent = "";

    const words = name.split(" ").filter(Boolean);
    if (words.length < 2 || name.length < 5) {
        if (nameError) {
            nameError.textContent = "Введіть повне ім'я та прізвище (щонайменше 2 слова).";
        }
        isValid = false;
    }

    const phonePattern = /^\+?380\d{9}$/;
    if (!phonePattern.test(phone)) {
        if (phoneError) {
            phoneError.textContent = "Введіть коректний номер у форматі +380XXXXXXXXX.";
        }
        isValid = false;
    }

    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailPattern.test(email)) {
        if (emailError) {
            emailError.textContent = "Введіть дійсну поштову адресу (наприклад, user@mail.com).";
        }
        isValid = false;
    }

    return isValid;
}

const orderForm = document.getElementById("checkoutOrderForm");

function saveOrderFormDraft() {
    if (!orderForm) return;
    const draftData = {
        clientName: document.getElementById("clientName")?.value || "",
        clientPhone: document.getElementById("clientPhone")?.value || "",
        clientEmail: document.getElementById("clientEmail")?.value || "",
        orderPromo: document.getElementById("orderPromo")?.value || "",
    };
    sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draftData));
}

function restoreOrderFormDraft() {
    const rawDraft = sessionStorage.getItem(DRAFT_ORDER_KEY);
    if (!rawDraft || !orderForm) return;

    try {
        const draft = JSON.parse(rawDraft);
        if (draft.clientName) document.getElementById("clientName").value = draft.clientName;
        if (draft.clientPhone) document.getElementById("clientPhone").value = draft.clientPhone;
        if (draft.clientEmail) document.getElementById("clientEmail").value = draft.clientEmail;
        if (draft.orderPromo) document.getElementById("orderPromo").value = draft.orderPromo;
    } catch (error) {
        console.error("Помилка відновлення чернетки замовлення:", error);
    }
}

function completeCheckoutProcess(name, phone, email, promo) {
    if (cart.length === 0) {
        alert("Ваш кошик порожній! Спочатку додайте товари до кошика.");
        return;
    }

    const subtotal = calculateTotal();
    const discountPercent = promo === "SALE10" ? 10 : 0;
    const discountAmount = Math.round(subtotal * (discountPercent / 100));
    const finalAmount = Math.max(0, subtotal - discountAmount);

    const orderData = {
        customer: { name, phone, email },
        items: cart.map((item) => ({
            id: item.id,
            title: item.title,
            quantity: item.quantity,
            price: item.price,
            cost: Number((item.price * item.quantity).toFixed(2)),
        })),
        promoCode: promo || null,
        discountAmount,
        totalToPay: Number(finalAmount.toFixed(2)),
        createdAt: new Date().toISOString(),
    };

    console.log("Замовлення сформовано (JSON Payload):", orderData);
    alert(`Дякуємо, ${name}! Замовлення на суму ${finalAmount} грн успішно прийнято.`);

    cart = [];
    localStorage.removeItem(CART_STORAGE_KEY);
    sessionStorage.removeItem(DRAFT_ORDER_KEY);
    updateCartSummary();
    renderCartItems();
    if (orderForm) orderForm.reset();

    if (typeof closeCartModal === "function") {
        closeCartModal();
    }
}

if (orderForm) {
    orderForm.addEventListener("input", saveOrderFormDraft);
    restoreOrderFormDraft();

    orderForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const formData = new FormData(orderForm);
        const rawName = formData.get("clientName") || "";
        const rawPhone = formData.get("clientPhone") || "";
        const rawEmail = formData.get("clientEmail") || "";
        const rawPromo = formData.get("orderPromo") || "";

        const cleanName = rawName.trim().replace(/\s+/g, " ");
        const cleanPhone = rawPhone.replaceAll(/[\s()-]/g, "");
        const cleanEmail = rawEmail.trim().toLowerCase();
        const cleanPromo = rawPromo.trim().toUpperCase();

        if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail)) {
            return;
        }

        completeCheckoutProcess(cleanName, cleanPhone, cleanEmail, cleanPromo);
    });
}

const themeToggleBtn = document.getElementById("themeToggleBtn");

function applyTheme(themeName) {
    document.documentElement.classList.remove("dark-theme-preload");
    const themeIcon = themeToggleBtn?.querySelector(".theme-icon");
    const themeText = themeToggleBtn?.querySelector(".theme-text");

    if (themeName === "dark") {
        document.body.classList.add("dark-theme");
        if (themeIcon) themeIcon.textContent = "☀️";
        if (themeText) themeText.textContent = "Світла тема";
    } else {
        document.body.classList.remove("dark-theme");
        if (themeIcon) themeIcon.textContent = "🌙";
        if (themeText) themeText.textContent = "Темна тема";
    }
}

function initTheme() {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme) {
        applyTheme(savedTheme);
    } else {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        applyTheme(prefersDark ? "dark" : "light");
    }
}

if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
        const isCurrentlyDark = document.body.classList.contains("dark-theme");
        const newTheme = isCurrentlyDark ? "light" : "dark";
        applyTheme(newTheme);
        localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    });
}

initTheme();

window.addEventListener("storage", (event) => {
    if (event.key === CART_STORAGE_KEY) {
        cart = loadCartFromStorage();
        updateUI();
    }
    if (event.key === THEME_STORAGE_KEY) {
        applyTheme(event.newValue || "light");
    }
    if (event.key === FAVORITES_STORAGE_KEY) {
        favoriteProductIds = loadFavoritesFromStorage();
        renderFavoritesZone();
    }
});

async function initShop() {
    initCartModal();

    const loader = document.getElementById("loader");
    const grid = document.querySelector(".products-grid");

    if (loader) loader.classList.remove("hidden");
    if (grid) grid.innerHTML = "";

    try {
        const data = await fetchProducts();
        globalStoreProducts = data;
        if (loader) loader.classList.add("hidden");
        renderProducts(data);
        renderFavoritesZone();
        updateCartSummary();
    } catch (error) {
        if (loader) loader.classList.add("hidden");
        if (grid) {
            grid.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    updateCartSummary();
    renderFavoritesZone();
});

initShop();