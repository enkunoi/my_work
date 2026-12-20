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

function toCartItemSnapshot(product) {
    const { description, rating, ...cleanFields } = product;
    return {
        ...cleanFields,
        quantity: 1,
    };
}

function updateCartQuantityImmutable(currentCart, productId, delta) {
    return currentCart
        .map((item) => {
            if (item.id !== productId) {
                return item;
            }
            return {
                ...item,
                quantity: item.quantity + delta,
            };
        })
        .filter((item) => item.quantity > 0);
}

function addToCart(product) {
    if (!product) return;

    const existingItem = cart.find((item) => item.id === product.id);
    if (existingItem) {
        cart = updateCartQuantityImmutable(cart, product.id, 1);
    } else {
        cart = [...cart, toCartItemSnapshot(product)];
    }
    saveCartToStorage();
    updateUI();
}

function changeCartQuantity(productId, delta) {
    const targetId = Number(productId);
    const exists = cart.some((item) => item.id === targetId);
    if (!exists) return;

    cart = updateCartQuantityImmutable(cart, targetId, delta);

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
        deliveryCity: document.getElementById("deliveryCity")?.value || "",
        deliveryBranch: document.getElementById("deliveryBranch")?.value || "",
        paymentType: document.getElementById("paymentType")?.value || "card_online",
        orderComment: document.getElementById("orderComment")?.value || "",
    };
    sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draftData));
}

function restoreOrderFormDraft() {
    const rawDraft = sessionStorage.getItem(DRAFT_ORDER_KEY);
    if (!rawDraft || !orderForm) return;

    try {
        const draft = JSON.parse(rawDraft);
        if (draft.clientName && document.getElementById("clientName")) {
            document.getElementById("clientName").value = draft.clientName;
        }
        if (draft.clientPhone && document.getElementById("clientPhone")) {
            document.getElementById("clientPhone").value = draft.clientPhone;
        }
        if (draft.clientEmail && document.getElementById("clientEmail")) {
            document.getElementById("clientEmail").value = draft.clientEmail;
        }
        if (draft.orderPromo && document.getElementById("orderPromo")) {
            document.getElementById("orderPromo").value = draft.orderPromo;
        }
        if (draft.deliveryCity && document.getElementById("deliveryCity")) {
            document.getElementById("deliveryCity").value = draft.deliveryCity;
        }
        if (draft.deliveryBranch && document.getElementById("deliveryBranch")) {
            document.getElementById("deliveryBranch").value = draft.deliveryBranch;
        }
        if (draft.paymentType && document.getElementById("paymentType")) {
            document.getElementById("paymentType").value = draft.paymentType;
        }
        if (draft.orderComment && document.getElementById("orderComment")) {
            document.getElementById("orderComment").value = draft.orderComment;
        }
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

const OrderServiceClass = window.OrderProcessingService;
const orderService = OrderServiceClass ? new OrderServiceClass() : null;
const dtoPreviewOutput = document.getElementById("dtoPreviewOutput");

if (orderService) {
    window.orderService = orderService;
}

if (orderForm) {
    orderForm.addEventListener("input", saveOrderFormDraft);
    restoreOrderFormDraft();

    orderForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const rawFormObject = Object.fromEntries(new FormData(orderForm).entries());
        const rawName = String(rawFormObject.client_name ?? rawFormObject.clientName ?? "");
        const rawPhone = String(rawFormObject.client_phone ?? rawFormObject.clientPhone ?? "");
        const rawEmail = String(rawFormObject.client_email ?? rawFormObject.clientEmail ?? "");
        const rawPromo = String(rawFormObject.promo_code ?? rawFormObject.orderPromo ?? "");

        const cleanName = rawName.trim().replace(/\s+/g, " ");
        const cleanPhone = rawPhone.replaceAll(/[\s()-]/g, "");
        const cleanEmail = rawEmail.trim().toLowerCase();
        const cleanPromo = rawPromo.trim().toUpperCase();

        if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail)) {
            return;
        }

        if (!orderService) {
            completeCheckoutProcess(cleanName, cleanPhone, cleanEmail, cleanPromo);
            return;
        }

        const normalizedFormData = {
            ...rawFormObject,
            client_name: cleanName,
            client_phone: cleanPhone,
            client_email: cleanEmail,
            promo_code: cleanPromo,
        };

        try {
            const orderDTO = orderService.buildOrderDTO(normalizedFormData, cart);
            const requestConfig = orderService.prepareRequestPayload(orderDTO);
            const formattedJson = JSON.stringify(orderDTO, null, 2);

            window.lastOrderDTO = orderDTO;
            console.log("ЛР №18 — Заморожений DTO:", orderDTO);
            console.log("ЛР №18 — Payload для fetch():", requestConfig);

            if (dtoPreviewOutput) {
                dtoPreviewOutput.textContent = formattedJson;
            }

            const mockServerResponse = {
                success: true,
                status: 201,
                data: {
                    order_id: `ORD-${Date.now()}`,
                    created_at: new Date().toISOString(),
                },
            };

            const result = orderService.parseServerResponse(mockServerResponse);

            if (result.success) {
                alert(result.confirmationMessage);
                cart = [];
                saveCartToStorage();
                updateCartSummary();
                renderCartItems();
                sessionStorage.removeItem(DRAFT_ORDER_KEY);
                orderForm.reset();

                if (typeof closeCartModal === "function") {
                    closeCartModal();
                }
            } else {
                alert(result.error);
            }
        } catch (error) {
            console.error("Помилка підготовки замовлення:", error.message);
            alert(error.message);
        }
    });
}

