let currentPage = 1;
let currentSearch = '';
let deleteNoteId = null;
let currentTab = 'my';
let currentSort = 'hot';
let totalNotes = 0;
const pageSize = 5;

function showMessage(msg, type) {
  const existingMsg = document.querySelector('.message');
  if (existingMsg) existingMsg.remove();

  const container = document.querySelector('.main-container') || document.querySelector('.auth-card') || document.querySelector('.app-container') || document.body;
  if (!container) return;

  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${type}`;
  msgDiv.textContent = msg;
  msgDiv.style.cssText = 'position: fixed; top: 80px; right: 20px; z-index: 9999; min-width: 250px; padding: 15px 20px; border-radius: 8px; text-align: center;';
  if (type === 'success') {
    msgDiv.style.background = '#d4edda';
    msgDiv.style.color = '#155724';
    msgDiv.style.border = '1px solid #c3e6cb';
  } else {
    msgDiv.style.background = '#f8d7da';
    msgDiv.style.color = '#721c24';
    msgDiv.style.border = '1px solid #f5c6cb';
  }

  container.appendChild(msgDiv);
  setTimeout(() => msgDiv.remove(), 3000);
}

const avatarColors = [
  { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', text: '紫' },
  { bg: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', text: '粉' },
  { bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', text: '蓝' },
  { bg: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', text: '绿' },
  { bg: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', text: '橙' }
];

function getAvatarHtml(avatar, size = 'small') {
  if (avatar === undefined || avatar === null || avatar === '') {
    return '';
  }
  if (String(avatar).startsWith('http') || String(avatar).startsWith('/')) {
    return `<img src="${avatar}" alt="头像">`;
  }
  const colorIndex = parseInt(avatar) || 0;
  const color = avatarColors[colorIndex % avatarColors.length];
  if (size === 'large') {
    return `<div style="background:${color.bg};width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:1.1rem;">${color.text}</div>`;
  }
  return `<div style="background:${color.bg};width:32px;height:32px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:0.8rem;">${color.text}</div>`;
}

function getAvatarText(avatar) {
  if (avatar === undefined || avatar === null || avatar === '') {
    return '?';
  }
  if (String(avatar).startsWith('http') || String(avatar).startsWith('/')) {
    return '';
  }
  const colorIndex = parseInt(avatar) || 0;
  const color = avatarColors[colorIndex % avatarColors.length];
  return color.text;
}

async function loadUserInfo() {
  try {
    const res = await fetch('/api/user/current', { credentials: 'include' });
    const data = await res.json();
    if (data.code === 200 && data.data) {
      document.getElementById('username').textContent = data.data.username;
      const navAvatar = document.getElementById('navAvatar');
      if (navAvatar) {
        const avatar = data.data.avatar;
        if (avatar && avatar !== 'null' && avatar !== 'undefined') {
          if (String(avatar).startsWith('http') || String(avatar).startsWith('/') || String(avatar).startsWith('data:')) {
            navAvatar.innerHTML = `<img src="${avatar}" alt="头像" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
          } else {
            const colorIndex = parseInt(avatar) || 0;
            const color = avatarColors[colorIndex % avatarColors.length];
            navAvatar.innerHTML = `<div style="background:${color.bg};width:100%;height:100%;border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;">${color.text}</div>`;
          }
        }
      }
    }
  } catch (err) {
    console.error('加载用户信息失败:', err);
  }
}

async function loadNotes() {
  let url;
  if (currentTab === 'my') {
    url = `/api/note?page=${currentPage}&pageSize=${pageSize}&search=${encodeURIComponent(currentSearch)}&sort=${currentSort}`;
  } else if (currentTab === 'favorite') {
    url = `/api/note/favorites?page=${currentPage}&pageSize=${pageSize}&search=${encodeURIComponent(currentSearch)}&sort=${currentSort}`;
  } else {
    url = `/api/note/public?page=${currentPage}&pageSize=${pageSize}&search=${encodeURIComponent(currentSearch)}&sort=${currentSort}`;
  }

  try {
    const res = await fetch(url, { credentials: 'include' });
    const data = await res.json();

    if (data.code === 200) {
      totalNotes = data.data.total || data.data.list?.length || 0;
      const isPublicView = currentTab === 'public' || currentTab === 'favorite';
      renderNotes(data.data.list, isPublicView);
      renderPagination();
    } else if (data.code === 401) {
      location.href = '/login';
    } else {
      console.error('加载笔记失败:', data.message);
    }
  } catch (err) {
    console.error('加载笔记失败:', err);
  }
}

function changeSort(sort) {
  currentSort = sort;
  currentPage = 1;
  loadNotes();
}

