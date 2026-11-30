import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCuthlHlyhSLYyj8Oh8INGJjYif4gwvrgs",
  authDomain: "pr-ananasy-it.firebaseapp.com",
  projectId: "pr-ananasy-it",
  storageBucket: "pr-ananasy-it.firebasestorage.app",
  messagingSenderId: "370098406667",
  appId: "1:370098406667:web:bf7810345ba92d46a68e0e",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
