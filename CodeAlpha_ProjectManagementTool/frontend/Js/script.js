// ---------- Config ----------
const API_BASE = 'http://localhost:5002/api';

// ---------- State ----------
let currentUser = JSON.parse(localStorage.getItem('flow_user')) || null;
let authMode = 'login';
let projects = [];
let currentProject = null;
let tasks = [];
let editingTaskId = null;

// ---------- DOM refs ----------
const landingSection = document.getElementById('landingSection');
const appMain = document.getElementById('appMain');
const landingCta = document.getElementById('landingCta');

const projectSwitcher = document.getElementById('projectSwitcher');
const projectSelect = document.getElementById('projectSelect');
const newProjectBtn = document.getElementById('newProjectBtn');

const authHeaderBtn = document.getElementById('authHeaderBtn');
const profileBtn = document.getElementById('profileBtn');
const headerAvatar = document.getElementById('headerAvatar');
const headerName = document.getElementById('headerName');

const emptyProjectState = document.getElementById('emptyProjectState');
const emptyStateCreateBtn = document.getElementById('emptyStateCreateBtn');
const boardView = document.getElementById('boardView');
const boardProjectName = document.getElementById('boardProjectName');
const boardProjectDesc = document.getElementById('boardProjectDesc');
const membersBtn = document.getElementById('membersBtn');
const newTaskBtn = document.getElementById('newTaskBtn');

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

const projectOverlay = document.getElementById('projectOverlay');
const closeProjectModal = document.getElementById('closeProjectModal');
const projectForm = document.getElementById('projectForm');
const projectNameInput = document.getElementById('projectNameInput');
const projectDescInput = document.getElementById('projectDescInput');
const projectError = document.getElementById('projectError');

const taskOverlay = document.getElementById('taskOverlay');
const closeTaskModal = document.getElementById('closeTaskModal');
const taskModalTitle = document.getElementById('taskModalTitle');
const taskForm = document.getElementById('taskForm');
const taskTitleInput = document.getElementById('taskTitleInput');
const taskDescInput = document.getElementById('taskDescInput');
const taskAssigneeSelect = document.getElementById('taskAssigneeSelect');
const taskPrioritySelect = document.getElementById('taskPrioritySelect');
const taskStatusGroup = document.getElementById('taskStatusGroup');
const taskStatusSelect = document.getElementById('taskStatusSelect');
const taskDueInput = document.getElementById('taskDueInput');
const taskError = document.getElementById('taskError');
const taskSubmitBtn = document.getElementById('taskSubmitBtn');
const taskComments = document.getElementById('taskComments');
const commentsList = document.getElementById('commentsList');
const commentForm = document.getElementById('commentForm');
const commentInput = document.getElementById('commentInput');
const deleteTaskBtn = document.getElementById('deleteTaskBtn');

const membersOverlay = document.getElementById('membersOverlay');
const closeMembers = document.getElementById('closeMembers');
const membersList = document.getElementById('membersList');
const addMemberForm = document.getElementById('addMemberForm');
const memberEmailInput = document.getElementById('memberEmailInput');
const memberError = document.getElementById('memberError');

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

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function priorityClass(p) {
  if (p === 'High') return 'priority-high';
  if (p === 'Low') return 'priority-low';
  return 'priority-medium';
}

// ---------- Auth UI ----------
function updateAuthUI() {
  if (currentUser) {
    landingSection.style.display = 'none';
    appMain.style.display = 'block';
    authHeaderBtn.style.display = 'none';
    profileBtn.style.display = 'flex';
    projectSwitcher.style.display = 'flex';
    headerAvatar.textContent = initials(currentUser.name);
    headerName.textContent = currentUser.name.split(' ')[0];
    loadProjects();
  } else {
    landingSection.style.display = 'block';
    appMain.style.display = 'none';
    authHeaderBtn.style.display = 'block';
    profileBtn.style.display = 'none';
    projectSwitcher.style.display = 'none';
  }
}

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

authHeaderBtn.addEventListener('click', () => openAuth('login'));
landingCta.addEventListener('click', () => openAuth('register'));
closeAuth.addEventListener('click', () => authOverlay.classList.remove('active'));
authSwitchBtn.addEventListener('click', () => openAuth(authMode === 'login' ? 'register' : 'login'));

profileBtn.addEventListener('click', () => {
  if (confirm('Log out of FLOWBOARD?')) {
    currentUser = null;
    localStorage.removeItem('flow_user');
    updateAuthUI();
    showToast('Logged out');
  }
});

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

      currentUser = { id: data.user.id, name: data.user.name, email: data.user.email };
      localStorage.setItem('flow_user', JSON.stringify(currentUser));

      authOverlay.classList.remove('active');
      showToast(`Welcome, ${currentUser.name.split(' ')[0]}`);
      updateAuthUI();
    }
  } catch (err) {
    authError.textContent = err.message;
  }
});