function renderPagination() {
  const container = document.getElementById('pagination');
  if (!container) return;

  const totalPages = Math.max(1, Math.ceil(totalNotes / pageSize));

  if (totalPages <= 1) {
    container.innerHTML = '';
    return;
  }

  let html = '';

  html += `<button class="page-btn" onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>
    <i class="bi bi-chevron-left"></i>
  </button>`;

  const maxVisible = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let endPage = Math.min(totalPages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  if (startPage > 1) {
    html += `<button class="page-btn" onclick="goToPage(1)">1</button>`;
    if (startPage > 2) {
      html += `<span style="padding: 8px;">...</span>`;
    }
  }

  for (let i = startPage; i <= endPage; i++) {
    html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
  }

  if (endPage < totalPages) {
    if (endPage < totalPages - 1) {
      html += `<span style="padding: 8px;">...</span>`;
    }
    html += `<button class="page-btn" onclick="goToPage(${totalPages})">${totalPages}</button>`;
  }

  html += `<button class="page-btn" onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>
    <i class="bi bi-chevron-right"></i>
  </button>`;

  container.innerHTML = html;
}

function goToPage(page) {
  const totalPages = Math.max(1, Math.ceil(totalNotes / pageSize));
  if (page < 1 || page > totalPages) return;
  currentPage = page;
  loadNotes();
}

function renderNotes(notes, isPublicView = false) {
  const container = document.getElementById('notesList');
  if (!notes || notes.length === 0) {
    let emptyMsg = '还没有笔记';
    let emptyTip = '点击「新建笔记」开始记录';
    if (currentTab === 'favorite') {
      emptyMsg = '暂无收藏笔记';
      emptyTip = '在公开笔记中点击❤️收藏感兴趣的笔记';
    } else if (isPublicView) {
      emptyMsg = '暂无公开笔记';
      emptyTip = '';
    }
    container.innerHTML = `<div class="empty-state"><i class="bi bi-inbox"></i><p>📭 ${emptyMsg}</p><p>${emptyTip}</p></div>`;
    return;
  }

  const pinnedNotes = notes.filter(n => n.is_pinned == 1);
  const normalNotes = notes.filter(n => n.is_pinned != 1);

  const sortedForHot = [...normalNotes].sort((a, b) => b.view_count - a.view_count);
  const hotThreshold = sortedForHot.length > 0 ? Math.max(5, sortedForHot[0].view_count * 0.3) : 5;

  let html = '';

  if (pinnedNotes.length > 0) {
    html += `<div class="pinned-section">
        <div class="pinned-header"><i class="bi bi-pin-angle-fill"></i> 置顶公告</div>
        ${pinnedNotes.map(note => renderNoteCard(note, isPublicView, true, false)).join('')}
      </div>`;
  }

  if (normalNotes.length > 0) {
    if (pinnedNotes.length > 0) {
      html += `<div class="normal-section-header"><i class="bi bi-newspaper me-2"></i>其他笔记</div>`;
    }
    html += normalNotes.map(note => {
      const isHot = note.view_count >= hotThreshold;
      return renderNoteCard(note, isPublicView, false, isHot);
    }).join('');
  }

  container.innerHTML = html;
  bindNoteActions(isPublicView);
}

function renderNoteCard(note, isPublicView, isPinned, isHotManual) {
  const isHot = isHotManual !== undefined ? isHotManual : (note.view_count >= 10);
  const isFavorited = note.is_favorited == 1;
  const authorAvatarHtml = isPublicView && note.author_avatar !== undefined ? getAvatarHtml(note.author_avatar) : '';
  const isHtmlContent = note.content && (note.content.includes('<') || note.content.includes('📌'));

  return `
      <div class="note-card ${isPinned ? 'note-pinned' : ''}" data-id="${note.id}">
          <div class="note-title">
            ${isPinned ? '<span class="note-badge badge-pinned"><i class="bi bi-pin-angle-fill"></i> 置顶</span>' : ''}
            ${isHot && !isPinned ? '<span class="note-badge badge-hot">🔥 常看</span>' : ''}
            ${note.is_public == 1 ? '<span class="note-badge badge-public">🌐 公开</span>' : '<span class="note-badge badge-private">🔒 私有</span>'}
            ${isFavorited ? '<span class="note-badge badge-favorite">⭐ 收藏</span>' : ''}
            ${escapeHtml(note.title)}
          </div>
          <div class="note-meta">
            ${isPublicView ? `
            <span class="note-author">
              ${authorAvatarHtml}
              <i class="bi bi-person me-1"></i>${escapeHtml(note.author || '未知作者')}
            </span>
            ` : ''}
            <span class="create-time"><i class="bi bi-calendar-plus me-1"></i>创建: ${formatDate(note.created_at)}</span>
            <span class="update-time"><i class="bi bi-calendar-check me-1"></i>更新: ${formatDate(note.updated_at)}</span>
            <span class="view-count"><i class="bi bi-eye me-1"></i>${note.view_count || 0}</span>
          </div>
          <div class="note-content ${isPinned ? 'note-content-pinned' : ''}">${isHtmlContent ? note.content : escapeHtml(note.content || '暂无内容')}</div>
          ${isPublicView ? `
          <div class="note-actions">
              <button class="btn-favorite ${isFavorited ? 'active' : ''}" data-id="${note.id}">
                ${isFavorited ? '⭐ 已收藏' : '☆ 收藏'}
              </button>
              <a href="/detail?id=${note.id}" class="btn btn-sm btn-info">查看详情</a>
          </div>
          ` : `
          <div class="note-actions">
              <button class="btn-favorite ${isFavorited ? 'active' : ''}" data-id="${note.id}">
                ${isFavorited ? '⭐ 已收藏' : '☆ 收藏'}
              </button>
              <button class="btn-view" data-id="${note.id}">查看</button>
              <button class="btn-edit" data-id="${note.id}">编辑</button>
              <button class="btn-delete" data-id="${note.id}">删除</button>
          </div>
          `}
      </div>
  `;
}

function bindNoteActions(isPublicView) {
  document.querySelectorAll('.btn-favorite').forEach(btn => {
    btn.addEventListener('click', async () => {
      const noteId = btn.dataset.id;
      try {
        const res = await fetch(`/api/note/${noteId}/favorite`, { method: 'POST', credentials: 'include' });
        const data = await res.json();
        if (data.code === 200) {
          loadNotes();
        } else {
          showMessage(data.message, 'error');
        }
      } catch (err) {
        showMessage('收藏失败', 'error');
      }
    });
  });

  document.querySelectorAll('.btn-view').forEach(btn => {
    btn.addEventListener('click', () => location.href = `/detail?id=${btn.dataset.id}`);
  });

  document.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', () => location.href = `/edit?id=${btn.dataset.id}`);
  });
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      deleteNoteId = btn.dataset.id;
      document.getElementById('deleteModal').style.display = 'flex';
    });
  });
}


