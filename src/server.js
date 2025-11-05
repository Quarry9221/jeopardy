const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Зберігання кімнат
const rooms = new Map();

// Коли клієнт підключається
io.on('connection', (socket) => {
  console.log(`Новий користувач підключився: ${socket.id}`);

  // Створення кімнати
  socket.on('createRoom', (data) => {
    const { nickname, roomCode, questionPack } = data;
    
    if (!rooms.has(roomCode)) {
      rooms.set(roomCode, {
        code: roomCode,
        host: socket.id,
        players: [{ id: socket.id, nickname, isHost: true }],
        gameStarted: false,
        questionPack: questionPack || null
      });
      console.log(`🎪 Кімната створена: ${roomCode} організатором ${nickname}`);
      if (questionPack) {
        console.log(`📦 Пакет питань: ${questionPack.name}`);
      }
    }
    
    socket.join(roomCode);
    socket.emit('roomCreated', {
      success: true,
      roomCode,
      room: rooms.get(roomCode)
    });
    
    io.to(roomCode).emit('playerJoined', rooms.get(roomCode));
    broadcastRoomUpdate(); // 🆕 Оновляємо список кімнат для лобі
  });

  // Приєднання до кімнати
  socket.on('joinRoom', (data) => {
    const { nickname, roomCode } = data;
    
    if (rooms.has(roomCode)) {
      const room = rooms.get(roomCode);
      
      // Перевіряємо, чи гравець вже в кімнаті
      const playerExists = room.players.some(p => p.id === socket.id);
      
      if (!playerExists) {
        room.players.push({ id: socket.id, nickname, isHost: false });
      }
      
      socket.join(roomCode);
      console.log(`${nickname} приєднався до кімнати: ${roomCode}`);
      
      socket.emit('roomJoined', {
        success: true,
        roomCode,
        room: room
      });
      
      // Повідомляємо всім в кімнаті про нового гравця
      io.to(roomCode).emit('playerJoined', room);
    } else {
      socket.emit('roomJoined', {
        success: false,
        message: 'Кімната не знайдена'
      });
    }
    broadcastRoomUpdate(); // 🆕 Оновляємо список кімнат для лобі
  });

  // Оновляємо список кімнат для усіх, хто слухає
  const broadcastRoomUpdate = () => {
    const availableRooms = Array.from(rooms.values())
      .filter(room => !room.gameStarted)
      .map(room => ({
        code: room.code,
        playersCount: room.players.length,
        hostName: room.players.find(p => p.isHost)?.nickname || 'Unknown',
        players: room.players.map(p => p.nickname)
      }));
    io.to('rooms-lobby').emit('availableRooms', availableRooms);
    };

  // Отримання списку гравців
  socket.on('getPlayers', (data) => {
    const { roomCode } = data;
    
    if (rooms.has(roomCode)) {
      socket.emit('playersList', rooms.get(roomCode).players);
    }
  });

  // Вихід з кімнати
  socket.on('leaveRoom', (data) => {
    const { roomCode } = data;
    
    if (rooms.has(roomCode)) {
      const room = rooms.get(roomCode);
      room.players = room.players.filter(p => p.id !== socket.id);
      
      console.log(`👋 Гравець вийшов з кімнати: ${roomCode}`);
      
      if (room.players.length === 0) {
        rooms.delete(roomCode);
        console.log(`🗑️ Кімната видалена: ${roomCode}`);
      } else {
        // Якщо хост вийшов, робимо нового хоста
        if (room.host === socket.id && room.players.length > 0) {
          room.host = room.players[0].id;
          room.players[0].isHost = true;
        }
        io.to(roomCode).emit('playerLeft', room);
      }
    }
    
    socket.leave(roomCode);
    broadcastRoomUpdate(); // 🆕 Оновляємо список кімнат для лобі
  });

  // Запуск гри
  socket.on('startGame', (data) => {
    const { roomCode } = data;
    
    if (rooms.has(roomCode)) {
      const room = rooms.get(roomCode);
      
      // Перевіряємо, чи це організатор
      if (room.host !== socket.id) {
        socket.emit('error', 'Тільки організатор може запустити гру');
        return;
      }
      
      room.gameStarted = true;
      console.log(`🎮 Гра почалась в кімнаті: ${roomCode}`);
      io.to(roomCode).emit('gameStarted', { success: true, room });
      broadcastRoomUpdate();
    }
  });

  // Кікання гравця
  socket.on('kickPlayer', (data) => {
    const { roomCode, playerId } = data;
    
    if (rooms.has(roomCode)) {
      const room = rooms.get(roomCode);
      
      // Перевіряємо, чи це організатор
      if (room.host !== socket.id) {
        socket.emit('error', 'Тільки організатор може кікати гравців');
        return;
      }
      
      // Знаходимо гравця
      const playerIndex = room.players.findIndex(p => p.id === playerId);
      if (playerIndex !== -1) {
        const kickedPlayer = room.players[playerIndex];
        room.players.splice(playerIndex, 1);
        
        console.log(`👢 Гравець ${kickedPlayer.nickname} був кікнут з кімнати ${roomCode}`);
        
        // Повідомляємо видаленому гравцю
        io.to(playerId).emit('kicked', { reason: 'Вас видалив організатор' });
        
        // Оновляємо список гравців для решти
        io.to(roomCode).emit('playerLeft', room);
        broadcastRoomUpdate();
      }
    }
  });

  // Видалення кімнати організатором
  socket.on('deleteRoom', (data) => {
    const { roomCode } = data;
    
    if (rooms.has(roomCode)) {
      const room = rooms.get(roomCode);
      
      // Перевіряємо, чи це організатор
      if (room.host !== socket.id) {
        socket.emit('error', 'Тільки організатор може видалити кімнату');
        return;
      }
      
      console.log(`🗑️ Кімната видалена організатором: ${roomCode}`);
      
      // Повідомляємо всім гравцям
      io.to(roomCode).emit('roomDeleted', { reason: 'Організатор видалив кімнату' });
      
      rooms.delete(roomCode);
      broadcastRoomUpdate();
    }
  });
  socket.on('getAvailableRooms', () => {
    const availableRooms = Array.from(rooms.values())
      .filter(room => !room.gameStarted) // Тільки активні кімнати
      .map(room => ({
        code: room.code,
        playersCount: room.players.length,
        hostName: room.players.find(p => p.isHost)?.nickname || 'Unknown',
        players: room.players.map(p => p.nickname)
      }));
    console.log(`📋 Отримання кімнат для ${socket.id}. Знайдено: ${availableRooms.length}`);
    socket.emit('availableRooms', availableRooms);
  });

  // Підписка на оновлення кімнат (real-time)
  socket.on('subscribeToRooms', () => {
    console.log(`👁️ Користувач ${socket.id} підписався на оновлення кімнат`);
    socket.join('rooms-lobby');
    // Відправляємо поточний список
    const availableRooms = Array.from(rooms.values())
      .filter(room => !room.gameStarted)
      .map(room => ({
        code: room.code,
        playersCount: room.players.length,
        hostName: room.players.find(p => p.isHost)?.nickname || 'Unknown',
        players: room.players.map(p => p.nickname)
      }));
    console.log(`📋 Надсилаю список кімнат (${availableRooms.length}) користувачу ${socket.id}`);
    socket.emit('availableRooms', availableRooms);
  });

  // Коли клієнт відключається
  socket.on('disconnect', () => {
    console.log(`❌ Користувач відключився: ${socket.id}`);
    
    // Видалити гравця з усіх кімнат
    for (const [roomCode, room] of rooms.entries()) {
      room.players = room.players.filter(p => p.id !== socket.id);
      
      if (room.players.length === 0) {
        rooms.delete(roomCode);
        console.log(`🗑️ Кімната видалена: ${roomCode}`);
      } else {
        // Якщо хост вийшов
        if (room.host === socket.id && room.players.length > 0) {
          room.host = room.players[0].id;
          room.players[0].isHost = true;
        }
        io.to(roomCode).emit('playerLeft', room);
      }
    }
    broadcastRoomUpdate(); // 🆕 Оновляємо список кімнат для лобі
  });
});

const PORT = 5000;
server.listen(PORT, () => {
  console.log(`🎮 Jeopardy сервер запущено на порті ${PORT}`);
  console.log(`📡 WebSocket доступен на ws://localhost:${PORT}`);
});