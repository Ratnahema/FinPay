import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCT1bsDMmYCYGv5E130HBSBUg4c3HXHtwM",
  authDomain: "movie-app-f7d21.firebaseapp.com",
  projectId: "movie-app-f7d21",
  storageBucket: "movie-app-f7d21.firebasestorage.app",
  messagingSenderId: "330295526573",
  appId: "1:330295526573:web:61c7a9bde13c0f3917f224",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();

/* Detect mobile / in-app browser */
function isMobile() {
  return /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(
    navigator.userAgent
  );
}

/* Smart sign-in: redirect on mobile, popup on desktop */
export const signInWithGoogle = async () => {
  if (isMobile()) {
    /* Redirect — page reloads, result handled by getRedirectResult in App */
    await signInWithRedirect(auth, provider);
    return null; // never reaches here (redirect)
  } else {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  }
};

/* Call this once on app mount to catch the redirect result */
export const handleRedirectResult = async () => {
  try {
    const result = await getRedirectResult(auth);
    return result ? result.user : null;
  } catch (error) {
    console.error("Redirect result error:", error);
    throw error;
  }
};

export const logoutUser = async () => {
  await signOut(auth);
};