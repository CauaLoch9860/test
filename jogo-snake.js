const JogoSnake = (() => {
  // ID deve ser EXATAMENTE igual ao definido em jogos.js e no banco de dados
  const GAME_ID = "caca-moedas" 
  const COINS_TO_WIN = 15
  const GAME_TIME = 60
  
  // --- CONFIGURAÇÕES DE MAPA E CÂMERA ---
  const GRID_SIZE = 25 
  const MAP_COLS = 40  
  const MAP_ROWS = 40  
  const WORLD_WIDTH = MAP_COLS * GRID_SIZE
  const WORLD_HEIGHT = MAP_ROWS * GRID_SIZE

  let canvas, ctx
  let snake = []
  let direction = "right"
  let nextDirection = "right"
  let coins = []
  let viruses = []
  let coinsCollected = 0
  let timeLeft = GAME_TIME
  let camera = { x: 0, y: 0 }
  let gameInterval = null
  let timerInterval = null
  let gameRunning = false
  let isPaused = false 
  let cooldownInterval = null
  let isFullscreen = false
  let resultSubmitted = false
  let coinImages = []
  let coinImagesLoaded = false

  // --- CARREGAMENTO DE ASSETS (COM FILTRO ID 12) ---
  async function loadCoinImages() {
    try {
      const response = await fetch("/api/moedas")
      const data = await response.json()
      
      if (data.success && data.moedas) {
        // --- FILTRO AQUI ---
        // Filtra para remover a moeda com ID 12 (BRL)
        const moedasValidas = data.moedas.filter(moeda => moeda.id !== 12);

        // Pega as primeiras 6 moedas restantes
        const promises = moedasValidas.slice(0, 6).map((moeda) => {
          return new Promise((resolve) => {
            const img = new Image()
            img.crossOrigin = "anonymous"
            img.onload = () => resolve(img)
            img.onerror = () => resolve(null)
            img.src = moeda.icone
          })
        })
        coinImages = (await Promise.all(promises)).filter((img) => img !== null)
        coinImagesLoaded = true
      }
    } catch (error) { console.error("Erro img:", error) }
  }

  async function checkCanPlay() {
    showScreen("loading")
    try {
      const response = await fetch(`/api/jogos/pode-jogar/${GAME_ID}`)
      const data = await response.json()
      if (data.podeJogar) {
         showScreen("start")
      } else {
         showBlockedScreen(data.tempoRestante)
      }
    } catch (error) {
      console.error("Erro check:", error)
      showScreen("start")
    }
  }

  // --- GERENCIAMENTO DE TELAS ---
  function showScreen(screenName) {
    const screens = ["start", "loading", "blocked", "game"]
    screens.forEach(s => {
       const el = document.getElementById(`snake-${s}-screen`)
       if(el) el.classList.add("hidden")
    })
    document.getElementById(`snake-${screenName}-screen`)?.classList.remove("hidden")
  }

  function showBlockedScreen(tempo) {
    showScreen("blocked")
    startCooldownTimer(tempo)
  }

  function startCooldownTimer(tempo) {
    if (cooldownInterval) clearInterval(cooldownInterval)
    let remaining = tempo
    const update = () => {
      const h = Math.floor(remaining / 3600000)
      const m = Math.floor((remaining % 3600000) / 60000)
      const s = Math.floor((remaining % 60000) / 1000)
      const el = document.getElementById("snake-cooldown-timer")
      if(el) el.textContent = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`
      remaining -= 1000
      if (remaining <= 0) { clearInterval(cooldownInterval); showScreen("start"); }
    }
    update()
    cooldownInterval = setInterval(update, 1000)
  }

  function adjustResponsiveCanvas() {
    canvas = document.getElementById("snake-canvas")
    const wrapper = document.getElementById("snake-canvas-wrapper")
    if (!canvas || !wrapper) return

    const rect = wrapper.getBoundingClientRect()
    canvas.width = rect.width
    canvas.height = rect.height
    
    if (!gameRunning && snake.length > 0) draw()
  }

  // --- INICIALIZAÇÃO DO JOGO ---
  async function startGame(startFullscreen = false) {
    try {
      const response = await fetch(`/api/jogos/pode-jogar/${GAME_ID}`)
      const data = await response.json()
      if (!data.podeJogar) { showBlockedScreen(data.tempoRestante); return; }
    } catch (e) {}

    await loadCoinImages()
    showScreen("game")
    
    if (startFullscreen) enterFullscreen()
    
    setTimeout(() => {
        adjustResponsiveCanvas()
        initGameParams()
        draw()
        runCountdown()
    }, 200)
  }

  function initGameParams() {
    adjustResponsiveCanvas() 
    canvas = document.getElementById("snake-canvas")
    ctx = canvas.getContext("2d")

    const startX = Math.floor(MAP_COLS / 2)
    const startY = Math.floor(MAP_ROWS / 2)

    snake = [
      { x: startX, y: startY },
      { x: startX, y: startY + 1 },
      { x: startX, y: startY + 2 },
    ]
    
    direction = "up"
    nextDirection = "up"
    coins = []
    viruses = []
    coinsCollected = 0
    timeLeft = GAME_TIME
    gameRunning = false
    isPaused = true
    resultSubmitted = false

    updateHUD()
    updateCamera()
    
    for (let i = 0; i < 12; i++) spawnCoin()
    for (let i = 0; i < 10; i++) spawnVirus()
    
    cleanupListeners()
    addListeners()
  }

  function runCountdown() {
    const overlay = document.getElementById("snake-countdown-overlay")
    const numberEl = document.getElementById("snake-countdown-number")
    
    overlay.classList.remove("hidden")
    let count = 3
    numberEl.textContent = count
    
    const countInterval = setInterval(() => {
        count--
        if (count > 0) {
            numberEl.textContent = count
            numberEl.classList.remove("animate-pulse")
            void numberEl.offsetWidth 
            numberEl.classList.add("animate-pulse")
        } else if (count === 0) {
            numberEl.textContent = "GO GO!!"
            numberEl.classList.add("text-emerald-500")
        } else {
            clearInterval(countInterval)
            overlay.classList.add("hidden")
            numberEl.classList.remove("text-emerald-500")
            startGameRunning()
        }
    }, 1000)
  }

  function startGameRunning() {
    gameRunning = true
    isPaused = false
    if (gameInterval) clearInterval(gameInterval)
    gameInterval = setInterval(gameLoop, 180) 
    if (timerInterval) clearInterval(timerInterval)
    timerInterval = setInterval(updateTimer, 1000)
  }

  // --- CÂMERA ---
  function updateCamera() {
    if (snake.length === 0) return;

    const headX = snake[0].x * GRID_SIZE + (GRID_SIZE / 2);
    const headY = snake[0].y * GRID_SIZE + (GRID_SIZE / 2);

    let camX = headX - (canvas.width / 2);
    let camY = headY - (canvas.height / 2);

    camX = Math.max(0, Math.min(camX, WORLD_WIDTH - canvas.width));
    camY = Math.max(0, Math.min(camY, WORLD_HEIGHT - canvas.height));

    camera.x = camX;
    camera.y = camY;
  }

  // --- INPUTS ---
  let touchStartX = 0
  let touchStartY = 0
  let touchMoved = false
  const SWIPE_THRESHOLD = 20

  function addListeners() {
    document.addEventListener("keydown", handleKeyDown)
    if(canvas) {
        canvas.addEventListener("touchstart", handleTouchStart, { passive: false })
        canvas.addEventListener("touchmove", handleTouchMove, { passive: false })
        canvas.addEventListener("touchend", handleTouchEnd, { passive: false })
        canvas.addEventListener("mousedown", handleMouse)
    }
    window.addEventListener('resize', debounceResize)
  }

  function cleanupListeners() {
    document.removeEventListener("keydown", handleKeyDown)
    if(canvas) {
        canvas.removeEventListener("touchstart", handleTouchStart)
        canvas.removeEventListener("touchmove", handleTouchMove)
        canvas.removeEventListener("touchend", handleTouchEnd)
        canvas.removeEventListener("mousedown", handleMouse)
    }
    window.removeEventListener('resize', debounceResize)
  }

  let resizeTimeout
  function debounceResize() {
      clearTimeout(resizeTimeout)
      if(!gameRunning) resizeTimeout = setTimeout(() => {
          adjustResponsiveCanvas();
          if(!gameRunning && snake.length > 0) { updateCamera(); draw(); }
      }, 200)
  }

  function handleTouchStart(e) {
    if (!gameRunning || isPaused) return
    e.preventDefault()
    
    const touch = e.touches[0]
    touchStartX = touch.clientX
    touchStartY = touch.clientY
    touchMoved = false
  }

  function handleTouchMove(e) {
    if (!gameRunning || isPaused || touchMoved) return
    e.preventDefault()
    
    const touch = e.touches[0]
    const deltaX = touch.clientX - touchStartX
    const deltaY = touch.clientY - touchStartY
    
    if (Math.abs(deltaX) > SWIPE_THRESHOLD || Math.abs(deltaY) > SWIPE_THRESHOLD) {
      touchMoved = true
      
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX > 0 && direction !== "left") {
          nextDirection = "right"
        } else if (deltaX < 0 && direction !== "right") {
          nextDirection = "left"
        }
      } else {
        if (deltaY > 0 && direction !== "up") {
          nextDirection = "down"
        } else if (deltaY < 0 && direction !== "down") {
          nextDirection = "up"
        }
      }
    }
  }

  function handleTouchEnd(e) {
    if (!gameRunning || isPaused) return
    e.preventDefault()
    
    touchStartX = 0
    touchStartY = 0
    touchMoved = false
  }

  function handleMouse(e) {
    if (!gameRunning || isPaused) return
    e.preventDefault()
    
    const rect = canvas.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    
    const diffX = e.clientX - centerX
    const diffY = e.clientY - centerY
    
    if (Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX > 0) { if (direction !== "left") nextDirection = "right" } 
        else { if (direction !== "right") nextDirection = "left" }
    } else {
        if (diffY > 0) { if (direction !== "up") nextDirection = "down" } 
        else { if (direction !== "down") nextDirection = "up" }
    }
  }

  function handleKeyDown(e) {
    if (!gameRunning || isPaused) return
    switch (e.key) {
      case "ArrowUp": case "w": case "W": if (direction !== "down") nextDirection = "up"; break
      case "ArrowDown": case "s": case "S": if (direction !== "up") nextDirection = "down"; break
      case "ArrowLeft": case "a": case "A": if (direction !== "right") nextDirection = "left"; break
      case "ArrowRight": case "d": case "D": if (direction !== "left") nextDirection = "right"; break
    }
  }

  // --- LÓGICA DE JOGO ---
  function spawnCoin() {
    let x, y, attempts = 0
    do {
      x = Math.floor(Math.random() * MAP_COLS)
      y = Math.floor(Math.random() * MAP_ROWS)
      attempts++
    } while (isOccupied(x, y) && attempts < 100)

    if (attempts < 100) {
      const imageIndex = Math.floor(Math.random() * Math.max(1, coinImages.length))
      coins.push({ x, y, imageIndex })
    }
  }

  function spawnVirus() {
    let x, y, attempts = 0
    do {
      x = Math.floor(Math.random() * MAP_COLS)
      y = Math.floor(Math.random() * MAP_ROWS)
      attempts++
    } while (isOccupied(x, y) && attempts < 100)

    if (attempts < 100) viruses.push({ x, y })
  }

  function isOccupied(x, y) {
    for (const s of snake) if (s.x === x && s.y === y) return true
    for (const c of coins) if (c.x === x && c.y === y) return true
    for (const v of viruses) if (v.x === x && v.y === y) return true
    return false
  }

  function gameLoop() {
    if (!gameRunning || isPaused) return

    direction = nextDirection
    const head = { ...snake[0] }

    switch (direction) {
      case "up": head.y--; break
      case "down": head.y++; break
      case "left": head.x--; break
      case "right": head.x++; break
    }

    if (head.x < 0 || head.x >= MAP_COLS || head.y < 0 || head.y >= MAP_ROWS) {
      gameOver("Você saiu da área de mineração!")
      return
    }

    for (const s of snake) if (head.x === s.x && head.y === s.y) { gameOver("Mordeu a cauda!"); return; }
    for (const v of viruses) if (head.x === v.x && head.y === v.y) { gameOver("Vírus!"); return; }

    snake.unshift(head)

    let coinIndex = coins.findIndex(c => c.x === head.x && c.y === head.y)
    if (coinIndex !== -1) {
      coins.splice(coinIndex, 1)
      coinsCollected++
      updateHUD()
      if (coinsCollected >= COINS_TO_WIN) { victory(); return; }
      spawnCoin() 
      if (Math.random() > 0.6) spawnCoin() 
      if (coinsCollected % 5 === 0) spawnVirus()
    } else {
      snake.pop()
    }
    
    updateCamera() 
    draw()
  }

  function updateTimer() {
    if (!gameRunning || resultSubmitted) return
    timeLeft--
    const el = document.getElementById("snake-timer")
    if (el) {
        el.textContent = timeLeft
        el.className = timeLeft <= 10 ? "text-white font-bold font-mono text-lg animate-pulse text-red-500" : "text-white font-bold font-mono text-lg"
    }
    if (timeLeft <= 0) gameOver("Tempo esgotado!")
  }

  function updateHUD() {
    const el = document.getElementById("snake-coins")
    if(el) el.textContent = coinsCollected
  }

  function draw() {
    ctx.fillStyle = "#09090b"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.save()
    ctx.translate(-camera.x, -camera.y)

    // Borda do Mundo
    ctx.strokeStyle = "#3f3f46"
    ctx.lineWidth = 2
    ctx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)

    // Grid (Otimizado)
    ctx.strokeStyle = "#18181b"
    ctx.lineWidth = 1
    
    const startCol = Math.max(0, Math.floor(camera.x / GRID_SIZE))
    const endCol = Math.min(MAP_COLS, startCol + (canvas.width / GRID_SIZE) + 2)
    const startRow = Math.max(0, Math.floor(camera.y / GRID_SIZE))
    const endRow = Math.min(MAP_ROWS, startRow + (canvas.height / GRID_SIZE) + 2)

    for (let x = startCol; x <= endCol; x++) {
        ctx.beginPath(); ctx.moveTo(x*GRID_SIZE, Math.max(0, camera.y)); ctx.lineTo(x*GRID_SIZE, Math.min(WORLD_HEIGHT, camera.y + canvas.height)); ctx.stroke();
    }
    for (let y = startRow; y <= endRow; y++) {
        ctx.beginPath(); ctx.moveTo(Math.max(0, camera.x), y*GRID_SIZE); ctx.lineTo(Math.min(WORLD_WIDTH, camera.x + canvas.width), y*GRID_SIZE); ctx.stroke();
    }

    // Itens
    for (const c of coins) {
      if (c.x * GRID_SIZE < camera.x - GRID_SIZE || c.x * GRID_SIZE > camera.x + canvas.width) continue;
      if (c.y * GRID_SIZE < camera.y - GRID_SIZE || c.y * GRID_SIZE > camera.y + canvas.height) continue;

      if (coinImagesLoaded && coinImages[c.imageIndex]) {
        ctx.drawImage(coinImages[c.imageIndex], c.x * GRID_SIZE+2, c.y * GRID_SIZE+2, GRID_SIZE-4, GRID_SIZE-4)
      } else {
        ctx.fillStyle = "#fbbf24"; ctx.beginPath(); 
        ctx.arc(c.x*GRID_SIZE+GRID_SIZE/2, c.y*GRID_SIZE+GRID_SIZE/2, GRID_SIZE/2-3, 0, Math.PI*2); ctx.fill();
      }
    }

    // Vírus
    ctx.fillStyle = "#ef4444"
    ctx.font = `${GRID_SIZE-4}px Arial`
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const v of viruses) {
        if (v.x * GRID_SIZE < camera.x - GRID_SIZE || v.x * GRID_SIZE > camera.x + canvas.width) continue;
        ctx.fillText("🦠", v.x*GRID_SIZE + GRID_SIZE/2, v.y*GRID_SIZE + GRID_SIZE/2 + 2)
    }

    // Snake
    for (let i = 0; i < snake.length; i++) {
      const s = snake[i]
      if (i === 0) {
        ctx.fillStyle = "#10b981"
        ctx.fillRect(s.x*GRID_SIZE+1, s.y*GRID_SIZE+1, GRID_SIZE-2, GRID_SIZE-2)
        ctx.fillStyle = "black"
        const eyeSize = 3
        ctx.fillRect(s.x*GRID_SIZE + GRID_SIZE*0.2, s.y*GRID_SIZE + GRID_SIZE*0.2, eyeSize, eyeSize)
        ctx.fillRect(s.x*GRID_SIZE + GRID_SIZE*0.6, s.y*GRID_SIZE + GRID_SIZE*0.2, eyeSize, eyeSize)
      } else {
        ctx.fillStyle = `rgba(16, 185, 129, ${Math.max(0.3, 1 - (i/snake.length))})`
        ctx.fillRect(s.x*GRID_SIZE+2, s.y*GRID_SIZE+2, GRID_SIZE-4, GRID_SIZE-4)
      }
    }

    ctx.restore()
  }

  // --- VITÓRIA & DERROTA ---
  function gameOver(msg) {
    if (resultSubmitted) return
    resultSubmitted = true; gameRunning = false;
    cleanupListeners()
    if(gameInterval) clearInterval(gameInterval)
    if(timerInterval) clearInterval(timerInterval)

    fetch("/api/jogos/derrota", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jogo: GAME_ID }),
    }).catch(console.error)

    document.getElementById("snake-defeat-message").textContent = msg
    document.getElementById("snake-defeat-modal").classList.remove("hidden")
  }

  async function victory() {
    if (resultSubmitted) return
    resultSubmitted = true; gameRunning = false;
    cleanupListeners()
    if(gameInterval) clearInterval(gameInterval)
    if(timerInterval) clearInterval(timerInterval)

    try {
      // API Call
      const res = await fetch("/api/jogos/recompensa", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          jogo: GAME_ID, 
          pontos: 150, 
          nivel: 2 
        }),
      })
      const data = await res.json()
      
      if(data.success) {
         if(window.CoinBalances) window.CoinBalances.atualizarDoServidor()
         showVictoryModal(data)
      } else {
         console.error("Erro API:", data.error)
         document.getElementById("snake-reward-container").innerHTML = `<span class="text-red-400">Erro ao salvar progresso</span>`
         document.getElementById("snake-victory-modal").classList.remove("hidden")
      }
    } catch (e) { console.error(e) }
  }

  // --- MODAL DE VITÓRIA OTIMIZADO MOBILE ---
  function showVictoryModal(data) {
    const container = document.getElementById("snake-reward-container")
    let html = ''

    // Classes Tailwind otimizadas para mobile e visualização de item
    if (data.tipo === 'moeda') {
        html = `
            <div class="flex flex-col items-center gap-4 animate-bounce-in py-2">
               <img src="/images/coins/mine.png" class="size-20 drop-shadow-lg">
               <div class="flex flex-col">
                 <span class="text-emerald-400 font-bold text-2xl md:text-3xl">+${data.quantidade} MRN</span>
                 <span class="text-zinc-500 text-sm">Saldo atualizado</span>
               </div>
            </div>`
    } else if (data.tipo === 'item') {
        html = `
            <div class="flex flex-col items-center gap-4 animate-bounce-in py-2">
               <div class="relative">
                 <div class="absolute inset-0 bg-purple-500 blur-2xl opacity-20 rounded-full"></div>
                 <img src="${data.itemImagem}" class="size-24 relative z-10 drop-shadow-xl object-contain hover:scale-110 transition-transform" alt="${data.itemNome}">
               </div>
               <div class="flex flex-col gap-1">
                 <span class="text-zinc-400 text-xs uppercase tracking-widest font-bold">Você encontrou!</span>
                 <span class="text-purple-400 font-bold text-2xl md:text-3xl">${data.itemNome}</span>
               </div>
            </div>`
    }

    container.innerHTML = html
    document.getElementById("snake-victory-modal").classList.remove("hidden")
  }

  function restartGame() {
    document.getElementById("snake-defeat-modal").classList.add("hidden")
    document.getElementById("snake-victory-modal").classList.add("hidden")
    const el = document.getElementById("snake-timer")
    if(el) { el.classList.remove("text-red-500", "animate-pulse"); el.classList.add("text-white"); }
    
    setTimeout(() => {
        adjustResponsiveCanvas()
        initGameParams()
        draw()
        runCountdown()
    }, 150)
  }

  function enterFullscreen() {
    const container = document.getElementById("snake-container")
    container.classList.add("snake-force-fullscreen")
    
    document.getElementById("btn-enter-fs").classList.add("hidden")
    document.getElementById("btn-exit-fs").classList.remove("hidden")

    isFullscreen = true
    if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(()=>{})
    }
    setTimeout(adjustResponsiveCanvas, 200)
  }

  function exitFullscreen() {
    const container = document.getElementById("snake-container")
    container.classList.remove("snake-force-fullscreen")
    
    document.getElementById("btn-enter-fs").classList.remove("hidden")
    document.getElementById("btn-exit-fs").classList.add("hidden")

    isFullscreen = false
    if (document.exitFullscreen) {
        document.exitFullscreen().catch(()=>{})
    }
    setTimeout(adjustResponsiveCanvas, 200)
  }

  function backToGames() {
    exitFullscreen()
    window.loadPage("jogos")
  }

  function init() {
    if (window.GameHeader) window.GameHeader.inject("game-header-container")
    checkCanPlay()
  }

  return { init, startGame, restartGame, enterFullscreen, exitFullscreen, backToGames }
})()

window.JogoSnake = JogoSnake
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => JogoSnake.init())
else JogoSnake.init()