const themeToggleBtn = document.getElementById("themeToggleBtn");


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

const CATALOG_DEFAULTS = Object.freeze({
    q: "",
    category: "all",
    sort: "default",
    page: 1,
});

const ALLOWED_SORTS = ["default", "price_asc", "price_desc", "title_asc", "rating_desc"];
const PRODUCTS_PER_PAGE = 6;
const MAX_QUERY_LENGTH = 50;

let catalogState = { ...CATALOG_DEFAULTS };

const categorySelect = document.getElementById("categorySelect");
const sortSelect = document.getElementById("sortSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const shareLinkBtn = document.getElementById("shareLinkBtn");
const paginationContainer = document.getElementById("pagination");
const catalogInfo = document.getElementById("catalogInfo");

function readStateFromURL() {
    const params = new URLSearchParams(window.location.search);
    const q = (params.get("q") || "").trim().slice(0, MAX_QUERY_LENGTH);
    const category = params.get("category") || CATALOG_DEFAULTS.category;
    const rawSort = params.get("sort");
    const sort = ALLOWED_SORTS.includes(rawSort) ? rawSort : CATALOG_DEFAULTS.sort;
    const rawPage = Number.parseInt(params.get("page"), 10);
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : CATALOG_DEFAULTS.page;

    return { q, category, sort, page };
}

function getAvailableCategories(productsList) {
    return [...new Set(productsList.map((product) => product.category))];
}

function validateCategory(category) {
    const categories = getAvailableCategories(globalStoreProducts);
    return categories.includes(category) ? category : CATALOG_DEFAULTS.category;
}

function buildCatalogURL(state) {
    const url = new URL(window.location.href);
    const params = new URLSearchParams();

    if (state.q) params.set("q", state.q);
    if (state.category !== CATALOG_DEFAULTS.category) params.set("category", state.category);
    if (state.sort !== CATALOG_DEFAULTS.sort) params.set("sort", state.sort);
    if (state.page !== CATALOG_DEFAULTS.page) params.set("page", String(state.page));

    url.search = params.toString();
    return url;
}

function syncURL(mode = "push") {
    const newURL = buildCatalogURL(catalogState);
    if (newURL.href === window.location.href) return;

    const stateSnapshot = { ...catalogState };
    if (mode === "replace") {
        history.replaceState(stateSnapshot, "", newURL);
    } else {
        history.pushState(stateSnapshot, "", newURL);
    }
}

function filterProducts(productsList, { q, category }) {
    const normalizedQuery = q.toLowerCase();
    return productsList.filter((product) => {
        const matchesQuery = product.title.toLowerCase().includes(normalizedQuery);
        const matchesCategory = category === "all" || product.category === category;
        return matchesQuery && matchesCategory;
    });
}

function sortProducts(productsList, sort) {
    const sorted = [...productsList];
    switch (sort) {
        case "price_asc":
            return sorted.sort((a, b) => a.price - b.price);
        case "price_desc":
            return sorted.sort((a, b) => b.price - a.price);
        case "title_asc":
            return sorted.sort((a, b) => a.title.localeCompare(b.title));
        case "rating_desc":
            return sorted.sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0));
        default:
            return sorted;
    }
}

