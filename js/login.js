import { auth } from "./firebase.js";
import { getErrorMessage, setStatus } from "./shared.js";
import { onAuthStateChanged, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const form = document.querySelector("#login-form");
const status = document.querySelector("#login-status");
const submitButton = form.querySelector('button[type="submit"]');

onAuthStateChanged(auth, (user) => {
  if (user) window.location.replace("admin.html");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  submitButton.disabled = true;
  setStatus(status, "Signing in...");

  try {
    await signInWithEmailAndPassword(auth, email, password);
    window.location.replace("admin.html");
  } catch (error) {
    setStatus(status, getErrorMessage(error), "error");
    submitButton.disabled = false;
  }
});
