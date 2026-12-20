import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyBdxMXsc462LC-uXRBXvtY5lsPB92xmiVk',
  authDomain: 'cuentas-f01d2.firebaseapp.com',
  projectId: 'cuentas-f01d2',
  storageBucket: 'cuentas-f01d2.firebasestorage.app',
  messagingSenderId: '699105635335',
  appId: '1:699105635335:web:13d4fcc26a51cca4964ea2',
  measurementId: 'G-VYG8CS4JDH',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
