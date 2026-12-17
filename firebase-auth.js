
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    getAnalytics,
    isSupported
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-analytics.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBOZoqLeZcIfSbJOMVoMS_9TzHYsSy4j5g",
    authDomain: "devassist-ai-eea87.firebaseapp.com",
    projectId: "devassist-ai-eea87",
    storageBucket: "devassist-ai-eea87.firebasestorage.app",
    messagingSenderId: "915279505479",
    appId: "1:915279505479:web:453014bc6986552dbe2962",
    measurementId: "G-8SF4VNBJTY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Analytics
isSupported()
    .then((supported) => {
        if (supported) getAnalytics(app);
    })
    .catch(error => console.error("Analytics error:", error));

// HTML elements
const authPage = document.getElementById("authPage");
const dashboardPage = document.getElementById("dashboardPage");

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const googleLoginBtn = document.getElementById("googleLoginBtn");
const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");

const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const authSwitch = document.getElementById("authSwitch");
const authMessage = document.getElementById("authMessage");

// Authentication messages
function showMessage(message, isError = true) {
    if (!authMessage) return;

    authMessage.textContent = message;
    authMessage.style.color = isError ? "#dc2626" : "#16a34a";
}

// Switch Login / Signup
window.switchAuth = function (type) {
    showMessage("");

    if (type === "signup") {
        loginForm.style.display = "none";
        signupForm.style.display = "block";

        authTitle.textContent = "Create Account";
        authSubtitle.textContent = "Join DevAssist AI today";

        authSwitch.innerHTML =
            'Already have an account? <a href="#" id="switchToLogin">Login</a>';

        document.getElementById("switchToLogin").onclick = (e) => {
            e.preventDefault();
            switchAuth("login");
        };

    } else {
        signupForm.style.display = "none";
        loginForm.style.display = "block";

        authTitle.textContent = "Welcome Back";
        authSubtitle.textContent = "Login to continue to DevAssist AI";

        authSwitch.innerHTML =
            'Don\'t have an account? <a href="#" id="switchToSignup">Sign Up</a>';

        document.getElementById("switchToSignup").onclick = (e) => {
            e.preventDefault();
            switchAuth("signup");
        };
    }
};

// Signup
signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage("");

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    try {
        const result = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        await updateProfile(result.user, {
            displayName: name
        });

        showMessage("Account created successfully!", false);

    } catch (error) {
        console.error("Signup error:", error);
        showMessage(error.message);
    }
});

// Email and Password Login
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage("");

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        await signInWithEmailAndPassword(auth, email, password);

    } catch (error) {
        console.error("Login error:", error);

        if (
            error.code === "auth/invalid-credential" ||
            error.code === "auth/wrong-password" ||
            error.code === "auth/user-not-found"
        ) {
            showMessage(
                "Incorrect email or password. Check your details or use Forgot Password."
            );
        } else if (error.code === "auth/invalid-email") {
            showMessage("Please enter a valid email address.");
        } else {
            showMessage(error.message);
        }
    }
});

// Forgot Password
if (forgotPasswordBtn) {
    forgotPasswordBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        showMessage("");

        const email = document.getElementById("loginEmail").value.trim();

        if (!email) {
            showMessage("Please enter your registered email address first.");
            document.getElementById("loginEmail").focus();
            return;
        }

        try {
            await sendPasswordResetEmail(auth, email);

            showMessage(
                "Password reset email sent! Check your inbox and spam folder.",
                false
            );

        } catch (error) {
            console.error("Password reset error:", error);

            if (error.code === "auth/invalid-email") {
                showMessage("Please enter a valid email address.");
            } else if (error.code === "auth/user-not-found") {
                showMessage("No account found with this email address.");
            } else {
                showMessage(error.message);
            }
        }
    });
}

// Google Login
let googleLoginInProgress = false;

googleLoginBtn.addEventListener("click", async () => {
    if (googleLoginInProgress) return;

    googleLoginInProgress = true;
    googleLoginBtn.disabled = true;

    showMessage("");

    try {
        await signInWithPopup(auth, googleProvider);

    } catch (error) {
        console.error("Google login error:", error);

        if (error.code === "auth/cancelled-popup-request") {
            showMessage("A previous Google login request is processing.");
        } else if (error.code === "auth/popup-closed-by-user") {
            showMessage("Google login was cancelled.");
        } else {
            showMessage(error.message);
        }

    } finally {
        googleLoginInProgress = false;
        googleLoginBtn.disabled = false;
    }
});

// Authentication state
// Authentication state - DIAGNOSTIC
onAuthStateChanged(auth, (user) => {

    console.log(
        "AUTH STATE CHANGED:",
        user ? "SIGNED IN - " + user.email : "SIGNED OUT"
    );

    if (user) {
        authPage.style.display = "none";
        dashboardPage.style.display = "block";

        if (typeof window.showPage === "function") {
            window.showPage("overview");
        }

    } else {
        authPage.style.display = "flex";
        dashboardPage.style.display = "none";

        switchAuth("login");
    }

});

// Logout
window.logout = async function () {
    try {
        await signOut(auth);
    } catch (error) {
        console.error("Logout error:", error);
        showMessage(error.message);
    }
};
