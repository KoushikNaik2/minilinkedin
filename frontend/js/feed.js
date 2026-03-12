/**
 * Feed Logic: Loading posts, interacting, creating posts, and notifications
 */

// ─── Post Modal Logic ────────────────────────────────────
let imageBase64 = null;

function openPostModal(action = null) {
    document.getElementById('post-modal').classList.remove('hidden');
    document.getElementById('post-modal').classList.add('flex');
    document.body.style.overflow = 'hidden';
    
    if (action === 'image') {
        document.getElementById('post-image-input').click();
    }
}

function closePostModal() {
    document.getElementById('post-modal').classList.add('hidden');
    document.getElementById('post-modal').classList.remove('flex');
    document.body.style.overflow = 'auto';
    
    // Reset contents
    document.getElementById('post-caption').value = '';
    removeImage();
}

function previewImage(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            imageBase64 = e.target.result;
            document.getElementById('post-image-preview').src = imageBase64;
            document.getElementById('image-preview-container').classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
}

function removeImage() {
    imageBase64 = null;
    document.getElementById('post-image-preview').src = '';
    document.getElementById('image-preview-container').classList.add('hidden');
    document.getElementById('post-image-input').value = '';
}

// ─── AI Caption Enhancer ──────────────────────────────────
async function handleEnhanceCaption() {
    const captionInput = document.getElementById('post-caption');
    const btn = document.getElementById('enhance-caption-btn');
    const loader = document.getElementById('enhance-loading');
    
    const rough = captionInput.value.trim();
    if (!rough) {
        showToast("Type something first before enhancing!", "error");
        return;
    }

    try {
        btn.disabled = true;
        loader.classList.remove('hide');
        
        const data = await apiRequest('/ai/enhance-caption', 'POST', { caption: rough });
        
        captionInput.value = data.enhancedCaption;
        showToast("Caption enhanced successfully!");
        
    } catch (error) {
        showToast("Failed to enhance caption.", "error");
    } finally {
        btn.disabled = false;
        loader.classList.add('hide');
    }
}

// ─── Submit Post ──────────────────────────────────────────
async function submitPost() {
    const caption = document.getElementById('post-caption').value.trim();
    const btn = document.getElementById('submit-post-btn');
    const loader = document.getElementById('post-loading');
    
    if (!caption && !imageBase64) {
        showToast("Post cannot be empty", "error");
        return;
    }

    try {
        btn.disabled = true;
        loader.classList.remove('hide');
        
        await apiRequest('/posts', 'POST', {
            caption,
            image: imageBase64
        });
        
        closePostModal();
        showToast("Post created successfully!");
        loadFeed(); // Reload feed completely
        
        // Wait 2 secs then check for new notifications (skill match could have occurred)
        setTimeout(loadNotifications, 2000);
        
    } catch (error) {
        showToast("Failed to create post", "error");
        btn.disabled = false;
        loader.classList.add('hide');
    }
}

// ─── Feed Loading ──────────────────────────────────────────
async function loadFeed() {
    const feedContainer = document.getElementById('feed-container');
    
    try {
        const data = await apiRequest('/posts/feed?limit=20');
        
        if (data.posts.length === 0) {
            feedContainer.innerHTML = `
                <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-500">
                    <i class="fa-solid fa-newspaper text-5xl mb-3 text-gray-300"></i>
                    <p class="font-medium text-gray-900 mb-1">Your feed is empty</p>
                    <p class="text-sm">Follow people or create a post to get started.</p>
                </div>`;
            return;
        }

        // Render posts
        feedContainer.innerHTML = data.posts.map(post => createPostCard(post)).join('');
        
    } catch (error) {
        console.error("Failed to load feed", error);
        feedContainer.innerHTML = `<p class="text-center text-red-500 my-4">Error loading feed.</p>`;
    }
}

