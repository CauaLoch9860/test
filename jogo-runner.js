;(() => {
  // Estado do jogo
  let canvas, ctx
  let gameRunning = false
  let animationId = null
  let isFullscreen = false
  const originalCanvasSize = { width: 600, height: 300 }
  let CoinBalances
  let resultSubmitted = false

  // Configurações
  const GAME_DURATION = 60
  const GROUND_HEIGHT = 50
  const GRAVITY = 0.8
  const JUMP_FORCE = -15
  const INITIAL_SPEED = 6
  const MAX_SPEED = 14

  // Estado do jogador
  const player = {
    x: 80,
    y: 0,
    width: 40,
    height: 60,
    velocityY: 0,
    isJumping: false,
    isDucking: false,
    normalHeight: 60,
    duckHeight: 30,
  }

  // Estado do jogo
  let state = {
    timer: GAME_DURATION,
    coins: 0,
    distance: 0,
    speed: INITIAL_SPEED,
    obstacles: [],
    collectibles: [],
    groundOffset: 0,
    lastObstacleTime: 0,
    lastCoinTime: 0,
  }

  // Imagens
  const coinImages = []
  let coinImagesLoaded = false

  // Audio
  let audioCtx = null

  function createSound(frequency, type, duration) {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    }

    const oscillator = audioCtx.createOscillator()
    const gainNode = audioCtx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(audioCtx.destination)

    oscillator.frequency.value = frequency
    oscillator.type = type

    gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration)

    oscillator.start(audioCtx.currentTime)
    oscillator.stop(audioCtx.currentTime + duration)
  }

  function playJumpSound() {
    createSound(400, "square", 0.1)
  }

  function playCoinSound() {
    createSound(800, "sine", 0.15)
    setTimeout(() => createSound(1000, "sine", 0.1), 100)
  }

  function playHitSound() {
    createSound(150, "sawtooth", 0.3)
  }

  function playVictorySound() {
    createSound(523, "sine", 0.15)
    setTimeout(() => createSound(659, "sine", 0.15), 150)
    setTimeout(() => createSound(784, "sine", 0.3), 300)
  }

  // Carregar imagens das moedas
  function loadCoinImages() {
    const coinPaths = [
      "/images/coins/btc.svg",
      "/images/coins/ltc.svg",
      "/images/coins/doge.svg",
      "/images/coins/xmr.svg",
      "/images/coins/kas.svg",
      "/images/coins/flux.svg",
      "/images/coins/mine.png",
    ]

    let loaded = 0
    coinPaths.forEach((path) => {
      const img = new Image()
      img.crossOrigin = "anonymous"
      img.onload = () => {
        loaded++
        if (loaded === coinPaths.length) {
          coinImagesLoaded = true
        }
      }
      img.onerror = () => {
        loaded++
      }
      img.src = path
      coinImages.push(img)
    })
  }

  // Verificar se pode jogar
  async function checkCanPlay() {
    showLoadingScreen()

    try {
      const response = await fetch("/api/jogos/pode-jogar/crypto-runner")
      const data = await response.json()

      if (data.podeJogar) {
        showStartScreen()
      } else {
        showBlockedScreen(data.tempoRestante)
      }
    } catch (error) {
      console.error("Erro ao verificar status:", error)
      showStartScreen()
    }
  }

  function showLoadingScreen() {
    document.getElementById("runner-start-screen").classList.add("hidden")
    document.getElementById("runner-loading-screen").classList.remove("hidden")
    document.getElementById("runner-blocked-screen").classList.add("hidden")
    document.getElementById("runner-game-area").classList.add("hidden")
  }

  function showStartScreen() {
    document.getElementById("runner-start-screen").classList.remove("hidden")
    document.getElementById("runner-loading-screen").classList.add("hidden")
    document.getElementById("runner-blocked-screen").classList.add("hidden")
    document.getElementById("runner-game-area").classList.add("hidden")
  }

  function showBlockedScreen(tempoRestante) {
    document.getElementById("runner-start-screen").classList.add("hidden")
    document.getElementById("runner-loading-screen").classList.add("hidden")
    document.getElementById("runner-blocked-screen").classList.remove("hidden")
    document.getElementById("runner-game-area").classList.add("hidden")

    startCooldownTimer(tempoRestante)
  }

  function startCooldownTimer(tempoRestante) {
    const timerEl = document.getElementById("runner-cooldown-timer")
    let remaining = tempoRestante

    const interval = setInterval(() => {
      remaining -= 1000

      if (remaining <= 0) {
        clearInterval(interval)
        showStartScreen()
        return
      }

      const hours = Math.floor(remaining / (1000 * 60 * 60))
      const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60))
      const seconds = Math.floor((remaining % (1000 * 60)) / 1000)

      timerEl.textContent = `${hours}h ${minutes}m ${seconds}s`
    }, 1000)
  }

  // Iniciar jogo
  function startGame() {
    canvas = document.getElementById("runner-canvas")
    ctx = canvas.getContext("2d")

    // Reset state
    player.y = canvas.height - GROUND_HEIGHT - player.normalHeight
    player.velocityY = 0
    player.isJumping = false
    player.isDucking = false
    player.height = player.normalHeight

    state = {
      timer: GAME_DURATION,
      coins: 0,
      distance: 0,
      speed: INITIAL_SPEED,
      obstacles: [],
      collectibles: [],
      groundOffset: 0,
      lastObstacleTime: 0,
      lastCoinTime: 0,
    }

    resultSubmitted = false

    // Show game area
    document.getElementById("runner-start-screen").classList.add("hidden")
    document.getElementById("runner-game-area").classList.remove("hidden")
    document.getElementById("runner-game-area").classList.add("flex")
    document.getElementById("runner-victory-modal").classList.add("hidden")
    document.getElementById("runner-gameover-modal").classList.add("hidden")

    // updateHUD() // Removed as it was undeclared

    gameRunning = true

    window.addEventListener("beforeunload", handleAbandon)

    // Timer
    const timerInterval = setInterval(() => {
      if (!gameRunning) {
        clearInterval(timerInterval)
        return
      }

      state.timer--

      // Aumentar velocidade progressivamente
      if (state.timer % 10 === 0 && state.speed < MAX_SPEED) {
        state.speed += 0.5
      }

      // updateHUD() // Removed as it was undeclared

      if (state.timer <= 0) {
        clearInterval(timerInterval)
        victory()
      }
    }, 1000)

    gameLoop()
  }

  function handleAbandon() {
    if (gameRunning && !resultSubmitted) {
      navigator.sendBeacon("/api/jogos/abandonado", JSON.stringify({ jogo: "crypto-runner" }))
    }
  }

  // Game loop
  function gameLoop() {
    if (!gameRunning) return

    update()
    draw()

    animationId = requestAnimationFrame(gameLoop)
  }

  function update() {
    // Atualizar distância
    state.distance += state.speed * 0.1

    // Atualizar chão
    state.groundOffset = (state.groundOffset + state.speed) % 40

    // Física do jogador
    if (player.isJumping || player.y < canvas.height - GROUND_HEIGHT - player.height) {
      player.velocityY += GRAVITY
      player.y += player.velocityY

      // Colidir com o chão
      if (player.y >= canvas.height - GROUND_HEIGHT - player.height) {
        player.y = canvas.height - GROUND_HEIGHT - player.height
        player.velocityY = 0
        player.isJumping = false
      }
    }

    // Atualizar altura do jogador quando abaixa
    if (player.isDucking && !player.isJumping) {
      player.height = player.duckHeight
      player.y = canvas.height - GROUND_HEIGHT - player.height
    } else if (!player.isDucking) {
      player.height = player.normalHeight
    }

    // Spawnar obstáculos
    const now = Date.now()
    const obstacleInterval = Math.max(1000, 2500 - (GAME_DURATION - state.timer) * 20)

    if (now - state.lastObstacleTime > obstacleInterval) {
      spawnObstacle()
      state.lastObstacleTime = now
    }

    // Spawnar moedas
    if (now - state.lastCoinTime > 1500) {
      spawnCoin()
      state.lastCoinTime = now
    }

    // Atualizar obstáculos
    state.obstacles = state.obstacles.filter((obs) => {
      obs.x -= state.speed

      // Verificar colisão
      if (checkCollision(player, obs)) {
        gameOver()
        return false
      }

      return obs.x > -obs.width
    })

    // Atualizar moedas
    state.collectibles = state.collectibles.filter((coin) => {
      coin.x -= state.speed

      // Verificar coleta
      if (checkCollision(player, coin)) {
        state.coins++
        playCoinSound()
        // updateHUD() // Removed as it was undeclared
        return false
      }

      return coin.x > -coin.width
    })
  }

  function spawnObstacle() {
    const types = ["low", "high", "tall"]
    const type = types[Math.floor(Math.random() * types.length)]

    const obstacle = {
      x: canvas.width,
      type: type,
    }

    if (type === "low") {
      // Obstáculo baixo - pular
      obstacle.width = 30 + Math.random() * 20
      obstacle.height = 40
      obstacle.y = canvas.height - GROUND_HEIGHT - obstacle.height
    } else if (type === "high") {
      // Obstáculo alto - abaixar
      obstacle.width = 50
      obstacle.height = 30
      obstacle.y = canvas.height - GROUND_HEIGHT - 70
    } else {
      // Obstáculo alto e largo
      obstacle.width = 25
      obstacle.height = 60
      obstacle.y = canvas.height - GROUND_HEIGHT - obstacle.height
    }

    state.obstacles.push(obstacle)
  }

  function spawnCoin() {
    const heights = [
      canvas.height - GROUND_HEIGHT - 40,
      canvas.height - GROUND_HEIGHT - 80,
      canvas.height - GROUND_HEIGHT - 120,
    ]

    state.collectibles.push({
      x: canvas.width,
      y: heights[Math.floor(Math.random() * heights.length)],
      width: 25,
      height: 25,
      imgIndex: Math.floor(Math.random() * coinImages.length),
    })
  }

  function checkCollision(a, b) {
    const padding = 5
    return (
      a.x + padding < b.x + b.width - padding &&
      a.x + a.width - padding > b.x + padding &&
      a.y + padding < b.y + b.height - padding &&
      a.y + a.height - padding > b.y + padding
    )
  }

  function draw() {
    // Limpar canvas
    ctx.fillStyle = "#18181b"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Desenhar montanhas no fundo
    ctx.fillStyle = "#27272a"
    drawMountains(0.3)
    ctx.fillStyle = "#3f3f46"
    drawMountains(0.5)

    // Desenhar chão
    ctx.fillStyle = "#52525b"
    ctx.fillRect(0, canvas.height - GROUND_HEIGHT, canvas.width, GROUND_HEIGHT)

    // Linhas do chão
    ctx.strokeStyle = "#71717a"
    ctx.lineWidth = 2
    for (let i = -state.groundOffset; i < canvas.width; i += 40) {
      ctx.beginPath()
      ctx.moveTo(i, canvas.height - GROUND_HEIGHT)
      ctx.lineTo(i + 20, canvas.height)
      ctx.stroke()
    }

    // Desenhar jogador (minerador)
    drawPlayer()

    // Desenhar obstáculos
    state.obstacles.forEach((obs) => {
      if (obs.type === "high") {
        // Vírus voador
        ctx.fillStyle = "#ef4444"
        ctx.beginPath()
        ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, obs.width / 2, 0, Math.PI * 2)
        ctx.fill()

        // Espinhos
        ctx.strokeStyle = "#ef4444"
        ctx.lineWidth = 3
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2
          const x1 = obs.x + obs.width / 2 + Math.cos(angle) * (obs.width / 2)
          const y1 = obs.y + obs.height / 2 + Math.sin(angle) * (obs.height / 2)
          const x2 = obs.x + obs.width / 2 + Math.cos(angle) * (obs.width / 2 + 8)
          const y2 = obs.y + obs.height / 2 + Math.sin(angle) * (obs.height / 2 + 8)
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
        }
      } else {
        // Caixa/obstáculo
        ctx.fillStyle = "#dc2626"
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height)
        ctx.fillStyle = "#b91c1c"
        ctx.fillRect(obs.x, obs.y, obs.width, 5)

        // X de perigo
        ctx.strokeStyle = "#fef08a"
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(obs.x + 5, obs.y + 5)
        ctx.lineTo(obs.x + obs.width - 5, obs.y + obs.height - 5)
        ctx.moveTo(obs.x + obs.width - 5, obs.y + 5)
        ctx.lineTo(obs.x + 5, obs.y + obs.height - 5)
        ctx.stroke()
      }
    })

    // Desenhar moedas
    state.collectibles.forEach((coin) => {
      if (coinImagesLoaded && coinImages[coin.imgIndex]) {
        ctx.drawImage(coinImages[coin.imgIndex], coin.x, coin.y, coin.width, coin.height)
      } else {
        // Fallback - círculo amarelo
        ctx.fillStyle = "#fbbf24"
        ctx.beginPath()
        ctx.arc(coin.x + coin.width / 2, coin.y + coin.height / 2, coin.width / 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = "#f59e0b"
        ctx.beginPath()
        ctx.arc(coin.x + coin.width / 2, coin.y + coin.height / 2, coin.width / 3, 0, Math.PI * 2)
        ctx.fill()
      }
    })
  }

  function drawMountains(offset) {
    ctx.beginPath()
    ctx.moveTo(0, canvas.height - GROUND_HEIGHT)

    const mountainWidth = 150
    for (let i = 0; i < canvas.width + mountainWidth; i += mountainWidth) {
      const x = i - ((state.distance * offset) % mountainWidth)
      const height = 50 + Math.sin(i * 0.1) * 30
      ctx.lineTo(x, canvas.height - GROUND_HEIGHT - height)
      ctx.lineTo(x + mountainWidth / 2, canvas.height - GROUND_HEIGHT)
    }

    ctx.lineTo(canvas.width, canvas.height - GROUND_HEIGHT)
    ctx.closePath()
    ctx.fill()
  }

  function drawPlayer() {
    const x = player.x
    const y = player.y
    const w = player.width
    const h = player.height

    if (player.isDucking && !player.isJumping) {
      // Jogador abaixado
      ctx.fillStyle = "#10b981"
      ctx.fillRect(x, y + 10, w + 10, h - 10)

      // Capacete
      ctx.fillStyle = "#fbbf24"
      ctx.fillRect(x, y, w, 15)
    } else {
      // Corpo
      ctx.fillStyle = "#10b981"
      ctx.fillRect(x + 5, y + 20, w - 10, h - 30)

      // Cabeça
      ctx.fillStyle = "#fcd34d"
      ctx.beginPath()
      ctx.arc(x + w / 2, y + 12, 12, 0, Math.PI * 2)
      ctx.fill()

      // Capacete
      ctx.fillStyle = "#fbbf24"
      ctx.beginPath()
      ctx.arc(x + w / 2, y + 8, 14, Math.PI, 0)
      ctx.fill()

      // Pernas (animadas)
      ctx.fillStyle = "#064e3b"
      const legOffset = Math.sin(state.distance * 0.5) * 5
      ctx.fillRect(x + 8, y + h - 15, 8, 15)
      ctx.fillRect(x + w - 16, y + h - 15 + (player.isJumping ? 0 : legOffset), 8, 15)

      // Picareta nas costas
      ctx.strokeStyle = "#78716c"
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x + w - 5, y + 25)
      ctx.lineTo(x + w + 10, y + 10)
      ctx.stroke()
      ctx.fillStyle = "#a1a1aa"
      ctx.fillRect(x + w + 5, y + 5, 12, 8)
    }
  }

  function jump() {
    if (!player.isJumping && gameRunning) {
      player.velocityY = JUMP_FORCE
      player.isJumping = true
      player.isDucking = false
      player.height = player.normalHeight
      playJumpSound()
    }
  }

  function duck(isDucking) {
    if (!player.isJumping && gameRunning) {
      player.isDucking = isDucking
    }
  }

  async function victory() {
    if (resultSubmitted) return
    resultSubmitted = true

    gameRunning = false
    if (animationId) cancelAnimationFrame(animationId)

    playVictorySound()

    // Salvar recompensa
    try {
      await fetch("/api/jogos/recompensa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jogo: "crypto-runner",
          moeda: "mrn",
          quantidade: 0.0001,
        }),
      })

      if (typeof CoinBalances !== "undefined") {
        CoinBalances.atualizarDoServidor()
      }
    } catch (error) {
      console.error("Erro ao salvar recompensa:", error)
    }

    // Mostrar modal
    document.getElementById("runner-final-coins").textContent = state.coins
    document.getElementById("runner-final-distance").textContent = Math.floor(state.distance) + "m"
    document.getElementById("runner-victory-modal").classList.remove("hidden")
  }

  function gameOver() {
    if (resultSubmitted) return
    resultSubmitted = true

    gameRunning = false
    if (animationId) cancelAnimationFrame(animationId)

    playHitSound()

    // Registrar derrota
    fetch("/api/jogos/derrota", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jogo: "crypto-runner" }),
    }).catch((err) => console.error("Erro ao registrar derrota:", err))

    // Mostrar modal
    document.getElementById("runner-lost-coins").textContent = state.coins
    document.getElementById("runner-lost-distance").textContent = Math.floor(state.distance) + "m"
    document.getElementById("runner-gameover-modal").classList.remove("hidden")
  }

  // Fullscreen
  function toggleFullscreen() {
    const container = document.getElementById("runner-game-container")
    const exitBtn = document.getElementById("runner-exit-fullscreen")

    if (!isFullscreen) {
      container.classList.add("fixed", "inset-0", "z-50", "bg-zinc-950")
      canvas.width = Math.min(800, window.innerWidth - 40)
      canvas.height = Math.min(400, window.innerHeight - 200)
      exitBtn.classList.remove("hidden")
      isFullscreen = true
    } else {
      container.classList.remove("fixed", "inset-0", "z-50", "bg-zinc-950")
      canvas.width = originalCanvasSize.width
      canvas.height = originalCanvasSize.height
      exitBtn.classList.add("hidden")
      isFullscreen = false
    }

    // Reposicionar jogador
    player.y = canvas.height - GROUND_HEIGHT - player.height
  }

  // Event listeners
  function setupControls() {
    // Teclado
    document.addEventListener("keydown", (e) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault()
        jump()
      }
      if (e.code === "ArrowDown") {
        e.preventDefault()
        duck(true)
      }
    })

    document.addEventListener("keyup", (e) => {
      if (e.code === "ArrowDown") {
        duck(false)
      }
    })

    // Botões
    document.getElementById("runner-start-btn")?.addEventListener("click", startGame)
    document.getElementById("runner-fullscreen-btn")?.addEventListener("click", toggleFullscreen)
    document.getElementById("runner-exit-fullscreen")?.addEventListener("click", toggleFullscreen)
    document.getElementById("runner-retry-btn")?.addEventListener("click", startGame)

    // Controles mobile
    document.getElementById("runner-jump-btn")?.addEventListener("touchstart", (e) => {
      e.preventDefault()
      jump()
    })

    document.getElementById("runner-duck-btn")?.addEventListener("touchstart", (e) => {
      e.preventDefault()
      duck(true)
    })

    document.getElementById("runner-duck-btn")?.addEventListener("touchend", (e) => {
      e.preventDefault()
      duck(false)
    })

    // Touch no canvas para pular
    const canvasEl = document.getElementById("runner-canvas")
    let touchStartY = 0

    canvasEl?.addEventListener("touchstart", (e) => {
      e.preventDefault()
      touchStartY = e.touches[0].clientY
    })

    canvasEl?.addEventListener("touchend", (e) => {
      e.preventDefault()
      const touchEndY = e.changedTouches[0].clientY
      const diff = touchStartY - touchEndY

      if (diff > 30) {
        // Swipe up - pular
        jump()
      } else if (diff < -30) {
        // Swipe down - abaixar temporariamente
        duck(true)
        setTimeout(() => duck(false), 500)
      } else {
        // Tap - pular
        jump()
      }
    })
  }

  // Init
  function init() {
    loadCoinImages()
    setupControls()
    checkCanPlay()
  }

  // Expose
  window.JogoRunner = { init }

  // Auto init
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init)
  } else {
    init()
  }
})()