// ---------- Projects ----------
async function loadProjects() {
  try {
    const res = await fetch(`${API_BASE}/projects/user/${currentUser.id}`);
    projects = await res.json();
    renderProjectSwitcher();

    if (projects.length === 0) {
      emptyProjectState.style.display = 'block';
      boardView.style.display = 'none';
    } else {
      currentProject = projects[0];
      projectSelect.value = currentProject._id;
      renderBoardHeader();
      loadTasks();
    }
  } catch (err) {
    showToast('Could not load projects');
  }
}

function renderProjectSwitcher() {
  if (projects.length === 0) {
    projectSelect.innerHTML = '<option>No projects yet</option>';
    return;
  }
  projectSelect.innerHTML = projects.map(p => `<option value="${p._id}">${p.name}</option>`).join('');
}

projectSelect.addEventListener('change', () => {
  currentProject = projects.find(p => p._id === projectSelect.value);
  renderBoardHeader();
  loadTasks();
});

function renderBoardHeader() {
  if (!currentProject) {
    emptyProjectState.style.display = 'block';
    boardView.style.display = 'none';
    return;
  }
  emptyProjectState.style.display = 'none';
  boardView.style.display = 'block';
  boardProjectName.textContent = currentProject.name;
  boardProjectDesc.textContent = currentProject.description || '';
}

function openProjectModal() {
  projectError.textContent = '';
  projectForm.reset();
  projectOverlay.classList.add('active');
}

newProjectBtn.addEventListener('click', openProjectModal);
emptyStateCreateBtn.addEventListener('click', openProjectModal);
closeProjectModal.addEventListener('click', () => projectOverlay.classList.remove('active'));

projectForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  projectError.textContent = '';

  try {
    const res = await fetch(`${API_BASE}/projects/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: projectNameInput.value.trim(),
        description: projectDescInput.value.trim(),
        ownerId: currentUser.id
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not create project');

    projectOverlay.classList.remove('active');
    showToast('Project created!');
    await loadProjects();
    projectSelect.value = data.project._id;
    currentProject = projects.find(p => p._id === data.project._id) || data.project;
    renderBoardHeader();
    loadTasks();
  } catch (err) {
    projectError.textContent = err.message;
  }
});

// ---------- Tasks / Board ----------
async function loadTasks() {
  if (!currentProject) return;
  try {
    const res = await fetch(`${API_BASE}/tasks/project/${currentProject._id}`);
    tasks = await res.json();
    renderBoard();
  } catch (err) {
    showToast('Could not load tasks');
  }
}

function renderBoard() {
  const columns = {
    'To Do': document.getElementById('col-todo'),
    'In Progress': document.getElementById('col-progress'),
    'Done': document.getElementById('col-done')
  };
  const counts = { 'To Do': 0, 'In Progress': 0, 'Done': 0 };

  Object.values(columns).forEach(col => col.innerHTML = '');

  tasks.forEach((task, index) => {
    counts[task.status]++;
    const card = document.createElement('div');
    card.className = 'task-card';
    card.style.animationDelay = `${index * 0.03}s`;
    card.dataset.id = task._id;
    card.innerHTML = `
      <span class="task-priority-tag ${priorityClass(task.priority)}">${task.priority}</span>
      <div class="task-title">${task.title}</div>
      <div class="task-card-footer">
        <span class="task-due">${task.dueDate ? '📅 ' + formatDate(task.dueDate) : ''}</span>
        <span class="avatar-circle avatar-sm">${task.assignedTo ? initials(task.assignedTo.name) : '?'}</span>
      </div>
    `;
    card.addEventListener('click', () => openTaskDetail(task));
    columns[task.status].appendChild(card);
  });

  document.getElementById('count-todo').textContent = counts['To Do'];
  document.getElementById('count-progress').textContent = counts['In Progress'];
  document.getElementById('count-done').textContent = counts['Done'];
}

function populateAssigneeSelect() {
  if (!currentProject) return;
  taskAssigneeSelect.innerHTML = '<option value="">Unassigned</option>' +
    currentProject.members.map(m => `<option value="${m._id}">${m.name}</option>`).join('');
}

function openNewTaskModal() {
  editingTaskId = null;
  taskModalTitle.textContent = 'New task';
  taskSubmitBtn.textContent = 'Create task';
  taskError.textContent = '';
  taskForm.reset();
  populateAssigneeSelect();
  taskComments.style.display = 'none';
  deleteTaskBtn.style.display = 'none';
  taskStatusGroup.style.display = 'none';
  taskOverlay.classList.add('active');
}

async function openTaskDetail(task) {
  editingTaskId = task._id;
  taskModalTitle.textContent = 'Edit task';
  taskSubmitBtn.textContent = 'Save changes';
  taskError.textContent = '';
  populateAssigneeSelect();

  taskTitleInput.value = task.title;
  taskDescInput.value = task.description || '';
  taskAssigneeSelect.value = task.assignedTo ? task.assignedTo._id : '';
  taskPrioritySelect.value = task.priority;
  taskDueInput.value = task.dueDate ? task.dueDate.split('T')[0] : '';
  taskStatusGroup.style.display = 'block';
  taskStatusSelect.value = task.status;

  taskComments.style.display = 'block';
  deleteTaskBtn.style.display = 'block';
  commentsList.innerHTML = '<p class="empty-state">Loading...</p>';

  taskOverlay.classList.add('active');
  await loadComments(task._id);
}

newTaskBtn.addEventListener('click', openNewTaskModal);
closeTaskModal.addEventListener('click', () => taskOverlay.classList.remove('active'));

taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  taskError.textContent = '';

  const payload = {
    title: taskTitleInput.value.trim(),
    description: taskDescInput.value.trim(),
    assignedTo: taskAssigneeSelect.value || null,
    priority: taskPrioritySelect.value,
    dueDate: taskDueInput.value || null
  };

  try {
    if (editingTaskId) {
      const res = await fetch(`${API_BASE}/tasks/${editingTaskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not update task');

      await fetch(`${API_BASE}/tasks/${editingTaskId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: taskStatusSelect.value })
      });

      showToast('Task updated');
    } else {
      const res = await fetch(`${API_BASE}/tasks/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: currentProject._id, ...payload })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not create task');
      showToast('Task created');
    }

    taskOverlay.classList.remove('active');
    loadTasks();
  } catch (err) {
    taskError.textContent = err.message;
  }
});