function paginateProducts(productsList, page, perPage) {
    const totalItems = productsList.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    const currentPage = Math.min(Math.max(page, 1), totalPages);
    const startIndex = (currentPage - 1) * perPage;
    const endIndex = startIndex + perPage;

    return {
        items: productsList.slice(startIndex, endIndex),
        totalItems,
        totalPages,
        currentPage,
        startIndex,
    };
}

function renderCatalogInfo(totalItems, startIndex, shownCount) {
    if (!catalogInfo) return;

    if (totalItems === 0) {
        catalogInfo.textContent = catalogState.q
            ? `За запитом «${catalogState.q}» нічого не знайдено`
            : "У цій категорії поки немає товарів";
        return;
    }

    const from = startIndex + 1;
    const to = startIndex + shownCount;
    catalogInfo.textContent = `Показано ${from}–${to} з ${totalItems} товарів`;
}

function renderPagination(currentPage, totalPages) {
    if (!paginationContainer) return;

    if (totalPages <= 1) {
        paginationContainer.innerHTML = "";
        return;
    }

    const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

    paginationContainer.innerHTML = `
        <button type="button" class="page-btn" data-page="${currentPage - 1}"
            ${currentPage === 1 ? "disabled" : ""} aria-label="Попередня сторінка">‹</button>

        ${pageNumbers
            .map(
                (number) => `
            <button type="button" class="page-btn ${number === currentPage ? "is-active" : ""}"
                data-page="${number}"
                ${number === currentPage ? 'aria-current="page"' : ""}>${number}</button>
        `,
            )
            .join("")}

        <button type="button" class="page-btn" data-page="${currentPage + 1}"
            ${currentPage === totalPages ? "disabled" : ""} aria-label="Наступна сторінка">›</button>
    `;
}

function updateCatalog(historyMode = null) {
    const filtered = filterProducts(globalStoreProducts, catalogState);
    const sorted = sortProducts(filtered, catalogState.sort);
    const { items, totalItems, totalPages, currentPage, startIndex } = paginateProducts(
        sorted,
        catalogState.page,
        PRODUCTS_PER_PAGE,
    );

    if (currentPage !== catalogState.page) {
        catalogState.page = currentPage;
        historyMode = historyMode || "replace";
    }

    renderProducts(items);
    renderPagination(currentPage, totalPages);
    renderCatalogInfo(totalItems, startIndex, items.length);

    if (historyMode) {
        syncURL(historyMode);
    }
}

if (paginationContainer) {
    paginationContainer.addEventListener("click", (event) => {
        const button = event.target.closest(".page-btn");
        if (!button || button.disabled) return;

        const targetPage = Number(button.dataset.page);
        if (targetPage === catalogState.page) return;

        catalogState.page = targetPage;
        updateCatalog("push");
        document.querySelector(".catalog-toolbar")?.scrollIntoView({ behavior: "smooth" });
    });
}

