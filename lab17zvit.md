# Звіт до лабораторної роботи №17
**Тема:** Керування URL-параметрами, історією браузера та пагінація каталогу  
**Проєкт:** Інтернет-магазин «TechShop» (`index.html`, `css/style.css`, `js/main.js`)
## 1. Короткий опис виконаної роботи
У межах ЛР №17 реалізовано двосторонню синхронізацію стану каталогу «TechShop» з адресним рядком браузера без перезавантаження сторінки:
- додано панель керування (`#searchInput`, `#categorySelect`, `#sortSelect`, `#resetFiltersBtn`, `#shareLinkBtn`), рядок статусу `#catalogInfo` та контейнер пагінації `#pagination`;
- впроваджено єдиний об'єкт стану `catalogState`, білий список `ALLOWED_SORTS` та валідацію параметрів з `URLSearchParams`;
- побудовано конвеєр `filterProducts()` → `sortProducts()` → `paginateProducts()` (`slice()`);
- додано `debounce` (300 мс) для живого пошуку (`replaceState`), дискретну навігацію (`pushState`), обробку `popstate` і копіювання посилання через Clipboard API;

1) у файлі lab17.md у корені репозиторію навести фрагменти коду функцій readStateFromURL(), syncURL(), paginateProducts() та обробника події popstate з короткими поясненнями;

`readStateFromURL()`
Зчитує параметри запиту з `window.location.search` та нормалізує їх: обрізає `q`, перевіряє `sort` за білим списком `ALLOWED_SORTS`, а `page` приводить до додатного цілого числа.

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

`syncURL()`
Формує чистий URL лише з тих параметрів, що відрізняються від CATALOG_DEFAULTS, уникає дублікатів і записує стан у `history.replaceState()` або `history.pushState()`.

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

`paginateProducts()`
Обчислює загальну кількість сторінок, обмежує currentPage межами `[1; totalPages]` і повертає зріз товарів поточної сторінки через `slice()`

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

Обробник події `popstate`
Відновлює `catalogState` з актуального URL при натисканні «Назад / Вперед» у браузері, перевіряє категорію та перемальовує каталог без виклику `pushState()`

window.addEventListener("popstate", (event) => {
    console.log("popstate → history.state:", event.state);
    catalogState = readStateFromURL();
    catalogState.category = validateCategory(catalogState.category);
    applyStateToControls();
    updateCatalog();
});

2) у файлі lab17.md розмістити скріншоти: адресного рядка з параметрами фільтрації, вітрини на 2-й сторінці, результату перевірки некоректних параметрів і XSS-рядка, консолі з виведенням history.state

![Параметри фільтрації](screenshoot/url-params.png)
![Сторінка 2](screenshoot/page-shoot.png)
![Валідація та XSS](screenshoot/error.png)
![Консоль history.state](screenshoot/history.png)

3) у файлі lab17.md дати письмові відповіді на контрольні запитання;

1. Чому стан фільтрів, сортування та номер сторінки каталогу зберігається в URL, а вміст кошика і тема оформлення — у localStorage? — Бо фільтри, сортування та сторінка описують конкретний перегляд каталогу, яким можна поділитися через посилання, а кошик і тема — це персональні налаштування користувача, які мають зберігатися між сесіями та не засмічувати адресний рядок.

2. У чому різниця між URLSearchParams.get(), set(), append() і delete(), та чому для формування адреси зручніше використовувати URLSearchParams, ніж склеювати рядок вручну? — get() повертає перше значення параметра, set() перезаписує або створює його, append() додає ще одне значення без видалення старих, а delete() видаляє параметр; URLSearchParams зручніший, бо сам кодує спецсимволи (пробіли, кирилицю, <, >, &) і правильно розставляє ? та &.

3. Чому зміна window.location.search призводить до перезавантаження сторінки, а виклик history.pushState() — ні? — Зміна window.location.search змушує браузер заново завантажити документ із сервера і скинути стан у пам'яті JS, а history.pushState() лише оновлює адресний рядок і додає запис у стек історії без перезавантаження SPA.

4. За яким принципом у роботі обрано pushState() для зміни категорії та сторінки і replaceState() для живого пошуку? — pushState() використано для дискретних переходів (категорія, сортування, сторінка), щоб по них можна було ходити кнопками «Назад / Вперед», а replaceState() — для живого пошуку, щоб кожна введена літера не створювала зайвий запис в історії.

5. У який момент генерується подія popstate, чому вона не спрацьовує під час виклику pushState() і чому в її обробнику не можна записувати нові стани в історію? — popstate спрацьовує при навігації по історії (кнопки «Назад / Вперед», history.back()/forward()/go()); під час pushState() вона не генерується, бо це лише запис нового стану без переміщення по стеку, а в її обробнику не можна викликати pushState(), щоб не зламати кнопку «Вперед» і не створити циклічні оновлення.

6. Чому в конвеєрі обробки нарізка сторінки slice() виконується після фільтрації та сортування, а не до них? — Спочатку потрібно відібрати всі підходящі товари й правильно їх упорядкувати, інакше пагінація обріже дані наосліп і сторінки вийдуть неповними або неправильно відсортованими.

7. Як обчислюються startIndex, endIndex і загальна кількість сторінок, та що поверне slice(), якщо endIndex перевищує довжину масиву? — Загальна кількість сторінок дорівнює Math.max(1, Math.ceil(totalItems / perPage)), startIndex = (currentPage - 1) * perPage, endIndex = startIndex + perPage; якщо endIndex більший за довжину масиву, slice() просто поверне всі елементи до кінця без помилки.

8. Навіщо в функції sortProducts() створюється копія масиву [...products] перед викликом sort()? — Бо метод sort() змінює масив на місці (мутує його), а копія [...products] захищає вихідний список товарів від небажаних змін.

9. Які загрози виникають при використанні параметрів URL без валідації і які прийоми захисту застосовано в роботі? — Можливі злами логіки рендера, неіснуючі категорії та XSS-атаки через ін'єкцію коду; для захисту використано білий список (ALLOWED_SORTS), перевірку категорій, безпечний парсинг parseInt() з перевіркою меж і виведення через textContent замість innerHTML.

10. Чому при зміні пошукового запиту, категорії або сортування номер сторінки обов’язково скидається на 1? — Бо після фільтрації кількість товарів і сторінок може зменшитися, і без скидання на 1 користувач ризикує опинитися на порожній або неіснуючій сторінці.

11. Як працює прийом debounce і яку проблему він вирішує під час живого пошуку? — debounce відкладає виконання функції до паузи після останнього натискання клавіші (у проєкті — 300 мс), скидаючи таймер при кожному новому символі, що прибирає зайві перерахунки, перемалювання DOM і оновлення URL на кожну літеру.
