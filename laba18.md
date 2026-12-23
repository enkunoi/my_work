Звіт до лабораторної роботи №18
**Тема:** Трансформація даних, імутабельність, глибоке заморожування (`deepFreeze`) та сервісний шар формування DTO для замовлень («TechShop»).  
**Гілка репозиторію:** `lab-18`

1. Фрагменти коду та пояснення

1.1. `convertKeysToSnakeCase()` (`js/orderService.js`)
Рекурсивно обходить об'єкти та масиви і приводить ключі до `snake_case`, не розкладаючи `Date` на поля.

```javascript
function toSnakeCase(str) {
  return String(str)
    .replace(/([A-Z])/g, '_$1')
    .replace(/[-\s]+/g, '_')
    .toLowerCase()
    .replace(/^_/, '');
}

function convertKeysToSnakeCase(data) {
  if (Array.isArray(data)) {
    return data.map((item) => convertKeysToSnakeCase(item));
  }

  if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        toSnakeCase(key),
        convertKeysToSnakeCase(value)
      ])
    );
  }

  return data;
}

1.2. `deepFreeze()` `(js/orderService.js)`
Рекурсивно заморожує об'єкт і всі вкладені структури через `Object.freeze()`, щоб DTO не можна було змінити після формування.

function deepFreeze(targetObject) {
  if (targetObject === null || typeof targetObject !== 'object') {
    return targetObject;
  }

  for (const name of Object.getOwnPropertyNames(targetObject)) {
    const value = targetObject[name];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }

  return Object.freeze(targetObject);
}

1.3. Метод `buildOrderDTO()` (`js/orderService.js`)
Клонує кошик через `structuredClone()`, перевіряє на порожнечу, нормалізує контактні дані та промокод, валідує спосіб оплати й позиції замовлення, прибирає `null`-поля, переводить ключі в `snake_case` і повертає заморожений DTO.

buildOrderDTO(rawFormData, rawCartItems) {
  const safeCart = structuredClone(rawCartItems);

  if (!Array.isArray(safeCart) || safeCart.length === 0) {
    throw new Error('Неможливо оформити порожнє замовлення!');
  }

  const {
    client_name: rawNameSnake,
    clientName: rawNameCamel,
    client_phone: rawPhoneSnake,
    clientPhone: rawPhoneCamel,
    client_email: rawEmailSnake,
    clientEmail: rawEmailCamel,
    delivery_city: rawCity = '',
    delivery_branch: rawBranch = '',
    payment_type: rawPayment = 'card_online',
    order_comment: rawComment = '',
    promo_code: rawPromoSnake,
    orderPromo: rawPromoCamel
  } = rawFormData || {};

  const cleanCustomer = {
    fullName: String(rawNameSnake ?? rawNameCamel ?? '').trim().replace(/\s+/g, ' '),
    phone: String(rawPhoneSnake ?? rawPhoneCamel ?? '').replace(/[^\d+]/g, '').trim(),
    email: String(rawEmailSnake ?? rawEmailCamel ?? '').trim().toLowerCase()
  };

  if (!cleanCustomer.fullName || cleanCustomer.phone.length < 10) {
    throw new Error('Перевірте коректність імені та номера телефону!');
  }

  const paymentMethod = this.allowedPaymentMethods.includes(rawPayment)
    ? rawPayment
    : 'card_online';

  const cleanItems = safeCart.map(({ id, quantity = 1, price }) => {
    const parsedQty = Number.parseInt(quantity, 10);
    const parsedPrice = Number.parseFloat(price);

    if (Number.isNaN(parsedQty) || parsedQty <= 0) {
      throw new Error(`Некоректна кількість товару з ID ${id}`);
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      throw new Error(`Некоректна ціна товару з ID ${id}`);
    }

    return {
      productId: id,
      quantity: parsedQty,
      clientUnitCost: Number(parsedPrice.toFixed(2))
    };
  });

  const parsedBranch = Number.parseInt(rawBranch, 10);
  const clientOrderObject = {
    customer: cleanCustomer,
    delivery: {
      city: String(rawCity).trim(),
      branchId: Number.isInteger(parsedBranch) && parsedBranch > 0 ? parsedBranch : null
    },
    paymentMethod,
    comment: String(rawComment).trim() || null,
    promoCode: String(rawPromoSnake ?? rawPromoCamel ?? '').trim().toUpperCase() || null,
    items: cleanItems,
    currency: this.currency,
    clientTimestamp: new Date().toISOString()
  };

  const sanitizedOrder = Object.fromEntries(
    Object.entries(clientOrderObject).filter(([_, value]) => value !== null)
  );

  return deepFreeze(convertKeysToSnakeCase(sanitizedOrder));
}

1.4. Обробник відправки форми #checkoutOrderForm (js/main.js)
Перехоплює submit, очищає й перевіряє поля, збирає DTO через orderService, оновлює блок `#dtoPreviewOutput`, перевіряє відповідь сервера та очищає кошик і чернетку sessionStorage лише після успішного оформлення.

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const rawFormObject = Object.fromEntries(new FormData(orderForm).entries());
  const cleanName = String(rawFormObject.client_name ?? rawFormObject.clientName ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const cleanPhone = String(rawFormObject.client_phone ?? rawFormObject.clientPhone ?? "")
    .replaceAll(/[\s()-]/g, "");
  const cleanEmail = String(rawFormObject.client_email ?? rawFormObject.clientEmail ?? "")
    .trim()
    .toLowerCase();
  const cleanPromo = String(rawFormObject.promo_code ?? rawFormObject.orderPromo ?? "")
    .trim()
    .toUpperCase();

  if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail)) {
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
    window.lastOrderDTO = orderDTO;

    if (dtoPreviewOutput) {
      dtoPreviewOutput.textContent = JSON.stringify(orderDTO, null, 2);
    }

    const result = orderService.parseServerResponse({
      success: true,
      status: 201,
      data: { order_id: `ORD-${Date.now()}`, created_at: new Date().toISOString() },
    });

    if (result.success) {
      alert(result.confirmationMessage);
      cart = [];
      saveCartToStorage();
      updateCartSummary();
      renderCartItems();
      sessionStorage.removeItem(DRAFT_ORDER_KEY);
      orderForm.reset();
      closeCartModal?.();
    } else {
      alert(result.error);
    }
  } catch (error) {
    console.error("Помилка підготовки замовлення:", error.message);
    alert(error.message);
  }
});

