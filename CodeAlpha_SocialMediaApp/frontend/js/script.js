// ---------- Config ----------
const API_BASE = 'http://localhost:5001/api';

// ---------- State ----------
let currentUser = JSON.parse(localStorage.getItem('echo_user')) || null;
let authMode = 'login';
let posts = [];
let allUsers = [];
let pendingImageBase64 = '';
let editingPostId = null;

// ---------- DOM refs ----------
const postsContainer = document.getElementById('postsContainer');
const searchInput = document.getElementById('searchInput');
const searchResults = document.getElementById('searchResults');

const createPostBtn = document.getElementById('createPostBtn');
const openComposer = document.getElementById('openComposer');
const composerOverlay = document.getElementById('composerOverlay');
const closeComposer = document.getElementById('closeComposer');
const composerTitle = document.getElementById('composerTitle');
const postForm = document.getElementById('postForm');
const postContent = document.getElementById('postContent');
const postError = document.getElementById('postError');
const postSubmitBtn = document.getElementById('postSubmitBtn');
const composerAvatar = document.getElementById('composerAvatar');
const composerModalAvatar = document.getElementById('composerModalAvatar');
const composerModalName = document.getElementById('composerModalName');

const postImageFile = document.getElementById('postImageFile');
const pickImageBtn = document.getElementById('pickImageBtn');
const imagePreviewWrap = document.getElementById('imagePreviewWrap');
const imagePreview = document.getElementById('imagePreview');
const removeImage = document.getElementById('removeImage');

const authOverlay = document.getElementById('authOverlay');
const closeAuth = document.getElementById('closeAuth');
const authForm = document.getElementById('authForm');
const authTitle = document.getElementById('authTitle');
const authSubmit = document.getElementById('authSubmit');
const authError = document.getElementById('authError');
const nameGroup = document.getElementById('nameGroup');
const nameInput = document.getElementById('nameInput');
const emailInput = document.getElementById('emailInput');
const passwordInput = document.getElementById('passwordInput');
const authSwitchText = document.getElementById('authSwitchText');
const authSwitchBtn = document.getElementById('authSwitchBtn');

const headerAvatar = document.getElementById('headerAvatar');
const sidebarAvatar = document.getElementById('sidebarAvatar');
const sidebarName = document.getElementById('sidebarName');
const sidebarEmail = document.getElementById('sidebarEmail');
const sidebarAuthBtn = document.getElementById('sidebarAuthBtn');
const suggestionsList = document.getElementById('suggestionsList');

const profileBtn = document.getElementById('profileBtn');
const profileOverlay = document.getElementById('profileOverlay');
const closeProfile = document.getElementById('closeProfile');
const profileContent = document.getElementById('profileContent');

const toast = document.getElementById('toast');

// ---------- Helpers ----------
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('active');
  setTimeout(() => toast.classList.remove('active'), 2200);
}

function initials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

// Renders either a profile photo image or initials, as inner HTML for an .avatar-circle span
function avatarInner(user) {
  if (user && user.profilePicture) {
    return `<img src="${user.profilePicture}" alt="${user.name}">`;
  }
  return initials(user ? user.name : '');
}

function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return Math.floor(diff / 86400) + 'd ago';
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function updateAuthUI() {
  if (currentUser) {
    const inner = avatarInner(currentUser);
    headerAvatar.innerHTML = inner;
    composerAvatar.innerHTML = inner;
    sidebarAvatar.innerHTML = inner;
    sidebarName.textContent = currentUser.name;
    sidebarEmail.textContent = currentUser.email;
    sidebarAuthBtn.textContent = 'Logout';
  } else {
    headerAvatar.innerHTML = '?';
    composerAvatar.innerHTML = '?';
    sidebarAvatar.innerHTML = '?';
    sidebarName.textContent = 'Guest';
    sidebarEmail.textContent = 'Login to get started';
    sidebarAuthBtn.textContent = 'Login / Sign up';
  }
}

function requireLogin() {
  if (!currentUser) {
    showToast('Please login first');
    openAuth('login');
    return false;
  }
  return true;
}

