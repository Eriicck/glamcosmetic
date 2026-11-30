import { initializeApp, getApps, getApp } from 'firebase/app';

// Configuración pública del proyecto Firebase de GLAM
export const firebaseConfig = {
  apiKey: "AIzaSyAqj9YAXJR2AruNsF7r49dH0GTc4Mpeyp4",
  authDomain: "glam-dad3a.firebaseapp.com",
  projectId: "glam-dad3a",
  storageBucket: "glam-dad3a.firebasestorage.app",
  messagingSenderId: "981831391263",
  appId: "1:981831391263:web:c9220da11daaae11381d2a",
  measurementId: "G-W2F56MQXV9"
};

// getApps() evita inicializar dos veces (varias "islas" de React en la misma página)
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
