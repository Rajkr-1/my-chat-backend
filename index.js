// index.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());
const server = http.createServer(app);

const PORT = process.env.PORT || 3001;

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

let roomVideoState = {};
let roomMessages = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join-room", (roomId) => {
    socket.join(roomId);
    io.to(roomId).emit("room-users", getUsersInRoom(roomId));

    // Send current video state
    if (roomVideoState[roomId]) {
      const { videoId, isPlaying } = roomVideoState[roomId];
      socket.emit("play-video", videoId);
      socket.emit("video-state", isPlaying);
    }

    // Send chat history
    if (roomMessages[roomId]) {
      socket.emit("receive-message", roomMessages[roomId]);
    }
  });

  socket.on("play-video", (roomId, videoId, videoTitle) => {
    if (!videoId) return;
    roomVideoState[roomId] = { videoId, isPlaying: true };
    io.to(roomId).emit("play-video", videoId, videoTitle);
    io.to(roomId).emit("video-state", true);
  });

  socket.on("pause-video", (roomId) => {
    if (!roomVideoState[roomId]) return;
    roomVideoState[roomId].isPlaying = false;
    io.to(roomId).emit("pause-video");
    io.to(roomId).emit("video-state", false);
  });

  socket.on("send-message", (data) => {
    const { roomId } = data;
    if (!roomMessages[roomId]) roomMessages[roomId] = [];
    roomMessages[roomId].push(data);
    io.to(roomId).emit("receive-message", data);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

function getUsersInRoom(roomId) {
  const clients = io.sockets.adapter.rooms.get(roomId);
  return clients ? Array.from(clients) : [];
}

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