## 2. Скріншоти результатів перевірки

2.1. Результат `runCopyExperiment()` у консолі DevTools
![Результат runCopyExperiment()](screenshoot/laba18_runCopy.png)

2.2. Панель попереднього перегляду DTO (`snake_case`)
![Панель попереднього перегляду DTO](screenshoot/laba18_zamovlenya.png)

2.3. Перевірка `Object.isFrozen()` на вкладених полях DTO
![Перевірка Object.isFrozen()](screenshoot/laba18_console_log.png)

КОНТРОЛЬНІ ЗАПИТАННЯ

1) У чому полягає різниця між стеком (Stack) і купою (Heap) у JavaScript та чому `===` для двох однакових за вмістом об'єктів повертає `false`?  
У Stack зберігаються примітивні значення та посилання (адреси) на об'єкти, а в Heap — самі об'єкти, масиви й функції. Оператор `===` порівнює посилання, а не вміст, тому два окремі об'єкти з однаковими полями мають різні адреси і дають `false`.

2) Чому `const obj = { ... }` дозволяє змінювати властивості об'єкта `obj`, і чим `Object.freeze()` відрізняється від `deepFreeze()`?  
`const` забороняє лише переприсвоїти змінній `obj` інше посилання, але не захищає поля об'єкта в Heap. `Object.freeze()` заморожує тільки верхній рівень, тоді як `deepFreeze()` рекурсивно заморожує й усі вкладені об'єкти та масиви.

3) У яких випадках достатньо поверхневого копіювання (`{ ...obj }`, `Object.assign()`), а коли обов'язково використовувати глибоке копіювання?  
 Поверхневого копіювання достатньо для «плоских» структур без вкладених об'єктів/масивів або для заміни верхніх полів. Глибоке копіювання потрібне, коли є вкладені структури (наприклад, `customer`, `delivery`, `items`), щоб зміни в копії не зачепили оригінал.

4) Які обмеження має клонування через `JSON.parse(JSON.stringify())` і які переваги надає нативна функція `structuredClone()`?  
`JSON.parse(JSON.stringify())` втрачає функції, `undefined`, символи, перетворює `Date` на рядок і падає на циклічних посиланнях. `structuredClone()` нативно робить глибоку копію, зберігає `Date`, `Map`, `Set`, типізовані масиви та коректно працює з циклами.

5) Навіщо при роботі з об'єктом `Object.entries()` та `Object.fromEntries()` поєднують із методами масивів `.map()` і `.filter()`?  
 Звичайні об'єкти не мають `.map()` і `.filter()`. `Object.entries()` переводить об'єкт у масив пар `[ключ, значення]` для фільтрації/трансформації, а `Object.fromEntries()` збирає його назад в об'єкт.

6) Як працює патерн Options Object у конструкторі або параметрах функції та яку роль у ньому відіграє значення за замовчуванням `= {}`?  
Options Object дозволяє передавати налаштування іменованими полями без прив'язки до їхнього порядку. Значення `= {}` захищає від помилки деструктуризації, якщо аргумент взагалі не передали (`undefined`).

7) Що таке DTO (Data Transfer Object), навіщо перед відправкою на бекенд видаляти візуальні поля інтерфейсу, санітизувати типи та транслювати ключі з `camelCase` у `snake_case`?  
DTO — це узгоджений об'єкт для передачі даних між шарами/сервісами. Прибирання UI-полів зменшує зайвий payload, санітизація типів захищає від некоректних значень, а `snake_case` узгоджує дані з контрактом API.

8) Чому для перевірки наявності ключа у відповіді сервера варто використовувати `Object.hasOwn(obj, key)`, а для читання вкладених полів — оператори `?.` та `??`?  
`Object.hasOwn()` безпечно перевіряє власну властивість незалежно від прототипу. `?.` рятує від падіння на `null`/`undefined` у ланцюжку полів, а `??` підставляє дефолт лише для `null`/`undefined`, не затираючи `0`, `""` чи `false`.