// ---------- Auth ----------
function openAuth(mode) {
  authMode = mode;
  authError.textContent = '';
  authForm.reset();
  if (mode === 'login') {
    authTitle.textContent = 'Login';
    authSubmit.textContent = 'Login';
    nameGroup.style.display = 'none';
    authSwitchText.textContent = 'New here?';
    authSwitchBtn.textContent = 'Create an account';
  } else {
    authTitle.textContent = 'Create account';
    authSubmit.textContent = 'Create account';
    nameGroup.style.display = 'block';
    authSwitchText.textContent = 'Already have an account?';
    authSwitchBtn.textContent = 'Login instead';
  }
  authOverlay.classList.add('active');
}

sidebarAuthBtn.addEventListener('click', () => {
  if (currentUser) {
    if (confirm('Log out of ECHO?')) {
      currentUser = null;
      localStorage.removeItem('echo_user');
      updateAuthUI();
      renderSuggestions();
      showToast('Logged out');
    }
  } else {
    openAuth('login');
  }
});

closeAuth.addEventListener('click', () => authOverlay.classList.remove('active'));
authSwitchBtn.addEventListener('click', () => openAuth(authMode === 'login' ? 'register' : 'login'));

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authError.textContent = '';
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  try {
    if (authMode === 'register') {
      const name = nameInput.value.trim();
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      showToast('Account created. Please log in.');
      openAuth('login');
    } else {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');

      currentUser = {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        profilePicture: data.user.profilePicture || ''
      };
      localStorage.setItem('echo_user', JSON.stringify(currentUser));
      localStorage.setItem('echo_token', data.token);

      updateAuthUI();
      authOverlay.classList.remove('active');
      showToast(`Welcome back, ${currentUser.name.split(' ')[0]}`);
      loadUsers();
      loadPosts();
    }
  } catch (err) {
    authError.textContent = err.message;
  }
});

// ---------- Image picker (shared by composer) ----------
pickImageBtn.addEventListener('click', () => postImageFile.click());

postImageFile.addEventListener('change', async () => {
  const file = postImageFile.files[0];
  if (!file) return;
  pendingImageBase64 = await fileToBase64(file);
  imagePreview.src = pendingImageBase64;
  imagePreviewWrap.style.display = 'block';
  pickImageBtn.style.display = 'none';
});

removeImage.addEventListener('click', () => {
  pendingImageBase64 = '';
  postImageFile.value = '';
  imagePreviewWrap.style.display = 'none';
  pickImageBtn.style.display = 'block';
});

// ---------- Composer (create + edit) ----------
function openPostComposer() {
  if (!requireLogin()) return;
  editingPostId = null;
  composerTitle.textContent = 'Create post';
  postSubmitBtn.textContent = 'Share';
  postError.textContent = '';
  postForm.reset();
  pendingImageBase64 = '';
  imagePreviewWrap.style.display = 'none';
  pickImageBtn.style.display = 'block';
  composerModalAvatar.innerHTML = avatarInner(currentUser);
  composerModalName.textContent = currentUser.name;
  composerOverlay.classList.add('active');
}

function openEditComposer(post) {
  editingPostId = post._id;
  composerTitle.textContent = 'Edit post';
  postSubmitBtn.textContent = 'Save changes';
  postError.textContent = '';
  postContent.value = post.content;
  pendingImageBase64 = post.image || '';
  if (pendingImageBase64) {
    imagePreview.src = pendingImageBase64;
    imagePreviewWrap.style.display = 'block';
    pickImageBtn.style.display = 'none';
  } else {
    imagePreviewWrap.style.display = 'none';
    pickImageBtn.style.display = 'block';
  }
  composerModalAvatar.innerHTML = avatarInner(currentUser);
  composerModalName.textContent = currentUser.name;
  composerOverlay.classList.add('active');
}

createPostBtn.addEventListener('click', openPostComposer);
openComposer.addEventListener('click', openPostComposer);
closeComposer.addEventListener('click', () => composerOverlay.classList.remove('active'));

postForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  postError.textContent = '';

  try {
    if (editingPostId) {
      const res = await fetch(`${API_BASE}/posts/${editingPostId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: postContent.value.trim(),
          image: pendingImageBase64
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not update post');
      showToast('Post updated!');
    } else {
      const res = await fetch(`${API_BASE}/posts/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          content: postContent.value.trim(),
          image: pendingImageBase64
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not create post');
      showToast('Posted!');
    }

    composerOverlay.classList.remove('active');
    loadPosts();
  } catch (err) {
    postError.textContent = err.message;
  }
});

// ---------- Feed ----------
async function loadPosts() {
  try {
    const res = await fetch(`${API_BASE}/posts`);
    posts = await res.json();
    renderPosts();
  } catch (err) {
    postsContainer.innerHTML = '<p class="empty-state">Could not load feed.</p>';
  }
}

function renderPosts() {
  if (posts.length === 0) {
    postsContainer.innerHTML = '<p class="empty-state">No posts yet. Be the first to share something!</p>';
    return;
  }

  postsContainer.innerHTML = posts.map((post, index) => {
    const liked = currentUser && post.likes.includes(currentUser.id);
    const isMine = currentUser && post.user && post.user._id === currentUser.id;

    return `
    <div class="post-card" style="animation-delay:${index * 0.03}s" data-id="${post._id}">
      <div class="post-head">
        <span class="avatar-circle post-author-link" data-id="${post.user?._id}">${avatarInner(post.user)}</span>
        <div class="post-head-info post-author-link" data-id="${post.user?._id}">
          <div class="post-author">${post.user?.name || 'Unknown'}</div>
          <div class="post-time">${timeAgo(post.createdAt)}</div>
        </div>
        ${isMine ? `
          <div class="post-menu">
            <button class="post-menu-btn" data-id="${post._id}">⋯</button>
            <div class="post-menu-dropdown" id="menu-${post._id}">
              <button class="edit-option" data-id="${post._id}">✏️ Edit</button>
              <button class="delete-option" data-id="${post._id}">🗑️ Delete</button>
            </div>
          </div>
        ` : ''}
      </div>
      <p class="post-content">${post.content}</p>
      ${post.image ? `<img class="post-image" src="${post.image}" alt="post image">` : ''}
      <div class="post-actions">
        <button class="post-action-btn like-btn ${liked ? 'liked' : ''}" data-id="${post._id}">
          ${liked ? '♥' : '♡'} <span>${post.likes.length}</span>
        </button>
        <button class="post-action-btn comment-toggle-btn" data-id="${post._id}">
          💬 <span>Comments</span>
        </button>
        <button class="post-action-btn share-btn" data-id="${post._id}">
          🔗 <span>Share</span>
        </button>
      </div>
      <div class="comments-section" id="comments-${post._id}">
        <div class="comments-list" id="comments-list-${post._id}">
          <p class="empty-state">Loading comments...</p>
        </div>
        <form class="comment-form" data-id="${post._id}">
          <input type="text" placeholder="Write a comment..." required>
          <button type="submit">Post</button>
        </form>
      </div>
    </div>
  `;
  }).join('');

  document.querySelectorAll('.post-author-link').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => viewProfile(el.dataset.id));
  });

  document.querySelectorAll('.like-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleLike(btn.dataset.id));
  });

  document.querySelectorAll('.comment-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleComments(btn.dataset.id));
  });

  document.querySelectorAll('.comment-form').forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input');
      submitComment(form.dataset.id, input.value.trim());
      input.value = '';
    });
  });

  document.querySelectorAll('.share-btn').forEach(btn => {
    btn.addEventListener('click', () => sharePost(btn.dataset.id));
  });

  document.querySelectorAll('.post-menu-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const dropdown = document.getElementById(`menu-${btn.dataset.id}`);
      document.querySelectorAll('.post-menu-dropdown.open').forEach(d => {
        if (d !== dropdown) d.classList.remove('open');
      });
      dropdown.classList.toggle('open');
    });
  });

  document.querySelectorAll('.edit-option').forEach(btn => {
    btn.addEventListener('click', () => {
      const post = posts.find(p => p._id === btn.dataset.id);
      if (post) openEditComposer(post);
    });
  });

  document.querySelectorAll('.delete-option').forEach(btn => {
    btn.addEventListener('click', () => deletePost(btn.dataset.id));
  });
}

