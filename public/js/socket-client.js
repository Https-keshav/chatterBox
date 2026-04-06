// ══════════════════════════════════════════════════════════════════════
// ChatterBox — Browser Socket Client
// This is browser JS loaded via <script>, NOT a Node module.
// ══════════════════════════════════════════════════════════════════════

const socket = io();
const { currentUser } = window.APP;
let activeConvId = null;

// ── Open a conversation ──────────────────────────────────────────────

function openConversation(convId) {
  if (activeConvId === convId) return;
  if (activeConvId) socket.emit('conversation:leave', { conversationId: activeConvId });

  activeConvId = convId;
  socket.emit('conversation:join', { conversationId: convId });

  document.getElementById('empty-state').classList.add('hidden');
  document.getElementById('chat-area').classList.remove('hidden');

  // Clear typing indicator
  const typingEl = document.getElementById('typing-indicator');
  if (typingEl) typingEl.textContent = '';

  // Clear unread badge on clicked conversation
  const convItem = document.querySelector(`[data-conv-id="${convId}"]`);
  if (convItem) {
    const badge = convItem.querySelector('.unread-badge');
    if (badge) badge.remove();
  }

  // Load messages via REST
  fetch(`/api/conversations/${convId}/messages`)
    .then(r => r.json())
    .then(msgs => {
      const box = document.getElementById('messages-container');
      box.innerHTML = '';
      msgs.forEach(appendMessage);
      box.scrollTop = box.scrollHeight;
    });

  // Update chat header
  if (convItem) {
    const name = convItem.querySelector('.conv-name')?.textContent || 'Chat';
    document.getElementById('chat-title').textContent = name;
  }

  // Highlight active conversation
  document.querySelectorAll('.conv-item').forEach(el =>
    el.classList.toggle('active', el.dataset.convId === convId)
  );

  // Focus message input
  document.getElementById('message-input')?.focus();
}

// ── Render a message ─────────────────────────────────────────────────

function appendMessage(msg) {
  const isMine = msg.sender_id === currentUser.id;
  const div = document.createElement('div');
  div.className = `message ${isMine ? 'mine' : 'theirs'}`;
  div.dataset.messageId = msg.id;
  div.innerHTML = `
    <span class="sender">${isMine ? 'You' : escHtml(msg.sender_username)}</span>
    <span class="content">${escHtml(msg.content)}</span>
    <span class="meta">
      ${new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      ${isMine ? '<span class="tick">✓✓</span>' : ''}
    </span>`;
  document.getElementById('messages-container').appendChild(div);

  if (!isMine && activeConvId) {
    socket.emit('message:read', { messageId: msg.id, conversationId: activeConvId });
  }
}

function escHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ── Socket events ────────────────────────────────────────────────────

socket.on('message:new', msg => {
  if (msg.conversationId === activeConvId) {
    appendMessage(msg);
    const c = document.getElementById('messages-container');
    c.scrollTop = c.scrollHeight;
  }
  bumpSidebar(msg);
});

socket.on('message:delivered', ({ messageId }) => {
  // Delivery confirmed — could add single tick here
});

socket.on('read:ack', ({ messageId }) => {
  const tick = document.querySelector(`[data-message-id="${messageId}"] .tick`);
  if (tick) tick.classList.add('read');
});

// ── Presence ─────────────────────────────────────────────────────────

const setDot = (userId, on) =>
  document.querySelectorAll(`[data-user-id="${userId}"] .status-dot`)
    .forEach(d => d.classList.toggle('online', on));

socket.on('user:online',      ({ userId }) => setDot(userId, true));
socket.on('user:offline',     ({ userId }) => setDot(userId, false));
socket.on('users:online:list', ids => ids.forEach(id => setDot(id, true)));

// ── Typing indicator ─────────────────────────────────────────────────

socket.on('typing:update', ({ userId, username, isTyping, conversationId }) => {
  if (conversationId !== activeConvId || userId === currentUser.id) return;
  const el = document.getElementById('typing-indicator');
  if (el) el.textContent = isTyping ? `${username} is typing...` : '';
});