function debounce(callback, delay = 300) {
    let timerId = null;
    return (...args) => {
        clearTimeout(timerId);
        timerId = setTimeout(() => callback(...args), delay);
    };
}

function applyStateToControls() {
    if (searchInput) searchInput.value = catalogState.q;
    if (categorySelect) categorySelect.value = catalogState.category;
    if (sortSelect) sortSelect.value = catalogState.sort;
}

if (searchInput) {
    const handleSearch = debounce((value) => {
        catalogState.q = value.trim().slice(0, MAX_QUERY_LENGTH);
        catalogState.page = 1;
        updateCatalog("replace");
    }, 300);

    searchInput.addEventListener("input", (event) => handleSearch(event.target.value));
}

if (categorySelect) {
    categorySelect.addEventListener("change", (event) => {
        catalogState.category = event.target.value;
        catalogState.page = 1;
        updateCatalog("push");
    });
}

if (sortSelect) {
    sortSelect.addEventListener("change", (event) => {
        catalogState.sort = event.target.value;
        catalogState.page = 1;
        updateCatalog("push");
    });
}

if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener("click", () => {
        catalogState = { ...CATALOG_DEFAULTS };
        applyStateToControls();
        updateCatalog("push");
    });
}

window.addEventListener("popstate", (event) => {
    console.log("popstate → history.state:", event.state);
    catalogState = readStateFromURL();
    catalogState.category = validateCategory(catalogState.category);
    applyStateToControls();
    updateCatalog();
});

function populateCategorySelect(productsList) {
    if (!categorySelect) return;

    const categories = getAvailableCategories(productsList);
    categorySelect.innerHTML = '<option value="all">Усі категорії</option>';

    categories.forEach((category) => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
        categorySelect.append(option);
    });
}

if (shareLinkBtn) {
    shareLinkBtn.addEventListener("click", async () => {
        const originalText = shareLinkBtn.textContent;
        try {
            await navigator.clipboard.writeText(window.location.href);
            shareLinkBtn.textContent = "✅ Скопійовано";
        } catch (error) {
            console.error("Не вдалося скопіювати посилання:", error);
            window.prompt("Скопіюйте посилання вручну:", window.location.href);
        }
        setTimeout(() => {
            shareLinkBtn.textContent = originalText;
        }, 2000);
    });
}

function applyTheme(themeName) {
    document.documentElement.classList.remove("dark-theme-preload");

    const isDark = themeName === "dark";
    const iconText = isDark ? "☀️" : "🌙";
    const labelText = isDark ? "Світла тема" : "Темна тема";

    document.body.classList.toggle("dark-theme", isDark);
    document.documentElement.dataset.theme = isDark ? "dark" : "light";

    if (themeToggleBtn) {
        themeToggleBtn.dataset.theme = isDark ? "dark" : "light";
        themeToggleBtn.setAttribute("aria-pressed", String(isDark));

        const themeIcon = themeToggleBtn.querySelector(".theme-icon");
        const themeText = themeToggleBtn.querySelector(".theme-text");

        if (themeIcon && themeText) {
            themeIcon.textContent = iconText;
            themeText.textContent = labelText;
        } else {
            themeToggleBtn.textContent = `${iconText} ${labelText}`;
        }
    }
}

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

        populateCategorySelect(globalStoreProducts);
        catalogState = readStateFromURL();
        catalogState.category = validateCategory(catalogState.category);
        applyStateToControls();
        updateCatalog("replace");
        renderFavoritesZone();
        updateCartSummary();
    } catch (error) {
        console.warn("Використовуємо локальний каталог:", error.message);
        globalStoreProducts = products;
        if (loader) loader.classList.add("hidden");

        populateCategorySelect(globalStoreProducts);
        catalogState = readStateFromURL();
        catalogState.category = validateCategory(catalogState.category);
        applyStateToControls();
        updateCatalog("replace");
        renderFavoritesZone();
        updateCartSummary();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    updateCartSummary();
    renderFavoritesZone();
});

initShop();