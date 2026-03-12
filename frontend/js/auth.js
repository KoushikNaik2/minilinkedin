/**
 * Authentication Observer and Session Logic
 */

let currentUserData = null;

firebase.auth().onAuthStateChanged(async (user) => {
    const isLoginPage = window.location.pathname.includes('/login.html');

    if (user) {
        // User is logged in via Firebase
        try {
            // Force token refresh on signup to ensure Backend Middleware accepts it
            const token = await user.getIdToken(true);
            
            // Check if there's a temp name from signup
            const tempName = window.localStorage.getItem('tempSignupName');
            
            // Register or Fetch User from our MongoDB via Backend
            const response = await fetch(`${API_BASE_URL}/users/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(tempName ? { name: tempName } : {})
            });
            
            const data = await response.json();
            
            if (data.success) {
                currentUserData = data.user;
                window.localStorage.removeItem('tempSignupName'); // Clear temp
                
                // If on login page, redirect to feed
                if (isLoginPage) {
                    window.location.href = '/';
                } else {
                    // Populate Nav and Sidebar (if on feed or profile)
                    populateNavUser(currentUserData);
                    if (typeof loadFeed === 'function') loadFeed(); // Feed page trigger
                    if (typeof loadProfileData === 'function') loadProfileData(); // Profile page trigger
                    if (typeof loadNotifications === 'function') loadNotifications(); // Fetch notifications
                }
            } else {
                console.error("Failed to register backend user:", data.message);
                firebase.auth().signOut();
            }

        } catch (error) {
            console.error("Auth sync error:", error);
        }

    } else {
        // No user is logged in
        if (!isLoginPage) {
            window.location.href = '/login.html';
        }
    }
});

// Logout handler (attaches to buttons with id 'logout-btn' or 'nav-logout-btn')
document.addEventListener('click', (e) => {
    if (e.target.closest('#logout-btn') || e.target.closest('#nav-logout-btn')) {
        firebase.auth().signOut().then(() => {
            window.location.href = '/login.html';
        });
    }
});

function populateNavUser(user) {
    const defaultAvatar = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/></svg>';
    
    // Header Nav Avatar
    const navImg = document.getElementById('nav-user-img');
    if (navImg) {
        navImg.src = user.profilePicture || defaultAvatar;
        navImg.classList.remove('avatar-placeholder');
    }
    
    // Create Post Modal Avatar (Feed Only)
    const modalImg = document.getElementById('modal-user-img');
    if (modalImg) modalImg.src = user.profilePicture || defaultAvatar;
    
    const mpImg = document.getElementById('create-post-user-img');
    if (mpImg) mpImg.src = user.profilePicture || defaultAvatar;

    const modalName = document.getElementById('modal-user-name');
    if (modalName) modalName.innerText = user.name;
    
    // Profile Sidebar (Feed Only)
    const sbImg = document.getElementById('sidebar-user-img');
    if (sbImg) {
        sbImg.src = user.profilePicture || defaultAvatar;
        sbImg.classList.remove('avatar-placeholder');
    }
    
    const sbName = document.getElementById('sidebar-user-name');
    if (sbName) sbName.innerText = user.name;
    
    const sbBio = document.getElementById('sidebar-user-bio');
    if (sbBio) sbBio.innerText = user.bio || "Add a bio to your profile.";
    
    const sbConn = document.getElementById('sidebar-connections-count');
    if (sbConn) sbConn.innerText = user.connections ? user.connections.length : 0;
    
    const sbSkills = document.getElementById('sidebar-skills');
    if (sbSkills && user.skills) {
        if (user.skills.length > 0) {
            sbSkills.innerHTML = user.skills.slice(0, 5).map(s => 
                `<span class="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px] font-medium border border-gray-200">${s}</span>`
            ).join('');
        } else {
            sbSkills.innerHTML = '<span class="text-[10px] text-gray-500">No skills added.</span>';
        }
    }
}
