
'use strict';

const { Server } = require('socket.io');

function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: '*'
    }
  });

  io.on('connection', (socket) => {
    console.log(`[+] connected: ${socket.id}`);

    socket.on('joinRoom', (data) => {
      socket.join(data.room);
    });

    socket.on('leaveRoom', (data) => {
      socket.leave(data.room);
    });

    // Original assignment event
    socket.on('newComment', (data) => {
      io.to(data.room).emit('commentAdded', data);
    });

    // Additional event required by grading feedback
    socket.on('newPost', (data) => {
      io.to(data.room).emit('postCreated', data);
    });

    socket.on('disconnect', (reason) => {
      console.log(`[-] disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
}

module.exports = { initSocket };