// ── Send message ─────────────────────────────────────────────────────

const sendMessage = () => {
  const input = document.getElementById('message-input');
  const content = input?.value?.trim();
  if (!content || !activeConvId) return;
  socket.emit('message:send', { conversationId: activeConvId, content });
  input.value = '';
};

document.getElementById('send-btn')?.addEventListener('click', sendMessage);
document.getElementById('message-input')?.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// ── Typing emit ──────────────────────────────────────────────────────

let typingTimer;
document.getElementById('message-input')?.addEventListener('input', () => {
  if (!activeConvId) return;
  socket.emit('typing:start', { conversationId: activeConvId });
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() =>
    socket.emit('typing:stop', { conversationId: activeConvId }), 1500
  );
});

// ── Helpers ───────────────────────────────────────────────────────────

function bumpSidebar(msg) {
  const item = document.querySelector(`[data-conv-id="${msg.conversationId}"]`);
  if (!item) return;

  // Update preview text
  const preview = item.querySelector('.conv-preview');
  if (preview) preview.textContent = msg.content;

  // Move to top
  document.getElementById('conversation-list').prepend(item);

  // Add unread badge if not the active conversation
  if (msg.conversationId !== activeConvId && msg.sender_id !== currentUser.id) {
    let badge = item.querySelector('.unread-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'unread-badge';
      const convBottom = item.querySelector('.conv-bottom');
      if (convBottom) convBottom.appendChild(badge);
      else item.appendChild(badge);
    }
    badge.textContent = (parseInt(badge.textContent) || 0) + 1;
  }
}

// ── Search → Start DM ────────────────────────────────────────────────

const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');
let searchTimer;

searchInput?.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const q = searchInput.value.trim();
  if (q.length < 2) {
    searchResults.classList.add('hidden');
    return;
  }
  searchTimer = setTimeout(async () => {
    const users = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`)
      .then(r => r.json());
    searchResults.innerHTML = users.map(u =>
      `<div class="search-item" onclick="startDM('${u.id}', '${escHtml(u.username)}')">
         <div class="avatar-sm">${u.username[0].toUpperCase()}</div>
         <span>${escHtml(u.username)}</span>
         <span class="status-dot ${u.is_online ? 'online' : ''}"></span>
       </div>`
    ).join('') || '<div class="search-item">No users found</div>';
    searchResults.classList.remove('hidden');
  }, 300);
});

// Close search results on outside click
document.addEventListener('click', e => {
  if (!searchInput?.contains(e.target) && !searchResults?.contains(e.target)) {
    searchResults?.classList.add('hidden');
  }
});

async function startDM(userId, username) {
  searchResults.classList.add('hidden');
  searchInput.value = '';
  const conv = await fetch('/api/conversations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'dm', userId }),
  }).then(r => r.json());

  // If this conversation doesn't exist in the sidebar, add it
  let item = document.querySelector(`[data-conv-id="${conv.id}"]`);
  if (!item) {
    item = document.createElement('div');
    item.className = 'conv-item';
    item.dataset.convId = conv.id;
    item.dataset.userId = userId;
    item.setAttribute('onclick', `openConversation('${conv.id}')`);
    item.innerHTML = `
      <div class="conv-avatar">
        <span>${(username || 'U')[0].toUpperCase()}</span>
        <span class="status-dot"></span>
      </div>
      <div class="conv-info">
        <div class="conv-top">
          <span class="conv-name">${escHtml(username || 'User')}</span>
        </div>
        <div class="conv-bottom">
          <span class="conv-preview">No messages yet</span>
        </div>
      </div>`;
    document.getElementById('conversation-list').prepend(item);
  }

  openConversation(conv.id);
}

// ── Socket error handling ────────────────────────────────────────────

socket.on('error', ({ message }) => {
  console.error('Socket error:', message);
});

socket.on('connect_error', err => {
  console.error('Connection error:', err.message);
});