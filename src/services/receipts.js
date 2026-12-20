import { IMAGEKIT, RECEIPTS_FOLDER } from '../config/app';
import { auth } from '../firebase';
import { AppError } from '../lib/errors';

const UPLOAD_URL = 'https://upload.imagekit.io/api/v1/files/upload';
const UPLOAD_FAILED = 'تعذر رفع صورة الوصل، حاول مرة أخرى.';

/**
 * يطلب من السيرفر (api/imagekit-auth) توقيع رفع قصير العمر: { token, expire, signature }.
 * السيرفر يتحقق من توكن Firebase للمستخدم قبل ما يوقّع، والمفتاح الخاص لا يطلع من هناك.
 */
export async function getUploadAuth() {
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) throw new AppError('سجّل دخولك أولًا.');

  const res = await fetch('/api/imagekit-auth', {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token || !data.signature || !data.expire) {
    console.error('imagekit auth failed:', res.status, data?.error);
    throw new AppError(UPLOAD_FAILED);
  }
  return data;
}

async function send(webpFile, { token, expire, signature }) {
  const body = new FormData();
  body.append('file', webpFile);
  body.append('fileName', 'receipt.webp'); // ImageKit يضيف لاحقة عشوائية للاسم (useUniqueFileName)
  body.append('publicKey', IMAGEKIT.publicKey);
  body.append('signature', signature);
  body.append('expire', String(expire));
  body.append('token', token);
  body.append('folder', `/${RECEIPTS_FOLDER}`);
  body.append('useUniqueFileName', 'true');

  const res = await fetch(UPLOAD_URL, { method: 'POST', body });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

/**
 * يرفع ملف WebP إلى ImageKit ويعيد { url, fileId }:
 *  - url يُحفظ في reservation.receiptUrl (للعرض)
 *  - fileId يُحفظ في reservation.receiptFileId (للمسح لاحقًا من الداشبورد)
 * authPromise اختياري: توقيع طُلب مسبقًا بالتوازي مع فحص التوفر. لو فشل أو انتهت صلاحيته نطلب توقيعًا جديدًا مرة واحدة.
 */
export async function uploadReceipt(webpFile, authPromise) {
  if (!webpFile || webpFile.type !== 'image/webp') {
    throw new AppError('ملف الوصل غير صالح.');
  }
  if (!IMAGEKIT.publicKey) {
    throw new AppError('إعدادات رفع الصور غير مكتملة.');
  }

  let params = authPromise ? await authPromise : null;
  if (!params) params = await getUploadAuth();

  let { res, data } = await send(webpFile, params);
  if (res.status === 401 || res.status === 403) {
    // توقيع منتهي أو غير صالح: نجرب بتوقيع جديد مرة واحدة
    ({ res, data } = await send(webpFile, await getUploadAuth()));
  }

  if (!res.ok || !data.url || !data.fileId) {
    console.error('imagekit upload failed:', res.status, data?.message);
    throw new AppError(UPLOAD_FAILED);
  }
  return { url: data.url, fileId: data.fileId };
}
