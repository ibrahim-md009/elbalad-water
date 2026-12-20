// Vercel Serverless Function — يوقّع طلب رفع واحد لـ ImageKit (client-side upload).
// الأمان: لا نوقّع إلا لمستخدم مسجّل في Firebase (نتحقق من التوكن عبر Identity Toolkit)،
// والتوقيع قصير العمر (دقائق) ومربوط بـ token عشوائي لا يُستخدم إلا مرة.
// المفتاح الخاص في Environment Variable اسمها IMAGEKIT_PRIVATE_KEY (ممنوع يبدأ بـ VITE_).
import crypto from 'node:crypto';

// مفتاح الـ Web API لمشروع Firebase (عام بطبيعته — نفس القيمة في src/config/firebaseConfig.js)
const FIREBASE_WEB_API_KEY = 'AIzaSyD4_sQgJtGDLvqTIiRx52hHBozGG9RB08c';
const EXPIRES_IN_SECONDS = 5 * 60; // ImageKit يشترط أقل من ساعة

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method-not-allowed' });

  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) return res.status(500).json({ error: 'server-not-configured' });

  const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!idToken) return res.status(401).json({ error: 'missing-token' });

  // التحقق من توكن Firebase: يرجع بيانات المستخدم لو صالح، و400 لو غير صالح/منتهي
  let lookup;
  try {
    lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
  } catch (e) {
    console.error('token lookup failed:', e.message);
    return res.status(502).json({ error: 'auth-service-error' });
  }
  if (lookup.status === 400 || lookup.status === 401 || lookup.status === 403) {
    return res.status(401).json({ error: 'invalid-token' });
  }
  if (!lookup.ok) return res.status(502).json({ error: 'auth-service-error' });
  const info = await lookup.json().catch(() => ({}));
  if (!Array.isArray(info.users) || info.users.length === 0) {
    return res.status(401).json({ error: 'invalid-token' });
  }

  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + EXPIRES_IN_SECONDS;
  const signature = crypto.createHmac('sha1', privateKey).update(token + expire).digest('hex');

  return res.status(200).json({ token, expire, signature });
}
