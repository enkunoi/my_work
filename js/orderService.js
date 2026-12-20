function runCopyExperiment() {
  const originalOrder = {
    id: 'ORD-100',
    createdAt: new Date(),
    customer: {
      name: 'Олена',
      address: { city: 'Київ' }
    },
    extraNote: undefined
  };

  const shallowCopy = { ...originalOrder };
  shallowCopy.customer.address.city = 'Львів';
  console.log('Оригінал після зміни shallowCopy:', originalOrder.customer.address.city);

  originalOrder.customer.address.city = 'Київ';

  const jsonCopy = JSON.parse(JSON.stringify(originalOrder));
  console.log('JSON createdAt instanceof Date:', jsonCopy.createdAt instanceof Date);
  console.log('JSON has extraNote:', Object.hasOwn(jsonCopy, 'extraNote'));

  const deepCopy = structuredClone(originalOrder);
  deepCopy.customer.address.city = 'Одеса';
  console.log('Оригінал після зміни deepCopy:', originalOrder.customer.address.city);
  console.log('deepCopy createdAt instanceof Date:', deepCopy.createdAt instanceof Date);
  console.log('deepCopy has extraNote:', Object.hasOwn(deepCopy, 'extraNote'));
}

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

function toCamelCase(str) {
  return String(str).replace(/[_-\s]+([a-zA-Z0-9])/g, (_, char) => char.toUpperCase());
}

function convertKeysToCamelCase(data) {
  if (Array.isArray(data)) {
    return data.map((item) => convertKeysToCamelCase(item));
  }

  if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        toCamelCase(key),
        convertKeysToCamelCase(value)
      ])
    );
  }

  return data;
}

function deepFreeze(targetObject) {
  if (targetObject === null || typeof targetObject !== 'object') {
    return targetObject;
  }

  const propNames = Object.getOwnPropertyNames(targetObject);

  for (const name of propNames) {
    const value = targetObject[name];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }

  return Object.freeze(targetObject);
}

function sanitizeProductForCart(product) {
  if (!product || typeof product !== 'object') {
    return null;
  }

  const safeProduct = structuredClone(product);
  const { description, rating, ...cleanFields } = safeProduct;
  const parsedPrice = Number.parseFloat(cleanFields.price);

  return {
    ...cleanFields,
    price: Number.isFinite(parsedPrice) ? Number(parsedPrice.toFixed(2)) : 0,
    quantity: 1
  };
}

function diffObjects(prevObj, nextObj) {
  const changes = {};
  const keys = new Set([
    ...Object.keys(prevObj || {}),
    ...Object.keys(nextObj || {})
  ]);

  for (const key of keys) {
    const prevVal = prevObj?.[key];
    const nextVal = nextObj?.[key];

    const bothPlainObjects =
      prevVal !== null &&
      nextVal !== null &&
      typeof prevVal === 'object' &&
      typeof nextVal === 'object' &&
      !Array.isArray(prevVal) &&
      !Array.isArray(nextVal);

    if (bothPlainObjects) {
      const nestedDiff = diffObjects(prevVal, nextVal);
      if (Object.keys(nestedDiff).length > 0) {
        changes[key] = nestedDiff;
      }
      continue;
    }

    const isSame =
      Array.isArray(prevVal) && Array.isArray(nextVal)
        ? JSON.stringify(prevVal) === JSON.stringify(nextVal)
        : Object.is(prevVal, nextVal);

    if (!isSame) {
      changes[key] = { from: prevVal, to: nextVal };
    }
  }

  return changes;
}

class OrderProcessingService {
  constructor({
    apiEndpoint = 'https://api.techshop.ua/v1/orders',
    allowedPaymentMethods = ['card_online', 'cash_on_delivery', 'apple_pay'],
    currency = 'UAH'
  } = {}) {
    this.apiEndpoint = apiEndpoint;
    this.currency = currency;
    this.allowedPaymentMethods = Object.freeze([...allowedPaymentMethods]);
  }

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

    const rawName = String(rawNameSnake ?? rawNameCamel ?? '');
    const rawPhone = String(rawPhoneSnake ?? rawPhoneCamel ?? '');
    const rawEmail = String(rawEmailSnake ?? rawEmailCamel ?? '');
    const rawPromo = String(rawPromoSnake ?? rawPromoCamel ?? '');

    const cleanCustomer = {
      fullName: rawName.trim().replace(/\s+/g, ' '),
      phone: rawPhone.replace(/[^\d+]/g, '').trim(),
      email: rawEmail.trim().toLowerCase()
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
      promoCode: rawPromo.trim() ? rawPromo.trim().toUpperCase() : null,
      items: cleanItems,
      currency: this.currency,
      clientTimestamp: new Date().toISOString()
    };

    const sanitizedOrder = Object.fromEntries(
      Object.entries(clientOrderObject).filter(([_, value]) => value !== null)
    );

    const serverPayloadDTO = convertKeysToSnakeCase(sanitizedOrder);
    return deepFreeze(serverPayloadDTO);
  }

  prepareRequestPayload(orderDTO) {
    return {
      url: this.apiEndpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept': 'application/json'
      },
      body: JSON.stringify(orderDTO)
    };
  }

  parseServerResponse(rawJsonResponse) {
    const orderId = rawJsonResponse?.data?.order_id ?? 'UNKNOWN';
    const status = rawJsonResponse?.status ?? 500;
    const isSuccess = rawJsonResponse?.success === true;

    if (!rawJsonResponse || !isSuccess || Object.hasOwn(rawJsonResponse, 'error')) {
      const errorMessage =
        rawJsonResponse?.error?.message ?? 'Помилка обробки замовлення сервером';
      return {
        success: false,
        status,
        error: errorMessage
      };
    }

    return {
      success: true,
      orderId,
      status,
      confirmationMessage: `Дякуємо! Ваше замовлення #${orderId} успішно сформовано.`
    };
  }
}

window.runCopyExperiment = runCopyExperiment;
window.toSnakeCase = toSnakeCase;
window.convertKeysToSnakeCase = convertKeysToSnakeCase;
window.toCamelCase = toCamelCase;
window.convertKeysToCamelCase = convertKeysToCamelCase;
window.deepFreeze = deepFreeze;
window.sanitizeProductForCart = sanitizeProductForCart;
window.diffObjects = diffObjects;
window.OrderProcessingService = OrderProcessingService;