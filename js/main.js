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

let cart = [];
let globalStoreProducts = [];
let closeCartModal = null;

async function fetchProducts() {
    try {
        const response = await fetch("https://fakestoreapi.com/products?limit=8");

        if (!response.ok) {
            throw new Error(`HTTP помилка: ${response.status}`);
        }

        const realProducts = await response.json();
        return realProducts;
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

        const productId = event.dataTransfer.getData("text/plain");
        if (!productId) return;

        favoritesZone.innerHTML += `<div class="fav-item">Товар #${productId}</div>`;
    });
}

function calculateTotal() {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function updateCartSummary() {
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    const subtotalSum = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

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

    const html = cart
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

    cartContainer.innerHTML = html;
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
    updateUI();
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

function completeCheckoutProcess(name, phone, email, promo) {
    if (cart.length === 0) {
        alert("Ваш кошик порожній! Спочатку додайте товари до кошика.");
        return;
    }

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    let discountPercent = 0;
    if (promo === "SALE10") {
        discountPercent = 10;
    }

    const discountAmount = Math.round(subtotal * (discountPercent / 100));
    const finalAmount = Math.max(0, subtotal - discountAmount);

    const orderData = {
        customer: {
            name,
            phone,
            email,
        },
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
    updateCartSummary();
    renderCartItems();
    if (orderForm) orderForm.reset();

    if (typeof closeCartModal === "function") {
        closeCartModal();
    }
}

const orderForm = document.getElementById("checkoutOrderForm");
if (orderForm) {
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

        const isFormValid = validateCheckoutForm(cleanName, cleanPhone, cleanEmail);
        if (!isFormValid) {
            return;
        }

        completeCheckoutProcess(cleanName, cleanPhone, cleanEmail, cleanPromo);
    });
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
        renderProducts(data);
        updateCartSummary();
    } catch (error) {
        if (loader) loader.classList.add("hidden");
        if (grid) {
            grid.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
        }
    }
}

initShop();