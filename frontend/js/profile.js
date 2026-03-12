/**
 * Profile Page Logic: View, Edit, and AI Bio Enhancement
 */

let profileId = null; // ID of the profile currently being viewed
let isOwnProfile = false; // Is this the logged-in user's profile?
let viewedUserData = null;

// Parse ID from URL (e.g., profile.html?id=123)
const urlParams = new URLSearchParams(window.location.search);
const qsId = urlParams.get('id');

async function loadProfileData() {
    // If auth hasn't synced yet, return. Auth observer will call this.
    if (!currentUserData) return;
    
    // Determine whose profile to load
    if (qsId && qsId !== currentUserData._id) {
        profileId = qsId;
        isOwnProfile = false;
    } else {
        profileId = currentUserData._id;
        isOwnProfile = true;
        viewedUserData = currentUserData;
    }

    try {
        if (!isOwnProfile) {
            const res = await apiRequest(`/users/profile/${profileId}`);
            viewedUserData = res.user;
        }

        renderProfileUI();

    } catch (error) {
        console.error("Error loading profile", error);
        showToast("Error loading profile data", "error");
        document.getElementById('profile-name').innerText = "User Not Found";
    } finally {
        document.getElementById('profile-loader').classList.add('hide');
    }
}

function renderProfileUI() {
    const defaultAvatar = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/></svg>';
    
    // Image
    const imgElem = document.getElementById('profile-img');
    imgElem.src = viewedUserData.profilePicture || defaultAvatar;
    imgElem.classList.remove('avatar-placeholder');

    // Details
    document.getElementById('profile-name').innerText = viewedUserData.name;
    document.getElementById('profile-email').innerText = viewedUserData.email;
    document.getElementById('profile-connections').innerText = viewedUserData.connections.length;
    
    // Bio
    const bioText = document.getElementById('profile-about-text');
    const headlineText = document.getElementById('profile-headline');
    
    if (viewedUserData.bio && viewedUserData.bio.trim() !== '') {
        bioText.innerText = viewedUserData.bio;
        headlineText.innerText = viewedUserData.bio;
        headlineText.classList.remove('hide');
        headlineText.classList.add('line-clamp-2'); // Limiter for header
    } else {
        bioText.innerText = isOwnProfile ? "Tell people about your professional experience." : "No bio provided.";
        headlineText.classList.add('hide');
    }

    // Skills
    renderSkillsList();

    // Permissions logic
    if (isOwnProfile) {
        document.getElementById('upload-avatar-overlay').classList.remove('hide');
        document.getElementById('edit-profile-btn-top').classList.remove('hide');
        document.getElementById('edit-about-icon').classList.remove('hide');
        document.getElementById('add-skill-icon').classList.remove('hide');
        document.getElementById('connect-action-container').classList.add('hide');
    } else {
        document.getElementById('upload-avatar-overlay').classList.add('hide');
        document.getElementById('edit-profile-btn-top').classList.add('hide');
        document.getElementById('edit-about-icon').classList.add('hide');
        document.getElementById('add-skill-icon').classList.add('hide');
        
        // Show connect button
        const connectCont = document.getElementById('connect-action-container');
        const connectBtn = document.getElementById('connect-btn');
        connectCont.classList.remove('hide');

        const isConnected = currentUserData.connections.includes(viewedUserData._id);
        
        if (isConnected) {
            connectBtn.innerHTML = `<i class="fa-solid fa-user-check"></i> <span>Connected</span>`;
            connectBtn.classList.replace('bg-brand-600', 'bg-gray-200');
            connectBtn.classList.replace('text-white', 'text-gray-800');
            connectBtn.classList.replace('hover:bg-brand-700', 'hover:bg-gray-300');
        } else {
            connectBtn.innerHTML = `<i class="fa-solid fa-user-plus"></i> <span>Connect</span>`;
            connectBtn.classList.replace('bg-gray-200', 'bg-brand-600');
            connectBtn.classList.replace('text-gray-800', 'text-white');
            connectBtn.classList.replace('hover:bg-gray-300', 'hover:bg-brand-700');
        }
    }
}

function renderSkillsList() {
    const container = document.getElementById('profile-skills');
    
    if (!viewedUserData.skills || viewedUserData.skills.length === 0) {
        container.innerHTML = `<span class="text-sm text-gray-500 italic">No skills added yet.</span>`;
        return;
    }

    container.innerHTML = viewedUserData.skills.map((skill, index) => {
        if (isOwnProfile) {
            return `<span class="skill-tag deletable group relative pr-8" onclick="deleteSkill(${index})">
                        ${skill} 
                        <i class="fa-solid fa-xmark absolute right-3 top-[7px] text-xs text-transparent group-hover:text-red-500 transition"></i>
                    </span>`;
        }
        return `<span class="skill-tag">${skill}</span>`;
    }).join('');
}

// ─── Edit Modal Methods ──────────────────────────────────
function openEditModal() {
    document.getElementById('edit-name').value = viewedUserData.name;
    document.getElementById('edit-bio').value = viewedUserData.bio || '';
    
    document.getElementById('edit-modal').classList.remove('hidden');
    document.getElementById('edit-modal').classList.add('flex');
    document.body.style.overflow = 'hidden';
}

