import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { firebaseConfig } from '../config/firebaseConfig';

// نفس مشروع Firebase الذي تستخدمه لوحة التحكم (water-retention)
// الوصلات تُرفع على ImageKit، فلا حاجة لـ Firebase Storage هنا.
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
