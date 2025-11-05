import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

export default function JeopardyApp() {
  // Генеруємо випадковий нікнейм
  const generateRandomNickname = () => {
    const nicknames = [
      'Розумник', 'Ерудит', 'Мислитель', 'Геній', 'Знавець', 
      'Мудрець', 'Інтелектуал', 'Всезнайко', 'Експерт', 'Майстер',
      'Чемпіон', 'Вундеркінд', 'Професор', 'Академік', 'Учений'
    ];
    return nicknames[Math.floor(Math.random() * nicknames.length)];
  };

  const [screen, setScreen] = useState('menu');
  const [nickname, setNickname] = useState(generateRandomNickname());
  const [roomCode, setRoomCode] = useState('');
  const [currentRoom, setCurrentRoom] = useState(null);
  const [error, setError] = useState('');
  const [socket, setSocket] = useState(null);
  const [players, setPlayers] = useState([]);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [selectedPack, setSelectedPack] = useState(null);
  const [packData, setPackData] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [animationStep, setAnimationStep] = useState(0);
  const [currentCategoryIdx, setCurrentCategoryIdx] = useState(0);
  const [showCredits, setShowCredits] = useState(false);
  const [selectedHost, setSelectedHost] = useState(null);
  const [isTestMode, setIsTestMode] = useState(false);
  
  // Стани для чату
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatView, setChatView] = useState('chat'); // 'chat', 'players'
  
  // Стани для ведучого (зміна балів)
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [newScore, setNewScore] = useState('');
  const [isPaused, setIsPaused] = useState(false);

  // Стани для відображення питання
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [showQuestion, setShowQuestion] = useState(false);

  // Стан для активного гравця (хто зараз ходить)
  const [activePlayer, setActivePlayer] = useState(null);

  // Стани для системи відповідей
  const [canAnswerTime, setCanAnswerTime] = useState(null);
  const [currentAnswerer, setCurrentAnswerer] = useState(null);
  const [falseStartPlayers, setFalseStartPlayers] = useState(new Set());
  const [animationCompleted, setAnimationCompleted] = useState(false);

  // Стани для модального вікна ведучого
  const [showJudgeModal, setShowJudgeModal] = useState(false);
  const [judgeAnswerer, setJudgeAnswerer] = useState(null);

  // Стани для системи відповідей
  const [questionAnimationComplete, setQuestionAnimationComplete] = useState(false);
  const [canAnswer, setCanAnswer] = useState(false);
  const [firstResponder, setFirstResponder] = useState(null);
  const [notification, setNotification] = useState('Очікування дій...');
  const [punishedPlayers, setPunishedPlayers] = useState(new Set());
  const [buzzStartTime, setBuzzStartTime] = useState(null);

  // Функція для автоматичного тестування
  const startTestMode = async () => {
    setIsTestMode(true);
    
    // Створюємо тестових гравців
    const testPlayers = [
      { id: 'host-123', nickname: 'Інтелектуал', isHost: true },
      { id: 'player-1', nickname: 'Леонардо да Вінчі', isHost: false },
      { id: 'player-2', nickname: 'Агата Крісті', isHost: false },
      { id: 'player-3', nickname: 'Йоганнес Кеплер', isHost: false },
      { id: 'player-4', nickname: 'Галілео Галілей', isHost: false }
    ];
    111
    // Завантажуємо тестовий пакет
    const testPack = {
      "name": "Солянка",
      "description": "Тестовий пакет з різних тем",
      "author": "Тестовий автор",
      "rounds": [
        {
          "name": "Раунд 1",
          "categories": [
            {
              "name": "ТЕСТ 1",
              "questions": [
                { "points": 200, "question": "Тестове питання 1", "answer": "Тестова відповідь 1" },
                { "points": 400, "question": "Тестове питання 2", "answer": "Тестова відповідь 2" },
                { "points": 600, "question": "Тестове питання 3", "answer": "Тестова відповідь 3" },
                { "points": 800, "question": "Тестове питання 4", "answer": "Тестова відповідь 4" },
                { "points": 1000, "question": "Тестове питання 5", "answer": "Тестова відповідь 5" }
              ]
            },
            {
              "name": "ГЕОГРАФІЯ",
              "questions": [
                { "points": 200, "question": "Столиця України", "answer": "Київ" },
                { "points": 400, "question": "Найвища гора світу", "answer": "Еверест" },
                { "points": 600, "question": "Найбільший океан", "answer": "Тихий океан" },
                { "points": 800, "question": "Країна сонця, що сходить", "answer": "Японія" },
                { "points": 1000, "question": "Найдовша річка світу", "answer": "Ніл" }
              ]
            },
            {
              "name": "ІСТОРІЯ",
              "questions": [
                { "points": 200, "question": "Рік падіння Берлінської стіни", "answer": "1989" },
                { "points": 400, "question": "Перший президент США", "answer": "Джордж Вашингтон" },
                { "points": 600, "question": "Рік початку Першої світової війни", "answer": "1914" },
                { "points": 800, "question": "Імператор, що завоював половину світу", "answer": "Олександр Македонський" },
                { "points": 1000, "question": "Рік відкриття Америки", "answer": "1492" }
              ]
            },
            {
              "name": "НАУКА",
              "questions": [
                { "points": 200, "question": "Автор теорії відносності", "answer": "Альберт Ейнштейн" },
                { "points": 400, "question": "Хімічна формула води", "answer": "H2O" },
                { "points": 600, "question": "Планета найближче до Сонця", "answer": "Меркурій" },
                { "points": 800, "question": "Відкривач периодичної системи", "answer": "Дмитро Менделєєв" },
                { "points": 1000, "question": "Швидкість світла", "answer": "300000 км/с" }
              ]
            },
            {
              "name": "МИСТЕЦТВО",
              "questions": [
                { "points": 200, "question": "Автор 'Мона Лізи'", "answer": "Леонардо да Вінчі" },
                { "points": 400, "question": "Композитор 'Лунної сонати'", "answer": "Людвіг ван Бетховен" },
                { "points": 600, "question": "Автор 'Герніки'", "answer": "Пабло Пікассо" },
                { "points": 800, "question": "Скульптор 'Давида'", "answer": "Мікеланджело" },
                { "points": 1000, "question": "Автор 'Зоряної ночі'", "answer": "Вінсент ван Гог" }
              ]
            },
            {
              "name": "СПОРТ",
              "questions": [
                { "points": 200, "question": "Кількість гравців у футболі", "answer": "11" },
                { "points": 400, "question": "Олімпійські ігри 2024", "answer": "Париж" },
                { "points": 600, "question": "Найшвидша людина світу", "answer": "Усейн Болт" },
                { "points": 800, "question": "Вид спорту з ракеткою", "answer": "Теніс" },
                { "points": 1000, "question": "Чемпіонат світу з футболу 2022", "answer": "Катар" }
              ]
            },
            {
              "name": "ТЕХНІКА",
              "questions": [
                { "points": 200, "question": "Засновник Apple", "answer": "Стів Джобс" },
                { "points": 400, "question": "Найпопулярніша соцмережа", "answer": "Facebook" },
                { "points": 600, "question": "Винахідник Інтернету", "answer": "Тім Бернерс-Лі" },
                { "points": 800, "question": "Перший програміст", "answer": "Ада Лавлейс" },
                { "points": 1000, "question": "Мова програмування від Google", "answer": "Go" }
              ]
            }
          ]
        }
      ]
    };
    
    // Встановлюємо все для тесту
    setPlayers(testPlayers);
    setSelectedHost('host-123');
    setSelectedPack(testPack);
    setPackData(testPack);
    setCurrentRoom({
      code: 'TEST123',
      players: testPlayers,
      questionPack: testPack
    });
    
    // Створюємо фіктивний socket для тестового режиму (користувач = ведучий)
    setSocket({ id: 'host-123' });
    
    // Ініціалізуємо ігровий стан
    setGameState({
      currentRound: 0,
      scores: {
        'player-1': 750,
        'player-2': 1900,
        'player-3': -500,
        'player-4': 8280
      },
      answeredQuestions: new Set(['0_0', '1_1', '2_0', '4_2', '5_0']) // Кілька питань вже "відповіли"
    });
    
    // Додаємо тестові повідомлення в чат
    const testMessages = [
      {
        id: 1,
        author: 'Леонардо да Вінчі',
        text: 'Привіт всім! Готовий до інтелектуальної битви! 🧠',
        timestamp: '20:15:30'
      },
      {
        id: 2,
        author: 'Агата Крісті',
        text: 'Це буде захопливо! Хто готовий розгадувати загадки? 🔍',
        timestamp: '20:15:45'
      },
      {
        id: 3,
        author: 'Йоганнес Кеплер',
        text: 'Нехай переможе найрозумніший! Удачі всім! ⭐',
        timestamp: '20:16:00'
      }
    ];
    setChatMessages(testMessages);
    
    // Встановлюємо фіктивний socket для тесту з усіма необхідними методами
    const fakeSocket = { 
      id: 'host-123',
      on: () => {},
      off: () => {},
      emit: () => {},
      disconnect: () => {}
    };
    setSocket(fakeSocket);
    
    // Переходимо до гри
    setAnimationStep(3);
    setScreen('gameAnimation');
    
    console.log('🧪 Тестовий режим активовано!');
    console.log('🎮 Гравці:', testPlayers.map(p => p.nickname).join(', '));
    console.log('📦 Пакет:', testPack.name);
  };

  // Функція для тестового режиму з ролі гравця
  const startTestModePlayer = async () => {
    setIsTestMode(true);
    
    // Створюємо тестових гравців (поточний користувач буде активним гравцем)
    const testPlayers = [
      { id: 'host-123', nickname: 'Інтелектуал (Ведучий)', isHost: true },
      { id: 'player-active', nickname: 'Я (Активний гравець)', isHost: false },
      { id: 'player-2', nickname: 'Агата Крісті', isHost: false },
      { id: 'player-3', nickname: 'Йоганнес Кеплер', isHost: false },
      { id: 'player-4', nickname: 'Галілео Галілей', isHost: false }
    ];
    
    // Завантажуємо тестовий пакет (той самий)
    const testPack = {
      "name": "Солянка",
      "description": "Тестовий пакет з різних тем",
      "author": "Тестовий автор",
      "rounds": [
        {
          "name": "Раунд 1",
          "categories": [
            {
              "name": "ТЕСТ 1",
              "questions": [
                { "points": 200, "question": "Тестове питання 1", "answer": "Тестова відповідь 1" },
                { "points": 400, "question": "Тестове питання 2", "answer": "Тестова відповідь 2" },
                { "points": 600, "question": "Тестове питання 3", "answer": "Тестова відповідь 3" },
                { "points": 800, "question": "Тестове питання 4", "answer": "Тестова відповідь 4" },
                { "points": 1000, "question": "Тестове питання 5", "answer": "Тестова відповідь 5" }
              ]
            },
            {
              "name": "ГЕОГРАФІЯ",
              "questions": [
                { "points": 200, "question": "Столиця України", "answer": "Київ" },
                { "points": 400, "question": "Найвища гора світу", "answer": "Еверест" },
                { "points": 600, "question": "Найбільший океан", "answer": "Тихий океан" },
                { "points": 800, "question": "Країна сонця, що сходить", "answer": "Японія" },
                { "points": 1000, "question": "Найдовша річка світу", "answer": "Ніл" }
              ]
            },
            {
              "name": "ІСТОРІЯ",
              "questions": [
                { "points": 200, "question": "Рік падіння Берлінської стіни", "answer": "1989" },
                { "points": 400, "question": "Перший президент США", "answer": "Джордж Вашингтон" },
                { "points": 600, "question": "Рік початку Першої світової війни", "answer": "1914" },
                { "points": 800, "question": "Імператор, що завоював половину світу", "answer": "Олександр Македонський" },
                { "points": 1000, "question": "Рік відкриття Америки", "answer": "1492" }
              ]
            },
            {
              "name": "НАУКА",
              "questions": [
                { "points": 200, "question": "Автор теорії відносності", "answer": "Альберт Ейнштейн" },
                { "points": 400, "question": "Хімічна формула води", "answer": "H2O" },
                { "points": 600, "question": "Планета найближче до Сонця", "answer": "Меркурій" },
                { "points": 800, "question": "Відкривач периодичної системи", "answer": "Дмитро Менделєєв" },
                { "points": 1000, "question": "Швидкість світла", "answer": "300000 км/с" }
              ]
            },
            {
              "name": "МИСТЕЦТВО",
              "questions": [
                { "points": 200, "question": "Автор 'Мона Лізи'", "answer": "Леонардо да Вінчі" },
                { "points": 400, "question": "Композитор 'Лунної сонати'", "answer": "Людвіг ван Бетховен" },
                { "points": 600, "question": "Автор 'Герніки'", "answer": "Пабло Пікассо" },
                { "points": 800, "question": "Скульптор 'Давида'", "answer": "Мікеланджело" },
                { "points": 1000, "question": "Автор 'Зоряної ночі'", "answer": "Вінсент ван Гог" }
              ]
            },
            {
              "name": "СПОРТ",
              "questions": [
                { "points": 200, "question": "Кількість гравців у футболі", "answer": "11" },
                { "points": 400, "question": "Олімпійські ігри 2024", "answer": "Париж" },
                { "points": 600, "question": "Найшвидша людина світу", "answer": "Усейн Болт" },
                { "points": 800, "question": "Вид спорту з ракеткою", "answer": "Теніс" },
                { "points": 1000, "question": "Чемпіонат світу з футболу 2022", "answer": "Катар" }
              ]
            },
            {
              "name": "ТЕХНІКА",
              "questions": [
                { "points": 200, "question": "Засновник Apple", "answer": "Стів Джобс" },
                { "points": 400, "question": "Найпопулярніша соцмережа", "answer": "Facebook" },
                { "points": 600, "question": "Винахідник Інтернету", "answer": "Тім Бернерс-Лі" },
                { "points": 800, "question": "Перший програміст", "answer": "Ада Лавлейс" },
                { "points": 1000, "question": "Мова програмування від Google", "answer": "Go" }
              ]
            }
          ]
        }
      ]
    };
    
    // Встановлюємо фіктивний socket для тесту (поточний користувач = активний гравець)
    const fakeSocket = { 
      id: 'player-active',  // КЛЮЧОВЕ: поточний користувач є активним гравцем
      on: () => {},
      off: () => {},
      emit: () => {},
      disconnect: () => {}
    };
    setSocket(fakeSocket);
    
    // Встановлюємо все для тесту
    setPlayers(testPlayers);
    setSelectedHost('host-123');  // Хтось інший є ведучим
    setActivePlayer('player-active');  // МИ є активним гравцем
    setSelectedPack(testPack);
    setPackData(testPack);
    setCurrentRoom({
      code: 'TEST123',
      players: testPlayers,
      questionPack: testPack
    });
    
    // Ініціалізуємо ігровий стан
    setGameState({
      currentRound: 0,
      scores: {
        'player-active': 1500,  // Наш баланс
        'player-2': 900,
        'player-3': -200,
        'player-4': 2800
      },
      answeredQuestions: new Set(['0_0', '1_1', '2_0', '4_2', '5_0'])
    });
    
    // Додаємо тестові повідомлення в чат
    const testMessages = [
      {
        id: 1,
        author: 'Інтелектуал (Ведучий)',
        text: 'Ваша черга обирати питання! 🎯',
        timestamp: '20:15:30'
      },
      {
        id: 2,
        author: 'Агата Крісті',
        text: 'Удачі! 🍀',
        timestamp: '20:15:45'
      },
      {
        id: 3,
        author: 'Йоганнес Кеплер',
        text: 'Цікаво, що оберете... 🤔',
        timestamp: '20:16:00'
      }
    ];
    setChatMessages(testMessages);
    
    // Переходимо до гри
    setAnimationStep(3);
    setScreen('gameAnimation');
    
    console.log('👤 Тестовий режим гравця активовано!');
    console.log('🎮 Ви граєте як: Я (Активний гравець)');
    console.log('🎯 Ваша черга обирати питання!');
    console.log('🔴 Можете натискати червону кнопку після анімації!');
  };

  // Функції для чату
  const sendMessage = () => {
    if (newMessage.trim() && currentRoom) {
      const message = {
        id: Date.now(),
        author: nickname,
        text: newMessage.trim(),
        timestamp: new Date().toLocaleTimeString()
      };
      
      // Додаємо повідомлення локально
      setChatMessages(prev => [...prev, message]);
      
      // Відправляємо через сокет (якщо є підключення)
      if (socket) {
        socket.emit('chatMessage', { roomCode: currentRoom, message });
      }
      
      setNewMessage('');
    }
  };

  const handleChatKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  // Функції для ведучого (зміна балів)
  const openScoreModal = (player) => {
    setSelectedPlayer(player);
    setNewScore(gameState?.scores?.[player.id]?.toString() || '0');
    setShowScoreModal(true);
  };

  const closeScoreModal = () => {
    setShowScoreModal(false);
    setSelectedPlayer(null);
    setNewScore('');
  };

  const handleScoreChange = () => {
    if (selectedPlayer && newScore !== '') {
      const score = parseInt(newScore) || 0;
      setGameState(prev => ({
        ...prev,
        scores: {
          ...prev.scores,
          [selectedPlayer.id]: score
        }
      }));
      closeScoreModal();
    }
  };

  const handleScoreKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleScoreChange();
    } else if (e.key === 'Escape') {
      closeScoreModal();
    }
  };

  // Функції для роботи з питаннями
  const handleQuestionClick = (categoryIndex, questionIndex) => {
    // Перевіряємо чи поточний користувач може обирати питання
    if (!canSelectQuestions()) {
      console.log('❌ Ви не можете обирати питання. Активний гравець:', 
        players.find(p => p.id === activePlayer)?.nickname || 'не обраний');
      return;
    }

    const questionId = `${categoryIndex}_${questionIndex}`;
    
    // Перевіряємо, чи питання вже було відповіли
    if (gameState?.answeredQuestions?.has(questionId)) {
      return; // Питання вже використане
    }

    const currentRound = currentRoom?.questionPack?.rounds[gameState?.currentRound || 0];
    const question = currentRound?.categories[categoryIndex]?.questions[questionIndex];
    
    if (question) {
      console.log('🎯 Питання обрано гравцем:', 
        players.find(p => p.id === socket?.id)?.nickname || 'Невідомий');
      
      // Скидаємо стан анімації для нового питання
      setAnimationCompleted(false);
      setQuestionAnimationComplete(false);
      setCanAnswer(false);
      
      setSelectedQuestion({
        question: question,
        categoryIndex: categoryIndex,
        questionIndex: questionIndex,
        categoryName: currentRound.categories[categoryIndex].name,
        questionId: questionId
      });
      setShowQuestion(true);
      setNotification('Читайте питання...');
    }
  };

  const closeQuestion = () => {
    setShowQuestion(false);
    setSelectedQuestion(null);
    resetQuestionState(); // Скидаємо стан відповідей
  };

  const handleQuestionKeyPress = (e) => {
    if (e.key === 'Escape') {
      closeQuestion();
    }
  };

  // Функції для роботи з активним гравцем
  const handlePlayerSelect = (playerId) => {
    // Дозволяємо лише ведучому змінювати активного гравця
    const currentPlayer = players.find(p => p.id === socket?.id);
    const isHost = currentPlayer?.id === selectedHost;
    
    console.log('🎮 Спроба вибору гравця:');
    console.log('  Socket ID:', socket?.id);
    console.log('  Selected Host:', selectedHost);
    console.log('  Current Player:', currentPlayer?.nickname);
    console.log('  Is Host:', isHost);
    
    if (isHost) {
      setActivePlayer(playerId);
      const playerName = players.find(p => p.id === playerId)?.nickname || 'Невідомий';
      setNotification(`${playerName}, обирайте питання`);
      console.log('🎯 Активний гравець змінений:', playerName);
    } else {
      console.log('❌ Ви не ведучий, не можете змінювати активного гравця');
    }
  };

  // Перевірка чи поточний користувач може обирати питання
  const canSelectQuestions = () => {
    const currentPlayerId = socket?.id;
    const isHost = currentPlayerId === selectedHost;
    const isActivePlayer = currentPlayerId === activePlayer;
    
    return isHost || isActivePlayer;
  };

  // Функції для системи відповідей
  const handleBuzzerPress = () => {
    const currentPlayerId = socket?.id;
    const isHost = currentPlayerId === selectedHost;
    
    // Ведучий не може натискати на кнопку
    if (isHost) {
      console.log('⚠️ Ведучий не може натискати на червону кнопку!');
      return;
    }

    // Перевіряємо чи гравець може натискати (не в покаранні)
    if (falseStartPlayers.has(currentPlayerId)) {
      console.log('⚠️ Гравець у покаранні через фальстарт!');
      return;
    }

    // Перевіряємо чи хтось вже відповідає
    if (currentAnswerer) {
      console.log('⚠️ Хтось вже відповідає!');
      return;
    }

    const now = Date.now();

    // Перевіряємо фальстарт (анімація не завершена)
    if (!animationCompleted) {
      console.log('❌ ФАЛЬСТАРТ! Гравець натиснув до завершення анімації');
      
      // Додаємо до покарання на 5 секунд
      const newFalseStartPlayers = new Set(falseStartPlayers);
      newFalseStartPlayers.add(currentPlayerId);
      setFalseStartPlayers(newFalseStartPlayers);
      
      // Видаляємо покарання через 5 секунд
      setTimeout(() => {
        setFalseStartPlayers(prev => {
          const updated = new Set(prev);
          updated.delete(currentPlayerId);
          return updated;
        });
        console.log('✅ Покарання за фальстарт знято для гравця');
      }, 5000);
      
      return;
    }

    // Правильне натискання
    console.log('🔴 Гравець натиснув кнопку правильно!');
    const player = players.find(p => p.id === currentPlayerId);
    
    setCurrentAnswerer(currentPlayerId);
    setJudgeAnswerer(player);
    setNotification(`${player?.nickname || 'Невідомий'} відповідає...`);
    if (isHost) {
      setShowJudgeModal(true);
    }
  };

  const handleJudgeAnswer = (isCorrect) => {
    if (!judgeAnswerer || !selectedQuestion) {
      return;
    }

    const points = selectedQuestion.question.points;
    
    if (isCorrect) {
      // Додаємо бали
      setGameState(prev => ({
        ...prev,
        scores: {
          ...prev.scores,
          [judgeAnswerer.id]: (prev.scores[judgeAnswerer.id] || 0) + points
        },
        answeredQuestions: new Set([...prev.answeredQuestions, selectedQuestion.questionId])
      }));
      
      // Активний гравець змінюється на того, хто правильно відповів
      setActivePlayer(judgeAnswerer.id);
      setNotification(`${judgeAnswerer.nickname}, обирайте питання`);
      
      console.log(`✅ Відповідь зарахована! +${points} балів для ${judgeAnswerer.nickname}`);
    } else {
      // Віднімаємо бали
      setGameState(prev => ({
        ...prev,
        scores: {
          ...prev.scores,
          [judgeAnswerer.id]: (prev.scores[judgeAnswerer.id] || 0) - points
        }
      }));
      
      console.log(`❌ Відповідь не зарахована! -${points} балів для ${judgeAnswerer.nickname}`);
      setNotification(`Відповідь неправильна. ${activePlayer ? players.find(p => p.id === activePlayer)?.nickname + ', обирайте питання' : 'Оберіть активного гравця'}`);
    }
    
    // Закриваємо модальне вікно і повертаємося до сітки
    setShowJudgeModal(false);
    setJudgeAnswerer(null);
    setCurrentAnswerer(null);
    setAnimationCompleted(false);
    setShowQuestion(false);
  };

  const handleAnimationComplete = () => {
    setAnimationCompleted(true);
    setCanAnswerTime(Date.now());
    setNotification('Можна відповідати!');
    const questionLength = selectedQuestion?.question?.question?.length || 0;
    console.log(`✨ Анімація завершена для питання з ${questionLength} символів - тепер можна натискати кнопку!`);
  };

  // Функції для системи відповідей
  const handleBuzzPress = () => {
    const currentTime = Date.now();
    const playerId = socket?.id;
    
    if (!playerId || punishedPlayers.has(playerId)) {
      return; // Гравець покараний або немає ID
    }

    // Перевіряємо фальстарт (натиснуто до завершення анімації)
    if (!questionAnimationComplete) {
      console.log('🚨 Фальстарт!', players.find(p => p.id === playerId)?.nickname);
      
      // Додаємо гравця до покараних на 5 секунд
      setPunishedPlayers(prev => new Set([...prev, playerId]));
      
      setTimeout(() => {
        setPunishedPlayers(prev => {
          const newSet = new Set(prev);
          newSet.delete(playerId);
          return newSet;
        });
      }, 5000);
      
      return;
    }

    // Перевіряємо, чи це перший натиск після завершення анімації
    if (!firstResponder && canAnswer) {
      console.log('🎯 Перший відповідач:', players.find(p => p.id === playerId)?.nickname);
      setFirstResponder(playerId);
      setBuzzStartTime(currentTime);
    }
  };

  // Скидання стану питання
  const resetQuestionState = () => {
    setQuestionAnimationComplete(false);
    setCanAnswer(false);
    setFirstResponder(null);
    setBuzzStartTime(null);
  };

  // Підключення до сервера
  useEffect(() => {
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    return () => newSocket.disconnect();
  }, []);

  // Слухаємо подій від сервера
  useEffect(() => {
    if (!socket) return;

    socket.on('roomCreated', (data) => {
      if (data.success) {
        setCurrentRoom(data.room);
        setPlayers(data.room.players);
        // Автоматично встановлюємо організатора як ведучого
        const host = data.room.players.find(p => p.isHost);
        if (host) {
          setSelectedHost(host.id);
        }
      }
    });

    socket.on('roomJoined', (data) => {
      if (data.success) {
        setCurrentRoom(data.room);
        setPlayers(data.room.players);
        // Встановлюємо поточного ведучого, якщо він вже обраний
        if (data.room.hostPlayer) {
          setSelectedHost(data.room.hostPlayer);
        }
      } else {
        setError(data.message);
      }
    });

    socket.on('playerJoined', (room) => {
      setPlayers(room.players);
    });

    socket.on('playerLeft', (room) => {
      setPlayers(room.players);
    });

    socket.on('playersList', (playersList) => {
      setPlayers(playersList);
    });

    socket.on('availableRooms', (rooms) => {
      console.log('📡 Отримано кімнати:', rooms);
      setAvailableRooms(rooms);
    });

    socket.on('gameStarted', (data) => {
      console.log('🎮 Гра почалась!');
      setCurrentRoom(data.room);
      setPlayers(data.room.players);
    });

    socket.on('kicked', (data) => {
      setError(data.reason);
      setTimeout(() => {
        handleLeaveRoom();
      }, 2000);
    });

    socket.on('roomDeleted', (data) => {
      setError(data.reason);
      setTimeout(() => {
        handleLeaveRoom();
      }, 2000);
    });

    socket.on('error', (message) => {
      setError(message);
    });

    return () => {
      socket.off('roomCreated');
      socket.off('roomJoined');
      socket.off('playerJoined');
      socket.off('playerLeft');
      socket.off('playersList');
      socket.off('availableRooms');
      socket.off('gameStarted');
      socket.off('kicked');
      socket.off('roomDeleted');
      socket.off('error');
    };
  }, [socket]);

  const handleSetNickname = () => {
    if (!nickname.trim()) {
      setError('Будь ласка, введіть нікнейм');
      return;
    }
    setError('');
    setScreen('menu');
  };

  const handleCreateRoom = () => {
    if (!nickname.trim()) {
      setError('Спочатку встановіть нікнейм');
      return;
    }
    const newRoomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    setError('');
    
    // Переходимо до вибору пакету
    setRoomCode(newRoomCode);
    setScreen('selectPack');
  };

  const handleJoinRoom = () => {
    if (!nickname.trim()) {
      setError('Спочатку встановіть нікнейм');
      return;
    }
    if (!roomCode.trim()) {
      setError('Будь ласка, введіть код кімнати');
      return;
    }
    setError('');
    
    if (socket) {
      socket.emit('joinRoom', { nickname: nickname.trim(), roomCode: roomCode.trim().toUpperCase() });
    }
    setScreen('room');
  };

  const handleLeaveRoom = () => {
    if (socket && currentRoom) {
      socket.emit('leaveRoom', { roomCode: currentRoom.code });
    }
    setCurrentRoom(null);
    setRoomCode('');
    setPlayers([]);
    setScreen('menu');
  };

  const handleBrowseRooms = () => {
    if (socket) {
      socket.emit('subscribeToRooms');
      const interval = setInterval(() => {
        socket.emit('getAvailableRooms');
      }, 2000);
      window.roomsInterval = interval;
    }
    setScreen('browse');
  };

  const handleJoinRoomFromBrowse = (room) => {
    setRoomCode(room.code);
    if (socket) {
      socket.emit('joinRoom', { nickname: nickname.trim(), roomCode: room.code });
    }
    setScreen('room');
  };

  const handleStartGame = () => {
    if (!selectedHost) {
      setError('Спочатку оберіть ведучого гри');
      return;
    }
    if (socket && currentRoom) {
      socket.emit('startGame', { roomCode: currentRoom.code, hostPlayerId: selectedHost });
      // Створюємо очки тільки для гравців (не для ведучого)
      const playersOnly = players.filter(p => p.id !== selectedHost);
      setGameState({
        currentRound: 0,
        scores: playersOnly.reduce((acc, p) => ({ ...acc, [p.id]: 0 }), {}),
        answeredQuestions: new Set()
      });
      setShowCredits(true);
      setScreen('gameCredits');
    }
  };

  const handleKickPlayer = (playerId) => {
    if (socket && currentRoom) {
      socket.emit('kickPlayer', { roomCode: currentRoom.code, playerId });
    }
  };

  const handleDeleteRoom = () => {
    if (socket && currentRoom) {
      socket.emit('deleteRoom', { roomCode: currentRoom.code });
    }
  };

  const handleSetHost = (playerId) => {
    setSelectedHost(playerId);
    // Тут можна додати відправку на сервер, якщо потрібно
    if (socket && currentRoom) {
      socket.emit('setHost', { roomCode: currentRoom.code, hostPlayerId: playerId });
    }
  };

  // Отримуємо список гравців (без ведучого)
  const getPlayersOnly = () => {
    return players.filter(player => player.id !== selectedHost);
  };

  // Отримуємо ведучого
  const getHost = () => {
    return players.find(player => player.id === selectedHost);
  };

  const handlePackUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.jeopardy')) {
      setError('Будь ласка, виберіть файл .jeopardy');
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
    script.onload = async () => {
      const JSZip = window.JSZip;
      try {
        const zip = await JSZip.loadAsync(file);
        const packJson = await zip.file('pack.json').async('text');
        const pack = JSON.parse(packJson);
        
        setSelectedPack(pack);
        setPackData(pack);
        setError('');
      } catch (err) {
        setError('❌ Помилка при завантаженні файлу');
      }
    };
    document.head.appendChild(script);
  };

  const handleConfirmPack = () => {
    if (!selectedPack) {
      setError('Будь ласка, виберіть пакет питань');
      return;
    }

    if (socket) {
      socket.emit('createRoom', { 
        nickname: nickname.trim(), 
        roomCode: roomCode,
        questionPack: selectedPack
      });
    }
    setScreen('room');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      if (screen === 'setNickname') handleSetNickname();
      if (screen === 'joinRoom') handleJoinRoom();
    }
  };

  const isHost = currentRoom?.players?.some(p => p.isHost && p.id === socket?.id);

  // Обробка анімації раунду (назва раунду)
  useEffect(() => {
    if (animationStep === 1) {
      const timer = setTimeout(() => {
        setAnimationStep(2);
        setCurrentCategoryIdx(0);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [animationStep]);

  // Обробка анімації тем (поява/зникнення кожної теми)
  useEffect(() => {
    if (animationStep === 2 && currentRoom?.questionPack) {
      const currentRound = currentRoom.questionPack.rounds[gameState?.currentRound || 0];
      
      console.log(`Анімація тем: показуємо тему ${currentCategoryIdx + 1} з ${currentRound.categories.length}`);
      console.log(`Поточна тема: ${currentRound.categories[currentCategoryIdx]?.name}`);
      
      // Створюємо таймер для переходу до наступної теми або завершення анімації
      const timer = setTimeout(() => {
        if (currentCategoryIdx < currentRound.categories.length - 1) {
          // Переходимо до наступної теми
          console.log(`Переходимо до теми ${currentCategoryIdx + 2}`);
          setCurrentCategoryIdx(prev => prev + 1);
        } else {
          // Завершуємо анімацію тем і переходимо до спеціального переходу
          console.log('Всі теми показані, запускаємо перехід до гри');
          setAnimationStep(2.5); // новий крок для переходу
          setTimeout(() => {
            setAnimationStep(3);
            setCurrentCategoryIdx(0);
          }, 3500); // збільшено час на перехідну анімацію
        }
      }, 2200); // час показу кожної теми (збільшено для повільнішої анімації)
      
      return () => clearTimeout(timer);
    }
  }, [animationStep, currentCategoryIdx, currentRoom, gameState]);

  // Обробка натискання клавіш для пропуску титрів
  useEffect(() => {
    const handleKeyPress = (e) => {
      if ((showCredits || screen === 'gameAnimation') && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) {
        handleSkipAnimation();
      }
    };

    if (showCredits || screen === 'gameAnimation') {
      window.addEventListener('keydown', handleKeyPress);
      
      let autoSkipTimer;
      if (showCredits) {
        // Автоматичний перехід після 8 секунд для титрів
        autoSkipTimer = setTimeout(() => {
          handleSkipAnimation();
        }, 8000);
      }

      return () => {
        window.removeEventListener('keydown', handleKeyPress);
        if (autoSkipTimer) clearTimeout(autoSkipTimer);
      };
    }
  }, [showCredits, screen, animationStep]);

  // Обробка клавіші Escape для виходу з паузи
  useEffect(() => {
    const handlePauseKeyPress = (e) => {
      if (isPaused && e.key === 'Escape') {
        setIsPaused(false);
      }
    };

    if (isPaused) {
      window.addEventListener('keydown', handlePauseKeyPress);
      return () => window.removeEventListener('keydown', handlePauseKeyPress);
    }
  }, [isPaused]);

  // Обробка клавіші Escape для закриття питання
  useEffect(() => {
    const handleQuestionKeyPress = (e) => {
      if (showQuestion && e.key === 'Escape') {
        closeQuestion();
      }
    };

    if (showQuestion) {
      window.addEventListener('keydown', handleQuestionKeyPress);
      return () => window.removeEventListener('keydown', handleQuestionKeyPress);
    }
  }, [showQuestion]);

  // Функція для пропуску анімацій
  const handleSkipAnimation = () => {
    if (showCredits) {
      // Перший екран анімації (титри з усіма темами)
      setShowCredits(false);
      setAnimationStep(1);
      setScreen('gameAnimation');
    } else if (screen === 'gameAnimation' && (animationStep === 1 || animationStep === 2 || animationStep === 2.5)) {
      // Другий екран анімації (теми поточного раунду)
      setAnimationStep(3);
      setCurrentCategoryIdx(0);
    }
  };

  // Інформаційне віконце (показується під час гри)
  const InfoPanel = ({ 
    packageAuthor,
    hostName,
    mode = 'default' // 'animation', 'game'
  }) => {
    
    // Режим анімації - показуємо автора пакету (як на скриншоті)
    if (mode === 'animation') {
      return (
        <div style={{
          position: 'fixed',
          left: '2rem',
          top: '60%',
          transform: 'translateY(-50%)',
          width: '200px',
          background: 'rgba(30, 30, 90, 0.9)',
          borderRadius: '12px',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.5)',
          padding: '1rem',
          zIndex: 100,
          backdropFilter: 'blur(10px)',
          border: '2px solid rgba(255, 255, 255, 0.2)',
          textAlign: 'center'
        }}>
          {/* Портрет автора (заглушка - як на скриншоті) */}
          <div style={{
            width: '120px',
            height: '120px',
            background: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Crect width=\'100\' height=\'100\' fill=\'%23d4af37\'/%3E%3Ctext x=\'50\' y=\'55\' font-family=\'serif\' font-size=\'40\' fill=\'%23000\' text-anchor=\'middle\'%3E👤%3C/text%3E%3C/svg%3E") center/cover',
            borderRadius: '8px',
            border: '3px solid #d4af37',
            margin: '0 auto 1rem auto'
          }} />
          
          {/* Ім'я автора */}
          <div style={{
            color: 'white',
            fontSize: '1rem',
            fontWeight: 'bold',
            textShadow: '2px 2px 4px rgba(0,0,0,0.7)'
          }}>
            {packageAuthor || 'Автор невідомий'}
          </div>
        </div>
      );
    }

    // Режим гри - показуємо повідомлення ведучому
    if (mode === 'game') {
      return (
        <div style={{
          position: 'fixed',
          left: '2rem',
          top: '60%',
          transform: 'translateY(-50%)',
          width: '200px',
          background: 'rgba(30, 30, 90, 0.9)',
          borderRadius: '12px',
          boxShadow: '0 8px 25px rgba(0, 0, 0, 0.5)',
          padding: '1rem',
          zIndex: 100,
          backdropFilter: 'blur(10px)',
          border: '2px solid rgba(255, 255, 255, 0.2)',
          textAlign: 'center'
        }}>
          {/* Повідомлення ведучому */}
          <div style={{
            color: '#fbbf24',
            fontSize: '0.9rem',
            fontWeight: 'bold',
            lineHeight: '1.4',
            textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
            animation: 'pulse 2s ease-in-out infinite'
          }}>
            {hostName || 'Ведучий'},<br />
            You're chosing the<br />
            next question
          </div>

          <style>{`
            @keyframes pulse {
              0%, 100% {
                opacity: 0.8;
              }
              50% {
                opacity: 1;
              }
            }
          `}</style>
        </div>
      );
    }

    // Режим за замовчуванням - не показуємо нічого
    return null;
  };

  // Компонент анімованого тексту питання
  const QuestionText = ({ question, onAnimationComplete }) => {
    const [animationStarted, setAnimationStarted] = useState(false);

    useEffect(() => {
      // Запускаємо анімацію через невелику затримку
      const timer = setTimeout(() => {
        setAnimationStarted(true);
      }, 500);
      return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
      // Сповіщаємо про завершення анімації
      if (animationStarted && onAnimationComplete) {
        const words = question.split(' ');
        // Динамічний розрахунок на основі кількості символів:
        // 500ms початкова затримка + кожен символ 100ms + 800ms додатковий час
        const characterCount = question.length;
        const totalAnimationTime = 500 + (characterCount * 100) + 800;
        
        console.log(`📊 Анімація питання: ${characterCount} символів = ${totalAnimationTime}ms`);
        
        const timer = setTimeout(() => {
          onAnimationComplete();
        }, totalAnimationTime);
        
        return () => clearTimeout(timer);
      }
    }, [animationStarted, onAnimationComplete, question]);

    // Розділяємо текст на слова для анімації
    const words = question.split(' ');

    return (
      <>
        <p style={{
          fontSize: '3.5rem',
          fontWeight: 'bold',
          lineHeight: '1.2',
          margin: 0
        }}>
          {words.map((word, index) => {
            // Розраховуємо затримку на основі кількості символів
            const characterCount = question.length;
            const delayPerWord = Math.max(0.1, (characterCount * 100) / (words.length * 1000)); // мінімум 0.1s між словами
            
            return (
              <span
                key={index}
                style={{
                  display: 'inline-block',
                  marginRight: '0.3em',
                  color: animationStarted ? '#3b82f6' : '#fbbf24',
                  textShadow: '3px 3px 6px rgba(0,0,0,0.8)',
                  WebkitTextStroke: '2px black',
                  animationFillMode: 'forwards',
                  animation: animationStarted ? `textReveal 0.8s ease ${index * delayPerWord}s forwards` : 'none'
                }}
              >
                {word}
              </span>
            );
          })}
        </p>

        {/* CSS для анімації */}
        <style>{`
          @keyframes textReveal {
            0% {
              color: #fbbf24;
              transform: scale(1);
            }
            50% {
              transform: scale(1.1);
            }
            100% {
              color: #3b82f6;
              transform: scale(1);
            }
          }
          
          @keyframes questionReady {
            0%, 100% {
              box-shadow: 0 0 50px rgba(34, 197, 94, 0.8), inset 0 0 50px rgba(34, 197, 94, 0.2), 0 0 100px rgba(34, 197, 94, 0.4);
            }
            50% {
              box-shadow: 0 0 80px rgba(34, 197, 94, 1), inset 0 0 80px rgba(34, 197, 94, 0.4), 0 0 150px rgba(34, 197, 94, 0.8);
            }
          }
        `}</style>
      </>
    );
  };

  // ЕКРАН ТИТРІВ З УСІМА ТЕМАМИ
  if (screen === 'gameCredits' && currentRoom?.questionPack) {
    const pack = currentRoom.questionPack;
    const allCategories = pack.rounds.flatMap(round => 
      round.categories.map(category => ({
        name: category.name,
        round: round.name
      }))
    );

    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        fontFamily: 'Arial, sans-serif',
        overflow: 'hidden',
        position: 'relative'
      }}>


        {/* Прокручувані теми (як титри) */}
        <div style={{
          position: 'absolute',
          top: '0%',
          width: '100%',
          textAlign: 'center',
          animation: 'creditsScroll 8s linear infinite'
        }}>
          {allCategories.map((category, idx) => (
            <div key={idx} style={{
              marginBottom: '0.8rem',
              padding: '0.25rem'
            }}>
              <h2 style={{
                fontSize: '3rem',
                fontWeight: 'bold',
                color: '#ffffff',
                textShadow: '3px 3px 8px rgba(0,0,0,0.9)',
                margin: 0,
                lineHeight: '1.3'
              }}>
                {category.name}
              </h2>
            </div>
          ))}
          

        </div>

        {/* Інформаційне віконце */}
        <InfoPanel 
          packageAuthor={pack.author || pack.creator}
          mode="animation"
        />

        {/* Статична кнопка пропуску справа */}
        <div style={{
          position: 'fixed',
          right: '2rem',
          top: '20%',
          zIndex: 20
        }}>
          <button
            onClick={handleSkipAnimation}
            style={{
              background: 'rgba(251, 191, 36, 0.9)',
              color: '#1f2937',
              fontWeight: 'bold',
              fontSize: '1.125rem',
              padding: '1rem 1.5rem',
              borderRadius: '12px',
              border: '2px solid #fbbf24',
              cursor: 'pointer',
              boxShadow: '0 8px 25px rgba(251, 191, 36, 0.3)',
              transition: 'all 0.3s ease',
              backdropFilter: 'blur(10px)'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = '#fbbf24';
              e.target.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'rgba(251, 191, 36, 0.9)';
              e.target.style.transform = 'scale(1)';
            }}
          >
            ⏭️ Пропустити
            <br />
            <span style={{ fontSize: '0.875rem', opacity: 0.8 }}>
              Space/Enter/ESC
            </span>
          </button>
        </div>

        {/* CSS анімації */}
        <style>{`
          @keyframes creditsScroll {
            0% {
              transform: translateY(-10%);
            }
            100% {
              transform: translateY(110vh);
            }
          }
        `}</style>
      </div>
    );
  }

  // ГОЛОВНЕ МЕНЮ
  if (screen === 'menu') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom right, #2563eb, #7c3aed)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          maxWidth: '400px',
          width: '100%'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{
              fontSize: '2.5rem',
              fontWeight: 'bold',
              color: '#1f2937',
              marginBottom: '0.5rem'
            }}>🎯 Jeopardy</h1>
            <p style={{ color: '#4b5563', fontSize: '1rem' }}>Вітаємо в грі!</p>
          </div>

          {nickname && (
            <div style={{
              background: '#f0fdf4',
              border: '2px solid #86efac',
              borderRadius: '8px',
              padding: '1rem',
              marginBottom: '1.5rem',
              textAlign: 'center'
            }}>
              <p style={{ color: '#15803d', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Ваш нікнейм:</p>
              <p style={{ color: '#166534', fontWeight: 'bold', fontSize: '1.25rem' }}>
                {nickname}
              </p>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <button
              onClick={() => setScreen('setNickname')}
              style={{
                background: '#6366f1',
                color: 'white',
                fontWeight: '600',
                padding: '0.875rem 1rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#4f46e5'}
              onMouseLeave={(e) => e.target.style.background = '#6366f1'}
            >
              ✏️ Змінити нікнейм
            </button>

            <button
              onClick={() => setScreen('createRoom')}
              disabled={!nickname.trim()}
              style={{
                background: nickname.trim() ? '#10b981' : '#d1d5db',
                color: 'white',
                fontWeight: '600',
                padding: '0.875rem 1rem',
                borderRadius: '8px',
                border: 'none',
                cursor: nickname.trim() ? 'pointer' : 'not-allowed',
                fontSize: '1rem',
                transition: 'background 0.2s',
                opacity: nickname.trim() ? 1 : 0.6
              }}
              onMouseEnter={(e) => {
                if (nickname.trim()) e.target.style.background = '#059669';
              }}
              onMouseLeave={(e) => {
                if (nickname.trim()) e.target.style.background = '#10b981';
              }}
            >
              ➕ Створити кімнату
            </button>

            <button
              onClick={handleBrowseRooms}
              disabled={!nickname.trim()}
              style={{
                background: nickname.trim() ? '#3b82f6' : '#d1d5db',
                color: 'white',
                fontWeight: '600',
                padding: '0.875rem 1rem',
                borderRadius: '8px',
                border: 'none',
                cursor: nickname.trim() ? 'pointer' : 'not-allowed',
                fontSize: '1rem',
                transition: 'background 0.2s',
                opacity: nickname.trim() ? 1 : 0.6
              }}
              onMouseEnter={(e) => {
                if (nickname.trim()) e.target.style.background = '#2563eb';
              }}
              onMouseLeave={(e) => {
                if (nickname.trim()) e.target.style.background = '#3b82f6';
              }}
            >
              🔍 Переглянути доступні кімнати
            </button>

            <button
              onClick={startTestMode}
              style={{
                background: '#f59e0b',
                color: 'white',
                fontWeight: '600',
                padding: '0.875rem 1rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#d97706'}
              onMouseLeave={(e) => e.target.style.background = '#f59e0b'}
            >
              🧪 Тест (Ведучий)
            </button>

            <button
              onClick={startTestModePlayer}
              style={{
                background: '#8b5cf6',
                color: 'white',
                fontWeight: '600',
                padding: '0.875rem 1rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#7c3aed'}
              onMouseLeave={(e) => e.target.style.background = '#8b5cf6'}
            >
              👤 Тест (Гравець)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ЕКРАН УСТАНОВКИ НІКНЕЙМУ
  if (screen === 'setNickname') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom right, #2563eb, #7c3aed)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          maxWidth: '400px',
          width: '100%'
        }}>
          <h2 style={{ 
            fontSize: '1.75rem', 
            fontWeight: 'bold', 
            marginBottom: '1.5rem', 
            color: '#1f2937' 
          }}>
            ✏️ Установити нікнейм
          </h2>

          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Введіть ваше ім'я"
            autoFocus
            maxLength="20"
            style={{
              width: '100%',
              padding: '0.875rem 1rem',
              border: '2px solid #d1d5db',
              borderRadius: '8px',
              outline: 'none',
              marginBottom: '1rem',
              fontSize: '1rem',
              boxSizing: 'border-box',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
            onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
          />

          <button
            onClick={() => setNickname(generateRandomNickname())}
            style={{
              width: '100%',
              background: '#8b5cf6',
              color: 'white',
              fontWeight: '600',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              marginBottom: '1rem',
              transition: 'background 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#7c3aed'}
            onMouseLeave={(e) => e.target.style.background = '#8b5cf6'}
          >
            🎲 Випадковий нікнейм
          </button>

          {error && (
            <div style={{
              background: '#fef2f2',
              borderLeft: '4px solid #ef4444',
              padding: '0.75rem',
              marginBottom: '1rem',
              borderRadius: '4px'
            }}>
              <p style={{ color: '#b91c1c', fontSize: '0.875rem' }}>{error}</p>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={() => setScreen('menu')}
              style={{
                flex: 1,
                background: '#e5e7eb',
                color: '#1f2937',
                fontWeight: '600',
                padding: '0.875rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#d1d5db'}
              onMouseLeave={(e) => e.target.style.background = '#e5e7eb'}
            >
              Назад
            </button>
            <button
              onClick={handleSetNickname}
              style={{
                flex: 1,
                background: '#3b82f6',
                color: 'white',
                fontWeight: '600',
                padding: '0.875rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#2563eb'}
              onMouseLeave={(e) => e.target.style.background = '#3b82f6'}
            >
              Готово
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ЕКРАН СТВОРЕННЯ КІМНАТИ
  if (screen === 'createRoom') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom right, #2563eb, #7c3aed)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          maxWidth: '400px',
          width: '100%'
        }}>
          <h2 style={{ 
            fontSize: '1.75rem', 
            fontWeight: 'bold', 
            marginBottom: '1.5rem', 
            color: '#1f2937' 
          }}>
            ➕ Створити кімнату
          </h2>

          <p style={{ color: '#4b5563', marginBottom: '1.5rem', fontSize: '1rem' }}>
            Натисніть "Створити", щоб сгенерувати код для нової кімнати
          </p>

          <button
            onClick={handleCreateRoom}
            style={{
              width: '100%',
              background: '#10b981',
              color: 'white',
              fontWeight: '600',
              padding: '0.875rem 1rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              marginBottom: '1rem',
              fontSize: '1rem',
              transition: 'background 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#059669'}
            onMouseLeave={(e) => e.target.style.background = '#10b981'}
          >
            ➕ Створити кімнату
          </button>

          <button
            onClick={() => setScreen('menu')}
            style={{
              width: '100%',
              background: '#e5e7eb',
              color: '#1f2937',
              fontWeight: '600',
              padding: '0.875rem 1rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '1rem',
              transition: 'background 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#d1d5db'}
            onMouseLeave={(e) => e.target.style.background = '#e5e7eb'}
          >
            Назад
          </button>
        </div>
      </div>
    );
  }

  // ЕКРАН ПРИЄДНАННЯ ДО КІМНАТИ
  if (screen === 'joinRoom') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom right, #2563eb, #7c3aed)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          maxWidth: '400px',
          width: '100%'
        }}>
          <h2 style={{ 
            fontSize: '1.75rem', 
            fontWeight: 'bold', 
            marginBottom: '1.5rem', 
            color: '#1f2937' 
          }}>
            🚪 Приєднатись до кімнати
          </h2>

          <label style={{
            display: 'block',
            color: '#374151',
            fontWeight: '600',
            marginBottom: '0.5rem',
            fontSize: '1rem'
          }}>
            Код кімнати
          </label>
          <input
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Напр. ABC123"
            autoFocus
            maxLength="10"
            style={{
              width: '100%',
              padding: '0.875rem 1rem',
              border: '2px solid #d1d5db',
              borderRadius: '8px',
              outline: 'none',
              marginBottom: '1rem',
              fontSize: '1rem',
              boxSizing: 'border-box',
              transition: 'border-color 0.2s',
              textTransform: 'uppercase'
            }}
            onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
            onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
          />

          {error && (
            <div style={{
              background: '#fef2f2',
              borderLeft: '4px solid #ef4444',
              padding: '0.75rem',
              marginBottom: '1rem',
              borderRadius: '4px'
            }}>
              <p style={{ color: '#b91c1c', fontSize: '0.875rem' }}>{error}</p>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={() => setScreen('menu')}
              style={{
                flex: 1,
                background: '#e5e7eb',
                color: '#1f2937',
                fontWeight: '600',
                padding: '0.875rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#d1d5db'}
              onMouseLeave={(e) => e.target.style.background = '#e5e7eb'}
            >
              Назад
            </button>
            <button
              onClick={handleJoinRoom}
              style={{
                flex: 1,
                background: '#3b82f6',
                color: 'white',
                fontWeight: '600',
                padding: '0.875rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#2563eb'}
              onMouseLeave={(e) => e.target.style.background = '#3b82f6'}
            >
              Приєднатись
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ЕКРАН КІМНАТИ
  if (screen === 'room' && currentRoom) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom right, #2563eb, #7c3aed)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          maxWidth: '400px',
          width: '100%'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <h1 style={{
              fontSize: '2.25rem',
              fontWeight: 'bold',
              color: '#1f2937',
              marginBottom: '0.5rem'
            }}>🎯 Jeopardy</h1>
            <p style={{ 
              color: '#16a34a', 
              fontWeight: '600',
              fontSize: '1rem'
            }}>
              {isHost ? '✅ Ви - організатор' : '✅ Ви приєдналися до кімнати'}
            </p>
          </div>

          <div style={{
            background: '#f3f4f6',
            borderRadius: '8px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
            maxHeight: '40vh',
            overflowY: 'auto'
          }}>
            <div style={{ marginBottom: '1.25rem' }}>
              <p style={{ color: '#4b5563', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Ваш нікнейм</p>
              <p style={{
                fontSize: '1.25rem',
                fontWeight: 'bold',
                color: '#1f2937'
              }}>{currentRoom.players?.[0]?.nickname}</p>
            </div>
            <div style={{ marginBottom: '1.25rem' }}>
              <p style={{ color: '#4b5563', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Код кімнати</p>
              <p style={{
                fontSize: '1.25rem',
                fontWeight: 'bold',
                color: '#2563eb'
              }}>{currentRoom.code}</p>
            </div>
            <div style={{ marginBottom: '1.25rem' }}>
              <p style={{ color: '#4b5563', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Пакет питань</p>
              <p style={{
                fontSize: '1rem',
                fontWeight: 'bold',
                color: '#1f2937'
              }}>
                {currentRoom.questionPack?.name || '❌ Не вибраний'}
              </p>
              {currentRoom.questionPack?.description && (
                <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                  {currentRoom.questionPack.description}
                </p>
              )}
            </div>
            {/* Ведучий */}
            <div style={{ marginBottom: '1.25rem' }}>
              <p style={{ color: '#4b5563', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Ведучий</p>
              {selectedHost ? (
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#e0f2fe',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '2px solid #0ea5e9'
                }}>
                  <span style={{
                    fontSize: '0.95rem',
                    color: '#374151',
                    fontWeight: 'bold'
                  }}>
                    🎤 {getHost()?.nickname} {getHost()?.isHost && '👑'}
                  </span>
                  {isHost && (
                    <button
                      onClick={() => setSelectedHost(null)}
                      style={{
                        background: '#6b7280',
                        color: 'white',
                        fontSize: '0.75rem',
                        padding: '0.25rem 0.5rem',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseEnter={(e) => e.target.style.background = '#4b5563'}
                      onMouseLeave={(e) => e.target.style.background = '#6b7280'}
                    >
                      Скасувати
                    </button>
                  )}
                </div>
              ) : (
                <div style={{
                  background: '#fee2e2',
                  padding: '0.75rem',
                  borderRadius: '6px',
                  border: '1px solid #fca5a5'
                }}>
                  <p style={{ color: '#dc2626', fontSize: '0.875rem', margin: 0 }}>
                    Ведучого не обрано
                  </p>
                </div>
              )}
            </div>

            {/* Гравці */}
            <div style={{ marginBottom: '1.25rem' }}>
              <p style={{ color: '#4b5563', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                Гравці ({getPlayersOnly().length})
              </p>
              {getPlayersOnly().length === 0 ? (
                <div style={{
                  background: '#f3f4f6',
                  padding: '1rem',
                  borderRadius: '6px',
                  textAlign: 'center'
                }}>
                  <p style={{ color: '#6b7280', fontSize: '0.875rem', margin: 0 }}>
                    Гравців поки немає
                  </p>
                </div>
              ) : (
                getPlayersOnly().map((player) => (
                  <div key={player.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.5rem',
                    background: '#fff',
                    padding: '0.5rem',
                    borderRadius: '6px',
                    border: '1px solid #e5e7eb'
                  }}>
                    <span style={{
                      fontSize: '0.95rem',
                      color: '#374151'
                    }}>
                      {player.nickname} {player.isHost && '👑'}
                    </span>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      {isHost && (
                        <button
                          onClick={() => handleSetHost(player.id)}
                          style={{
                            background: '#0ea5e9',
                            color: 'white',
                            fontSize: '0.75rem',
                            padding: '0.25rem 0.5rem',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            transition: 'background 0.2s'
                          }}
                          onMouseEnter={(e) => e.target.style.background = '#0284c7'}
                          onMouseLeave={(e) => e.target.style.background = '#0ea5e9'}
                        >
                          Зробити ведучим
                        </button>
                      )}
                      {isHost && !player.isHost && (
                        <button
                          onClick={() => handleKickPlayer(player.id)}
                          style={{
                            background: '#ef4444',
                            color: 'white',
                            fontSize: '0.75rem',
                            padding: '0.25rem 0.5rem',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            transition: 'background 0.2s'
                          }}
                          onMouseEnter={(e) => e.target.style.background = '#dc2626'}
                          onMouseLeave={(e) => e.target.style.background = '#ef4444'}
                        >
                          Кік
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div style={{
            background: '#eff6ff',
            borderLeft: '4px solid #2563eb',
            padding: '1rem',
            marginBottom: '1.5rem',
            borderRadius: '4px'
          }}>
            <p style={{ color: '#1e40af', fontSize: '0.875rem' }}>
              ⏳ Очікування {isHost ? 'інших гравців' : 'організатора'}...
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {isHost && (
              <>
                <button
                  onClick={handleStartGame}
                  style={{
                    width: '100%',
                    background: '#10b981',
                    color: 'white',
                    fontWeight: '600',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#059669'}
                  onMouseLeave={(e) => e.target.style.background = '#10b981'}
                >
                  🎮 Запустити гру
                </button>

                <button
                  onClick={handleDeleteRoom}
                  style={{
                    width: '100%',
                    background: '#f59e0b',
                    color: 'white',
                    fontWeight: '600',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#d97706'}
                  onMouseLeave={(e) => e.target.style.background = '#f59e0b'}
                >
                  🗑️ Видалити кімнату
                </button>
              </>
            )}

            <button
              onClick={handleLeaveRoom}
              style={{
                width: '100%',
                background: '#ef4444',
                color: 'white',
                fontWeight: '600',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#dc2626'}
              onMouseLeave={(e) => e.target.style.background = '#ef4444'}
            >
              Вийти з кімнати
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ЕКРАН ВИБОРУ ПАКЕТУ ПИТАНЬ
  if (screen === 'selectPack') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom right, #2563eb, #7c3aed)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          maxWidth: '500px',
          width: '100%'
        }}>
          <h2 style={{ 
            fontSize: '1.75rem', 
            fontWeight: 'bold', 
            marginBottom: '1.5rem', 
            color: '#1f2937' 
          }}>
            📦 Виберіть пакет питань
          </h2>

          <label style={{
            display: 'block',
            background: '#e0e7ff',
            color: '#3730a3',
            padding: '1.5rem',
            borderRadius: '8px',
            cursor: 'pointer',
            textAlign: 'center',
            fontWeight: '600',
            marginBottom: '1.5rem',
            border: '2px dashed #6366f1',
            transition: 'all 0.2s'
          }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#c7d2fe';
              e.currentTarget.style.borderColor = '#4f46e5';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#e0e7ff';
              e.currentTarget.style.borderColor = '#6366f1';
            }}
          >
            📂 Клікни, щоб вибрати файл .jeopardy
            <input
              type="file"
              accept=".jeopardy"
              onChange={handlePackUpload}
              style={{ display: 'none' }}
            />
          </label>

          {selectedPack && (
            <div style={{
              background: '#f0fdf4',
              border: '2px solid #86efac',
              borderRadius: '8px',
              padding: '1.5rem',
              marginBottom: '1.5rem'
            }}>
              <p style={{ color: '#15803d', fontSize: '0.875rem', marginBottom: '0.5rem' }}>✅ Вибраний пакет:</p>
              <p style={{ 
                fontSize: '1.25rem', 
                fontWeight: 'bold', 
                color: '#166534',
                marginBottom: '0.5rem'
              }}>
                {selectedPack.name}
              </p>
              <p style={{ color: '#16a34a', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                {selectedPack.description}
              </p>
              <p style={{ color: '#16a34a', fontSize: '0.875rem' }}>
                📊 Раундів: {selectedPack.rounds?.length || 0}
              </p>
            </div>
          )}

          {error && (
            <div style={{
              background: '#fef2f2',
              borderLeft: '4px solid #ef4444',
              padding: '0.75rem',
              marginBottom: '1rem',
              borderRadius: '4px'
            }}>
              <p style={{ color: '#b91c1c', fontSize: '0.875rem' }}>{error}</p>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={() => {
                setSelectedPack(null);
                setScreen('menu');
              }}
              style={{
                flex: 1,
                background: '#e5e7eb',
                color: '#1f2937',
                fontWeight: '600',
                padding: '0.875rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#d1d5db'}
              onMouseLeave={(e) => e.target.style.background = '#e5e7eb'}
            >
              Назад
            </button>
            <button
              onClick={handleConfirmPack}
              disabled={!selectedPack}
              style={{
                flex: 1,
                background: selectedPack ? '#10b981' : '#d1d5db',
                color: 'white',
                fontWeight: '600',
                padding: '0.875rem',
                borderRadius: '8px',
                border: 'none',
                cursor: selectedPack ? 'pointer' : 'not-allowed',
                fontSize: '1rem',
                transition: 'background 0.2s',
                opacity: selectedPack ? 1 : 0.6
              }}
              onMouseEnter={(e) => {
                if (selectedPack) e.target.style.background = '#059669';
              }}
              onMouseLeave={(e) => {
                if (selectedPack) e.target.style.background = '#10b981';
              }}
            >
              Створити кімнату
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ЕКРАН АНІМАЦІЇ СТАРТУВАННЯ ГРИ
  if (screen === 'gameAnimation' && currentRoom?.questionPack) {
    const pack = currentRoom.questionPack;
    const currentRound = pack.rounds[gameState?.currentRound || 0];
    const allCategories = pack.rounds.flatMap(r => r.categories);
    
    // Визначаємо змінні для InfoPanel
    const packageName = pack.name;
    const packageDescription = pack.description || 'Опис пакету відсутній';
    const totalRounds = pack.rounds?.length || 0;
    const totalCategories = pack.rounds?.reduce((acc, round) => acc + (round.categories?.length || 0), 0) || 0;

    // Анімація 1: Слайдер усіх тем зверху-вниз
    if (animationStep === 0) {
      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          fontFamily: 'Arial, sans-serif',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{
            textAlign: 'center',
            position: 'relative',
            zIndex: 10
          }}>
            <h1 style={{
              fontSize: '3rem',
              fontWeight: 'bold',
              color: 'white',
              marginBottom: '2rem'
            }}>
              🎯 {pack.name}
            </h1>
          </div>

          {/* Слайдер тем */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            zIndex: 0
          }}>
            {allCategories.map((cat, idx) => (
              <div
                key={idx}
                style={{
                  flex: 1,
                  background: `hsl(${(idx * 360) / allCategories.length}, 70%, 50%)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  color: 'white',
                  animation: `slideDown 0.5s ease-in-out ${idx * 0.08}s both`,
                  textShadow: '0 4px 12px rgba(0,0,0,0.3)'
                }}
              >
                {cat.name}
              </div>
            ))}
          </div>

          <button
            onClick={() => setAnimationStep(1)}
            style={{
              position: 'absolute',
              bottom: '2rem',
              background: 'white',
              color: '#667eea',
              fontWeight: 'bold',
              padding: '1rem 2rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '1.125rem',
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
              transition: 'all 0.2s',
              zIndex: 20
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 15px 40px rgba(0,0,0,0.3)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 10px 30px rgba(0,0,0,0.2)';
            }}
          >
            Далі ➜
          </button>

          <style>{`
            @keyframes slideDown {
              from {
                transform: translateY(-100%);
                opacity: 0;
              }
              to {
                transform: translateY(0);
                opacity: 1;
              }
            }
          `}</style>
        </div>
      );
    }

    // Анімація 2: Назва раунду на весь екран
    if (animationStep === 1) {
      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          fontFamily: 'Arial, sans-serif'
        }}>
          <h1 style={{
            fontSize: '5rem',
            fontWeight: 'bold',
            color: 'white',
            textAlign: 'center',
            animation: `fadeInScale 1s ease-out, fadeOutScale 1s ease-in 2s forwards`,
            textShadow: '0 8px 20px rgba(0,0,0,0.3)'
          }}>
            {currentRound.name}
          </h1>

          {/* InfoPanel для step 1 */}
          <InfoPanel 
            packageAuthor={currentRoom?.questionPack?.author || currentRoom?.questionPack?.creator}
            mode="animation"
          />

          {/* Кнопка пропуску для step 1 */}
          <div style={{
            position: 'fixed',
            right: '3rem',
            bottom: '3rem',
            zIndex: 20
          }}>
            <button
              onClick={handleSkipAnimation}
              style={{
                background: 'rgba(245, 87, 108, 0.9)',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '1.125rem',
                padding: '1rem 1.5rem',
                borderRadius: '12px',
                border: '2px solid #f5576c',
                cursor: 'pointer',
                boxShadow: '0 8px 25px rgba(245, 87, 108, 0.3)',
                transition: 'all 0.3s ease',
                backdropFilter: 'blur(10px)'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#f5576c';
                e.target.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(245, 87, 108, 0.9)';
                e.target.style.transform = 'scale(1)';
              }}
            >
              ⏭️ Пропустити
              <br />
              <span style={{ fontSize: '0.875rem', opacity: 0.8 }}>
                Space/Enter/ESC
              </span>
            </button>
          </div>

          <style>{`
            @keyframes fadeInScale {
              from {
                opacity: 0;
                transform: scale(0.5);
              }
              to {
                opacity: 1;
                transform: scale(1);
              }
            }
            @keyframes fadeOutScale {
              from {
                opacity: 1;
                transform: scale(1);
              }
              to {
                opacity: 0;
                transform: scale(1.5);
              }
            }
          `}</style>
        </div>
      );
    }

    // Анімація 3: Поява і зникнення кожної теми
    if (animationStep === 2) {
      const category = currentRound.categories[currentCategoryIdx];
      
      console.log(`Рендеримо анімацію теми ${currentCategoryIdx}: ${category?.name}`);

      // Якщо категорія не існує, показуємо екран завантаження
      if (!category) {
        console.log('Категорія не знайдена, показуємо екран завантаження');
        return (
          <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            fontFamily: 'Arial, sans-serif'
          }}>
            <div style={{
              textAlign: 'center',
              color: 'white'
            }}>
              <p style={{
                fontSize: '2rem',
                fontWeight: 'bold',
                marginBottom: '1rem'
              }}>
                🎮 Починаємо гру...
              </p>
            </div>
          </div>
        );
      }

      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          fontFamily: 'Arial, sans-serif'
        }}>
          <div 
            key={`category-${currentCategoryIdx}`}
            style={{
              textAlign: 'center',
              animation: 'categoryAnimation 2.2s ease-in-out'
            }}
          >
            <h1 style={{
              fontSize: '4.5rem',
              fontWeight: 'bold',
              color: 'white',
              margin: 0,
              textShadow: '4px 4px 8px rgba(0,0,0,0.7)',
              letterSpacing: '2px'
            }}>
              {category.name}
            </h1>
          </div>

          {/* InfoPanel для step 2 */}
          <InfoPanel 
            packageAuthor={currentRoom?.questionPack?.author || currentRoom?.questionPack?.creator}
            mode="animation"
          />

          {/* Кнопка пропуску для step 2 */}
          <div style={{
            position: 'fixed',
            right: '3rem',
            bottom: '3rem',
            zIndex: 20
          }}>
            <button
              onClick={handleSkipAnimation}
              style={{
                background: 'rgba(102, 126, 234, 0.9)',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '1.125rem',
                padding: '1rem 1.5rem',
                borderRadius: '12px',
                border: '2px solid #667eea',
                cursor: 'pointer',
                boxShadow: '0 8px 25px rgba(102, 126, 234, 0.3)',
                transition: 'all 0.3s ease',
                backdropFilter: 'blur(10px)'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#667eea';
                e.target.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(102, 126, 234, 0.9)';
                e.target.style.transform = 'scale(1)';
              }}
            >
              ⏭️ Пропустити
              <br />
              <span style={{ fontSize: '0.875rem', opacity: 0.8 }}>
                Space/Enter/ESC
              </span>
            </button>
          </div>

          <style>{`
            @keyframes categoryAnimation {
              0% {
                opacity: 0;
                transform: translateY(100px) scale(0.5);
              }
              15% {
                opacity: 1;
                transform: translateY(0) scale(1.15);
              }
              25% {
                opacity: 1;
                transform: translateY(0) scale(1);
              }
              75% {
                opacity: 1;
                transform: translateY(0) scale(1);
              }
              85% {
                opacity: 1;
                transform: translateY(0) scale(1.15);
              }
              100% {
                opacity: 0;
                transform: translateY(-100px) scale(0.5);
              }
            }
          `}</style>
        </div>
      );
    }

    // Анімація переходу до гри
    if (animationStep === 2.5) {
      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          fontFamily: 'Arial, sans-serif',
          overflow: 'hidden'
        }}>
          {/* Показуємо всі теми одночасно, які зменшуються */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '2rem',
            animation: 'categoriesZoomOut 3s ease-in-out',
            width: '100%',
            maxWidth: '800px'
          }}>
            {currentRound.categories.map((category, idx) => (
              <div
                key={`final-${idx}`}
                style={{
                  background: 'rgba(255,255,255,0.9)',
                  padding: '1.5rem',
                  borderRadius: '15px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                  textAlign: 'center',
                  transform: `rotate(${(idx % 2 === 0 ? 1 : -1) * (idx + 1) * 5}deg)`
                }}
              >
                <p style={{
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  color: '#1f2937',
                  margin: 0
                }}>
                  {category.name}
                </p>
              </div>
            ))}
          </div>

          {/* InfoPanel для step 2.5 */}
          <InfoPanel 
            packageAuthor={currentRoom?.questionPack?.author || currentRoom?.questionPack?.creator}
            mode="animation"
          />

          {/* Кнопка пропуску для step 2.5 */}
          <div style={{
            position: 'fixed',
            right: '3rem',
            bottom: '3rem',
            zIndex: 20
          }}>
            <button
              onClick={handleSkipAnimation}
              style={{
                background: 'rgba(118, 75, 162, 0.9)',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '1.125rem',
                padding: '1rem 1.5rem',
                borderRadius: '12px',
                border: '2px solid #764ba2',
                cursor: 'pointer',
                boxShadow: '0 8px 25px rgba(118, 75, 162, 0.3)',
                transition: 'all 0.3s ease',
                backdropFilter: 'blur(10px)'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#764ba2';
                e.target.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(118, 75, 162, 0.9)';
                e.target.style.transform = 'scale(1)';
              }}
            >
              ⏭️ Пропустити
              <br />
              <span style={{ fontSize: '0.875rem', opacity: 0.8 }}>
                Space/Enter/ESC
              </span>
            </button>
          </div>

          <style>{`
            @keyframes categoriesZoomOut {
              0% {
                transform: scale(1);
                opacity: 1;
              }
              30% {
                transform: scale(1.1);
                opacity: 1;
              }
              70% {
                transform: scale(0.3);
                opacity: 0.5;
              }
              100% {
                transform: scale(0);
                opacity: 0;
              }
            }


          `}</style>
        </div>
      );
    }

    // Основна гра
    if (animationStep === 3) {
      return (
        <div style={{
          height: '100vh',
          background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #1d4ed8 100%)',
          padding: '0', // Прибрали відступи
          fontFamily: '"Times New Roman", serif',
          animation: 'gameFieldAppear 1s ease-out',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative' // Додали для абсолютного позиціонування ведучого
        }}>

          {/* Рамка з ведучим зверху зліва */}
          <div style={{
            position: 'absolute',
            top: '1rem',
            left: '1rem',
            width: '200px',
            background: 'rgba(30, 64, 175, 0.9)',
            borderRadius: '12px',
            border: '3px solid #fbbf24',
            padding: '1rem',
            textAlign: 'center',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            zIndex: 20
          }}>
            {/* Портрет ведучого */}
            <div style={{
              width: '60px',
              height: '60px',
              background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23fbbf24'/%3E%3Ctext x='50' y='55' font-family='serif' font-size='30' fill='%23000' text-anchor='middle'%3E🎤%3C/text%3E%3C/svg%3E") center/cover`,
              borderRadius: '8px',
              border: '2px solid #fbbf24',
              margin: '0 auto 0.5rem auto'
            }} />
            
            {/* Ім'я ведучого */}
            <div style={{
              color: '#fbbf24',
              fontSize: '1rem',
              fontWeight: 'bold',
              marginBottom: '0.25rem',
              fontFamily: 'Calibri, sans-serif'
            }}>
              {players.find(p => p.id === selectedHost)?.nickname || 'Ведучий'}
            </div>
            
            {/* Підпис */}
            <div style={{
              color: '#ffffff',
              fontSize: '0.8rem',
              fontFamily: 'Calibri, sans-serif'
            }}>
              Ведучий гри
            </div>
            

          </div>

          {/* Інформативне вікно під панеллю ведучого */}
          <div style={{
            position: 'absolute',
            top: '250px', // Під панеллю ведучого
            left: '1rem',
            width: '200px',
            height: '320px',
            background: 'rgba(30, 64, 175, 0.9)',
            borderRadius: '12px',
            border: '3px solid #fbbf24',
            padding: '1rem',
            textAlign: 'center',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            zIndex: 20,
            transition: 'all 0.3s ease',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            {/* Поточна подія гри */}
            <div style={{
              color: '#ffffff',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              fontFamily: 'Calibri, sans-serif',
              textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
              lineHeight: '1.3',
              animation: 'pulse 2s ease-in-out infinite'
            }}>
              {notification}
            </div>

            {/* CSS анімації */}
            <style>{`
              @keyframes pulse {
                0%, 100% {
                  opacity: 0.8;
                  transform: scale(1);
                }
                50% {
                  opacity: 1;
                  transform: scale(1.05);
                }
              }
            `}</style>
          </div>

          {/* Червона кнопка відповіді під інформативним вікном */}
          <div style={{
            position: 'absolute',
            top: '750px', // Перемістили нижче на 150px (650px + 150px = 800px) щоб не перекривалося з збільшеним вікном
            left: '1rem',
            width: '237px',
            textAlign: 'center',
            zIndex: 20
          }}>
            <button
              onClick={handleBuzzerPress}
              disabled={!showQuestion || falseStartPlayers.has(socket?.id) || currentAnswerer}
              style={{
                width: '100%',
                height: '80px',
                background: showQuestion && !falseStartPlayers.has(socket?.id) && !currentAnswerer
                  ? 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)' // Завжди червона коли активна
                  : falseStartPlayers.has(socket?.id)
                    ? 'linear-gradient(135deg, #374151 0%, #4b5563 100%)' // Сіра при покаранні
                    : 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)', // Темно-червона коли неактивна
                color: '#ffffff',
                fontWeight: 'bold',
                fontSize: '1.5rem',
                border: `4px solid ${showQuestion && !falseStartPlayers.has(socket?.id) && !currentAnswerer ? '#fbbf24' : '#6b7280'}`,
                borderRadius: '12px',
                cursor: showQuestion && !falseStartPlayers.has(socket?.id) && !currentAnswerer ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
                boxShadow: showQuestion && !falseStartPlayers.has(socket?.id) && !currentAnswerer
                  ? '0 8px 20px rgba(220, 38, 38, 0.4)' // Завжди червона тінь
                  : '0 4px 12px rgba(0, 0, 0, 0.3)',
                fontFamily: 'Calibri, sans-serif',
                textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
                animation: showQuestion && !falseStartPlayers.has(socket?.id) && !currentAnswerer
                  ? 'buzzReady 2s ease-in-out infinite' // Завжди однакова анімація
                  : 'none'
              }}
              onMouseEnter={(e) => {
                if (showQuestion && !falseStartPlayers.has(socket?.id) && !currentAnswerer) {
                  e.target.style.transform = 'scale(1.05)';
                  e.target.style.boxShadow = '0 12px 30px rgba(220, 38, 38, 0.6)';
                }
              }}
              onMouseLeave={(e) => {
                if (showQuestion && !falseStartPlayers.has(socket?.id) && !currentAnswerer) {
                  e.target.style.transform = 'scale(1)';
                  e.target.style.boxShadow = '0 8px 20px rgba(220, 38, 38, 0.4)';
                }
              }}
            >
              {/* Кнопка без тексту - просто однотонна */}
            </button>

            {/* CSS анімації для кнопки */}
            <style>{`
              @keyframes buzzReady {
                0%, 100% {
                  box-shadow: 0 8px 20px rgba(220, 38, 38, 0.4);
                }
                50% {
                  box-shadow: 0 12px 30px rgba(220, 38, 38, 0.8);
                }
              }
              @keyframes questionReady {
                0%, 100% {
                  box-shadow: 0 0 50px rgba(34, 197, 94, 0.8), inset 0 0 50px rgba(34, 197, 94, 0.2), 0 0 100px rgba(34, 197, 94, 0.4);
                }
                50% {
                  box-shadow: 0 0 80px rgba(34, 197, 94, 1), inset 0 0 80px rgba(34, 197, 94, 0.4), 0 0 150px rgba(34, 197, 94, 0.8);
                }
              }
            `}</style>
          </div>

          <div style={{ 
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            paddingLeft: '280px', // Збільшили відступ зліва
            paddingRight: '410px' // Мінімальний відступ справа для чату (400px + 10px відступ)
          }}>

            {/* Оверлей паузи */}
            {isPaused && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                background: 'rgba(0, 0, 0, 0.8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 50,
                backdropFilter: 'blur(10px)'
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
                  border: '4px solid #fbbf24',
                  borderRadius: '20px',
                  padding: '3rem',
                  textAlign: 'center',
                  boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
                  animation: 'pauseAnimation 2s ease-in-out infinite'
                }}>
                  <div style={{
                    fontSize: '4rem',
                    marginBottom: '1rem'
                  }}>⏸️</div>
                  <div style={{
                    fontSize: '2.5rem',
                    fontWeight: 'bold',
                    color: '#ffffff',
                    marginBottom: '1rem',
                    fontFamily: 'Calibri, sans-serif',
                    textShadow: '2px 2px 4px rgba(0,0,0,0.5)'
                  }}>
                    ПАУЗА
                  </div>
                  <div style={{
                    fontSize: '1.2rem',
                    color: '#fbbf24',
                    fontFamily: 'Calibri, sans-serif',
                    marginBottom: '2rem'
                  }}>
                    Гра призупинена ведучим
                  </div>
                  
                  {/* Кнопка продовження гри */}
                  <button
                    onClick={() => setIsPaused(false)}
                    style={{
                      background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
                      color: 'white',
                      fontWeight: 'bold',
                      fontSize: '1.2rem',
                      padding: '1rem 2rem',
                      borderRadius: '12px',
                      border: 'none',
                      cursor: 'pointer',
                      boxShadow: '0 8px 25px rgba(16, 185, 129, 0.4)',
                      transition: 'all 0.3s ease',
                      fontFamily: 'Calibri, sans-serif',
                      marginBottom: '1rem'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = '#059669';
                      e.target.style.transform = 'scale(1.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'linear-gradient(135deg, #10b981 0%, #34d399 100%)';
                      e.target.style.transform = 'scale(1)';
                    }}
                  >
                    ▶️ Продовжити гру
                  </button>
                  
                  {/* Підказка про клавішу */}
                  <div style={{
                    fontSize: '0.9rem',
                    color: 'rgba(251, 191, 36, 0.8)',
                    fontFamily: 'Calibri, sans-serif',
                    fontStyle: 'italic'
                  }}>
                    або натисніть Escape
                  </div>
                </div>
              </div>
            )}

            {/* Контейнер для сітки питань */}
            <div style={{
              width: '1625px', // Фіксований розмір 1200 пікселів
              height: 'calc(100vh - 340px)', // Зменшили висоту сітки, щоб не заходила за панель гравців (280px + 20px відступ = 300px)
              overflow: 'hidden', // Запобігає виходу за межі
              display: 'flex',
              alignItems: 'flex-start', // Змінили з 'center' на 'flex-start' щоб сітка була з самого верху
              justifyContent: 'flex-start'
            }}>
              {showQuestion && selectedQuestion ? (
                /* Відображення питання замість сітки */
                <div style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
                  borderRadius: '12px',
                  border: animationCompleted 
                    ? '8px solid #22c55e' // Товстіша зелена рамка коли можна відповідати
                    : '3px solid #fbbf24',
                  fontFamily: 'Arial, sans-serif',
                  position: 'relative',
                  transition: 'all 0.5s ease',
                  boxShadow: animationCompleted 
                    ? '0 0 50px rgba(34, 197, 94, 1), inset 0 0 50px rgba(34, 197, 94, 0.3), 0 0 100px rgba(34, 197, 94, 0.6)'
                    : '0 8px 25px rgba(0, 0, 0, 0.5)',
                  animation: animationCompleted ? 'questionReady 1.5s ease-in-out infinite' : 'none'
                }}>
                  {/* Заголовок категорії */}
                  <div style={{
                    position: 'absolute',
                    top: '10%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: 'rgba(0, 0, 0, 0.8)',
                    padding: '1rem 2rem',
                    borderRadius: '12px',
                    border: '2px solid #fbbf24'
                  }}>
                    <h2 style={{
                      color: '#fbbf24',
                      fontSize: '2rem',
                      fontWeight: 'bold',
                      margin: 0,
                      textAlign: 'center',
                      textShadow: '2px 2px 4px rgba(0,0,0,0.8)'
                    }}>
                      {selectedQuestion.categoryName}
                    </h2>
                    <p style={{
                      color: '#fbbf24',
                      fontSize: '1.2rem',
                      margin: '0.5rem 0 0 0',
                      textAlign: 'center',
                      fontWeight: 'bold'
                    }}>
                      {selectedQuestion.question.points} балів
                    </p>
                  </div>

                  {/* Основне питання з анімацією */}
                  <div style={{
                    maxWidth: '80%',
                    textAlign: 'center',
                    padding: '2rem'
                  }}>
                    <QuestionText 
                      key={selectedQuestion.questionId}
                      question={selectedQuestion.question.question}
                      onAnimationComplete={() => {
                        setQuestionAnimationComplete(true);
                        setCanAnswer(true);
                        setAnimationCompleted(true);
                        console.log('✨ Анімація питання завершена - можна натискати бузер!');
                      }}
                    />
                  </div>

                  {/* Відображення активного відповідача */}
                  {firstResponder && (
                    <div style={{
                      position: 'absolute',
                      bottom: '15%',
                      left: '5%',
                      background: 'rgba(34, 197, 94, 0.9)',
                      border: '3px solid #fbbf24',
                      borderRadius: '12px',
                      padding: '2rem 3rem',
                      color: 'white',
                      fontFamily: 'Calibri, sans-serif',
                      textAlign: 'center',
                      animation: 'pulse 2s ease-in-out infinite',
                      minHeight: '120px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center'
                    }}>
                      <div style={{
                        fontSize: '1.5rem',
                        fontWeight: 'bold',
                        marginBottom: '0.5rem',
                        textShadow: '1px 1px 2px rgba(0,0,0,0.8)'
                      }}>
                        ВІДПОВІДАЄ
                      </div>
                      <div style={{
                        fontSize: '1.3rem',
                        textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
                        fontWeight: 'bold'
                      }}>
                        {players.find(p => p.id === firstResponder)?.nickname || 'Невідомий'}
                      </div>
                    </div>
                  )}

                  {/* Кнопка закриття */}
                  <div style={{
                    position: 'absolute',
                    bottom: '5%',
                    right: '5%'
                  }}>
                    <button
                      onClick={closeQuestion}
                      style={{
                        background: 'rgba(239, 68, 68, 0.9)',
                        color: 'white',
                        fontWeight: 'bold',
                        padding: '0.75rem 1.5rem',
                        borderRadius: '8px',
                        border: '2px solid #fbbf24',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        transition: 'all 0.2s',
                        fontFamily: 'Calibri, sans-serif'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.background = 'rgba(220, 38, 38, 0.9)';
                        e.target.style.transform = 'scale(1.05)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = 'rgba(239, 68, 68, 0.9)';
                        e.target.style.transform = 'scale(1)';
                      }}
                    >
                      ✕ Закрити (ESC)
                    </button>
                  </div>
                </div>
              ) : (
                /* Сітка питань у стилі класичної Jeopardy (теми зліва, ціни вгорі) */
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: `${currentRound.categories.length > 8 ? '360px' : '400px'} repeat(${currentRound.categories[0]?.questions?.length || 5}, 1fr)`, // Збільшили ширину клітинок тем вдвічі (180px -> 360px, 200px -> 400px)
                  gridTemplateRows: `repeat(${currentRound.categories.length}, 1fr)`, // Рівномірно розподіляємо висоту між усіма рядками
                  gap: currentRound.categories.length > 8 ? '2px' : '3px',
                  height: '100%', // Займаємо всю висоту контейнера
                  width: '1625px', // Фіксований розмір сітки
                  maxWidth: '1625px', // Не виходить за межі
                  fontSize: currentRound.categories.length > 6 || (currentRound.categories[0]?.questions?.length || 0) > 6 
                    ? '0.8rem' // Менший шрифт для великих сіток
                    : '1rem' // Звичайний шрифт для малих сіток
                }}>
              
              {/* Ряди з категоріями та питаннями */}
              {currentRound.categories.map((category, catIdx) => (
                <React.Fragment key={`category-${catIdx}`}>
                  {/* Заголовок категорії зліва */}
                  <div style={{
                    background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
                    color: '#ffffff',
                    fontWeight: 'bold',
                    textAlign: 'center',
                    padding: currentRound.categories.length > 6 ? '0.5rem 0.25rem' : '0.8rem 0.4rem',
                    fontSize: currentRound.categories.length > 8 
                      ? '1.4rem' // Збільшили з 0.8rem до 1.2rem
                      : currentRound.categories.length > 6 
                        ? '1.8rem' // Збільшили з 1rem до 1.5rem
                        : '2.1rem', // Збільшили з 1.2rem до 1.8rem
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px', // Зменшили letterSpacing
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    wordBreak: 'break-word',
                    lineHeight: '1.1',
                    fontFamily: 'Calibri, sans-serif',
                    border: '2px solid #fbbf24',
                    textShadow: '1px 1px 2px rgba(0,0,0,0.7)'
                  }}>
                    {category.name}
                  </div>
                  
                  {/* Кнопки з питаннями в цьому ряду */}
                  {category.questions.map((question, qIdx) => {
                    const qId = `${catIdx}_${qIdx}`;
                    const isAnswered = gameState?.answeredQuestions?.has?.(qId);
                    const canSelect = canSelectQuestions();
                    
                    return (
                      <button
                        key={`${catIdx}-${qIdx}`}
                        onClick={() => {
                          if (!isAnswered) {
                            handleQuestionClick(catIdx, qIdx);
                          }
                        }}
                        disabled={isAnswered || !canSelect}
                        style={{
                          background: isAnswered 
                            ? 'linear-gradient(135deg, #374151 0%, #4b5563 100%)' 
                            : canSelect
                              ? 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)'
                              : 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
                          color: isAnswered ? '#6b7280' : '#ffffff',
                          fontWeight: 'bold',
                          border: `2px solid ${isAnswered ? '#6b7280' : canSelect ? '#fbbf24' : '#dc2626'}`,
                          cursor: isAnswered ? 'not-allowed' : canSelect ? 'pointer' : 'not-allowed',
                          fontSize: (() => {
                            const totalCells = currentRound.categories.length * (currentRound.categories[0]?.questions?.length || 5);
                            if (totalCells > 35) return '1.2rem'; // Дуже багато клітинок
                            if (totalCells > 25) return '1.5rem'; // Багато клітинок
                            if (totalCells > 15) return '1.8rem'; // Середня кількість
                            return '2rem'; // Мало клітинок (зменшили з 2.5rem)
                          })(),
                          transition: 'all 0.2s',
                          opacity: isAnswered ? 0.3 : 1,
                          minHeight: '100%', // Займають всю доступну висоту рядка
                          height: '100%', // Розтягуються на всю висоту грід-комірки
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: 'Calibri, sans-serif',
                          fontWeight: 'bold',
                          textShadow: isAnswered ? 'none' : '1px 1px 2px rgba(0,0,0,0.7)',
                          boxShadow: isAnswered ? 'inset 0 2px 4px rgba(0,0,0,0.2)' : '0 2px 4px rgba(0,0,0,0.3)'
                        }}
                        onMouseEnter={(e) => {
                          if (!isAnswered && canSelect) {
                            e.target.style.background = 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)';
                            e.target.style.transform = 'scale(1.03)';
                            e.target.style.color = '#ffffff';
                            e.target.style.boxShadow = '0 4px 8px rgba(0,0,0,0.4)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isAnswered && canSelect) {
                            e.target.style.background = 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)';
                            e.target.style.transform = 'scale(1)';
                            e.target.style.color = '#ffffff';
                            e.target.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
                          } else if (!isAnswered && !canSelect) {
                            e.target.style.background = 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)';
                          }
                        }}
                      >
                        {isAnswered ? '' : `$${question.points}`}
                      </button>
                    );
                  })}
                </React.Fragment>
              ))}
                </div>
              )}
            </div>

            {/* Панель гравців внизу екрану */}
            <div style={{
              position: 'fixed',
              bottom: '0',
              left: '0%',
              width: '1830px', // Фіксована ширина як у сітки
              height: '285px', // Збільшили висоту з 220px до 280px
              background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
              border: '3px solid #fbbf24',
              borderBottom: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center', // Змінили з space-around на center
              gap: '1rem', // Додали фіксовану відстань між гравцями
              padding: '1.5rem 2rem', // Збільшили вертикальний padding
              zIndex: 10,
              boxShadow: '0 -4px 12px rgba(0,0,0,0.3)'
            }}>
              {getPlayersOnly().map((player, index) => {
                const isActivePlayer = player.id === activePlayer;
                const isHost = players.find(p => p.id === socket?.id)?.id === selectedHost;
                
                return (
                  <div 
                    key={player.id} 
                    onClick={() => handlePlayerSelect(player.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      background: isActivePlayer 
                        ? 'rgba(16, 185, 129, 0.6)' // Зелений фон для активного гравця
                        : 'rgba(0, 0, 0, 0.4)', // Темно-прозорий фон
                      border: isActivePlayer ? '3px solid #10b981' : 'none',
                      borderRadius: '16px',
                      padding: '1rem',
                      minWidth: '200px',
                      height: '100%',
                      transition: 'all 0.2s ease',
                      justifyContent: 'space-between', // Розподіляємо елементи: картинка вгорі, тексти внизу
                      boxShadow: isActivePlayer 
                        ? '0 8px 20px rgba(16, 185, 129, 0.4)' 
                        : '0 4px 12px rgba(0, 0, 0, 0.3)',
                      cursor: isHost ? 'pointer' : 'default',
                      transform: isActivePlayer ? 'scale(1.05)' : 'scale(1)',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      if (isHost && !isActivePlayer) {
                        e.currentTarget.style.transform = 'scale(1.03)';
                        e.currentTarget.style.boxShadow = '0 8px 20px rgba(251, 191, 36, 0.6)';
                        e.currentTarget.style.background = 'rgba(251, 191, 36, 0.2)';
                        
                        // Додаємо текстову підказку
                        const tooltip = document.createElement('div');
                        tooltip.id = 'player-tooltip';
                        tooltip.innerHTML = '👆 Клікни щоб обрати активного гравця';
                        tooltip.style.position = 'absolute';
                        tooltip.style.top = '-40px';
                        tooltip.style.left = '50%';
                        tooltip.style.transform = 'translateX(-50%)';
                        tooltip.style.background = 'rgba(0, 0, 0, 0.9)';
                        tooltip.style.color = '#fbbf24';
                        tooltip.style.padding = '0.5rem 1rem';
                        tooltip.style.borderRadius = '8px';
                        tooltip.style.fontSize = '0.9rem';
                        tooltip.style.fontWeight = 'bold';
                        tooltip.style.zIndex = '100';
                        tooltip.style.pointerEvents = 'none';
                        tooltip.style.whiteSpace = 'nowrap';
                        e.currentTarget.appendChild(tooltip);
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (isHost && !isActivePlayer) {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
                        e.currentTarget.style.background = 'rgba(0, 0, 0, 0.4)';
                        
                        // Видаляємо підказку
                        const tooltip = e.currentTarget.querySelector('#player-tooltip');
                        if (tooltip) {
                          tooltip.remove();
                        }
                      }
                    }}
                  >
                  {/* Картинка гравця */}
                  <div style={{
                    width: '120px', // Збільшили розмір картинки
                    height: '120px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: isActivePlayer ? '3px solid #10b981' : 'none',
                    background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23374151'/%3E%3Ctext x='50' y='55' font-family='Arial' font-size='40' fill='%23ffffff' text-anchor='middle'%3E👤%3C/text%3E%3C/svg%3E") center/cover`,
                    flexShrink: 0,
                    boxShadow: isActivePlayer 
                      ? '0 6px 20px rgba(16, 185, 129, 0.6)' 
                      : '0 4px 12px rgba(0, 0, 0, 0.3)',
                    transition: 'all 0.2s ease'
                  }} />
                  
                  {/* Контейнер для тексту внизу */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.25rem' // Менша відстань між ім'ям і балансом
                  }}>
                    {/* Ім'я гравця */}
                    <div style={{
                      fontSize: '1.1rem', // Трохи зменшили
                      fontWeight: 'bold',
                      color: '#ffffff',
                      fontFamily: 'Calibri, sans-serif',
                      textAlign: 'center',
                      textShadow: '2px 2px 4px rgba(0,0,0,0.8)'
                    }}>
                      {player.nickname}
                      {isActivePlayer && (
                        <div style={{
                          fontSize: '0.8rem',
                          color: '#10b981',
                          fontWeight: 'bold',
                          marginTop: '0.25rem',
                          animation: 'pulse 2s ease-in-out infinite'
                        }}>
                          🎯 АКТИВНИЙ
                        </div>
                      )}
                    </div>
                    
                    {/* Баланс гравця */}
                    <div style={{
                      fontSize: '1.8rem', // Трохи зменшили
                      fontWeight: 'bold',
                      color: '#fbbf24',
                      fontFamily: 'Calibri, sans-serif',
                      textAlign: 'center',
                      textShadow: '2px 2px 4px rgba(0,0,0,0.8)'
                    }}>
                      ${gameState?.scores?.[player.id] || 0}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          {/* Чат справа */}
          <div style={{
            position: 'fixed',
            top: '0',
            right: '0',
            width: '400px', // Збільшили з 300px до 400px
            height: 'calc(100vh - 500px)', // Оновили висоту для нової панелі гравців (280px + 220px для кнопок = 500px)
            background: 'rgba(30, 64, 175, 0.95)',
            border: '3px solid #fbbf24',
            borderRight: 'none',
            borderBottom: '3px solid #fbbf24', // Повернули нижню межу
            display: 'flex',
            flexDirection: 'column',
            zIndex: 15,
            backdropFilter: 'blur(10px)'
          }}>
            {/* Кнопки перемикання */}
            <div style={{
              display: 'flex',
              background: 'rgba(30, 40, 175, 0.8)',
              borderBottom: '2px solid #fbbf24'
            }}>
              <button
                onClick={() => setChatView('chat')}
                style={{
                  flex: 1,
                  background: chatView === 'chat' 
                    ? 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)' 
                    : 'transparent',
                  color: '#ffffff',
                  fontWeight: 'bold',
                  padding: '0.5rem',
                  fontSize: '0.8rem',
                  fontFamily: 'Calibri, sans-serif',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  borderRight: '1px solid #fbbf24'
                }}
                onMouseEnter={(e) => {
                  if (chatView !== 'chat') {
                    e.target.style.background = 'rgba(59, 130, 246, 0.3)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (chatView !== 'chat') {
                    e.target.style.background = 'transparent';
                  }
                }}
              >
                💬 Чат
              </button>
              <button
                onClick={() => setChatView('players')}
                style={{
                  flex: 1,
                  background: chatView === 'players' 
                    ? 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)' 
                    : 'transparent',
                  color: '#ffffff',
                  fontWeight: 'bold',
                  padding: '0.5rem',
                  fontSize: '0.8rem',
                  fontFamily: 'Calibri, sans-serif',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  if (chatView !== 'players') {
                    e.target.style.background = 'rgba(59, 130, 246, 0.3)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (chatView !== 'players') {
                    e.target.style.background = 'transparent';
                  }
                }}
              >
                � Гравці ({getPlayersOnly().length})
              </button>
            </div>

            {/* Вміст чату, список гравців або події */}
            <div style={{
              flex: 1,
              padding: '1rem',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem'
            }}>
              {chatView === 'chat' ? (
                // Повідомлення чату
                chatMessages.length === 0 ? (
                  <div style={{
                    color: '#ffffff',
                    textAlign: 'center',
                    opacity: 0.7,
                    fontStyle: 'italic',
                    marginTop: '2rem',
                    fontFamily: 'Calibri, sans-serif'
                  }}>
                    Поки що повідомлень немає...
                  </div>
                ) : (
                  chatMessages.map((msg) => (
                    <div key={msg.id} style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      borderRadius: '8px',
                      padding: '0.75rem',
                      borderLeft: '3px solid #fbbf24'
                    }}>
                      <div style={{
                        color: '#fbbf24',
                        fontSize: '0.875rem',
                        fontWeight: 'bold',
                        marginBottom: '0.25rem',
                        fontFamily: 'Calibri, sans-serif'
                      }}>
                        {msg.author} <span style={{ opacity: 0.7, fontWeight: 'normal' }}>{msg.timestamp}</span>
                      </div>
                      <div style={{
                        color: '#ffffff',
                        fontSize: '0.95rem',
                        fontFamily: 'Calibri, sans-serif',
                        wordWrap: 'break-word'
                      }}>
                        {msg.text}
                      </div>
                    </div>
                  ))
                )
              ) : (
                // Список гравців
                getPlayersOnly().length === 0 ? (
                  <div style={{
                    color: '#ffffff',
                    textAlign: 'center',
                    opacity: 0.7,
                    fontStyle: 'italic',
                    marginTop: '2rem',
                    fontFamily: 'Calibri, sans-serif'
                  }}>
                    Гравців поки немає...
                  </div>
                ) : (
                  getPlayersOnly().map((player, index) => (
                    <div key={player.id} style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      borderRadius: '8px',
                      padding: '0.75rem',
                      borderLeft: `3px solid ${index === 0 ? '#10b981' : '#fbbf24'}`, // Зелений для лідера
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem'
                    }}>
                      {/* Аватар гравця */}
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '6px',
                        background: index === 0 ? '#10b981' : '#fbbf24',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem',
                        flexShrink: 0
                      }}>
                        {index === 0 ? '👑' : '👤'}
                      </div>
                      
                      {/* Інформація про гравця */}
                      <div style={{ flex: 1 }}>
                        <div style={{
                          color: '#ffffff',
                          fontSize: '0.95rem',
                          fontWeight: 'bold',
                          marginBottom: '0.25rem',
                          fontFamily: 'Calibri, sans-serif'
                        }}>
                          {player.nickname}
                          {player.id === selectedHost && ' 🎤'}
                        </div>
                        <div style={{
                          color: '#fbbf24',
                          fontSize: '0.875rem',
                          fontFamily: 'Calibri, sans-serif',
                          fontWeight: 'bold',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <span>${gameState?.scores?.[player.id] || 0} очків</span>
                          {/* Кнопка редагування балів (тільки для ведучого) */}
                          {isTestMode && isHost && (
                            <button
                              onClick={() => openScoreModal(player)}
                              style={{
                                background: '#f59e0b',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                padding: '0.25rem 0.5rem',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 'bold',
                                transition: 'all 0.2s'
                              }}
                              onMouseEnter={(e) => e.target.style.background = '#d97706'}
                              onMouseLeave={(e) => e.target.style.background = '#f59e0b'}
                            >
                              ✏️
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )
              )}
            </div>

            {/* Поле вводу повідомлення (тільки для чату) */}
            {chatView === 'chat' && (
              <div style={{
                padding: '1rem',
                borderTop: '2px solid #fbbf24',
                background: 'rgba(30, 40, 175, 0.3)'
              }}>
                <div style={{
                  display: 'flex',
                  gap: '0.5rem'
                }}>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={handleChatKeyPress}
                    placeholder="Написати повідомлення..."
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: '2px solid #fbbf24',
                      background: 'rgba(255, 255, 255, 0.9)',
                      fontSize: '0.95rem',
                      fontFamily: 'Calibri, sans-serif',
                      outline: 'none'
                    }}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!newMessage.trim()}
                    style={{
                      background: newMessage.trim() ? 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' : '#6b7280',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '0.75rem 1rem',
                      cursor: newMessage.trim() ? 'pointer' : 'not-allowed',
                      fontSize: '1rem',
                      fontWeight: 'bold',
                      transition: 'all 0.2s',
                      opacity: newMessage.trim() ? 1 : 0.5
                    }}
                  >
                    📤
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Кнопки ведучого під чатом */}
          {isTestMode && (
            <div style={{
              position: 'fixed',
              top: 'calc(100vh - 500px)',
              right: '0',
              width: '368px',
              background: 'rgba(30, 64, 175, 0.95)',
              border: '3px solid #fbbf24',
              borderRight: 'none',
              borderTop: 'none',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              zIndex: 15,
              backdropFilter: 'blur(10px)'
            }}>
              {/* Заголовок */}
              <div style={{
                color: '#fbbf24',
                fontSize: '1rem',
                fontWeight: 'bold',
                textAlign: 'center',
                fontFamily: 'Calibri, sans-serif',
                marginBottom: '0.5rem'
              }}>
              </div>

              {/* Кнопка керування балами */}
              <button
                onClick={() => setChatView('players')}
                style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '0.95rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  fontFamily: 'Calibri, sans-serif'
                }}
                onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
                onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
              >
                💰 Керування балами
              </button>

              {/* Кнопка паузи/продовження */}
              <button
                onClick={() => setIsPaused(!isPaused)}
                style={{
                  background: isPaused 
                    ? 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' 
                    : 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '0.95rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  fontFamily: 'Calibri, sans-serif'
                }}
                onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
                onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
              >
                {isPaused ? '▶️ Продовжити гру' : '⏸️ Пауза гри'}
              </button>
            </div>
          )}

          {/* Кнопки управління */}
          <div style={{
            position: 'fixed',
            right: '1rem',
            bottom: '3rem',
            zIndex: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}>
            {/* Кнопка виходу з тестового режиму */}
            {isTestMode && (
              <button
                onClick={() => {
                  setIsTestMode(false);
                  setScreen('menu');
                  setAnimationStep(0);
                  setCurrentRoom(null);
                  setGameState(null);
                  setPlayers([]);
                  setSelectedHost(null);
                  setSelectedPack(null);
                  setChatMessages([]);
                  setNewMessage('');
                  setChatView('chat');
                }}
                style={{
                  background: 'rgba(239, 68, 68, 0.9)',
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '1rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '12px',
                  border: '2px solid #ef4444',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                  transition: 'all 0.3s ease',
                  backdropFilter: 'blur(10px)',
                  textAlign: 'center'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = '#ef4444';
                  e.target.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'rgba(239, 68, 68, 0.9)';
                  e.target.style.transform = 'scale(1)';
                }}
              >
                🚪 Вихід з тесту
              </button>
            )}

            <button
              onClick={handleSkipAnimation}
              style={{
                background: 'rgba(42, 82, 152, 0.9)',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '1.125rem',
                padding: '1rem 1.5rem',
                borderRadius: '12px',
                border: '2px solid #2a5298',
                cursor: 'pointer',
                boxShadow: '0 8px 25px rgba(42, 82, 152, 0.3)',
                transition: 'all 0.3s ease',
                backdropFilter: 'blur(10px)'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#2a5298';
                e.target.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(42, 82, 152, 0.9)';
                e.target.style.transform = 'scale(1)';
              }}
            >
              ⏭️ Пропустити
              <br />
              <span style={{ fontSize: '0.875rem', opacity: 0.8 }}>
                Space/Enter/ESC
              </span>
            </button>
          </div>

          {/* Модальне вікно для зміни балів */}
          {showScoreModal && selectedPlayer && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              background: 'rgba(0, 0, 0, 0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              backdropFilter: 'blur(5px)'
            }}>
              <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '2rem',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
                maxWidth: '400px',
                width: '90%',
                animation: 'modalAppear 0.2s ease-out'
              }}>
                <h2 style={{
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  marginBottom: '1rem',
                  color: '#1f2937',
                  textAlign: 'center',
                  fontFamily: 'Calibri, sans-serif'
                }}>
                  🎛️ Зміна балів
                </h2>
                
                <div style={{
                  marginBottom: '1.5rem',
                  textAlign: 'center'
                }}>
                  <p style={{
                    fontSize: '1.1rem',
                    color: '#374151',
                    marginBottom: '0.5rem',
                    fontFamily: 'Calibri, sans-serif'
                  }}>
                    Гравець: <strong>{selectedPlayer.nickname}</strong>
                  </p>
                  <p style={{
                    fontSize: '0.9rem',
                    color: '#6b7280',
                    fontFamily: 'Calibri, sans-serif'
                  }}>
                    Поточні бали: ${gameState?.scores?.[selectedPlayer.id] || 0}
                  </p>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '1rem',
                    fontWeight: 'bold',
                    color: '#374151',
                    marginBottom: '0.5rem',
                    fontFamily: 'Calibri, sans-serif'
                  }}>
                    Нові бали:
                  </label>
                  <input
                    type="number"
                    value={newScore}
                    onChange={(e) => setNewScore(e.target.value)}
                    onKeyPress={handleScoreKeyPress}
                    autoFocus
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: '2px solid #d1d5db',
                      fontSize: '1.1rem',
                      fontFamily: 'Calibri, sans-serif',
                      outline: 'none',
                      textAlign: 'center',
                      boxSizing: 'border-box'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                  />
                </div>

                <div style={{
                  display: 'flex',
                  gap: '1rem',
                  justifyContent: 'center'
                }}>
                  <button
                    onClick={closeScoreModal}
                    style={{
                      background: '#6b7280',
                      color: 'white',
                      fontWeight: 'bold',
                      padding: '0.75rem 1.5rem',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      fontFamily: 'Calibri, sans-serif',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => e.target.style.background = '#4b5563'}
                    onMouseLeave={(e) => e.target.style.background = '#6b7280'}
                  >
                    Скасувати
                  </button>
                  <button
                    onClick={handleScoreChange}
                    style={{
                      background: '#10b981',
                      color: 'white',
                      fontWeight: 'bold',
                      padding: '0.75rem 1.5rem',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      fontFamily: 'Calibri, sans-serif',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => e.target.style.background = '#059669'}
                    onMouseLeave={(e) => e.target.style.background = '#10b981'}
                  >
                    Зберегти
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Модальне вікно для ведучого (оцінка відповіді) */}
          {showJudgeModal && judgeAnswerer && selectedQuestion && isHost && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              background: 'rgba(0, 0, 0, 0.8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2000,
              backdropFilter: 'blur(5px)'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                borderRadius: '16px',
                padding: '2rem',
                boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
                maxWidth: '600px',
                width: '90%',
                border: '3px solid #fbbf24',
                animation: 'modalAppear 0.3s ease-out'
              }}>
                {/* Заголовок */}
                <div style={{
                  textAlign: 'center',
                  marginBottom: '2rem',
                  color: '#fbbf24',
                  fontSize: '1.8rem',
                  fontWeight: 'bold',
                  fontFamily: 'Calibri, sans-serif'
                }}>
                  🎤 Оцінка відповіді ведучого
                </div>

                {/* Інформація про гравця */}
                <div style={{
                  background: 'rgba(16, 185, 129, 0.2)',
                  borderRadius: '12px',
                  padding: '1rem',
                  marginBottom: '1.5rem',
                  border: '2px solid #10b981'
                }}>
                  <p style={{
                    color: '#ffffff',
                    fontSize: '1.2rem',
                    fontWeight: 'bold',
                    margin: 0,
                    textAlign: 'center',
                    fontFamily: 'Calibri, sans-serif'
                  }}>
                    🔴 Відповідає: {judgeAnswerer.nickname}
                  </p>
                </div>

                {/* Питання */}
                <div style={{
                  background: 'rgba(59, 130, 246, 0.2)',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  marginBottom: '1.5rem',
                  border: '2px solid #3b82f6'
                }}>
                  <h3 style={{
                    color: '#fbbf24',
                    fontSize: '1rem',
                    fontWeight: 'bold',
                    margin: '0 0 0.5rem 0',
                    fontFamily: 'Calibri, sans-serif'
                  }}>
                    📋 Питання ({selectedQuestion.question.points} балів):
                  </h3>
                  <p style={{
                    color: '#ffffff',
                    fontSize: '1.1rem',
                    margin: 0,
                    fontFamily: 'Calibri, sans-serif',
                    lineHeight: '1.4'
                  }}>
                    {selectedQuestion.question.question}
                  </p>
                </div>

                {/* Правильна відповідь - тільки для ведучого */}
                {isHost && (
                  <div style={{
                    background: 'rgba(34, 197, 94, 0.2)',
                    borderRadius: '12px',
                    padding: '1.5rem',
                    marginBottom: '2rem',
                    border: '2px solid #22c55e'
                  }}>
                    <h3 style={{
                      color: '#22c55e',
                      fontSize: '1rem',
                      fontWeight: 'bold',
                      margin: '0 0 0.5rem 0',
                      fontFamily: 'Calibri, sans-serif'
                    }}>
                      ✅ Правильна відповідь:
                    </h3>
                    <p style={{
                      color: '#ffffff',
                      fontSize: '1.2rem',
                      fontWeight: 'bold',
                      margin: 0,
                      fontFamily: 'Calibri, sans-serif'
                  }}>
                    {selectedQuestion.question.answer}
                  </p>
                </div>
                )}

                {/* Кнопки оцінки */}
                <div style={{
                  display: 'flex',
                  gap: '1rem',
                  justifyContent: 'center'
                }}>
                  <button
                    onClick={() => handleJudgeAnswer(false)}
                    style={{
                      background: 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)',
                      color: 'white',
                      fontWeight: 'bold',
                      padding: '1rem 2rem',
                      borderRadius: '12px',
                      border: '2px solid #fbbf24',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      fontFamily: 'Calibri, sans-serif',
                      transition: 'all 0.2s',
                      minWidth: '150px'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'linear-gradient(135deg, #b91c1c 0%, #dc2626 100%)';
                      e.target.style.transform = 'scale(1.05)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)';
                      e.target.style.transform = 'scale(1)';
                    }}
                  >
                    ❌ НЕ ЗАРАХУВАТИ<br />
                    <span style={{ fontSize: '0.9rem', opacity: 0.8 }}>
                      -{selectedQuestion.question.points} балів
                    </span>
                  </button>

                  <button
                    onClick={() => handleJudgeAnswer(true)}
                    style={{
                      background: 'linear-gradient(135deg, #16a34a 0%, #22c55e 100%)',
                      color: 'white',
                      fontWeight: 'bold',
                      padding: '1rem 2rem',
                      borderRadius: '12px',
                      border: '2px solid #fbbf24',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      fontFamily: 'Calibri, sans-serif',
                      transition: 'all 0.2s',
                      minWidth: '150px'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'linear-gradient(135deg, #15803d 0%, #16a34a 100%)';
                      e.target.style.transform = 'scale(1.05)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'linear-gradient(135deg, #16a34a 0%, #22c55e 100%)';
                      e.target.style.transform = 'scale(1)';
                    }}
                  >
                    ✅ ЗАРАХУВАТИ<br />
                    <span style={{ fontSize: '0.9rem', opacity: 0.8 }}>
                      +{selectedQuestion.question.points} балів
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <style>{`
            @keyframes gameFieldAppear {
              0% {
                opacity: 0;
                transform: scale(0.9);
              }
              100% {
                opacity: 1;
                transform: scale(1);
              }
            }
            @keyframes modalAppear {
              0% {
                opacity: 0;
                transform: scale(0.8);
              }
              100% {
                opacity: 1;
                transform: scale(1);
              }
            }
            @keyframes pauseAnimation {
              0% {
                transform: scale(1);
                box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
              }
              50% {
                transform: scale(1.05);
                box-shadow: 0 25px 60px rgba(251, 191, 36, 0.3);
              }
              100% {
                transform: scale(1);
                box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
              }
            }
          `}</style>
        </div>
      );
    }
  }

  // ЕКРАН ПЕРЕГЛЯДУ ДОСТУПНИХ КІМНАТ
  if (screen === 'browse') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(to bottom right, #2563eb, #7c3aed)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          maxWidth: '500px',
          width: '100%',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <h2 style={{ 
            fontSize: '1.75rem', 
            fontWeight: 'bold', 
            marginBottom: '1.5rem', 
            color: '#1f2937' 
          }}>
            🔍 Доступні кімнати
          </h2>

          <div style={{
            flex: 1,
            overflowY: 'auto',
            marginBottom: '1.5rem',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            padding: '1rem'
          }}>
            {availableRooms.length === 0 ? (
              <p style={{ color: '#6b7280', textAlign: 'center', padding: '2rem 0' }}>
                📭 Наразі немає доступних кімнат
              </p>
            ) : (
              availableRooms.map((room) => (
                <div key={room.code} style={{
                  background: '#f3f4f6',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1rem',
                  border: '1px solid #e5e7eb'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.75rem' }}>
                    <div>
                      <p style={{ color: '#4b5563', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Код кімнати</p>
                      <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#2563eb' }}>{room.code}</p>
                    </div>
                    <p style={{ color: '#4b5563', fontSize: '0.875rem' }}>👥 {room.playersCount}</p>
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <p style={{ color: '#4b5563', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Організатор</p>
                    <p style={{ fontSize: '0.95rem', color: '#1f2937' }}>{room.hostName}</p>
                  </div>
                  <button
                    onClick={() => handleJoinRoomFromBrowse(room)}
                    style={{
                      width: '100%',
                      background: '#3b82f6',
                      color: 'white',
                      fontWeight: '600',
                      padding: '0.5rem',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.875rem',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => e.target.style.background = '#2563eb'}
                    onMouseLeave={(e) => e.target.style.background = '#3b82f6'}
                  >
                    Приєднатись
                  </button>
                </div>
              ))
            )}
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={() => {
                if (window.roomsInterval) clearInterval(window.roomsInterval);
                setScreen('menu');
              }}
              style={{
                flex: 1,
                background: '#e5e7eb',
                color: '#1f2937',
                fontWeight: '600',
                padding: '0.875rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#d1d5db'}
              onMouseLeave={(e) => e.target.style.background = '#e5e7eb'}
            >
              Назад
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}