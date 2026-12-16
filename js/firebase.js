import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyD0mxgrwcIJCCGLBN06LNZtFUgINJEP2tk",
  authDomain: "assignment3-9243b.firebaseapp.com",
  databaseURL: "https://assignment3-9243b-default-rtdb.firebaseio.com",
  projectId: "assignment3-9243b",
  storageBucket: "assignment3-9243b.firebasestorage.app",
  messagingSenderId: "97829424449",
  appId: "1:97829424449:web:278f059f71632b5885a5c0"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const database = getDatabase(app);
