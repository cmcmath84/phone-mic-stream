const express = require("express");
const https = require("https");
const fs = require("fs");
const { Server } = require("socket.io");
const os = require("os");

const app = express();

const server = https.createServer(
  {
    key: fs.readFileSync("key.pem"),
    cert: fs.readFileSync("cert.pem"),
  },
  app
);

const io = new Server(server);

app.use(express.static("public"));

let broadcaster = null;

io.on("connection", (socket) => {
  console.log(`[+] ${socket.id} connected`);

  socket.on("register-broadcaster", () => {
    broadcaster = socket.id;
    console.log(`[mic] Broadcaster: ${socket.id}`);
    io.emit("broadcaster-status", true);
  });

  socket.on("register-listener", () => {
    console.log(`[ear] Listener: ${socket.id}`);
    if (broadcaster) {
      io.to(broadcaster).emit("new-listener", socket.id);
    }
  });

  // WebRTC signaling relay
  socket.on("offer", (listenerId, desc) => {
    io.to(listenerId).emit("offer", socket.id, desc);
  });

  socket.on("answer", (broadcasterId, desc) => {
    io.to(broadcasterId).emit("answer", socket.id, desc);
  });

  socket.on("ice-candidate", (targetId, candidate) => {
    io.to(targetId).emit("ice-candidate", socket.id, candidate);
  });

  socket.on("disconnect", () => {
    console.log(`[-] ${socket.id} disconnected`);
    if (socket.id === broadcaster) {
      broadcaster = null;
      io.emit("broadcaster-status", false);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`\n  HTTPS server running on port ${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === "IPv4" && !net.internal) {
        console.log(`  Phone URL: https://${net.address}:${PORT}/send`);
        console.log(`  Laptop URL: https://${net.address}:${PORT}/listen`);
      }
    }
  }
  console.log();
});