function formatDate(dateStr) {
  const date = new Date(dateStr);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>]/g, function (m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
}

function bindEvents() {
  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    await fetch('/api/user/logout', { method: 'POST', credentials: 'include' });
    location.href = '/login';
  });
  document.getElementById('addNoteBtn')?.addEventListener('click', () => {
    location.href = '/add';
  });
  document.getElementById('searchBtn')?.addEventListener('click', () => {
    currentSearch = document.getElementById('searchInput').value;
    currentPage = 1;
    loadNotes();
  });
  document.getElementById('confirmDelete')?.addEventListener('click', async () => {
    if (deleteNoteId) {
      await fetch(`/api/note/delete/${deleteNoteId}`, { method: 'POST', credentials: 'include' });
      deleteNoteId = null;
      document.getElementById('deleteModal').style.display = 'none';
      loadNotes();
    }
  });
  document.getElementById('cancelDelete')?.addEventListener('click', () => {
    deleteNoteId = null;
    document.getElementById('deleteModal').style.display = 'none';
  });
}

async function initEditPage() {
  await loadUserInfo();
  const urlParams = new URLSearchParams(location.search);
  const noteId = urlParams.get('id');

  if (noteId) {
    document.getElementById('pageTitle').textContent = '编辑笔记';
    document.title = '编辑笔记 - 在线笔记';
    const res = await fetch(`/api/note/${noteId}`, { credentials: 'include' });
    const data = await res.json();
    if (data.code === 200 && data.data) {
      document.getElementById('noteTitle').value = data.data.title;
      document.getElementById('noteContent').value = data.data.content || '';

      if (data.data.is_public === 1) {
        document.getElementById('publicOption').classList.add('active');
        document.getElementById('privateOption').classList.remove('active');
        document.querySelector('input[name="is_public"][value="1"]').checked = true;
      } else {
        document.getElementById('privateOption').classList.add('active');
        document.getElementById('publicOption').classList.remove('active');
        document.querySelector('input[name="is_public"][value="0"]').checked = true;
      }
    }
  } else {
    document.getElementById('pageTitle').textContent = '新建笔记';
    document.title = '新建笔记 - 在线笔记';
  }
}

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentTab = btn.dataset.tab;
    currentPage = 1;
    loadNotes();
  });
});

if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
  loadUserInfo();
  loadNotes();
  loadHotNotes();
  bindEvents();
} else if (window.location.pathname === '/add' || window.location.pathname === '/edit') {
  initEditPage();
}

async function loadHotNotes() {
  try {
    const res = await fetch('/api/note/hot', { credentials: 'include' });
    const data = await res.json();
    if (data.code === 200) {
      renderHotNotes(data.data.myHotNotes, 'myHotNotesList', false);
      renderHotNotes(data.data.publicHotNotes, 'publicHotNotesList', true);
    }
  } catch (err) {
    console.error('加载热门笔记失败:', err);
  }
}

function renderHotNotes(notes, containerId, isPublic) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!notes || notes.length === 0) {
    container.innerHTML = '<div class="empty-hot-notes">暂无常看笔记</div>';
    return;
  }

  container.innerHTML = notes.map(note => `
    <div class="hot-note-item" onclick="location.href='/detail?id=${note.id}'">
      <div class="note-title">${escapeHtml(note.title)}</div>
      <div class="note-meta">
        <span class="note-badge ${note.is_public == 1 ? 'badge-public' : 'badge-private'}">${note.is_public == 1 ? '公开' : '私有'}</span>
        <span><i class="bi bi-eye"></i>${note.view_count || 0}</span>
      </div>
    </div>
  `).join('');
}