function createPostCard(post) {
    const authorImg = post.author.profilePicture || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/></svg>';
    const isLiked = post.likes.some(like => like._id === currentUserData._id || like === currentUserData._id); // Handling population
    const likesCount = post.likes.length;
    const commentsCount = post.comments.length;
    
    // Formatting text (newlines -> br, basic linkify)
    const formattedCaption = post.caption.replace(/\n/g, '<br/>');

    // Make comments html
    const commentsHtml = post.comments.map(c => {
        const cImg = c.user.profilePicture || 'https://via.placeholder.com/150';
        return `
            <div class="flex gap-2">
                <img src="${cImg}" class="w-8 h-8 rounded-full border border-gray-200 object-cover mt-1 shrink-0">
                <div class="bg-gray-100 rounded-xl rounded-tl-none p-3 text-sm flex-1">
                    <p class="font-semibold text-gray-900">${c.user.name}</p>
                    <p class="text-gray-700 mt-1 break-words">${c.text}</p>
                </div>
            </div>`;
    }).join('');

    return `
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-4 relative" id="post-${post._id}">
        <!-- Author Header -->
        <div class="flex gap-3 items-center mb-3">
            <a href="/profile.html?id=${post.author._id}"><img src="${authorImg}" class="w-12 h-12 rounded-full border border-gray-200 object-cover hover:ring-2 ring-brand-500 transition cursor-pointer"></a>
            <div>
                <a href="/profile.html?id=${post.author._id}" class="font-bold text-gray-900 text-[15px] hover:text-brand-600 hover:underline transition">${post.author.name}</a>
                <p class="text-xs text-gray-500 flex items-center gap-1">${timeAgo(post.createdAt)} • <i class="fa-solid fa-earth-americas"></i></p>
            </div>
        </div>

        <!-- Detected Skills Pill -->
        ${post.detectedSkills && post.detectedSkills.length > 0 ? 
            `<div class="mb-2 flex flex-wrap gap-1">
                ${post.detectedSkills.map(s => `<span class="bg-brand-50 border border-brand-100 text-brand-700 text-[10px] font-semibold px-2 py-0.5 rounded-full"><i class="fa-solid fa-bolt text-brand-500"></i> ${s}</span>`).join('')}
             </div>` : ''}

        <!-- Caption -->
        <p class="text-gray-900 text-sm mb-3 whitespace-pre-line leading-relaxed">${formattedCaption}</p>

        <!-- Image -->
        ${post.image ? `<img src="${post.image}" class="w-full rounded-lg object-contain max-h-[500px] border border-gray-100 bg-gray-50 mb-3 block">` : ''}

        <!-- Stats -->
        <div class="flex justify-between items-center text-xs text-gray-500 pb-2 border-b border-gray-100 mb-2 px-1">
            <span class="flex items-center gap-1">
                <span class="bg-brand-500 w-4 h-4 rounded-full flex items-center justify-center text-[10px] text-white"><i class="fa-solid fa-thumbs-up"></i></span>
                <span id="likes-count-${post._id}">${likesCount}</span>
            </span>
            <span class="hover:underline cursor-pointer" onclick="toggleComments('${post._id}')">${commentsCount} comments</span>
        </div>

        <!-- Actions -->
        <div class="flex justify-between items-center px-2 py-1">
            <button class="flex-1 flex justify-center items-center gap-2 py-2 rounded-lg font-medium text-sm transition transition-colors ${isLiked ? 'text-brand-600 hover:bg-brand-50 font-bold' : 'text-gray-500 hover:bg-gray-100'}" id="like-btn-${post._id}" onclick="toggleLike('${post._id}')">
                <i class="${isLiked ? 'fa-solid' : 'fa-regular'} fa-thumbs-up text-lg"></i> Like
            </button>
            <button class="flex-1 flex justify-center items-center gap-2 text-gray-500 hover:bg-gray-100 py-2 rounded-lg font-medium text-sm transition" onclick="toggleComments('${post._id}')">
                <i class="fa-regular fa-comment text-lg"></i> Comment
            </button>
            <button class="flex-1 flex justify-center items-center gap-2 text-gray-500 hover:bg-gray-100 py-2 rounded-lg font-medium text-sm transition">
                <i class="fa-solid fa-share sm:text-lg"></i> <span class="hidden sm:block">Share</span>
            </button>
        </div>

        <!-- Comments Section -->
        <div id="comments-section-${post._id}" class="hidden mt-3 pt-3 border-t border-gray-100">
            <!-- Comment Input -->
            <div class="flex gap-2 items-center mb-4">
                <img src="${currentUserData?.profilePicture || 'https://via.placeholder.com/150'}" class="w-8 h-8 rounded-full border border-gray-200">
                <div class="flex-1 relative">
                    <input type="text" id="comment-input-${post._id}" class="w-full bg-gray-100 border border-gray-200 text-sm rounded-full py-2 pl-4 pr-12 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:bg-white transition" placeholder="Add a comment..." onkeypress="if(event.key === 'Enter') submitComment('${post._id}')">
                    <button class="absolute right-3 top-1/2 transform -translate-y-1/2 text-brand-600 font-bold text-xs" onclick="submitComment('${post._id}')">Post</button>
                </div>
            </div>

            <!-- Comments List -->
            <div class="space-y-4" id="comments-list-${post._id}">
                ${commentsHtml}
            </div>
        </div>
    </div>`;
}