// Close any open post menu when clicking elsewhere
document.addEventListener('click', () => {
  document.querySelectorAll('.post-menu-dropdown.open').forEach(d => d.classList.remove('open'));
});

// ---------- User Search ----------
let searchDebounce;
searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  const query = searchInput.value.trim();

  if (!query) {
    searchResults.classList.remove('open');
    searchResults.innerHTML = '';
    return;
  }

  searchDebounce = setTimeout(async () => {
    try {
      const res = await fetch(`${API_BASE}/users/search/${encodeURIComponent(query)}`);
      const users = await res.json();

      if (users.length === 0) {
        searchResults.innerHTML = '<p class="empty-state">No users found.</p>';
      } else {
        searchResults.innerHTML = users.map(u => `
          <div class="search-result-item" data-id="${u._id}">
            <span class="avatar-circle">${avatarInner(u)}</span>
            <div>
              <div class="search-result-name">${u.name}</div>
              <div class="search-result-email">${u.email}</div>
            </div>
          </div>
        `).join('');

        document.querySelectorAll('.search-result-item').forEach(item => {
          item.addEventListener('click', () => {
            searchResults.classList.remove('open');
            searchInput.value = '';
            viewProfile(item.dataset.id);
          });
        });
      }

      searchResults.classList.add('open');
    } catch (err) {
      console.error(err);
    }
  }, 300);
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-bar')) {
    searchResults.classList.remove('open');
  }
});

// ---------- Share ----------
async function sharePost(postId) {
  const post = posts.find(p => p._id === postId);
  const shareText = `${post.user?.name || 'Someone'} on ECHO: "${post.content}"`;

  if (navigator.share) {
    try {
      await navigator.share({ title: 'ECHO Post', text: shareText });
      return;
    } catch (err) {
      // user cancelled share sheet — fall through to clipboard
    }
  }

  try {
    await navigator.clipboard.writeText(shareText);
    showToast('Post copied to clipboard!');
  } catch (err) {
    showToast('Could not copy post');
  }
}

