const express = require('express');
const cors = require('cors');
const app = express();
const http = require('http');
const { Server } = require('socket.io');

app.use(cors());
const server = http.createServer(app);

console.log('Setting up Socket.IO server for WebRTC Signaling...');

const io = new Server(server, {
    cors: {
        origin: ["http://localhost:3000", "http://localhost:3002", "http://192.168.0.102:3000"],
        methods: ["GET", "POST"],
    },
    pingInterval: 10000,
    pingTimeout: 30000,
    transports: ['websocket', 'polling']
});

let connectedUsers = 0;

io.on('connection', (socket) => {
    connectedUsers++;
    console.log(`User connected: ${socket.id} (Total: ${connectedUsers})`);
    io.emit('user_count', connectedUsers);

    // Handle role selection and joining
    socket.on('join_as_speaker', () => {
        console.log(`User ${socket.id} joined as SPEAKER`);
        socket.join('speakers');
    });

    socket.on('join_as_audience', () => {
        console.log(`User ${socket.id} joined as AUDIENCE`);
        socket.join('audience');
        // Notify speakers that a new audience member joined
        socket.to('speakers').emit('user_joined', socket.id);
    });

    // WebRTC Signaling
    socket.on('offer', (payload) => {
        console.log(`Signaling: OFFER from ${socket.id} to ${payload.target}`);
        io.to(payload.target).emit('offer', {
            sdp: payload.sdp,
            caller: socket.id
        });
    });

    socket.on('answer', (payload) => {
        console.log(`Signaling: ANSWER from ${socket.id} to ${payload.target}`);
        io.to(payload.target).emit('answer', {
            sdp: payload.sdp,
            caller: socket.id
        });
    });

    socket.on('ice_candidate', (payload) => {
        console.log(`Signaling: ICE CANDIDATE from ${socket.id} to ${payload.target}`);
        io.to(payload.target).emit('ice_candidate', {
            candidate: payload.candidate,
            caller: socket.id
        });
    });

    socket.on('disconnect', () => {
        connectedUsers--;
        console.log(`User disconnected: ${socket.id} (Total: ${connectedUsers})`);
        io.emit('user_count', connectedUsers);
    });
});

server.listen(3001, () => {
    console.log('Signaling server running at http://localhost:3001');
});