async function toggleLike(postId) {
    try {
        const data = await apiRequest(`/posts/${postId}/like`, 'POST');
        const btn = document.getElementById(`like-btn-${postId}`);
        const countSpan = document.getElementById(`likes-count-${postId}`);
        
        countSpan.innerText = data.likesCount;
        
        if (data.liked) {
            btn.classList.replace('text-gray-500', 'text-brand-600');
            btn.classList.replace('hover:bg-gray-100', 'hover:bg-brand-50');
            btn.classList.add('font-bold');
            btn.querySelector('i').classList.replace('fa-regular', 'fa-solid');
        } else {
            btn.classList.replace('text-brand-600', 'text-gray-500');
            btn.classList.replace('hover:bg-brand-50', 'hover:bg-gray-100');
            btn.classList.remove('font-bold');
            btn.querySelector('i').classList.replace('fa-solid', 'fa-regular');
        }
    } catch (error) {
        showToast("Like failed", "error");
    }
}

function toggleComments(postId) {
    const sec = document.getElementById(`comments-section-${postId}`);
    sec.classList.toggle('hidden');
    if (!sec.classList.contains('hidden')) {
        document.getElementById(`comment-input-${postId}`).focus();
    }
}

async function submitComment(postId) {
    const input = document.getElementById(`comment-input-${postId}`);
    const text = input.value.trim();
    if (!text) return;

    try {
        input.disabled = true;
        const data = await apiRequest(`/posts/${postId}/comment`, 'POST', { text });
        
        input.value = '';
        input.disabled = false;
        
        const c = data.comment;
        const cImg = c.user.profilePicture || 'https://via.placeholder.com/150';
        
        const cHtml = `
            <div class="flex gap-2 mb-4">
                <img src="${cImg}" class="w-8 h-8 rounded-full border border-gray-200 mt-1 object-cover shrink-0">
                <div class="bg-gray-100 rounded-xl rounded-tl-none p-3 text-sm flex-1">
                    <p class="font-semibold text-gray-900">${c.user.name}</p>
                    <p class="text-gray-700 mt-1 break-words">${c.text}</p>
                </div>
            </div>`;
            
        document.getElementById(`comments-list-${postId}`).insertAdjacentHTML('beforeend', cHtml);
        
    } catch (error) {
        input.disabled = false;
        showToast("Comment failed", "error");
    }
}