// ---------- Edit / Delete ----------
async function deletePost(postId) {
  if (!confirm('Delete this post? This cannot be undone.')) return;
  try {
    const res = await fetch(`${API_BASE}/posts/${postId}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not delete post');
    showToast('Post deleted');
    loadPosts();
  } catch (err) {
    showToast(err.message);
  }
}

// ---------- Like ----------
async function toggleLike(postId) {
  if (!requireLogin()) return;
  try {
    const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    const postIndex = posts.findIndex(p => p._id === postId);
    if (postIndex > -1) posts[postIndex].likes = data.post.likes;
    renderPosts();
  } catch (err) {
    showToast(err.message);
  }
}

// ---------- Comments ----------
async function toggleComments(postId) {
  const section = document.getElementById(`comments-${postId}`);
  const isOpen = section.classList.contains('open');
  if (isOpen) {
    section.classList.remove('open');
    return;
  }
  section.classList.add('open');
  await loadComments(postId);
}

async function loadComments(postId) {
  const listEl = document.getElementById(`comments-list-${postId}`);
  try {
    const res = await fetch(`${API_BASE}/comments/post/${postId}`);
    const comments = await res.json();

    if (comments.length === 0) {
      listEl.innerHTML = '<p class="empty-state">No comments yet.</p>';
      return;
    }

    listEl.innerHTML = comments.map(c => {
      const isMine = currentUser && c.user && c.user._id === currentUser.id;
      return `
      <div class="comment-item">
        <span class="avatar-circle">${avatarInner(c.user)}</span>
        <div class="comment-bubble">
          <div class="comment-author">${c.user?.name || 'Unknown'}</div>
          <div class="comment-text">${c.text}</div>
        </div>
        ${isMine ? `<button class="comment-delete-btn" data-id="${c._id}" data-post="${postId}" title="Delete comment">🗑️</button>` : ''}
      </div>
    `;
    }).join('');

    document.querySelectorAll('.comment-delete-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteComment(btn.dataset.id, btn.dataset.post));
    });
  } catch (err) {
    listEl.innerHTML = '<p class="empty-state">Could not load comments.</p>';
  }
}

async function submitComment(postId, text) {
  if (!requireLogin() || !text) return;
  try {
    const res = await fetch(`${API_BASE}/comments/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postId, userId: currentUser.id, text })
    });
    if (!res.ok) throw new Error('Could not post comment');
    await loadComments(postId);
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteComment(commentId, postId) {
  if (!confirm('Delete this comment?')) return;
  try {
    const res = await fetch(`${API_BASE}/comments/${commentId}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not delete comment');
    showToast('Comment deleted');
    await loadComments(postId);
  } catch (err) {
    showToast(err.message);
  }
}

// ---------- Users / Suggestions / Follow ----------
async function loadUsers() {
  try {
    const res = await fetch(`${API_BASE}/posts`);
    const allPosts = await res.json();
    const uniqueUsers = [];
    const seen = new Set();
    allPosts.forEach(p => {
      if (p.user && !seen.has(p.user._id) && p.user._id !== currentUser?.id) {
        seen.add(p.user._id);
        uniqueUsers.push(p.user);
      }
    });
    allUsers = uniqueUsers;
    renderSuggestions();
  } catch (err) {
    console.error(err);
  }
}

function renderSuggestions() {
  if (!currentUser) {
    suggestionsList.innerHTML = '<p class="empty-state">Login to see suggestions.</p>';
    return;
  }
  if (allUsers.length === 0) {
    suggestionsList.innerHTML = '<p class="empty-state">No suggestions yet.</p>';
    return;
  }

  suggestionsList.innerHTML = allUsers.slice(0, 5).map(u => `
    <div class="suggestion-item">
      <span class="avatar-circle">${avatarInner(u)}</span>
      <span class="suggestion-name">${u.name}</span>
      <button class="follow-btn" data-id="${u._id}">Follow</button>
    </div>
  `).join('');

  document.querySelectorAll('.follow-btn').forEach(btn => {
    btn.addEventListener('click', () => followUser(btn.dataset.id, btn));
  });
}

async function followUser(targetId, btn) {
  if (!requireLogin()) return;
  try {
    const res = await fetch(`${API_BASE}/users/${targetId}/follow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentUserId: currentUser.id })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    if (data.message.includes('Followed')) {
      btn.textContent = 'Following';
      btn.classList.add('following');
    } else {
      btn.textContent = 'Follow';
      btn.classList.remove('following');
    }
    showToast(data.message);
  } catch (err) {
    showToast(err.message);
  }
}

function renderPeopleList(title, people, backUserId) {
  if (people.length === 0) {
    profileContent.innerHTML = `
      <div class="list-header">
        <button class="back-btn" id="backToProfile">← Back</button>
        <h4>${title}</h4>
      </div>
      <p class="empty-state">No one here yet.</p>
    `;
  } else {
    profileContent.innerHTML = `
      <div class="list-header">
        <button class="back-btn" id="backToProfile">← Back</button>
        <h4>${title}</h4>
      </div>
      <div class="people-list">
        ${people.map(p => `
          <div class="search-result-item people-list-item" data-id="${p._id}">
            <span class="avatar-circle">${avatarInner(p)}</span>
            <div>
              <div class="search-result-name">${p.name}</div>
              <div class="search-result-email">${p.email || ''}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    document.querySelectorAll('.people-list-item').forEach(item => {
      item.addEventListener('click', () => viewProfile(item.dataset.id));
    });
  }

  document.getElementById('backToProfile').addEventListener('click', () => viewProfile(backUserId));
}

