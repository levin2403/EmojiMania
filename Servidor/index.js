const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const router = require('./router');

const PORT = process.env.PORT || 4000;
const app = express();
const server = http.createServer(app);

const io = socketio(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// History of messages
let messageHistory = [];

// On new client connection
io.on('connection', (socket) => {
  console.log(`🔗 Usuario conectado: ${socket.id}`);

  // When a user joins
  socket.on('join', (username) => {
    const joinMsg = {
      user: 'Sistema',
      text: `${username || 'Un nuevo usuario'} se ha conectado.`,
      me: false
    };
    socket.broadcast.emit('message', joinMsg);
  });

  // When a message is received
  socket.on('message', (msg) => {
    socket.broadcast.emit('message', msg);
    // Save to history
    messageHistory.push(msg);
  });

  // when a user disconnects
  socket.on('userLeft', (user) => {
    const leaveMsg = {
      user: 'Sistema',
      text: `${user} se ha desconectado.`,
      me: false
    };
    io.emit('message', leaveMsg);

    // Save to history
    messageHistory.push(leaveMsg);
  });

  // When a client requests the history
  socket.on('history', () => {
    if(messageHistory.length === 0) return; 
    socket.emit('history', messageHistory);
    console.log('The history was sent to:', socket.id);
  });

});

app.use(router);
server.listen(PORT, () => console.log(`Server running in port ${PORT}`));