deleteTaskBtn.addEventListener('click', async () => {
  if (!editingTaskId || !confirm('Delete this task?')) return;
  try {
    const res = await fetch(`${API_BASE}/tasks/${editingTaskId}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not delete task');
    taskOverlay.classList.remove('active');
    showToast('Task deleted');
    loadTasks();
  } catch (err) {
    showToast(err.message);
  }
});

// ---------- Comments ----------
async function loadComments(taskId) {
  try {
    const res = await fetch(`${API_BASE}/comments/task/${taskId}`);
    const comments = await res.json();

    if (comments.length === 0) {
      commentsList.innerHTML = '<p class="empty-state">No comments yet.</p>';
      return;
    }

    commentsList.innerHTML = comments.map(c => `
      <div class="comment-item">
        <span class="avatar-circle avatar-sm">${initials(c.user?.name)}</span>
        <div class="comment-bubble">
          <div class="comment-author">${c.user?.name || 'Unknown'}</div>
          <div class="comment-text">${c.text}</div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    commentsList.innerHTML = '<p class="empty-state">Could not load comments.</p>';
  }
}

commentForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = commentInput.value.trim();
  if (!text || !editingTaskId) return;

  try {
    const res = await fetch(`${API_BASE}/comments/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId: editingTaskId, userId: currentUser.id, text })
    });
    if (!res.ok) throw new Error('Could not post comment');
    commentInput.value = '';
    await loadComments(editingTaskId);
  } catch (err) {
    showToast(err.message);
  }
});

// ---------- Members ----------
membersBtn.addEventListener('click', () => {
  if (!currentProject) return;
  renderMembers();
  memberError.textContent = '';
  addMemberForm.reset();
  membersOverlay.classList.add('active');
});

closeMembers.addEventListener('click', () => membersOverlay.classList.remove('active'));

function renderMembers() {
  membersList.innerHTML = currentProject.members.map(m => `
    <div class="member-item">
      <span class="avatar-circle avatar-sm">${initials(m.name)}</span>
      <div>
        <div class="member-name">${m.name}</div>
        <div class="member-email">${m.email}</div>
      </div>
      ${m._id === currentProject.owner._id ? '<span class="owner-tag">Owner</span>' : ''}
    </div>
  `).join('');
}

addMemberForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  memberError.textContent = '';

  try {
    const res = await fetch(`${API_BASE}/projects/${currentProject._id}/add-member`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: memberEmailInput.value.trim() })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not add member');

    currentProject = data.project;
    projects = projects.map(p => p._id === currentProject._id ? currentProject : p);
    renderMembers();
    addMemberForm.reset();
    showToast('Member added!');
  } catch (err) {
    memberError.textContent = err.message;
  }
});

// ---------- Init ----------
updateAuthUI();
