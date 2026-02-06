const JogoInvaders = {
  canvas: null,
  ctx: null,
  gameLoop: null,
  timerInterval: null,
  isFullscreen: false,
  countdownInterval: null,
  audioCtx: null,

  // Estado do jogo
  state: {
    running: false,
    time: 60,
    score: 0,
    lives: 3,
    won: false,
  },

  resultSubmitted: false,

  // Jogador (nave)
  player: {
    x: 0,
    y: 0,
    width: 50,
    height: 40,
    speed: 8,
    movingLeft: false,
    movingRight: false,
  },

  // Projéteis do jogador
  bullets: [],
  bulletSpeed: 10,
  lastShot: 0,
  shotCooldown: 200,

  // Inimigos (vírus)
  enemies: [],
  enemyBullets: [],
  enemySpeed: 1,
  enemyDirection: 1,
  enemyDropAmount: 20,
  lastEnemyShot: 0,
  enemyShotCooldown: 1500,

  // Moedas coletáveis
  coins: [],
  coinImages: [],

  // Power-ups
  powerups: [],

  init() {
    this.checkCanPlay()
  },

  async checkCanPlay() {
    const loadingScreen = document.getElementById("loading-screen")
    const blockedScreen = document.getElementById("blocked-screen")
    const startScreen = document.getElementById("start-screen")

    try {
      const response = await fetch("/api/jogos/pode-jogar/space-invaders")
      const data = await response.json()

      loadingScreen.classList.add("hidden")

      if (data.podeJogar) {
        startScreen.classList.remove("hidden")
        this.preloadAssets()
      } else {
        blockedScreen.classList.remove("hidden")
        this.startCountdown(data.tempoRestante)
      }
    } catch (error) {
      console.error("Erro ao verificar status:", error)
      loadingScreen.classList.add("hidden")
      startScreen.classList.remove("hidden")
      this.preloadAssets()
    }
  },

  startCountdown(tempoRestante) {
    const timerEl = document.getElementById("countdown-timer")
    let remaining = tempoRestante

    const updateTimer = () => {
      const hours = Math.floor(remaining / (1000 * 60 * 60))
      const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60))
      const seconds = Math.floor((remaining % (1000 * 60)) / 1000)
      timerEl.textContent = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    }

    updateTimer()
    this.countdownInterval = setInterval(() => {
      remaining -= 1000
      if (remaining <= 0) {
        clearInterval(this.countdownInterval)
        location.reload()
        return
      }
      updateTimer()
    }, 1000)
  },

  preloadAssets() {
    // Carregar imagens das moedas
    const coinPaths = [
      "/images/coins/btc.svg",
      "/images/coins/ltc.svg",
      "/images/coins/doge.svg",
      "/images/coins/kas.svg",
      "/images/coins/flux.svg",
      "/images/coins/mine.png",
    ]

    coinPaths.forEach((path) => {
      const img = new Image()
      img.src = path
      this.coinImages.push(img)
    })
  },

  startGame() {
    document.getElementById("start-screen").classList.add("hidden")
    document.getElementById("game-screen").classList.remove("hidden")

    this.canvas = document.getElementById("invaders-canvas")
    this.ctx = this.canvas.getContext("2d")

    this.resetGame()
    this.setupControls()
    this.spawnEnemies()

    this.state.running = true
    this.resultSubmitted = false

    this.gameLoop = requestAnimationFrame(() => this.update())
    this.startTimer()

    window.addEventListener("beforeunload", this.handleAbandon.bind(this))
  },

  handleAbandon() {
    if (this.state.running && !this.resultSubmitted) {
      navigator.sendBeacon("/api/jogos/abandonado", JSON.stringify({ jogo: "space-invaders" }))
    }
  },

  resetGame() {
    this.state = {
      running: false,
      time: 60,
      score: 0,
      lives: 3,
      won: false,
    }

    this.player.x = this.canvas.width / 2 - this.player.width / 2
    this.player.y = this.canvas.height - this.player.height - 20
    this.player.movingLeft = false
    this.player.movingRight = false

    this.bullets = []
    this.enemies = []
    this.enemyBullets = []
    this.coins = []
    this.powerups = []
    this.enemySpeed = 1
    this.enemyDirection = 1

    this.updateLivesDisplay()
    document.getElementById("game-score").textContent = "0"
    document.getElementById("game-timer").textContent = "60"
    document.getElementById("game-timer").classList.remove("text-red-500")
    document.getElementById("game-timer").classList.add("text-emerald-400")
  },

  spawnEnemies() {
    const rows = 4
    const cols = 8
    const enemyWidth = 40
    const enemyHeight = 30
    const padding = 10
    const startX = (this.canvas.width - cols * (enemyWidth + padding)) / 2
    const startY = 50

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        this.enemies.push({
          x: startX + col * (enemyWidth + padding),
          y: startY + row * (enemyHeight + padding),
          width: enemyWidth,
          height: enemyHeight,
          type: row, // Diferentes tipos por linha
        })
      }
    }
  },

  setupControls() {
    // Teclado
    document.addEventListener("keydown", (e) => this.handleKeyDown(e))
    document.addEventListener("keyup", (e) => this.handleKeyUp(e))

    // Botões mobile
    const btnLeft = document.getElementById("btn-left")
    const btnRight = document.getElementById("btn-right")
    const btnFire = document.getElementById("btn-fire")

    if (btnLeft) {
      btnLeft.addEventListener("touchstart", (e) => {
        e.preventDefault()
        this.player.movingLeft = true
      })
      btnLeft.addEventListener("touchend", (e) => {
        e.preventDefault()
        this.player.movingLeft = false
      })
      btnLeft.addEventListener("mousedown", () => (this.player.movingLeft = true))
      btnLeft.addEventListener("mouseup", () => (this.player.movingLeft = false))
      btnLeft.addEventListener("mouseleave", () => (this.player.movingLeft = false))
    }

    if (btnRight) {
      btnRight.addEventListener("touchstart", (e) => {
        e.preventDefault()
        this.player.movingRight = true
      })
      btnRight.addEventListener("touchend", (e) => {
        e.preventDefault()
        this.player.movingRight = false
      })
      btnRight.addEventListener("mousedown", () => (this.player.movingRight = true))
      btnRight.addEventListener("mouseup", () => (this.player.movingRight = false))
      btnRight.addEventListener("mouseleave", () => (this.player.movingRight = false))
    }

    if (btnFire) {
      btnFire.addEventListener("touchstart", (e) => {
        e.preventDefault()
        this.shoot()
      })
      btnFire.addEventListener("mousedown", () => this.shoot())
    }
  },

  handleKeyDown(e) {
    if (!this.state.running) return

    switch (e.key) {
      case "ArrowLeft":
      case "a":
      case "A":
        this.player.movingLeft = true
        break
      case "ArrowRight":
      case "d":
      case "D":
        this.player.movingRight = true
        break
      case " ":
        e.preventDefault()
        this.shoot()
        break
    }
  },

  handleKeyUp(e) {
    switch (e.key) {
      case "ArrowLeft":
      case "a":
      case "A":
        this.player.movingLeft = false
        break
      case "ArrowRight":
      case "d":
      case "D":
        this.player.movingRight = false
        break
    }
  },

  shoot() {
    const now = Date.now()
    if (now - this.lastShot < this.shotCooldown) return

    this.lastShot = now
    this.bullets.push({
      x: this.player.x + this.player.width / 2 - 3,
      y: this.player.y,
      width: 6,
      height: 15,
    })

    this.playSound("shoot")
  },

  enemyShoot() {
    if (this.enemies.length === 0) return

    const now = Date.now()
    if (now - this.lastEnemyShot < this.enemyShotCooldown) return

    this.lastEnemyShot = now

    // Inimigo aleatório atira
    const shooter = this.enemies[Math.floor(Math.random() * this.enemies.length)]
    this.enemyBullets.push({
      x: shooter.x + shooter.width / 2 - 3,
      y: shooter.y + shooter.height,
      width: 6,
      height: 15,
    })
  },

  startTimer() {
    this.timerInterval = setInterval(() => {
      if (!this.state.running) return

      this.state.time--
      const timerEl = document.getElementById("game-timer")
      timerEl.textContent = this.state.time

      if (this.state.time <= 10) {
        timerEl.classList.remove("text-emerald-400")
        timerEl.classList.add("text-red-500")
      }

      // Aumentar dificuldade com o tempo
      if (this.state.time === 45) {
        this.enemySpeed = 1.5
        this.enemyShotCooldown = 1200
        this.showCenterMessage("VELOCIDADE+")
      }
      if (this.state.time === 30) {
        this.enemySpeed = 2
        this.enemyShotCooldown = 900
        this.showCenterMessage("PERIGO!")
      }
      if (this.state.time === 15) {
        this.enemySpeed = 2.5
        this.enemyShotCooldown = 600
        this.showCenterMessage("MODO DIFÍCIL!")
      }

      if (this.state.time <= 0) {
        this.victory()
      }
    }, 1000)
  },

  update() {
    if (!this.state.running) return

    this.movePlayer()
    this.moveBullets()
    this.moveEnemies()
    this.moveEnemyBullets()
    this.moveCoins()
    this.checkCollisions()
    this.enemyShoot()

    // Respawnar inimigos se todos morrerem
    if (this.enemies.length === 0) {
      this.spawnEnemies()
      this.enemySpeed += 0.3
      this.showCenterMessage("NOVA ONDA!")
    }

    this.draw()

    this.gameLoop = requestAnimationFrame(() => this.update())
  },

  movePlayer() {
    if (this.player.movingLeft) {
      this.player.x = Math.max(0, this.player.x - this.player.speed)
    }
    if (this.player.movingRight) {
      this.player.x = Math.min(this.canvas.width - this.player.width, this.player.x + this.player.speed)
    }
  },

  moveBullets() {
    this.bullets = this.bullets.filter((bullet) => {
      bullet.y -= this.bulletSpeed
      return bullet.y > -bullet.height
    })
  },

  moveEnemyBullets() {
    this.enemyBullets = this.enemyBullets.filter((bullet) => {
      bullet.y += 5
      return bullet.y < this.canvas.height
    })
  },

  moveEnemies() {
    let hitEdge = false

    this.enemies.forEach((enemy) => {
      enemy.x += this.enemySpeed * this.enemyDirection

      if (enemy.x <= 0 || enemy.x + enemy.width >= this.canvas.width) {
        hitEdge = true
      }
    })

    if (hitEdge) {
      this.enemyDirection *= -1
      this.enemies.forEach((enemy) => {
        enemy.y += this.enemyDropAmount
      })
    }

    // Verificar se inimigos chegaram na nave
    this.enemies.forEach((enemy) => {
      if (enemy.y + enemy.height >= this.player.y) {
        this.defeat("Os vírus invadiram!")
      }
    })
  },

  moveCoins() {
    this.coins = this.coins.filter((coin) => {
      coin.y += 2
      return coin.y < this.canvas.height
    })
  },

  checkCollisions() {
    // Projéteis do jogador vs inimigos
    this.bullets.forEach((bullet, bulletIndex) => {
      this.enemies.forEach((enemy, enemyIndex) => {
        if (this.collides(bullet, enemy)) {
          this.bullets.splice(bulletIndex, 1)
          this.enemies.splice(enemyIndex, 1)
          this.state.score += 10
          document.getElementById("game-score").textContent = this.state.score
          this.playSound("hit")

          // Chance de dropar moeda
          if (Math.random() < 0.3) {
            this.coins.push({
              x: enemy.x + enemy.width / 2 - 12,
              y: enemy.y,
              width: 24,
              height: 24,
              imgIndex: Math.floor(Math.random() * this.coinImages.length),
            })
          }
        }
      })
    })

    // Projéteis inimigos vs jogador
    this.enemyBullets.forEach((bullet, index) => {
      if (this.collides(bullet, this.player)) {
        this.enemyBullets.splice(index, 1)
        this.loseLife()
      }
    })

    // Moedas vs jogador
    this.coins.forEach((coin, index) => {
      if (this.collides(coin, this.player)) {
        this.coins.splice(index, 1)
        this.state.score += 25
        document.getElementById("game-score").textContent = this.state.score
        this.playSound("coin")
        this.showCenterMessage("+25")
      }
    })
  },

  collides(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
  },

  loseLife() {
    this.state.lives--
    this.updateLivesDisplay()
    this.playSound("damage")

    if (this.state.lives <= 0) {
      this.defeat("Você perdeu todas as vidas!")
    }
  },

  updateLivesDisplay() {
    const container = document.getElementById("lives-container")
    container.innerHTML = ""
    for (let i = 0; i < 3; i++) {
      const heart = document.createElement("span")
      heart.textContent = i < this.state.lives ? "❤️" : "🖤"
      container.appendChild(heart)
    }
  },

  draw() {
    // Limpar canvas
    this.ctx.fillStyle = "#0a0a0a"
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    // Desenhar estrelas de fundo
    this.ctx.fillStyle = "#333"
    for (let i = 0; i < 50; i++) {
      const x = (i * 73) % this.canvas.width
      const y = (i * 37 + Date.now() / 50) % this.canvas.height
      this.ctx.fillRect(x, y, 2, 2)
    }

    // Desenhar jogador (nave)
    this.ctx.fillStyle = "#10b981"
    this.ctx.beginPath()
    this.ctx.moveTo(this.player.x + this.player.width / 2, this.player.y)
    this.ctx.lineTo(this.player.x, this.player.y + this.player.height)
    this.ctx.lineTo(this.player.x + this.player.width, this.player.y + this.player.height)
    this.ctx.closePath()
    this.ctx.fill()

    // Desenhar projéteis do jogador
    this.ctx.fillStyle = "#10b981"
    this.bullets.forEach((bullet) => {
      this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height)
    })

    // Desenhar projéteis inimigos
    this.ctx.fillStyle = "#ef4444"
    this.enemyBullets.forEach((bullet) => {
      this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height)
    })

    // Desenhar inimigos (vírus)
    this.enemies.forEach((enemy) => {
      const colors = ["#ef4444", "#f97316", "#eab308", "#8b5cf6"]
      this.ctx.fillStyle = colors[enemy.type % colors.length]

      // Desenhar vírus estilizado
      this.ctx.beginPath()
      this.ctx.arc(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.width / 2, 0, Math.PI * 2)
      this.ctx.fill()

      // Espinhos
      this.ctx.fillStyle = colors[enemy.type % colors.length]
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2
        const spX = enemy.x + enemy.width / 2 + Math.cos(angle) * (enemy.width / 2 + 5)
        const spY = enemy.y + enemy.height / 2 + Math.sin(angle) * (enemy.height / 2 + 5)
        this.ctx.beginPath()
        this.ctx.arc(spX, spY, 4, 0, Math.PI * 2)
        this.ctx.fill()
      }

      // Olhos
      this.ctx.fillStyle = "#fff"
      this.ctx.beginPath()
      this.ctx.arc(enemy.x + enemy.width / 2 - 6, enemy.y + enemy.height / 2 - 2, 5, 0, Math.PI * 2)
      this.ctx.arc(enemy.x + enemy.width / 2 + 6, enemy.y + enemy.height / 2 - 2, 5, 0, Math.PI * 2)
      this.ctx.fill()

      this.ctx.fillStyle = "#000"
      this.ctx.beginPath()
      this.ctx.arc(enemy.x + enemy.width / 2 - 6, enemy.y + enemy.height / 2 - 2, 2, 0, Math.PI * 2)
      this.ctx.arc(enemy.x + enemy.width / 2 + 6, enemy.y + enemy.height / 2 - 2, 2, 0, Math.PI * 2)
      this.ctx.fill()
    })

    // Desenhar moedas
    this.coins.forEach((coin) => {
      if (this.coinImages[coin.imgIndex] && this.coinImages[coin.imgIndex].complete) {
        this.ctx.drawImage(this.coinImages[coin.imgIndex], coin.x, coin.y, coin.width, coin.height)
      } else {
        this.ctx.fillStyle = "#fbbf24"
        this.ctx.beginPath()
        this.ctx.arc(coin.x + coin.width / 2, coin.y + coin.height / 2, coin.width / 2, 0, Math.PI * 2)
        this.ctx.fill()
      }
    })
  },

  showCenterMessage(text) {
    const msgEl = document.getElementById("center-message")
    const span = msgEl.querySelector("span")
    span.textContent = text
    msgEl.classList.remove("hidden")

    setTimeout(() => {
      msgEl.classList.add("hidden")
    }, 1000)
  },

  playSound(type) {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    }

    const oscillator = this.audioCtx.createOscillator()
    const gainNode = this.audioCtx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.audioCtx.destination)

    switch (type) {
      case "shoot":
        oscillator.frequency.value = 600
        oscillator.type = "square"
        gainNode.gain.value = 0.1
        oscillator.start()
        oscillator.stop(this.audioCtx.currentTime + 0.05)
        break
      case "hit":
        oscillator.frequency.value = 200
        oscillator.type = "sawtooth"
        gainNode.gain.value = 0.15
        oscillator.start()
        oscillator.stop(this.audioCtx.currentTime + 0.1)
        break
      case "coin":
        oscillator.frequency.value = 1000
        oscillator.type = "sine"
        gainNode.gain.value = 0.1
        oscillator.start()
        setTimeout(() => (oscillator.frequency.value = 1200), 50)
        oscillator.stop(this.audioCtx.currentTime + 0.15)
        break
      case "damage":
        oscillator.frequency.value = 150
        oscillator.type = "sawtooth"
        gainNode.gain.value = 0.2
        oscillator.start()
        oscillator.stop(this.audioCtx.currentTime + 0.2)
        break
      case "victory":
        oscillator.frequency.value = 523
        oscillator.type = "sine"
        gainNode.gain.value = 0.15
        oscillator.start()
        setTimeout(() => (oscillator.frequency.value = 659), 100)
        setTimeout(() => (oscillator.frequency.value = 784), 200)
        oscillator.stop(this.audioCtx.currentTime + 0.4)
        break
    }
  },

  async victory() {
    if (this.resultSubmitted) return
    this.resultSubmitted = true

    this.state.running = false
    this.state.won = true
    cancelAnimationFrame(this.gameLoop)
    clearInterval(this.timerInterval)

    this.playSound("victory")

    document.getElementById("final-score").textContent = this.state.score

    try {
      const response = await fetch("/api/jogos/recompensa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jogo: "space-invaders",
          moeda: "mrn",
          quantidade: 0.0001,
        }),
      })

      const data = await response.json()
      if (data.success) {
        // Assuming CoinBalances is declared elsewhere in the codebase
        const CoinBalances = window.CoinBalances || {}
        if (typeof CoinBalances.atualizarDoServidor === "function") {
          await CoinBalances.atualizarDoServidor()
        }
      }
    } catch (error) {
      console.error("Erro ao salvar recompensa:", error)
    }

    document.getElementById("victory-modal").classList.remove("hidden")
  },

  defeat(reason) {
    if (this.resultSubmitted) return
    this.resultSubmitted = true

    this.state.running = false
    cancelAnimationFrame(this.gameLoop)
    clearInterval(this.timerInterval)

    fetch("/api/jogos/derrota", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jogo: "space-invaders" }),
    }).catch((err) => console.error("Erro ao registrar derrota:", err))

    document.getElementById("defeat-reason").textContent = reason
    document.getElementById("defeat-score").textContent = this.state.score
    document.getElementById("defeat-modal").classList.remove("hidden")
  },

  restartGame() {
    document.getElementById("defeat-modal").classList.add("hidden")
    document.getElementById("victory-modal").classList.add("hidden")
    this.resetGame()
    this.spawnEnemies()
    this.state.running = true
    this.gameLoop = requestAnimationFrame(() => this.update())
    this.startTimer()
  },

  backToGames() {
    this.state.running = false
    cancelAnimationFrame(this.gameLoop)
    clearInterval(this.timerInterval)
    clearInterval(this.countdownInterval)

    // Assuming CoinBalances is declared elsewhere in the codebase
    const CoinBalances = window.CoinBalances || {}
    if (typeof CoinBalances.atualizarDoServidor === "function") {
      CoinBalances.atualizarDoServidor()
    }

    window.loadPage("jogos")
  },

  toggleFullscreen() {
    const container = document.getElementById("invaders-container")
    const exitBtn = document.getElementById("exit-fullscreen-btn")

    if (!this.isFullscreen) {
      container.classList.add("fixed", "inset-0", "z-50", "bg-black")
      this.canvas.width = Math.min(600, window.innerWidth - 20)
      this.canvas.height = Math.min(700, window.innerHeight - 150)
      exitBtn.classList.remove("hidden")
      this.isFullscreen = true
    } else {
      this.exitFullscreen()
    }
  },

  exitFullscreen() {
    const container = document.getElementById("invaders-container")
    const exitBtn = document.getElementById("exit-fullscreen-btn")

    container.classList.remove("fixed", "inset-0", "z-50", "bg-black")
    this.canvas.width = 500
    this.canvas.height = 600
    exitBtn.classList.add("hidden")
    this.isFullscreen = false
  },
}

// Expor para window
window.JogoInvaders = JogoInvaders

// Inicializar quando DOM estiver pronto
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => JogoInvaders.init())
} else {
  JogoInvaders.init()
}
