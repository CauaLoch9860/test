const JogoCatcher = (() => {
  const GAME_ID = "crypto-catcher"
  
  // --- CONFIGURAÇÕES DE CAOS (MODO TURBO) ---
  const GAME_TIME = 90       // 90 segundos
  const TARGET_COINS = 50    // Meta 50
  const MAX_LIVES = 1        // Só 1 vida (Hardcore)
  const VIRUS_CHANCE = 0.30  // 30% Vírus

  // VELOCIDADE PROGRESSIVA:
  const START_SPAWN_RATE = 900 
  const END_SPAWN_RATE = 180   
  const START_SPEED = 4        
  const END_SPEED = 18         
  // ------------------------------------------

  let canvas, ctx
  let gameRunning = false
  let resultSubmitted = false
  let timeLeft = GAME_TIME
  let coinsCollected = 0
  let lives = MAX_LIVES
  let timerInterval = null
  let animationId = null
  let resizeTimer = null
  let lastSpawnTime = 0

  let playerImage = null

  // Jogador
  const player = {
    x: 0, y: 0,
    width: 70, 
    height: 80, 
    speed: 12,
    movingLeft: false, movingRight: false,
  }

  let fallingObjects = []
  const coinImages = []

  // --- 1. Carregamento de Imagens ---
  function loadPlayerImage() {
      const img = new Image();
      img.src = "/images/peneira.png";
      img.onload = () => { playerImage = img; };
      img.onerror = () => { console.error("Erro ao carregar /images/peneira.png."); };
  }

  async function loadCoinImages() {
    try {
      const response = await fetch("/api/moedas")
      const data = await response.json()
      if (data.success && data.moedas) {
        for (const moeda of data.moedas) {
          const img = new Image()
          img.crossOrigin = "anonymous"
          img.src = moeda.icone
          coinImages.push(img)
        }
      }
    } catch (error) { console.error(error) }

    if (coinImages.length === 0) {
      const defaultImg = new Image()
      defaultImg.src = "/images/coins/btc.svg"
      coinImages.push(defaultImg)
    }
  }

  // --- 2. Inicialização ---
  function init() {
    canvas = document.getElementById("catcher-canvas")
    if (!canvas) return
    ctx = canvas.getContext("2d")
    
    const targetEl = document.getElementById("catcher-target-number")
    if(targetEl) targetEl.textContent = TARGET_COINS

    setTimeout(() => adjustCanvasForMobile(), 50)

    document.getElementById("catcher-start-btn")?.addEventListener("click", checkAndStart)
    document.getElementById("catcher-retry-btn")?.addEventListener("click", retryGame)

    setupControls()
    loadCoinImages()
    loadPlayerImage() 
    checkCanPlay()

    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => adjustCanvasForMobile(), 100);
    })
  }

  function adjustCanvasForMobile() {
    if (!canvas) return
    const container = document.getElementById('catcher-canvas-container')
    const isMobile = window.innerWidth < 768
    
    if (isMobile && container) {
      const availableWidth = container.clientWidth
      const availableHeight = container.clientHeight
      const gameW = 500
      const gameH = 600
      const scale = Math.min(availableWidth / gameW, availableHeight / gameH)
      canvas.style.width = `${gameW * scale}px`
      canvas.style.height = `${gameH * scale}px`
      canvas.style.display = 'block'
    } else {
      canvas.style.width = '500px'
      canvas.style.height = '600px'
    }
  }

  // --- 3. Controles ---
  function setupControls() {
    document.addEventListener("keydown", (e) => {
      if (!gameRunning) return
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") player.movingLeft = true
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") player.movingRight = true
    })

    document.addEventListener("keyup", (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") player.movingLeft = false
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") player.movingRight = false
    })

    const handleTouch = (e) => {
      if (!gameRunning) return
      const target = e.target
      if (target.closest('button') || target.closest('#catcher-victory-modal') || target.closest('#catcher-gameover-modal')) return
      if(e.cancelable && target.closest('#catcher-game-screen')) e.preventDefault()
      
      const rect = canvas.getBoundingClientRect()
      if (rect.width > 0) {
         const touch = e.touches[0]
         const touchX = touch.clientX - rect.left
         const scaleX = canvas.width / rect.width
         player.x = (touchX * scaleX) - (player.width / 2)
         player.movingLeft = false
         player.movingRight = false
         clampPlayer()
      }
    }
    document.addEventListener("touchmove", handleTouch, { passive: false })
    document.addEventListener("touchstart", handleTouch, { passive: false })
  }

  function clampPlayer() {
    if (player.x < 0) player.x = 0
    if (player.x + player.width > canvas.width) player.x = canvas.width - player.width
  }

  // --- 4. Lógica do Jogo ---
  async function checkAndStart() {
    showScreen("loading")
    try {
      const response = await fetch(`/api/jogos/pode-jogar/${GAME_ID}`)
      const data = await response.json()
      if (data.podeJogar) startGame()
      else showBlockedScreen(data.tempoRestante)
    } catch { startGame() }
  }

  function startGame() {
    showScreen("game")
    adjustCanvasForMobile()

    timeLeft = GAME_TIME
    coinsCollected = 0
    lives = MAX_LIVES
    fallingObjects = []
    gameRunning = true
    resultSubmitted = false
    lastSpawnTime = 0

    // Posição inicial
    player.x = canvas.width / 2 - player.width / 2;

    // --- CORREÇÃO DA ALTURA (MOBILE vs DESKTOP) ---
    // Verifica a largura da tela para saber se é mobile
    const isMobile = window.innerWidth < 768;
    
    // Se for Mobile, margem de 50px (sobe o personagem).
    // Se for PC, margem de 15px (padrão, mais baixo).
    const bottomMargin = isMobile ? 50 : 15;
    
    player.y = canvas.height - player.height - bottomMargin;
    // ---------------------------------------------------
    
    updateUI()

    timerInterval = setInterval(() => {
      timeLeft--
      updateTimerUI()
      if (timeLeft <= 0) gameOver("Tempo esgotado!")
    }, 1000)

    requestAnimationFrame(gameLoop)
    window.addEventListener("beforeunload", handleAbandon)
  }

  function getDifficultyFactor() {
    const linearProgress = (GAME_TIME - timeLeft) / GAME_TIME
    return Math.pow(Math.min(linearProgress, 1), 1.5)
  }

  function spawnObject() {
    if (!gameRunning) return

    const isVirus = Math.random() < VIRUS_CHANCE 
    const size = isVirus ? 45 : 35
    const x = Math.random() * (canvas.width - size)

    const progress = getDifficultyFactor()
    const baseSpeed = START_SPEED + (END_SPEED - START_SPEED) * progress
    const finalSpeed = baseSpeed + (Math.random() * 3)

    const obj = {
      x: x,
      y: -size,
      width: size,
      height: size,
      speed: finalSpeed,
      isVirus: isVirus,
      coinImage: isVirus ? null : coinImages[Math.floor(Math.random() * coinImages.length)],
    }
    fallingObjects.push(obj)
  }

  function gameLoop(timestamp) {
    if (!gameRunning) return

    if (!lastSpawnTime) lastSpawnTime = timestamp

    const progress = getDifficultyFactor()
    const currentRate = START_SPAWN_RATE - ((START_SPAWN_RATE - END_SPAWN_RATE) * progress)

    if (timestamp - lastSpawnTime > currentRate) {
        spawnObject()
        lastSpawnTime = timestamp
    }

    update()
    draw()
    animationId = requestAnimationFrame(gameLoop)
  }

  function update() {
    if (player.movingLeft) player.x -= player.speed
    if (player.movingRight) player.x += player.speed
    clampPlayer()

    for (let i = fallingObjects.length - 1; i >= 0; i--) {
      const obj = fallingObjects[i]
      obj.y += obj.speed

      if (checkCollision(player, obj)) {
        if (obj.isVirus) {
          lives--
          updateUI()
          if (lives <= 0) gameOver("Você foi infectado!")
        } else {
          coinsCollected++
          updateUI()
          if (coinsCollected >= TARGET_COINS) victory()
        }
        fallingObjects.splice(i, 1)
        continue
      }
      if (obj.y > canvas.height) fallingObjects.splice(i, 1)
    }
  }

  function checkCollision(a, b) {
    const paddingX = 5 
    const paddingY = 5
    return (
        a.x + paddingX < b.x + b.width - paddingX &&
        a.x + a.width - paddingX > b.x + paddingX &&
        a.y + paddingY < b.y + b.height - paddingY &&
        a.y + a.height - paddingY > b.y + paddingY
    )
  }

  // --- 5. Renderização ---
  function draw() {
    ctx.fillStyle = "#18181b"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Grid
    ctx.strokeStyle = "#27272a"
    ctx.lineWidth = 1
    for (let i = 0; i < canvas.width; i += 50) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += 50) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke();
    }

    // Objetos
    fallingObjects.forEach((obj) => {
      if (obj.isVirus) {
        ctx.font = `${obj.width}px Arial`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.shadowColor = "red";
        ctx.shadowBlur = 10;
        ctx.fillText("🦠", obj.x + obj.width / 2, obj.y + obj.height / 2)
        ctx.shadowBlur = 0; 
      } else if (obj.coinImage && obj.coinImage.complete) {
        ctx.drawImage(obj.coinImage, obj.x, obj.y, obj.width, obj.height)
      } else {
        ctx.fillStyle = "#fbbf24"
        ctx.beginPath()
        ctx.arc(obj.x + obj.width / 2, obj.y + obj.height / 2, obj.width / 2, 0, Math.PI * 2)
        ctx.fill()
      }
    })

    // Jogador
    if (playerImage && playerImage.complete) {
        ctx.drawImage(playerImage, player.x, player.y, player.width, player.height);
    } else {
        // Fallback
        ctx.fillStyle = "#10b981"
        ctx.fillRect(player.x, player.y, player.width, player.height)
    }
  }

  // --- 6. UI ---
  function updateUI() {
    document.getElementById("catcher-coins").textContent = coinsCollected
    document.getElementById("catcher-lives").textContent = "❤️".repeat(lives) + "🖤".repeat(MAX_LIVES - lives)
  }

  function updateTimerUI() {
    const timerEl = document.getElementById("catcher-timer")
    if(timerEl) {
        timerEl.textContent = timeLeft
        if (timeLeft <= 20) timerEl.className = "text-2xl font-mono font-bold text-red-500 animate-pulse"
        else timerEl.className = "text-2xl font-mono font-bold text-yellow-400"
    }
  }

  function stopGame() {
    gameRunning = false
    clearInterval(timerInterval)
    cancelAnimationFrame(animationId)
  }

  async function victory() {
    if (resultSubmitted) return
    resultSubmitted = true
    stopGame()

    try {
      const response = await fetch("/api/jogos/recompensa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jogo: GAME_ID, resultado: "vitoria" }),
      })
      const data = await response.json()
      
      const rc = document.getElementById("catcher-reward-container")
      if (rc && data.success) {
        if (data.tipo === "moeda") {
          rc.innerHTML = `<div class="flex items-center gap-2"><img src="/images/coins/mine.png" class="w-8 h-8"><span class="text-emerald-400 font-bold">+${data.quantidade} MRN</span></div>`
        } else if (data.tipo === "item") {
           rc.innerHTML = `<div class="flex items-center gap-2"><img src="/${data.itemImagem}" class="w-8 h-8"><span class="text-emerald-400 font-bold">${data.itemNome}</span></div>`
        }
      } else if(rc) {
        rc.innerHTML = '<span class="text-red-400">Erro na recompensa</span>'
      }
    } catch {
      const rc = document.getElementById("catcher-reward-container")
      if(rc) rc.innerHTML = '<span class="text-red-400">Erro de conexão</span>'
    }
    document.getElementById("catcher-victory-modal").classList.remove("hidden")
  }

  function gameOver(reason) {
    if (resultSubmitted) return
    resultSubmitted = true
    stopGame()

    fetch("/api/jogos/derrota", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jogo: GAME_ID }),
    }).catch(console.error)

    document.getElementById("catcher-gameover-reason").textContent = reason
    document.getElementById("catcher-final-coins").textContent = coinsCollected
    document.getElementById("catcher-gameover-modal").classList.remove("hidden")
  }

  function retryGame() {
    document.getElementById("catcher-gameover-modal").classList.add("hidden")
    checkAndStart()
  }

  function handleAbandon() {
    if (gameRunning && !resultSubmitted) navigator.sendBeacon("/api/jogos/abandonado", JSON.stringify({ jogo: GAME_ID }))
  }

  function showScreen(screen) {
    const screens = ["start", "game", "blocked", "loading"]
    screens.forEach(s => document.getElementById(`catcher-${s}-screen`)?.classList.add("hidden"))
    const target = document.getElementById(`catcher-${screen}-screen`)
    if (target) {
        target.classList.remove("hidden")
        if(screen === 'game') {
           target.classList.add("flex")
           setTimeout(() => adjustCanvasForMobile(), 10)
        }
    }
  }

  function showBlockedScreen(tempo) {
    showScreen("blocked")
    let remaining = tempo
    const tick = () => {
       if(remaining <= 0) { showScreen("start"); return }
       const h = Math.floor(remaining / 3600000).toString().padStart(2,'0')
       const m = Math.floor((remaining % 3600000) / 60000).toString().padStart(2,'0')
       const s = Math.floor((remaining % 60000) / 1000).toString().padStart(2,'0')
       document.getElementById("catcher-cooldown-timer").textContent = `${h}:${m}:${s}`
       remaining -= 1000
       if (!document.getElementById("catcher-blocked-screen").classList.contains("hidden")) setTimeout(tick, 1000)
    }
    tick()
  }

  return { init }
})()

window.JogoCatcher = JogoCatcher
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => JogoCatcher.init())
else JogoCatcher.init()