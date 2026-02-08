(function () {
  'use strict';

  // 智谱 AI 配置（正式环境建议通过后端代理调用，避免在前端暴露 API Key）
  var ZHIPU_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
  var ZHIPU_API_KEY = 'ac199035aaf54074a2bfd98ed97953d2.ad6OhK7p6WTNqV2u';
  // 使用智谱免费模型（不扣费）。可选: glm-4.7-flash（推荐）、glm-4-flash-250414。付费模型如 glm-4.7、glm-4.6 等见文档。
  var ZHIPU_MODEL = 'glm-4.7-flash';

  // ---------- 导航移动端切换 ----------
  var nav = document.getElementById('nav');
  var navToggle = document.getElementById('navToggle');
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      nav.classList.toggle('open');
    });
  }
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    a.addEventListener('click', function () {
      if (window.innerWidth <= 768) nav.classList.remove('open');
    });
  });

  // ---------- 作品集模态框 ----------
  var portfolioData = [
    { title: '数据分析仪表盘', desc: '基于 React 与 ECharts 的可视化仪表盘，支持多维度筛选与导出。' },
    { title: '电商平台', desc: '全栈电商项目，包含商品、订单、支付与用户中心等模块。' },
    { title: '品牌官网', desc: '响应式品牌官网，突出视觉与动效，提升品牌形象。' }
  ];

  var modal = document.getElementById('portfolioModal');
  var modalTitle = document.getElementById('modalTitle');
  var modalBody = document.getElementById('modalBody');

  function openModal(index) {
    var data = portfolioData[index];
    if (data && modal && modalTitle && modalBody) {
      modalTitle.textContent = data.title;
      modalBody.innerHTML = '<p>' + data.desc + '</p>';
      modal.classList.add('open');
    }
  }

  function closeModal() {
    if (modal) modal.classList.remove('open');
  }

  document.querySelectorAll('[data-portfolio]').forEach(function (el) {
    el.addEventListener('click', function () {
      var idx = parseInt(el.getAttribute('data-portfolio'), 10);
      openModal(idx);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach(function (el) {
    el.addEventListener('click', closeModal);
  });

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
  }

  // ---------- 联系表单 ----------
  var contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = contactForm.querySelector('[name="name"]').value;
      var email = contactForm.querySelector('[name="email"]').value;
      var message = contactForm.querySelector('[name="message"]').value;
      console.log('Contact:', { name: name, email: email, message: message });
      alert('感谢您的留言！我们会尽快回复。');
      contactForm.reset();
    });
  }

  // ---------- 返回顶部 ----------
  var backToTop = document.getElementById('backToTop');
  function checkBackToTop() {
    if (backToTop) {
      if (window.scrollY > 400) backToTop.classList.add('visible');
      else backToTop.classList.remove('visible');
    }
  }
  window.addEventListener('scroll', checkBackToTop);
  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ---------- 滚动渐入 ----------
  var revealEls = document.querySelectorAll('.reveal');
  function reveal() {
    var top = window.scrollY;
    var height = window.innerHeight;
    revealEls.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < height - 80) el.classList.add('visible');
    });
  }
  window.addEventListener('scroll', reveal);
  window.addEventListener('load', reveal);

  // ---------- AI 对话界面 ----------
  var chatPanel = document.getElementById('chatPanel');
  var chatToggle = document.getElementById('chatToggle');
  var chatMessages = document.getElementById('chatMessages');
  var chatInput = document.getElementById('chatInput');
  var chatSend = document.getElementById('chatSend');
  var chatTheme = document.getElementById('chatTheme');
  var chatExport = document.getElementById('chatExport');
  var chatClear = document.getElementById('chatClear');

  var chatHistory = [];
  var isDark = false;

  function focusChatPanel() {
    if (chatPanel && chatPanel.classList.contains('collapsed')) {
      chatPanel.classList.remove('collapsed');
      document.body.classList.remove('chat-panel-collapsed');
      if (chatToggle) chatToggle.textContent = '◀';
    }
    if (chatInput) chatInput.focus();
  }

  document.querySelectorAll('[data-open-chat]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      focusChatPanel();
    });
  });

  if (chatToggle && chatPanel) {
    chatToggle.addEventListener('click', function () {
      var collapsed = chatPanel.classList.toggle('collapsed');
      document.body.classList.toggle('chat-panel-collapsed', collapsed);
      chatToggle.textContent = collapsed ? '▶' : '◀';
    });
  }

  function scrollChatToBottom() {
    if (chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function addUserMessage(text) {
    if (!chatMessages) return;
    var wrap = document.createElement('div');
    wrap.className = 'chat-msg user';
    wrap.innerHTML =
      '<span class="chat-msg-avatar">👤</span>' +
      '<div class="chat-msg-bubble"><p></p></div>';
    wrap.querySelector('.chat-msg-bubble p').textContent = text;
    chatMessages.appendChild(wrap);
    chatHistory.push({ role: 'user', text: text });
    scrollChatToBottom();
  }

  function addLoadingBubble() {
    var wrap = document.createElement('div');
    wrap.className = 'chat-msg ai chat-msg-loading';
    wrap.innerHTML =
      '<span class="chat-msg-avatar">🤖</span>' +
      '<div class="chat-msg-bubble">' +
      '<div class="chat-loading"><span></span><span></span><span></span></div>' +
      '</div>';
    if (chatMessages) chatMessages.appendChild(wrap);
    scrollChatToBottom();
    return wrap;
  }

  function removeLoadingBubble(wrap) {
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
  }

  function typewriter(el, text, done) {
    var i = 0;
    el.innerHTML = '';
    var cursor = document.createElement('span');
    cursor.className = 'typing-cursor';
    cursor.setAttribute('aria-hidden', 'true');

    function step() {
      if (i < text.length) {
        el.appendChild(document.createTextNode(text[i]));
        el.appendChild(cursor);
        scrollChatToBottom();
        i++;
        setTimeout(step, 30);
      } else {
        if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
        if (done) done();
      }
    }
    step();
  }

  function buildApiMessages() {
    var messages = [
      { role: 'system', content: '你是一个友好、专业的 AI 助手，用简洁清晰的中文回答用户。' }
    ];
    chatHistory.forEach(function (m) {
      messages.push({ role: m.role, content: m.text });
    });
    return messages;
  }

  function showAiReply(replyText) {
    removeLoadingBubble(loadingWrapRef);
    loadingWrapRef = null;
    var wrap = document.createElement('div');
    wrap.className = 'chat-msg ai';
    wrap.innerHTML =
      '<span class="chat-msg-avatar">🤖</span>' +
      '<div class="chat-msg-bubble"><p></p></div>';
    var bubble = wrap.querySelector('.chat-msg-bubble p');
    if (chatMessages) chatMessages.appendChild(wrap);
    chatHistory.push({ role: 'assistant', text: replyText });
    typewriter(bubble, replyText, function () {
      scrollChatToBottom();
    });
  }

  function showAiError(errMsg) {
    removeLoadingBubble(loadingWrapRef);
    loadingWrapRef = null;
    showAiReply('抱歉，请求出错：' + errMsg);
  }

  var loadingWrapRef = null;

  function sendMessage() {
    var text = (chatInput && chatInput.value) ? chatInput.value.trim() : '';
    if (!text) return;

    if (chatInput) chatInput.value = '';
    addUserMessage(text);

    loadingWrapRef = addLoadingBubble();

    var body = {
      model: ZHIPU_MODEL,
      messages: buildApiMessages(),
      temperature: 0.8,
      stream: false
    };

    fetch(ZHIPU_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + ZHIPU_API_KEY
      },
      body: JSON.stringify(body)
    })
      .then(function (res) {
        if (!res.ok) {
          var status = res.status;
          return res.json().then(function (data) {
            var msg = (data.error && data.error.message) ? data.error.message : ('HTTP ' + status);
            if (status === 429) {
              msg = '请求过于频繁或已达 API 限流，请稍等一两分钟后再试。';
            } else if (status === 401) {
              msg = 'API Key 无效或已过期，请检查智谱控制台。';
            } else if (status === 403) {
              msg = '无权限访问该接口，请检查 API Key 与套餐。';
            }
            throw new Error(msg);
          }).catch(function (e) {
            if (e.message && e.message.indexOf('请求过于频繁') !== -1 || e.message.indexOf('API Key') !== -1 || e.message.indexOf('无权限') !== -1) throw e;
            if (e.message && e.message.indexOf('HTTP') === 0) {
              if (status === 429) throw new Error('请求过于频繁或已达 API 限流，请稍等一两分钟后再试。');
              throw e;
            }
            throw new Error('HTTP ' + status);
          });
        }
        return res.json();
      })
      .then(function (data) {
        var content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (typeof content !== 'string') {
          showAiError('返回格式异常');
          return;
        }
        showAiReply(content.trim() || '（无回复内容）');
      })
      .catch(function (err) {
        var msg = err.message || '网络错误，请稍后重试';
        if (msg === 'HTTP 429') {
          msg = '请求过于频繁或已达 API 限流，请稍等一两分钟后再试。';
        } else if (msg.indexOf('Failed to fetch') !== -1 || msg.indexOf('NetworkError') !== -1) {
          msg = '网络错误或接口不可达（若为跨域问题，请通过后端代理调用智谱 API）';
        }
        showAiError(msg);
      });
  }

  if (chatSend) chatSend.addEventListener('click', sendMessage);
  if (chatInput) {
    chatInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });
  }

  if (chatTheme) {
    chatTheme.addEventListener('click', function () {
      isDark = !isDark;
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : '');
    });
  }

  if (chatExport) {
    chatExport.addEventListener('click', function () {
      if (chatHistory.length === 0) {
        alert('暂无对话记录可导出');
        return;
      }
      var lines = chatHistory.map(function (m) {
        return (m.role === 'user' ? '您' : 'AI') + ': ' + m.text;
      });
      var blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ai-chat-' + new Date().toISOString().slice(0, 10) + '.txt';
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  if (chatClear) {
    chatClear.addEventListener('click', function () {
      if (!confirm('确定要清空当前对话记录吗？')) return;
      chatHistory = [];
      if (!chatMessages) return;
      var welcome = chatMessages.querySelector('.chat-msg.ai .chat-msg-bubble');
      chatMessages.innerHTML = '';
      var wrap = document.createElement('div');
      wrap.className = 'chat-msg ai';
      wrap.innerHTML =
        '<span class="chat-msg-avatar">🤖</span>' +
        '<div class="chat-msg-bubble">' +
        '<p>您好！我是您的 AI 助手。有什么想聊的，直接输入发送即可。</p>' +
        '</div>';
      chatMessages.appendChild(wrap);
    });
  }
})();
