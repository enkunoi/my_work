# Звіт до лабораторної роботи №19
**Тема:** Використання готових рішень — підключення сторонніх UI-бібліотек та плагінів через CDN (Swiper, Lucide, AOS, Toastify).

## 1. Підключення CDN у `index.html`
- CSS сторонніх бібліотек (`swiper-bundle.min.css`, `aos.css`, `toastify.min.css`) підключено у `<head>` до `css/style.css` та `css/form.css`.
- JS бібліотек (`swiper-bundle.min.js`, `aos.js`, `toastify-js`, `lucide.min.js`) підключено перед `js/orderService.js`, `js/uiPlugins.js` і `js/main.js` з `crossorigin="anonymous"` та фіксованими версіями.

## 2. Модуль `js/uiPlugins.js`
- `initPromoSlider()` — ініціалізує слайдер `#promoSwiper` з адаптивними брейкпоінтами (1 / 2 / 3 картки), пагінацією, стрілками та автопрокруткою.
- `refreshIcons()` — безпечно викликає `lucide.createIcons()` після динамічного рендерингу DOM.
- `showToast(message, type)` — виводить toast-сповіщення через `Toastify` (`success`, `error`, `info`) з fallback у консоль при відмові CDN.
- `initScrollAnimations()` / `refreshScrollAnimations()` — ініціалізують та оновлюють `AOS` з урахуванням `prefers-reduced-motion: reduce`.

## 3. Додаткові завдання
- **Кнопки в слайдері з `data-product-id`:** делегування кліків у `#promoSection` додає товар у кошик через `findProductById()` і `addToCart()`.
- **Повага до `prefers-reduced-motion`:** у `initScrollAnimations()` та `refreshScrollAnimations()` вимикається анімація за системним налаштуванням.
- **Копіювання JSON DTO:** кнопка `#copyDtoBtn` копіює `window.lastOrderDTO` у буфер обміну та викликає `showToast('DTO скопійовано в буфер обміну', 'info')`.

## 4. Скріншоти
- (screenshoot/svitlatema.png) Світла тема (`Swiper` + `Lucide`)
- (screenshoot/temnatema.png) Темна тема (`Swiper` + `Lucide`)
- (screenshoot/zamovlenya.png) Toastify-сповіщення після оформлення замовлення
- (screenshoot/cntrlr.png) DevTools → Network (статуси 200/304) та тест блокування `unpkg.com`

## 5. Контрольні запитання
1. **CDN (переваги/ризики):** кешування на краях мережі та швидший старт без збірки; ризики — залежність від зовнішнього сервісу, блокування мережею/рекламорізками.
2. **Фіксація версій:** запобігає раптовим breaking changes, які можуть зламати верстку чи API.
3. **`integrity` та `crossorigin="anonymous"`:** SRI гарантує незмінність файлу (хеш), `crossorigin` дозволяє коректно перевіряти CORS-ресурси.
4. **Порядок CSS і JS:** власні стилі мають перевизначати дефолтні стилі бібліотек; глобальні об'єкти мають існувати до виклику `uiPlugins.js` і `main.js`.
5. **Повторні виклики після `innerHTML`:** заміна DOM скидає згенеровані `<svg>` і позиції анімацій, тому потрібні `refreshIcons()` і `AOS.refresh()`.
6. **Graceful degradation:** перевірки `typeof window.Swiper !== 'undefined'` не дають впасти каталогу/кошику при збої CDN.
7. **CDN vs npm/bundler:** CDN підходить для прототипів, навчальних робіт і легких сторінок; `npm` + bundler — для великих SPA, tree-shaking, офлайн-збірок і жорсткого контролю версій.