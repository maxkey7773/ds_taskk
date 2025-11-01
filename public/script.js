// public/script.js — frontend logic
const api = {
  users: '/api/users',
  createTask: '/api/task',
  tasks: '/api/tasks',
  taskDetail: id => `/api/task/${id}`,
  upload: id => `/api/upload/${id}`,
  chat: id => `/api/chat/${id}`,
  exportTasks: '/api/export/tasks',
  exportLeader: '/api/export/leaderboard',
  settingsDigest: '/api/settings/digest'
};

let currentTaskId = null;

// elements
const btnNewTask = document.getElementById('btn-new-task');
const taskModal = document.getElementById('taskModal');
const saveTaskBtn = document.getElementById('saveTask');
const cancelTaskBtn = document.getElementById('cancelTask');
const membersSelect = document.getElementById('taskMembers');
const taskList = document.getElementById('taskList');

const chatModal = document.getElementById('chatModal');
const chatBox = document.getElementById('chatBox');
const chatInput = document.getElementById('chatInput');
const attachBtn = document.getElementById('attachBtn');
const chatFile = document.getElementById('chatFile');
const sendBtn = document.getElementById('sendBtn');
const closeChat = document.getElementById('closeChat');
const chatTitle = document.getElementById('chatTitle');

async function loadUsersToSelect(){
  const res = await fetch(api.users);
  const list = await res.json();
  membersSelect.innerHTML = list.map(u => `<option value="${u.id}">${u.name} (${u.role||''})</option>`).join('');
}

btnNewTask.onclick = async () => {
  await loadUsersToSelect();
  taskModal.classList.remove('hidden');
};

cancelTaskBtn.onclick = () => taskModal.classList.add('hidden');

saveTaskBtn.onclick = async () => {
  const title = document.getElementById('taskTitle').value.trim();
  const description = document.getElementById('taskDesc').value.trim();
  const deadline = document.getElementById('taskDeadline').value;
  const repeat_type = document.getElementById('taskRepeat').value;
  const members = Array.from(membersSelect.selectedOptions).map(o => o.value);
  if(!title || !deadline || members.length === 0) return alert('Sarlavha, muddat va ishtirokchilar kerak');
  await fetch(api.createTask, {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ title, description, created_by: 'system', deadline, repeat_type, members })
  });
  taskModal.classList.add('hidden');
  loadTasks();
};

// tasks list
async function loadTasks(){
  const r = await fetch(api.tasks);
  const tasks = await r.json();
  taskList.innerHTML = '';
  tasks.forEach(t => {
    const div = document.createElement('div');
    div.className = 'task-card';
    const left = document.createElement('div');
    left.innerHTML = `<div style="font-weight:600">${t.title}</div><div class="small">${t.description||''}</div><div class="small">Muddat: ${t.deadline} • Takrorlash: ${t.repeat_type}</div>`;
    const right = document.createElement('div');
    right.innerHTML = `<button class="btn" data-id="${t.id}" onclick="openChat('${t.id}','${t.title}')">💬 Chat</button>`;
    div.appendChild(left); div.appendChild(right);
    taskList.appendChild(div);
  });
}
window.openChat = (id, title) => {
  currentTaskId = id;
  chatTitle.textContent = `Vazifa: ${title}`;
  chatModal.classList.remove('hidden');
  loadChat(id);
};

async function loadChat(taskId){
  const r = await fetch(`/api/chat/${taskId}`);
  const msgs = await r.json();
  chatBox.innerHTML = '';
  for(const m of msgs){
    const div = document.createElement('div');
    div.className = 'message';
    if(m.message) div.appendChild(document.createTextNode(m.message));
    if(m.file_path){
      const br = document.createElement('div');
      const a = document.createElement('a');
      const filename = m.file_path.split('/').pop();
      a.href = `/uploads/${encodeURIComponent(filename)}`;
      a.textContent = '📎 Faylni yuklab olish';
      a.target = '_blank';
      br.appendChild(a); div.appendChild(br);
    }
    chatBox.appendChild(div);
  }
  chatBox.scrollTop = chatBox.scrollHeight;
}

attachBtn.onclick = () => chatFile.click();

chatFile.onchange = async (e) => {
  const file = e.target.files[0];
  if(!file) return;
  const fd = new FormData();
  fd.append('file', file);
  fd.append('user_id','system');
  await fetch(`/api/upload/${currentTaskId}`, { method:'POST', body: fd });
  chatFile.value = '';
  loadChat(currentTaskId);
};

// paste handling
chatBox.addEventListener('paste', async (e) => {
  const items = e.clipboardData.items;
  for(const it of items){
    if(it.kind === 'file'){
      const f = it.getAsFile();
      const fd = new FormData();
      fd.append('file', f);
      fd.append('user_id','system');
      await fetch(`/api/upload/${currentTaskId}`, { method:'POST', body: fd });
      loadChat(currentTaskId);
    }
  }
});

sendBtn.onclick = async () => {
  const msg = chatInput.value.trim();
  if(!msg) return;
  await fetch(`/api/chat/${currentTaskId}`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ user_id:'system', message: msg }) });
  chatInput.value = '';
  loadChat(currentTaskId);
};

closeChat.onclick = () => chatModal.classList.add('hidden');

document.getElementById('btn-export-tasks').onclick = ()=> window.open(api.exportTasks,'_blank');
document.getElementById('btn-export-leader').onclick = ()=> window.open(api.exportLeader,'_blank');

loadTasks();
