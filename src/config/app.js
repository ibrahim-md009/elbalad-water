// إعدادات الموقع الأساسي — نفس أسماء الـ Collections الموجودة في الـ Dashboard

/** اسم المشروع (نفس الاسم في الـ Dashboard) */
export const APP_NAME = "مياهك";
export const APP_TAGLINE = "مياه أنقى .. لحياة أفضل.";

export const CURRENCY = "₪";

export const DEFAULT_SETTINGS = {
  minutesPerCup: 20,
  pricePerCup: 10,
  /** الحد الأسبوعي الافتراضي بالدقائق للعميل الجديد (يُضبط من الداش) */
  defaultWeeklyMinutes: 60,
};

export const COLLECTIONS = {
  availability: "availability",
  reservations: "reservations",
  paymentMethods: "paymentMethods",
  settings: "settings",
  customers: "customers",
};

export const SETTINGS_DOC = "general";

/** ImageKit: المفتاح العام ورابط الـ URL Endpoint (الاتنين غير سريين). المفتاح الخاص يبقى في Vercel فقط */
export const IMAGEKIT = {
  publicKey: "public_aUs5J+c8zWpxd1lANkgG7YDsfT4=",
  urlEndpoint: "https://ik.imagekit.io/iimmdd09",
};

/** مجلد وصلات الدفع داخل ImageKit */
export const RECEIPTS_FOLDER = "receipts";

/** قيمة الحد الأسبوعي التي تعني «بدون حد» */
export const UNLIMITED_MINUTES = 99999;
