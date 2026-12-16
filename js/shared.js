export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

export function safeWebUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

export function setStatus(element, message, type = "") {
  element.textContent = message;
  element.className = `status${type ? ` ${type}` : ""}`;
}

export function getErrorMessage(error) {
  const knownMessages = {
    "auth/invalid-credential": "The email or password is incorrect, or no account exists for that email.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/operation-not-allowed": "Email/Password sign-in is disabled. Enable it in Firebase Console under Authentication > Sign-in method.",
    "auth/unauthorized-domain": "This site domain is not authorized for sign-in. Add it under Firebase Console > Authentication > Settings > Authorized domains.",
    "auth/user-disabled": "This account is disabled. Enable it in Firebase Console under Authentication > Users.",
    "auth/too-many-requests": "Too many sign-in attempts. Wait a while before trying again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "permission_denied": "Firebase denied this request. Check the Realtime Database rules."
  };
  return knownMessages[error?.code] || error?.message || "Something went wrong. Please try again.";
}
