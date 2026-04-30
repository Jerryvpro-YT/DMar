// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth"; 
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDdgL3gc-AzTzOjJyjFuUNyUXSdCOlT9Sg",
  authDomain: "jerryvpro-67581.firebaseapp.com",
  projectId: "jerryvpro-67581",
  storageBucket: "jerryvpro-67581.firebasestorage.app",
  messagingSenderId: "899433046721",
  appId: "1:899433046721:web:f9af8b25f24891bd1fea40"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const signIn = signInWithEmailAndPassword;
export const signUp = createUserWithEmailAndPassword;

export default app;