// ─── Suggestions & Notifications (Right Sidebar) ──────────
async function loadSuggestions() {
    const list = document.getElementById('suggestions-list');
    try {
        const data = await apiRequest('/users/suggestions');
        
        if(data.users.length === 0) {
            list.innerHTML = `<p class="text-xs text-gray-500 text-center py-2">No new suggestions.</p>`;
            return;
        }

        list.innerHTML = data.users.map(u => `
            <div class="flex items-center gap-3" id="sugg-${u._id}">
                <a href="/profile.html?id=${u._id}"><img src="${u.profilePicture || 'https://via.placeholder.com/150'}" class="w-10 h-10 rounded-full border border-gray-100 object-cover cursor-pointer"></a>
                <div class="flex-1 min-w-0">
                    <a href="/profile.html?id=${u._id}" class="font-semibold text-sm text-gray-900 truncate block hover:underline">${u.name}</a>
                    <p class="text-xs text-gray-500 truncate">${u.bio || 'New member'}</p>
                </div>
                <button class="text-brand-600 hover:bg-brand-50 border border-brand-600 p-1.5 rounded-full transition w-8 h-8 flex items-center justify-center shrink-0" title="Connect" onclick="quickConnect('${u._id}')">
                    <i class="fa-solid fa-user-plus text-xs"></i>
                </button>
            </div>
        `).join('');
    } catch (e) {
        // Soft fail
    }
}

async function quickConnect(userId) {
    try {
        await apiRequest(`/users/connect/${userId}`, 'POST');
        document.getElementById(`sugg-${userId}`).remove();
        showToast("Connected!");
        
        // Update sidebar count visually
        const countSpan = document.getElementById('sidebar-connections-count');
        if (countSpan && currentUserData) {
            countSpan.innerText = parseInt(countSpan.innerText) + 1;
        }

    } catch (e) {
        showToast("Connection failed", "error");
    }
}

async function loadNotifications() {
    const list = document.getElementById('notifications-list');
    const badge = document.getElementById('notif-badge');
    const markAllBtn = document.getElementById('mark-all-read-btn');
    
    try {
        const data = await apiRequest('/notifications');
        
        if (data.unreadCount > 0) {
            badge.innerText = data.unreadCount > 9 ? '9+' : data.unreadCount;
            badge.classList.remove('hide');
            markAllBtn.classList.remove('hide');
        } else {
            badge.classList.add('hide');
            markAllBtn.classList.add('hide');
        }

        if (data.notifications.length === 0) {
            list.innerHTML = `<p class="text-xs text-gray-500 text-center py-4">No recent notifications</p>`;
            return;
        }

        list.innerHTML = data.notifications.map(n => {
            let icon = '<i class="fa-solid fa-bell text-gray-400"></i>';
            if (n.type === 'skill_match') icon = '<i class="fa-solid fa-bolt text-yellow-500"></i>';
            
            return `
            <div class="flex gap-3 text-xs p-2 rounded-lg transition ${n.read ? 'opacity-70' : 'bg-brand-50 font-medium'}" onclick="markNotifRead('${n._id}')">
                <div class="mt-0.5 text-base flex-shrink-0">${icon}</div>
                <div>
                    <p class="text-gray-800 leading-tight mb-1">${n.message}</p>
                    <span class="text-[10px] text-gray-400">${timeAgo(n.createdAt)}</span>
                </div>
            </div>`;
        }).join('');

    } catch (e) {
        // Soft fail
    }
}

async function markNotifRead(id) {
    try {
        await apiRequest(`/notifications/${id}/read`, 'PUT');
        loadNotifications(); // Reload to update UI
    } catch (e) {}
}

async function markAllNotificationsRead() {
    try {
        await apiRequest('/notifications/read-all', 'PUT');
        loadNotifications();
    } catch (e) {}
}

// Global UI clicks
document.addEventListener('click', (e) => {
    // Mobile Profile Dropdown specific (if needed in nav)
    const profileMenu = document.getElementById('nav-profile-menu');
    // If we click outside, handled automatically by tailwind group-hover logic usually,
    // but just in case we need JS toggles.
});

// Initial boot
if(window.location.pathname === '/' || window.location.pathname === '/index.html') {
    // Called when auth sync completes, but safe to call if already completed
    if (currentUserData) {
        loadFeed();
        loadSuggestions();
        loadNotifications();
    }
}
