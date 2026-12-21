// Vercel Serverless Function — يوقّع طلب رفع واحد لـ ImageKit (client-side upload).
// العملاء في الموقع مسجّلون بالاسم والرقم (بدون Firebase Auth)، فالتحقق هنا:
//   الرقم لازم يكون عميلًا مسجّلًا في customers/{phone} وغير محظور (blocked).
// التوقيع قصير العمر (دقائق) ومربوط بـ token عشوائي. المفتاح الخاص في IMAGEKIT_PRIVATE_KEY (ممنوع يبدأ بـ VITE_).
import crypto from "node:crypto";

const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID;
const FIRESTORE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const EXPIRES_IN_SECONDS = 5 * 60; // ImageKit يشترط أقل من ساعة

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method-not-allowed" });

  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) return res.status(500).json({ error: "server-not-configured" });

  const phone = req.body?.phone;
  if (typeof phone !== "string" || !/^[0-9]{7,15}$/.test(phone)) {
    return res.status(400).json({ error: "bad-phone" });
  }

  // قواعد Firestore تسمح بقراءة وثيقة العميل المفردة (get) للجميع، فنقرأها بدون توكن
  let snap;
  try {
    snap = await fetch(`${FIRESTORE}/customers/${phone}`);
  } catch (e) {
    console.error("customer lookup failed:", e.message);
    return res.status(502).json({ error: "firestore-error" });
  }
  if (snap.status === 404) return res.status(403).json({ error: "unknown-customer" });
  if (!snap.ok) return res.status(502).json({ error: "firestore-error" });
  const fields = (await snap.json().catch(() => ({}))).fields || {};
  if (fields.blocked?.booleanValue === true) return res.status(403).json({ error: "blocked" });

  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + EXPIRES_IN_SECONDS;
  const signature = crypto
    .createHmac("sha1", privateKey)
    .update(token + expire)
    .digest("hex");

  return res.status(200).json({ token, expire, signature });
}
