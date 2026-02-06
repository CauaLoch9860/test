const JogoBreakout = {
  canvas: null,
  ctx: null,
  animationId: null,
  timerInterval: null,
  cooldownInterval: null,
  resultSubmitted: false,

  // Configurações
  GAME_TIME: 90,
  REWARD_AMOUNT: 0.0001,
  GAME_ID: "breakout-crypto",

  coinImages: [],
  coinPaths: [
    "/images/coins/btc.svg",
    "/images/coins/ltc.svg",
    "/images/coins/doge.svg",
    "/images/coins/xmr.svg",
    "/images/coins/kas.svg",
    "/images/coins/flux.svg",
    "/images/coins/rvn.svg",
    "/images/coins/ergo.svg",
  ],

  sounds: {
    hit: null,
    powerup: null,
    lose: null,
  },

  // Estado
  state: {
    timeRemaining: 90,
    lives: 3,
    blocksRemaining: 0,
    blocksDestroyed: 0,
    isPlaying: false,
    isFullscreen: false,
    gameStarted: false,
    paddleFlashing: false,
  },

  canvasMessage: {
    text: "",
    opacity: 0,
    timer: null,
  },

  // Paddle
  paddle: {
    width: 120,
    height: 16,
    x: 0,
    y: 0,
    speed: 8,
    movingLeft: false,
    movingRight: false,
  },

  balls: [],
  ballConfig: {
    radius: 10,
    baseSpeed: 4,
  },

  // Blocos
  blocks: [],
  BLOCK_ROWS: 5,
  BLOCK_COLS: 8,
  BLOCK_HEIGHT: 35,
  BLOCK_PADDING: 6,
  
  // --- IMPORTANTE: Aumentado para 100 para dar espaço ao HUD flutuante ---
  BLOCK_TOP: 100, 

  init() {
    this.canvas = document.getElementById("breakout-canvas")
    if (!this.canvas) return

    this.ctx = this.canvas.getContext("2d")
    
    // Aguarda o layout Flexbox renderizar antes de calcular tamanho
    setTimeout(() => this.adjustCanvasForMobile(), 50)
    
    this.loadCoinImages()
    this.initSounds()
    this.setupControls()
    this.checkCanPlay()
    
    // Listener de redimensionamento da janela
    window.addEventListener('resize', () => {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => this.adjustCanvasForMobile(), 100);
    })
  },

  adjustCanvasForMobile() {
    if (!this.canvas) return
    
    const isMobile = window.innerWidth < 768 
    
    if (isMobile) {
      // Mobile: usa quase toda largura disponível
      const maxWidth = window.innerWidth - 16 // margem de 16px total
      const maxHeight = window.innerHeight * 0.6 // 60% da altura da viewport
      
      // Mantém proporção original 500:600
      const gameW = 500
      const gameH = 600
      
      // Escala para caber na tela mantendo proporção
      const scale = Math.min(
        maxWidth / gameW,
        maxHeight / gameH
      )
      
      this.canvas.style.width = `${gameW * scale}px`
      this.canvas.style.height = `${gameH * scale}px`
      this.canvas.style.display = 'block'
      
    } else {
      // Desktop
      this.canvas.style.width = '500px'
      this.canvas.style.height = '600px'
    }
  },

  initSounds() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      this.audioCtx = new AudioContext()
    } catch (e) {
      console.log("Audio não suportado")
    }
  },

  playSound(type) {
    if (!this.audioCtx) return

    const oscillator = this.audioCtx.createOscillator()
    const gainNode = this.audioCtx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.audioCtx.destination)

    if (type === "hit") {
      oscillator.frequency.value = 520
      gainNode.gain.value = 0.1
      oscillator.type = "square"
      oscillator.start()
      oscillator.stop(this.audioCtx.currentTime + 0.05)
    } else if (type === "powerup") {
      oscillator.frequency.value = 880
      gainNode.gain.value = 0.15
      oscillator.type = "sine"
      oscillator.start()
      oscillator.frequency.linearRampToValueAtTime(1320, this.audioCtx.currentTime + 0.15)
      oscillator.stop(this.audioCtx.currentTime + 0.2)
    } else if (type === "lose") {
      oscillator.frequency.value = 200
      gainNode.gain.value = 0.15
      oscillator.type = "sawtooth"
      oscillator.start()
      oscillator.frequency.linearRampToValueAtTime(100, this.audioCtx.currentTime + 0.3)
      oscillator.stop(this.audioCtx.currentTime + 0.3)
    }
  },

  loadCoinImages() {
    this.coinImages = []
    this.coinPaths.forEach((path) => {
      const img = new Image()
      img.src = path
      this.coinImages.push(img)
    })
  },

  setupControls() {
    // 1. Teclado (Desktop)
    document.addEventListener("keydown", (e) => {
      if (!this.state.isPlaying) return
      if (e.key === "ArrowLeft" || e.key === "a") this.paddle.movingLeft = true
      if (e.key === "ArrowRight" || e.key === "d") this.paddle.movingRight = true
    })

    document.addEventListener("keyup", (e) => {
      if (e.key === "ArrowLeft" || e.key === "a") this.paddle.movingLeft = false
      if (e.key === "ArrowRight" || e.key === "d") this.paddle.movingRight = false
    })

    // 2. Mouse (Desktop)
    this.canvas?.addEventListener("mousemove", (e) => {
      if (!this.state.isPlaying) return
      const rect = this.canvas.getBoundingClientRect()
      
      const scaleX = this.canvas.width / rect.width 
      const mouseX = (e.clientX - rect.left) * scaleX
      
      this.paddle.x = mouseX - this.paddle.width / 2
      this.clampPaddle()
    })

    // 3. Touch GLOBAL (Mobile - Arrastar em qualquer lugar)
    const handleGlobalTouch = (e) => {
      if (!this.state.isPlaying) return
      
      // Se tocar em botões (ex: sair) ou modais, não move o paddle
      const target = e.target;
      if (target.closest('button') || target.closest('#victory-modal') || target.closest('#defeat-modal')) {
        return;
      }

      // Impede scroll da tela ("puxar para atualizar") enquanto joga
      if(e.cancelable && target.closest('#game-screen')) {
         e.preventDefault(); 
      }
      
      const rect = this.canvas.getBoundingClientRect()
      
      // Só calcula movimento se o canvas estiver visível
      if (rect.width > 0) {
         const touch = e.touches[0];
         
         // Lógica relativa: calcula onde o dedo está em relação à borda esquerda do canvas
         // Funciona mesmo se o dedo estiver fora da área do canvas (no footer ou header)
         const touchX = touch.clientX - rect.left
         
         // Converte para a escala interna (500px)
         const scaleX = this.canvas.width / rect.width
         
         // Move o paddle
         this.paddle.x = (touchX * scaleX) - this.paddle.width / 2
         this.clampPaddle()
      }
    }

    // Ouve toques na janela inteira
    document.addEventListener("touchmove", handleGlobalTouch, { passive: false })
    document.addEventListener("touchstart", handleGlobalTouch, { passive: false })

    // Botões de ação
    document.getElementById("start-btn")?.addEventListener("click", () => this.startGame())
    document.getElementById("exit-fullscreen-btn")?.addEventListener("click", () => this.exitFullscreen())
  },

  clampPaddle() {
    if (this.paddle.x < 0) this.paddle.x = 0
    if (this.paddle.x + this.paddle.width > this.canvas.width) {
      this.paddle.x = this.canvas.width - this.paddle.width
    }
  },

  async checkCanPlay() {
    this.showScreen("loading")
    try {
      const response = await fetch(`/api/jogos/pode-jogar/${this.GAME_ID}`)
      const data = await response.json()
      if (data.podeJogar) {
        this.showScreen("start")
      } else {
        this.showBlockedScreen(data.tempoRestante)
      }
    } catch (error) {
      this.showScreen("start")
    }
  },

  showScreen(screen) {
    ;["start", "loading", "blocked", "game"].forEach((s) => {
      const el = document.getElementById(`${s}-screen`)
      if (el) el.classList.add("hidden")
    })
    
    // Lógica para garantir display flex no container do jogo
    const container = document.getElementById("game-screen")
    if (screen === 'game' && container) {
        container.classList.remove("hidden")
        container.classList.add("flex")
        setTimeout(() => this.adjustCanvasForMobile(), 10)
    } else {
        const target = document.getElementById(`${screen}-screen`)
        if (target) target.classList.remove("hidden")
    }
  },

  showBlockedScreen(tempoRestante) {
    this.showScreen("blocked")
    if (this.cooldownInterval) clearInterval(this.cooldownInterval)

    let remaining = tempoRestante
    const update = () => {
      const h = Math.floor(remaining / 3600000)
      const m = Math.floor((remaining % 3600000) / 60000)
      const s = Math.floor((remaining % 60000) / 1000)
      const el = document.getElementById("cooldown-timer")
      if (el)
        el.textContent = `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
      remaining -= 1000
      if (remaining <= 0) {
        clearInterval(this.cooldownInterval)
        this.showScreen("start")
      }
    }
    update()
    this.cooldownInterval = setInterval(update, 1000)
  },

  // Mantido para compatibilidade, mas o CSS agora controla o "fullscreen" no mobile
  toggleFullscreen() {},
  exitFullscreen() {},

  async startGame() {
    // Mostra a tela do jogo
    this.showScreen("game")
    
    this.state.gameStarted = true
    this.state.isPlaying = false // Começa pausado durante countdown
    this.resultSubmitted = false 

    this.state.timeRemaining = this.GAME_TIME 
    this.state.lives = 3 
    this.state.blocksDestroyed = 0 
    this.paddle.width = 120
    this.canvasMessage = { text: "", opacity: 0, timer: null } 

    this.createBlocks()
    this.resetPositions()

    this.balls = []
    this.addBall()

    this.updateUI()
    this.adjustCanvasForMobile()
    
    // Scroll suave para mostrar o paddle em mobile
    if (window.innerWidth < 768) {
      await new Promise(resolve => {
        setTimeout(() => {
          window.scrollTo({ top: 100, behavior: 'smooth' })
          resolve()
        }, 100)
      })
    }
    
    // Countdown 3, 2, 1, GO!
    await this.showCountdown()
    
    // Inicia o jogo
    this.state.isPlaying = true
    this.startTimer()
    this.gameLoop()

    window.addEventListener("beforeunload", this.handleAbandon.bind(this))
  },
  
  async showCountdown() {
    const numbers = ['3', '2', '1', 'GO!']
    
    for (const num of numbers) {
      this.countdownText = num
      this.draw() // Renderiza o countdown na tela
      await new Promise(resolve => setTimeout(resolve, 800))
    }
    
    this.countdownText = null
  },

  handleAbandon() {
    if (this.state.isPlaying && !this.resultSubmitted) {
      navigator.sendBeacon("/api/jogos/abandonado", JSON.stringify({ jogo: this.GAME_ID }))
    }
  },

  addBall() {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.5 
    this.balls.push({
      x: this.canvas.width / 2,
      y: this.paddle.y - this.ballConfig.radius - 5,
      radius: this.ballConfig.radius,
      speedX: Math.cos(angle) * this.ballConfig.baseSpeed,
      speedY: Math.sin(angle) * this.ballConfig.baseSpeed,
    })
  },

  createBlocks() {
    this.blocks = []
    const blockWidth = (this.canvas.width - (this.BLOCK_COLS + 1) * this.BLOCK_PADDING) / this.BLOCK_COLS

    for (let row = 0; row < this.BLOCK_ROWS; row++) {
      for (let col = 0; col < this.BLOCK_COLS; col++) {
        const coinIndex = (row * this.BLOCK_COLS + col) % this.coinImages.length
        this.blocks.push({
          x: this.BLOCK_PADDING + col * (blockWidth + this.BLOCK_PADDING),
          y: this.BLOCK_TOP + row * (this.BLOCK_HEIGHT + this.BLOCK_PADDING),
          width: blockWidth,
          height: this.BLOCK_HEIGHT,
          alive: true,
          coinImage: this.coinImages[coinIndex],
        })
      }
    }
    this.state.blocksRemaining = this.blocks.length
  },

  resetPositions() {
    this.paddle.x = (this.canvas.width - this.paddle.width) / 2
    this.paddle.y = this.canvas.height - 50
  },

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval)
    this.timerInterval = setInterval(() => {
      this.state.timeRemaining--
      this.updateUI()

      if (this.state.timeRemaining % 15 === 0 && this.state.timeRemaining < 75) {
        this.balls.forEach((ball) => {
          const currentSpeed = Math.sqrt(ball.speedX ** 2 + ball.speedY ** 2)
          if (currentSpeed < 9) {
            ball.speedX *= 1.15
            ball.speedY *= 1.15
            this.showCanvasMessage("VELOCIDADE+")
            this.playSound("powerup")
          }
        })
      }

      if (this.state.timeRemaining === 60 && this.balls.length < 2) {
        this.addBall()
        this.showCanvasMessage("+1 BOLA!")
        this.playSound("powerup")
      }
      if (this.state.timeRemaining === 30 && this.balls.length < 3) {
        this.addBall()
        this.showCanvasMessage("+1 BOLA!")
        this.playSound("powerup")
      }

      if (this.state.timeRemaining <= 0) this.gameOver("time")
    }, 1000)
  },

  showCanvasMessage(text) {
    if (this.canvasMessage.timer) clearTimeout(this.canvasMessage.timer)

    this.canvasMessage.text = text
    this.canvasMessage.opacity = 1

    this.canvasMessage.timer = setTimeout(() => {
      this.canvasMessage.opacity = 0
    }, 1500)
  },

  flashPaddle() {
    this.state.paddleFlashing = true
    let flashes = 0
    const flashInterval = setInterval(() => {
      flashes++
      this.state.paddleFlashing = flashes % 2 === 0
      if (flashes >= 6) {
        clearInterval(flashInterval)
        this.state.paddleFlashing = false
      }
    }, 100)
  },

  showPowerUp(text) {
    this.showCanvasMessage(text)
  },

  gameLoop() {
    if (!this.state.isPlaying) return

    this.update()
    this.draw()
    this.animationId = requestAnimationFrame(() => this.gameLoop())
  },

  update() {
    // Mover paddle
    if (this.paddle.movingLeft) this.paddle.x -= this.paddle.speed
    if (this.paddle.movingRight) this.paddle.x += this.paddle.speed
    this.clampPaddle()

    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i]

      ball.x += ball.speedX
      ball.y += ball.speedY

      // Paredes
      if (ball.x - ball.radius < 0) {
        ball.x = ball.radius
        ball.speedX *= -1
      }
      if (ball.x + ball.radius > this.canvas.width) {
        ball.x = this.canvas.width - ball.radius
        ball.speedX *= -1
      }
      // Teto
      if (ball.y - ball.radius < 0) {
        ball.y = ball.radius
        ball.speedY *= -1
      }

      // Perdeu bola
      if (ball.y + ball.radius > this.canvas.height) {
        this.balls.splice(i, 1)
        this.playSound("lose")
        if (this.balls.length === 0) {
          this.loseLife()
        }
        continue
      }

      // Colisão Paddle
      if (
        ball.y + ball.radius > this.paddle.y &&
        ball.y - ball.radius < this.paddle.y + this.paddle.height &&
        ball.x > this.paddle.x &&
        ball.x < this.paddle.x + this.paddle.width
      ) {
        const hitPos = (ball.x - (this.paddle.x + this.paddle.width / 2)) / this.paddle.width
        const speed = Math.sqrt(ball.speedX ** 2 + ball.speedY ** 2)
        const angle = (hitPos * Math.PI) / 3

        ball.speedX = Math.sin(angle) * speed
        ball.speedY = -Math.abs(Math.cos(angle) * speed)
        ball.y = this.paddle.y - ball.radius
        this.playSound("hit")
      }

      // Colisão Blocos
      for (const block of this.blocks) {
        if (!block.alive) continue

        if (
          ball.x + ball.radius > block.x &&
          ball.x - ball.radius < block.x + block.width &&
          ball.y + ball.radius > block.y &&
          ball.y - ball.radius < block.y + block.height
        ) {
          block.alive = false
          this.state.blocksRemaining--
          this.state.blocksDestroyed++
          this.playSound("hit")

          const overlapLeft = ball.x + ball.radius - block.x
          const overlapRight = block.x + block.width - (ball.x - ball.radius)
          const overlapTop = ball.y + ball.radius - block.y
          const overlapBottom = block.y + block.height - (ball.y - ball.radius)

          const minOverlapX = Math.min(overlapLeft, overlapRight)
          const minOverlapY = Math.min(overlapTop, overlapBottom)

          if (minOverlapX < minOverlapY) {
            ball.speedX *= -1
          } else {
            ball.speedY *= -1
          }

          if (this.state.blocksDestroyed === 10) {
            this.paddle.width = Math.min(this.paddle.width + 30, 200)
            this.showCanvasMessage("BASTÃO +")
            this.flashPaddle()
            this.playSound("powerup")
          }
          if (this.state.blocksDestroyed === 20) {
            this.paddle.width = Math.min(this.paddle.width + 30, 200)
            this.showCanvasMessage("BASTÃO ++")
            this.flashPaddle()
            this.playSound("powerup")
          }

          const currentSpeed = Math.sqrt(ball.speedX ** 2 + ball.speedY ** 2)
          if (currentSpeed < 8) {
            ball.speedX *= 1.01
            ball.speedY *= 1.01
          }

          this.updateUI()

          if (this.state.blocksRemaining <= 0) {
            this.victory()
          }
          break
        }
      }
    }
  },

  drawStats() {
    const padding = 10
    const fontSize = 14
    this.ctx.font = `bold ${fontSize}px Arial`
    this.ctx.textAlign = 'left'
    this.ctx.textBaseline = 'top'
    
    // Background semi-transparente para os stats
    this.ctx.fillStyle = 'rgba(24, 24, 27, 0.8)'
    this.ctx.fillRect(0, 0, this.canvas.width, 35)
    
    let xPos = padding
    
    // Blocos
    this.ctx.fillStyle = '#a1a1aa'
    this.ctx.fillText('Blocos:', xPos, padding)
    xPos += this.ctx.measureText('Blocos:').width + 5
    this.ctx.fillStyle = '#ffffff'
    this.ctx.fillText(this.blocks.filter(b => b.alive).length, xPos, padding)
    xPos += this.ctx.measureText(this.blocks.filter(b => b.alive).length.toString()).width + 15
    
    // Bolas
    this.ctx.fillStyle = '#a1a1aa'
    this.ctx.fillText('Bolas:', xPos, padding)
    xPos += this.ctx.measureText('Bolas:').width + 5
    this.ctx.fillStyle = '#fbbf24'
    this.ctx.fillText(this.balls.length, xPos, padding)
    xPos += this.ctx.measureText(this.balls.length.toString()).width + 15
    
    // Vidas (corações)
    const hearts = '❤'.repeat(this.state.lives)
    this.ctx.fillStyle = '#ef4444'
    this.ctx.fillText(hearts, xPos, padding)
    xPos += this.ctx.measureText(hearts).width + 15
    
    // Tempo (alinhado à direita)
    this.ctx.textAlign = 'right'
    this.ctx.fillStyle = '#a1a1aa'
    const timeText = `Tempo: `
    const timeX = this.canvas.width - padding
    this.ctx.fillText(timeText, timeX, padding)
    this.ctx.fillStyle = '#10b981'
    const timeValue = this.state.timeRemaining.toString()
    this.ctx.fillText(timeValue, timeX, padding)
    
    this.ctx.textAlign = 'left' // reseta
  },

  draw() {
    this.ctx.fillStyle = "#18181b"
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    // Renderiza stats no topo do canvas
    this.drawStats()

    for (const block of this.blocks) {
      if (!block.alive) continue

      this.ctx.fillStyle = "#3f3f46"
      this.ctx.beginPath()
      this.ctx.roundRect(block.x, block.y, block.width, block.height, 6)
      this.ctx.fill()

      this.ctx.strokeStyle = "#52525b"
      this.ctx.lineWidth = 2
      this.ctx.stroke()

      if (block.coinImage && block.coinImage.complete) {
        const imgSize = Math.min(block.width, block.height) - 8
        const imgX = block.x + (block.width - imgSize) / 2
        const imgY = block.y + (block.height - imgSize) / 2
        this.ctx.drawImage(block.coinImage, imgX, imgY, imgSize, imgSize)
      }
    }

    let paddleColor1 = "#34d399"
    let paddleColor2 = "#10b981"
    if (this.state.paddleFlashing) {
      paddleColor1 = "#fbbf24"
      paddleColor2 = "#f59e0b"
    }

    const paddleGrad = this.ctx.createLinearGradient(
      this.paddle.x,
      this.paddle.y,
      this.paddle.x,
      this.paddle.y + this.paddle.height,
    )
    paddleGrad.addColorStop(0, paddleColor1)
    paddleGrad.addColorStop(1, paddleColor2)
    this.ctx.fillStyle = paddleGrad
    this.ctx.beginPath()
    this.ctx.roundRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height, 8)
    this.ctx.fill()

    for (const ball of this.balls) {
      this.ctx.fillStyle = "rgba(251, 191, 36, 0.3)"
      this.ctx.beginPath()
      this.ctx.arc(ball.x + 2, ball.y + 2, ball.radius, 0, Math.PI * 2)
      this.ctx.fill()

      const ballGrad = this.ctx.createRadialGradient(ball.x - 3, ball.y - 3, 0, ball.x, ball.y, ball.radius)
      ballGrad.addColorStop(0, "#fef3c7")
      ballGrad.addColorStop(0.5, "#fbbf24")
      ballGrad.addColorStop(1, "#f59e0b")
      this.ctx.fillStyle = ballGrad
      this.ctx.beginPath()
      this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2)
      this.ctx.fill()
    }

    if (this.canvasMessage.opacity > 0) {
      this.ctx.save()
      this.ctx.globalAlpha = this.canvasMessage.opacity
      this.ctx.fillStyle = "#fbbf24"
      this.ctx.font = "bold 36px Arial"
      this.ctx.textAlign = "center"
      this.ctx.textBaseline = "middle"

      this.ctx.shadowColor = "rgba(0,0,0,0.5)"
      this.ctx.shadowBlur = 10
      this.ctx.shadowOffsetX = 2
      this.ctx.shadowOffsetY = 2

      this.ctx.fillText(this.canvasMessage.text, this.canvas.width / 2, this.canvas.height / 2)
      this.ctx.restore()

      if (this.canvasMessage.opacity > 0) {
        this.canvasMessage.opacity -= 0.02
      }
    }
    
    // Renderiza countdown
    if (this.countdownText) {
      this.ctx.fillStyle = "rgba(0, 0, 0, 0.7)"
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
      
      this.ctx.fillStyle = "#10b981"
      this.ctx.font = "bold 72px Arial"
      this.ctx.textAlign = "center"
      this.ctx.textBaseline = "middle"
      this.ctx.fillText(this.countdownText, this.canvas.width / 2, this.canvas.height / 2)
    }
  },

  loseLife() {
    this.state.lives--
    this.updateUI()

    if (this.state.lives <= 0) {
      this.gameOver("lives")
    } else {
      this.balls = []
      this.addBall()
    }
  },

  updateUI() {
    const blocksEl = document.getElementById("blocks-count")
    const livesEl = document.getElementById("lives-display")
    const timeEl = document.getElementById("time-remaining")
    const ballsEl = document.getElementById("balls-count")

    if (blocksEl) blocksEl.textContent = this.state.blocksRemaining
    if (livesEl) livesEl.textContent = "❤".repeat(this.state.lives) + "🖤".repeat(3 - this.state.lives)
    if (ballsEl) ballsEl.textContent = this.balls.length
    if (timeEl) {
      timeEl.textContent = this.state.timeRemaining
      timeEl.className =
        this.state.timeRemaining <= 10 ? "text-red-400 font-bold ml-1 text-2xl" : "text-emerald-400 font-bold ml-1 text-2xl"
    }
  },

  async victory() {
    if (this.resultSubmitted) return
    this.resultSubmitted = true

    this.stopGame()

    try {
      const response = await fetch("/api/jogos/recompensa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jogo: this.GAME_ID,
          resultado: "vitoria",
        }),
      })

      const data = await response.json()

      const rewardContainer = document.getElementById("breakout-reward-container")
      if (rewardContainer && data.success) {
        let rewardHTML = '<p class="text-sm text-zinc-400 mb-2">Recompensa:</p>'

        if (data.tipo === "moeda") {
          rewardHTML += `
            <div class="flex items-center justify-center gap-2">
              <img src="/images/coins/mine.png" alt="MRN" class="w-8 h-8" />
              <span class="text-sm font-semibold text-emerald-400">+${data.quantidade} MINEROOM | +${data.pontos} Pontos</span>
            </div>
          `
        } else if (data.tipo === "item") {
          rewardHTML += `
            <div class="flex items-center justify-center gap-2">
              <img src="/${data.itemImagem}" alt="${data.itemNome}" class="w-8 h-8" />
              <span class="text-sm font-semibold text-emerald-400">${data.itemNome} | +${data.pontos} Pontos</span>
            </div>
          `
        }

        rewardContainer.innerHTML = rewardHTML
      } else {
        const rewardContainer = document.getElementById("breakout-reward-container")
        if (rewardContainer) {
          rewardContainer.innerHTML = '<span class="text-red-400 text-sm">Erro ao carregar recompensa</span>'
        }
      }

      document.getElementById("victory-modal")?.classList.remove("hidden")
    } catch (error) {
      console.error("Erro ao registrar vitória:", error)
      const rewardContainer = document.getElementById("breakout-reward-container")
      if (rewardContainer) {
        rewardContainer.innerHTML = '<span class="text-red-400 text-sm">Erro ao processar recompensa</span>'
      }
      document.getElementById("victory-modal")?.classList.remove("hidden")
    }
  },

  gameOver(reason) {
    if (this.resultSubmitted) return
    this.resultSubmitted = true

    this.stopGame()

    fetch("/api/jogos/derrota", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jogo: this.GAME_ID }),
    }).catch((err) => console.error("Erro ao registrar derrota:", err))

    const titleEl = document.getElementById("defeat-title")
    const msgEl = document.getElementById("defeat-message")

    if (reason === "time") {
      if (titleEl) titleEl.textContent = "Tempo Esgotado!"
      if (msgEl) msgEl.textContent = "O tempo acabou antes de quebrar todos os blocos."
    } else {
      if (titleEl) titleEl.textContent = "Game Over!"
      if (msgEl) msgEl.textContent = "Você perdeu todas as vidas."
    }

    document.getElementById("defeat-modal")?.classList.remove("hidden")
  },

  stopGame() {
    this.state.isPlaying = false
    if (this.animationId) cancelAnimationFrame(this.animationId)
    if (this.timerInterval) clearInterval(this.timerInterval)
  },

  restart() {
    document.getElementById("defeat-modal")?.classList.add("hidden")
    document.getElementById("victory-modal")?.classList.add("hidden")
    this.startGame()
  },

  cleanup() {
    this.stopGame()
    if (this.cooldownInterval) clearInterval(this.cooldownInterval)
    this.state.gameStarted = false
  },
}

window.JogoBreakout = JogoBreakout

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => JogoBreakout.init())
} else {
  JogoBreakout.init()
}
