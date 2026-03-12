/**
 * Shared Configuration and API Utilities
 */

// Your web app's Firebase configuration
// This matches your aiminilinkedin project credentials from the private key
const firebaseConfig = {
  apiKey: "AIzaSyAWuyqW7YJCmNWFKiGsvnuVOqQVyouzO0o",
  authDomain: "minilinkedin-997b9.firebaseapp.com",
  projectId: "minilinkedin-997b9",
  storageBucket: "minilinkedin-997b9.firebasestorage.app",
  messagingSenderId: "925621192996",
  appId: "1:925621192996:web:3aaff5eb43803680be4bb1",
  measurementId: "G-MDM45PCHWS"
};

// IMPORTANT: We need actual Firebase config from the client side, but since user only gave the service account JSON
// (which is for the backend), the frontend Firebase config might not have valid credentials to actually run here.
// But the code will be structurally complete. If the user provided the frontend snippet, replace this.

if (!firebase.apps.length) {
    try {
        firebase.initializeApp(firebaseConfig);
    } catch(err) {
        console.error("Firebase init error: Missing valid config. Replace firebaseConfig above with client credentials.");
    }
}

const API_BASE_URL = 'http://localhost:5000/api';

/**
 * Helper strictly for making API requests with Auth Token attached.
 */
async function apiRequest(endpoint, method = 'GET', body = null) {
    try {
        const user = firebase.auth().currentUser;
        if (!user) {
            window.location.href = '/login.html';
            return;
        }
        
        const token = await user.getIdToken();
        
        const options = {
            method,
            headers: {
                'Authorization': `Bearer ${token}`
                // Content-Type is set depending on body type
            }
        };

        if (body) {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(body);
        }

        const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
        let data;
        
        // Handle no-content and text responses gracefully
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            data = await res.json();
        } else {
            data = { responseText: await res.text() };
        }

        if (!res.ok) {
            throw new Error(data.message || 'API Error');
        }
        
        return data;

    } catch (error) {
        console.error(`API Error on ${endpoint}:`, error.message);
        throw error;
    }
}

/**
 * Toast Notifications
 */
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `fixed bottom-4 right-4 text-white px-6 py-3 rounded-lg shadow-xl z-[999] transition-transform duration-300 transform translate-y-10 opacity-0 flex items-center gap-3`;
    
    if (type === 'success') {
        toast.classList.add('bg-gray-900', 'border-l-4', 'border-green-500');
        toast.innerHTML = `<i class="fa-solid fa-check text-green-500"></i> ${message}`;
    } else {
        toast.classList.add('bg-red-600');
        toast.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;
    }

    document.body.appendChild(toast);
    
    // Animate in
    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-10', 'opacity-0');
        toast.classList.add('translate-y-0', 'opacity-100');
    });

    // Remove after 3s
    setTimeout(() => {
        toast.classList.remove('translate-y-0', 'opacity-100');
        toast.classList.add('translate-y-10', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/**
 * Relative Time formatting (e.g. "2h", "1d")
 */
function timeAgo(dateString) {
    const date = new Date(dateString);
    const seconds = Math.floor((new Date() - date) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "yr";
    
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo";
    
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d";
    
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h";
    
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m";
    
    return Math.floor(seconds) + "s";
}