// ---------- Profile Modal ----------
async function viewProfile(userId) {
  profileContent.innerHTML = '<p class="empty-state">Loading...</p>';
  profileOverlay.classList.add('active');

  const isOwnProfile = currentUser && userId === currentUser.id;

  try {
    const res = await fetch(`${API_BASE}/users/${userId}`);
    const user = await res.json();

    const userPosts = posts.filter(p => p.user && p.user._id === userId);
    const isFollowing = currentUser && user.followers.some(f => f._id === currentUser.id);

    profileContent.innerHTML = `
      <div class="profile-photo-upload">
        <span class="avatar-circle avatar-lg" id="profilePhotoAvatar">${avatarInner(user)}</span>
        ${isOwnProfile ? `
          <button class="change-photo-btn" id="changePhotoBtn" title="Change photo">📷</button>
          <input type="file" id="profilePhotoFile" accept="image/*" hidden>
        ` : ''}
      </div>
      <div class="profile-header">
        <div class="profile-name-lg">${user.name}</div>
        <div class="profile-email-sm">${user.email}</div>
        ${!isOwnProfile && currentUser ? `
          <button class="follow-btn ${isFollowing ? 'following' : ''}" id="profileFollowBtn" data-id="${userId}" style="margin-top:8px;">
            ${isFollowing ? 'Following' : 'Follow'}
          </button>
        ` : ''}
      </div>
      <div class="profile-stats">
        <div class="profile-stat">
          <div class="profile-stat-num">${userPosts.length}</div>
          <div class="profile-stat-label">Posts</div>
        </div>
        <div class="profile-stat stat-clickable" id="followersStat">
          <div class="profile-stat-num">${user.followers.length}</div>
          <div class="profile-stat-label">Followers</div>
        </div>
        <div class="profile-stat stat-clickable" id="followingStat">
          <div class="profile-stat-num">${user.following.length}</div>
          <div class="profile-stat-label">Following</div>
        </div>
      </div>
      <div class="profile-posts-head">Posts</div>
      <div class="profile-posts-grid">
        ${userPosts.length === 0
          ? '<p class="empty-state">No posts yet.</p>'
          : userPosts.map(p => `
            <div class="mini-post-card">
              ${p.image ? `<img class="mini-post-image" src="${p.image}" alt="post">` : ''}
              <p class="mini-post-text">${p.content}</p>
            </div>
          `).join('')}
      </div>
    `;

    document.getElementById('followersStat').addEventListener('click', () => {
      renderPeopleList('Followers', user.followers, userId);
    });
    document.getElementById('followingStat').addEventListener('click', () => {
      renderPeopleList('Following', user.following, userId);
    });

    if (isOwnProfile) {
      document.getElementById('changePhotoBtn').addEventListener('click', () => {
        document.getElementById('profilePhotoFile').click();
      });

      document.getElementById('profilePhotoFile').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const base64 = await fileToBase64(file);

        try {
          const updateRes = await fetch(`${API_BASE}/users/${currentUser.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: currentUser.name,
              bio: user.bio || '',
              profilePicture: base64
            })
          });
          const data = await updateRes.json();
          if (!updateRes.ok) throw new Error(data.message || 'Could not update photo');

          currentUser.profilePicture = base64;
          localStorage.setItem('echo_user', JSON.stringify(currentUser));
          updateAuthUI();
          document.getElementById('profilePhotoAvatar').innerHTML = avatarInner(currentUser);
          showToast('Profile photo updated!');
          loadPosts();
        } catch (err) {
          showToast(err.message);
        }
      });
    } else {
      const followBtn = document.getElementById('profileFollowBtn');
      if (followBtn) {
        followBtn.addEventListener('click', () => followUser(userId, followBtn));
      }
    }
  } catch (err) {
    profileContent.innerHTML = '<p class="empty-state">Could not load profile.</p>';
  }
}

profileBtn.addEventListener('click', () => {
  if (!requireLogin()) return;
  viewProfile(currentUser.id);
});
closeProfile.addEventListener('click', () => profileOverlay.classList.remove('active'));

// ---------- Init ----------
updateAuthUI();
loadPosts();
if (currentUser) loadUsers();
