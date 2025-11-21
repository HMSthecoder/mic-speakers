
const express = require('express');
const cors = require('cors');
const app = express();
const http = require('http');
const {Server} = require('socket.io');

app.use(cors());
const server = http.createServer(app);
const io = new Server(server,{
    cors: {
        origin: "http://localhost:3000",
        methods: ["GET", "POST"]
    }
})







io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Handle offer from a peer
  socket.on('offer', (offer) => {
    console.log('Received offer:', offer);
    socket.broadcast.emit('offer', offer);
  });

  // Handle answer from a peer
  io.on('answer', (answer) => {
    console.log('Received answer:', answer);
    socket.broadcast.emit('answer', answer);
  });

  // Handle ICE candidate from a peer
  io.on('ice-candidate', (candidate) => {
    console.log('Received ICE candidate:', candidate);
    socket.broadcast.emit('ice-candidate', candidate);
  });

  io.on('disconnect', () => {
    console.log('A user disconnected:', socket.id);
  });
});

// Start the server
const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Signaling server is running on http://localhost:${PORT}`);
});