function closeEditModal() {
    document.getElementById('edit-modal').classList.add('hidden');
    document.getElementById('edit-modal').classList.remove('flex');
    document.body.style.overflow = 'auto';
}

async function saveProfile(e) {
    e.preventDefault();
    const btn = document.querySelector('#edit-profile-form button[type="submit"]');
    const loader = document.getElementById('save-loader');
    
    const name = document.getElementById('edit-name').value.trim();
    const bio = document.getElementById('edit-bio').value.trim();

    try {
        btn.disabled = true;
        loader.classList.remove('hide');

        const { user } = await apiRequest('/users/profile', 'PUT', { name, bio });
        
        currentUserData = user;
        viewedUserData = user;
        
        // Refresh UI globally
        renderProfileUI();
        populateNavUser(user);
        
        closeEditModal();
        showToast("Profile updated!");

    } catch (error) {
        showToast("Update failed: " + error.message, "error");
    } finally {
        btn.disabled = false;
        loader.classList.add('hide');
    }
}

// ─── AI Context ──────────────────────────────────────────
async function enhanceBioDraft() {
    const bioInput = document.getElementById('edit-bio');
    const loader = document.getElementById('bio-ai-loader');
    const roughBio = bioInput.value.trim();

    if (!roughBio) {
        showToast("Enter a rough draft first!", "error");
        return;
    }

    try {
        loader.classList.remove('hide');
        
        // Groq API call proxy through backend
        const { enhancedBio } = await apiRequest('/ai/enhance-bio', 'POST', { bio: roughBio });
        
        bioInput.value = enhancedBio;
        showToast("Bio magically enhanced!");

    } catch (error) {
        showToast("AI enhancement failed.", "error");
    } finally {
        loader.classList.add('hide');
    }
}

// ─── Avatar Upload ────────────────────────────────────────
async function uploadAvatar(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Show spinner on image
    document.getElementById('profile-loader').classList.remove('hide');

    const reader = new FileReader();
    reader.onload = async (ev) => {
        try {
            const base64 = ev.target.result;
            const { user } = await apiRequest('/users/profile', 'PUT', { profilePicture: base64 });
            
            currentUserData = user;
            viewedUserData = user;
            renderProfileUI();
            populateNavUser(user);
            showToast("Profile picture updated!");

        } catch (err) {
            showToast("Failed to upload image.", "error");
        } finally {
            document.getElementById('profile-loader').classList.add('hide');
            e.target.value = ''; // reset input
        }
    };
    reader.readAsDataURL(file);
}

// ─── Skills Management ────────────────────────────────────
function openSkillModal() {
    document.getElementById('new-skill-input').value = '';
    document.getElementById('skill-modal').classList.remove('hidden');
    document.getElementById('skill-modal').classList.add('flex');
    document.body.style.overflow = 'hidden';
}

function closeSkillModal() {
    document.getElementById('skill-modal').classList.add('hidden');
    document.getElementById('skill-modal').classList.remove('flex');
    document.body.style.overflow = 'auto';
}

async function addSkill(e) {
    e.preventDefault();
    const btn = document.querySelector('#add-skill-form button[type="submit"]');
    const input = document.getElementById('new-skill-input');
    const skill = input.value.trim();

    if (!skill) return;

    if (viewedUserData.skills.some(s => s.toLowerCase() === skill.toLowerCase())) {
        showToast("Skill already exists!", "error");
        return;
    }

    try {
        btn.disabled = true;
        const newSkills = [...viewedUserData.skills, skill];
        const { user } = await apiRequest('/users/profile', 'PUT', { skills: newSkills });
        
        currentUserData = user;
        viewedUserData = user;
        renderProfileUI();
        
        closeSkillModal();
        showToast("Skill added!");
    } catch (err) {
        showToast("Failed to add skill", "error");
    } finally {
        btn.disabled = false;
    }
}

async function deleteSkill(index) {
    const newSkills = [...viewedUserData.skills];
    newSkills.splice(index, 1);

    try {
        const { user } = await apiRequest('/users/profile', 'PUT', { skills: newSkills });
        currentUserData = user;
        viewedUserData = user;
        renderProfileUI();
    } catch (err) {
        showToast("Failed to remove skill", "error");
    }
}

// ─── Connection Toggle ───────────────────────────────────
async function toggleConnect() {
    try {
        const { connected } = await apiRequest(`/users/connect/${viewedUserData._id}`, 'POST');
        
        // Update local session array to toggle id
        if (connected) {
            currentUserData.connections.push(viewedUserData._id);
            viewedUserData.connections.push(currentUserData._id); // Local simulation
        } else {
            currentUserData.connections = currentUserData.connections.filter(id => id !== viewedUserData._id);
            viewedUserData.connections = viewedUserData.connections.filter(id => id !== currentUserData._id);
        }

        renderProfileUI();
        showToast(connected ? "Connected!" : "Connection removed.");

    } catch (err) {
        showToast("Failed to change connection status.", "error");
    }
}

if (window.location.pathname === '/profile.html') {
    if (currentUserData) {
        loadProfileData();
    }
}
