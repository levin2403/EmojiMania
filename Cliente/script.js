/* ==== Ajuste para mobile vh (evita problemas con la barra de navegador móvil) ==== */
    function setAppHeight() {
      document.documentElement.style.setProperty('--app-height', window.innerHeight + 'px');
    }
    setAppHeight();
    window.addEventListener('resize', setAppHeight);

    localStorage.clear();

    let currentUser = localStorage.getItem('user') || '';

    //connect to server
    const socket = io('http://localhost:4000');

    const usernameInput = document.getElementById('username');
    const setUserBtn = document.getElementById('setUser');
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const messagesEl = document.getElementById('messages');
    const emojiPicker = document.getElementById('emojiPicker');

    function createMessageElement({ user, text, me=false }) { 
      const wrapper = document.createElement('div');
      wrapper.className = 'message' + (me ? ' mine' : '');
      const name = document.createElement('div');
      name.className = 'msg-user';
      name.textContent = user;
      const body = document.createElement('div');
      body.className = 'msg-body';

      // parse emojis and wrap them to add animation
      const parts = Array.from(text).map(ch => {
        const span = document.createElement('span');
        if (/\p{Extended_Pictographic}/u.test(ch)) { 
          span.className = 'emoji';
          span.textContent = ch;
        } else {
          span.textContent = ch;
        }
        return span;
      });
      parts.forEach(p => body.appendChild(p));

      wrapper.appendChild(name);
      wrapper.appendChild(body);
      return wrapper;
    }

    //shows a message in the chat
    function appendMessage(msgObj, save = true) {
      // msgObj: {user, text, me}
      const el = createMessageElement(msgObj);
      messagesEl.appendChild(el);

      // trigger emoji animations if any
      const emojis = el.querySelectorAll('.emoji');
      if (emojis.length) {
        emojis.forEach((em, idx) => {
          // small delay for nice effect
          setTimeout(() => em.classList.add('jump'), idx * 80);
          // remove class after animation to allow replays
          setTimeout(() => em.classList.remove('jump'), 1400 + idx * 80);
        });
      }

      // scroll bottom
      messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });
    }

    // emoji picker
    emojiPicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.emoji-btn');
      if (!btn) return;
      const emoji = btn.dataset.emoji;
      // agrega al input y envía inmediatamente para demo
      messageInput.value = messageInput.value + emoji;
      messageInput.focus();
    });

    // demo: mostrar un mensaje de bienvenida si no hay historial
    if (!messagesEl.children.length) {
      appendMessage({ user: 'Sistema', text: 'Bienvenido a EmojiManía — prueba escribir o tocar un emoji.', me: false }, false);
    }

    
    // WebSocket setup

    //load the history if user already set
    if (currentUser) {
        usernameInput.value = currentUser;
        usernameInput.disabled = true;
        setUserBtn.disabled = true;
        socket.emit('history');

        socket.on('history', (history) => {
        if(!history) appendMessage({
            user: 'Sistema',
            text: 'Bienvenido a EmojiManía, prueba escribir o tocar un emoji.', 
            me: false },
            false);
        history.forEach(msg => {
            const isMe = msg.user === (currentUser || usernameInput.value.trim());
            appendMessage({ ...msg, me: isMe });
        });
    });
    }

    // set user
    setUserBtn.addEventListener('click', () => {
        console.log('Setting user');
        userName = usernameInput.value.trim();
        localStorage.setItem('user', userName);
        usernameInput.value = userName;
        usernameInput.disabled = true;
        setUserBtn.disabled = true;

        // get history after setting user
        socket.emit('history');

        // sent join event
        socket.emit('join', userName);
    });

    // send message
    sendBtn.addEventListener('click', () => {
        if (!usernameInput.value.trim() && !currentUser) {
            alert('Ingresa tu nombre primero.');
            return;
        }
        const user = currentUser || usernameInput.value.trim();
        const text = messageInput.value.trim();
        if (!text) return;
        const msg = { user, text, me: true };
        appendMessage(msg);
        messageInput.value = '';
        messageInput.focus();

        // send to server
        socket.emit('message', msg)
    });

    //listen for history from server
    socket.on('history', (history) => {
        if(!history) appendMessage({ 
            user: 'Sistema', 
            text: 'Bienvenido a EmojiManía, prueba escribir o tocar un emoji.', 
            me: false }, 
            false);
        history.forEach(msg => {
            const isMe = msg.user === (currentUser || usernameInput.value.trim());
            appendMessage({ ...msg, me: isMe });
        });
    });

    //listen for new messages from server
    socket.on('message', (msg) => {
      const isMe = msg.user === (currentUser || usernameInput.value.trim());
      appendMessage({ ...msg, me: isMe });
    });

    //listen for new join events from server
    socket.on('join', (msg) => {
      appendMessage({ ...msg, me: false });
    });

    //listen for user disconnect events from server
    socket.on('userLeft', (msg) => {
      appendMessage({ ...msg, me: false });
    });

    // notify server when user is leaving
    window.addEventListener('beforeunload', () => {
        socket.emit('userLeft', currentUser || usernameInput.value.trim());
    });



