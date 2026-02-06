// Mini-game Runner 2D - Raposa em Expedição
// A raposa corre automaticamente, pula obstáculos e coleta moedas

const FoxRunnerGame = (() => {
  let canvas, ctx
  let gameRunning = false
  let animationId = null

  // Configurações do jogo
  const CONFIG = {
    gravity: 0.6,
    jumpForce: -12,
    groundSpeed: 4,
    foxSize: 40,
    groundHeight: 60,
    coinSize: 20,
    obstacleWidth: 30,
    obstacleHeight: 40,
  }

  // Estado do jogo
  let state = {
    fox: {
      x: 80,
      y: 0,
      vy: 0,
      isJumping: false,
      frame: 0,
      frameCount: 0,
    },
    ground: [],
    obstacles: [],
    coins: [],
    particles: [],
    score: 0,
    distance: 0,
    coinsCollected: 0,
  }

  // Cores do tema
  const COLORS = {
    sky: ["#1a1a2e", "#16213e", "#0f3460"],
    ground: "#2d5a27",
    groundDark: "#1e3d1a",
    fox: "#f97316",
    foxDark: "#ea580c",
    coin: "#fbbf24",
    coinShine: "#fef3c7",
    obstacle: "#374151",
    obstacleDark: "#1f2937",
    particle: "#22d3ee",
    tree: "#166534",
    treeDark: "#14532d",
  }

  // Sprites simplificados (pixel art style)
  const sprites = {
    foxRun: [
      // Frame 1 - pernas esticadas
      (ctx, x, y, size) => {
        // Corpo
        ctx.fillStyle = COLORS.fox
        ctx.fillRect(x, y, size * 0.8, size * 0.5)
        // Cabeça
        ctx.fillRect(x + size * 0.5, y - size * 0.2, size * 0.4, size * 0.4)
        // Orelhas
        ctx.fillStyle = COLORS.foxDark
        ctx.beginPath()
        ctx.moveTo(x + size * 0.55, y - size * 0.2)
        ctx.lineTo(x + size * 0.65, y - size * 0.5)
        ctx.lineTo(x + size * 0.75, y - size * 0.2)
        ctx.fill()
        // Pernas esticadas
        ctx.fillStyle = COLORS.foxDark
        ctx.fillRect(x + size * 0.1, y + size * 0.5, size * 0.12, size * 0.3)
        ctx.fillRect(x + size * 0.6, y + size * 0.5, size * 0.12, size * 0.3)
        // Rabo
        ctx.fillStyle = COLORS.fox
        ctx.beginPath()
        ctx.moveTo(x, y + size * 0.1)
        ctx.quadraticCurveTo(x - size * 0.3, y - size * 0.1, x - size * 0.2, y + size * 0.3)
        ctx.quadraticCurveTo(x - size * 0.1, y + size * 0.4, x, y + size * 0.3)
        ctx.fill()
        // Olho
        ctx.fillStyle = "#fff"
        ctx.fillRect(x + size * 0.7, y - size * 0.1, size * 0.08, size * 0.08)
      },
      // Frame 2 - pernas juntas
      (ctx, x, y, size) => {
        // Corpo
        ctx.fillStyle = COLORS.fox
        ctx.fillRect(x, y, size * 0.8, size * 0.5)
        // Cabeça
        ctx.fillRect(x + size * 0.5, y - size * 0.2, size * 0.4, size * 0.4)
        // Orelhas
        ctx.fillStyle = COLORS.foxDark
        ctx.beginPath()
        ctx.moveTo(x + size * 0.55, y - size * 0.2)
        ctx.lineTo(x + size * 0.65, y - size * 0.5)
        ctx.lineTo(x + size * 0.75, y - size * 0.2)
        ctx.fill()
        // Pernas juntas
        ctx.fillStyle = COLORS.foxDark
        ctx.fillRect(x + size * 0.3, y + size * 0.5, size * 0.12, size * 0.25)
        ctx.fillRect(x + size * 0.45, y + size * 0.5, size * 0.12, size * 0.25)
        // Rabo para cima
        ctx.fillStyle = COLORS.fox
        ctx.beginPath()
        ctx.moveTo(x, y + size * 0.1)
        ctx.quadraticCurveTo(x - size * 0.4, y - size * 0.3, x - size * 0.15, y + size * 0.1)
        ctx.quadraticCurveTo(x - size * 0.05, y + size * 0.3, x, y + size * 0.3)
        ctx.fill()
        // Olho
        ctx.fillStyle = "#fff"
        ctx.fillRect(x + size * 0.7, y - size * 0.1, size * 0.08, size * 0.08)
      },
    ],
    foxJump: (ctx, x, y, size) => {
      // Corpo levantado
      ctx.fillStyle = COLORS.fox
      ctx.fillRect(x, y, size * 0.8, size * 0.45)
      // Cabeça
      ctx.fillRect(x + size * 0.5, y - size * 0.25, size * 0.4, size * 0.4)
      // Orelhas
      ctx.fillStyle = COLORS.foxDark
      ctx.beginPath()
      ctx.moveTo(x + size * 0.55, y - size * 0.25)
      ctx.lineTo(x + size * 0.65, y - size * 0.55)
      ctx.lineTo(x + size * 0.75, y - size * 0.25)
      ctx.fill()
      // Pernas recolhidas
      ctx.fillStyle = COLORS.foxDark
      ctx.fillRect(x + size * 0.15, y + size * 0.35, size * 0.15, size * 0.15)
      ctx.fillRect(x + size * 0.5, y + size * 0.35, size * 0.15, size * 0.15)
      // Rabo para cima
      ctx.fillStyle = COLORS.fox
      ctx.beginPath()
      ctx.moveTo(x, y + size * 0.05)
      ctx.quadraticCurveTo(x - size * 0.5, y - size * 0.4, x - size * 0.1, y - size * 0.1)
      ctx.quadraticCurveTo(x, y + size * 0.1, x, y + size * 0.2)
      ctx.fill()
      // Olho
      ctx.fillStyle = "#fff"
      ctx.fillRect(x + size * 0.7, y - size * 0.15, size * 0.08, size * 0.08)
    },
  }

  // Inicializa o jogo
  function init(canvasId) {
    canvas = document.getElementById(canvasId)
    if (!canvas) return false

    ctx = canvas.getContext("2d")
    resizeCanvas()
    resetGame()

    window.addEventListener("resize", resizeCanvas)
    return true
  }

  function resizeCanvas() {
    const container = canvas.parentElement
    canvas.width = container.clientWidth
    canvas.height = 300
  }

  function resetGame() {
    const groundY = canvas.height - CONFIG.groundHeight

    state = {
      fox: {
        x: 80,
        y: groundY - CONFIG.foxSize,
        vy: 0,
        isJumping: false,
        frame: 0,
        frameCount: 0,
      },
      ground: [],
      obstacles: [],
      coins: [],
      particles: [],
      trees: [],
      clouds: [],
      score: 0,
      distance: 0,
      coinsCollected: 0,
    }

    // Gera chão inicial
    for (let i = 0; i < canvas.width + 100; i += 50) {
      state.ground.push({ x: i, width: 50 })
    }

    // Gera árvores de fundo
    for (let i = 0; i < 5; i++) {
      state.trees.push({
        x: Math.random() * canvas.width,
        height: 80 + Math.random() * 60,
        layer: Math.random() > 0.5 ? 1 : 2,
      })
    }

    // Gera nuvens
    for (let i = 0; i < 3; i++) {
      state.clouds.push({
        x: Math.random() * canvas.width,
        y: 30 + Math.random() * 60,
        width: 60 + Math.random() * 40,
      })
    }
  }

  function start() {
    if (gameRunning) return
    gameRunning = true
    gameLoop()
  }

  function stop() {
    gameRunning = false
    if (animationId) {
      cancelAnimationFrame(animationId)
      animationId = null
    }
  }

  function gameLoop() {
    if (!gameRunning) return

    update()
    render()

    animationId = requestAnimationFrame(gameLoop)
  }

  function update() {
    const groundY = canvas.height - CONFIG.groundHeight

    // Atualiza distância
    state.distance += CONFIG.groundSpeed

    // Atualiza raposa (física)
    state.fox.vy += CONFIG.gravity
    state.fox.y += state.fox.vy

    // Checa colisão com chão
    if (state.fox.y >= groundY - CONFIG.foxSize) {
      state.fox.y = groundY - CONFIG.foxSize
      state.fox.vy = 0
      state.fox.isJumping = false
    }

    // Animação de corrida
    state.fox.frameCount++
    if (state.fox.frameCount > 8) {
      state.fox.frame = (state.fox.frame + 1) % 2
      state.fox.frameCount = 0
    }

    // Auto-jump (IA simples)
    const upcomingObstacle = state.obstacles.find((o) => o.x > state.fox.x && o.x < state.fox.x + 150)
    if (upcomingObstacle && !state.fox.isJumping && state.fox.y >= groundY - CONFIG.foxSize - 5) {
      jump()
    }

    // Move elementos do cenário
    state.ground.forEach((g) => (g.x -= CONFIG.groundSpeed))
    state.obstacles.forEach((o) => (o.x -= CONFIG.groundSpeed))
    state.coins.forEach((c) => (c.x -= CONFIG.groundSpeed))
    state.trees.forEach((t) => (t.x -= CONFIG.groundSpeed * (t.layer === 1 ? 0.3 : 0.5)))
    state.clouds.forEach((c) => (c.x -= CONFIG.groundSpeed * 0.1))

    // Remove elementos fora da tela e adiciona novos
    state.ground = state.ground.filter((g) => g.x > -60)
    while (state.ground.length < Math.ceil(canvas.width / 50) + 3) {
      const lastGround = state.ground[state.ground.length - 1]
      state.ground.push({ x: lastGround.x + 50, width: 50 })
    }

    // Spawn obstáculos
    state.obstacles = state.obstacles.filter((o) => o.x > -50)
    if (state.obstacles.length === 0 || state.obstacles[state.obstacles.length - 1].x < canvas.width - 300) {
      if (Math.random() < 0.02) {
        const type = Math.random() > 0.5 ? "rock" : "stump"
        state.obstacles.push({
          x: canvas.width + 50,
          y: groundY - (type === "rock" ? 35 : 45),
          width: type === "rock" ? 40 : 30,
          height: type === "rock" ? 35 : 45,
          type,
        })
      }
    }

    // Spawn moedas
    state.coins = state.coins.filter((c) => c.x > -30)
    if (state.coins.length < 5 && Math.random() < 0.03) {
      const yPos = groundY - 60 - Math.random() * 80
      state.coins.push({
        x: canvas.width + 30,
        y: yPos,
        collected: false,
        rotation: 0,
      })
    }

    // Rotação das moedas
    state.coins.forEach((c) => {
      c.rotation += 0.1
    })

    // Spawn árvores
    state.trees = state.trees.filter((t) => t.x > -100)
    if (state.trees.length < 5 && Math.random() < 0.01) {
      state.trees.push({
        x: canvas.width + 100,
        height: 80 + Math.random() * 60,
        layer: Math.random() > 0.5 ? 1 : 2,
      })
    }

    // Spawn nuvens
    state.clouds = state.clouds.filter((c) => c.x > -100)
    if (state.clouds.length < 3 && Math.random() < 0.005) {
      state.clouds.push({
        x: canvas.width + 100,
        y: 30 + Math.random() * 60,
        width: 60 + Math.random() * 40,
      })
    }

    // Colisão com moedas
    state.coins.forEach((coin) => {
      if (coin.collected) return
      const dx = state.fox.x + CONFIG.foxSize / 2 - coin.x
      const dy = state.fox.y + CONFIG.foxSize / 2 - coin.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < CONFIG.foxSize / 2 + CONFIG.coinSize / 2) {
        coin.collected = true
        state.coinsCollected++
        state.score += 10
        // Partículas
        for (let i = 0; i < 8; i++) {
          state.particles.push({
            x: coin.x,
            y: coin.y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            life: 30,
            color: COLORS.coin,
          })
        }
      }
    })

    // Remove moedas coletadas
    state.coins = state.coins.filter((c) => !c.collected)

    // Atualiza partículas
    state.particles.forEach((p) => {
      p.x += p.vx
      p.y += p.vy
      p.life--
    })
    state.particles = state.particles.filter((p) => p.life > 0)
  }

  function jump() {
    if (state.fox.isJumping) return
    state.fox.vy = CONFIG.jumpForce
    state.fox.isJumping = true
  }

  function render() {
    // Limpa canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Desenha céu gradiente
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
    gradient.addColorStop(0, COLORS.sky[0])
    gradient.addColorStop(0.5, COLORS.sky[1])
    gradient.addColorStop(1, COLORS.sky[2])
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Desenha estrelas/partículas de fundo
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)"
    for (let i = 0; i < 20; i++) {
      const x = (i * 73 + state.distance * 0.1) % canvas.width
      const y = (i * 37) % (canvas.height - CONFIG.groundHeight - 50)
      ctx.fillRect(x, y, 2, 2)
    }

    // Desenha nuvens
    state.clouds.forEach((cloud) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.1)"
      ctx.beginPath()
      ctx.ellipse(cloud.x, cloud.y, cloud.width / 2, 20, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(cloud.x - cloud.width * 0.3, cloud.y + 5, cloud.width / 3, 15, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(cloud.x + cloud.width * 0.3, cloud.y + 5, cloud.width / 3, 15, 0, 0, Math.PI * 2)
      ctx.fill()
    })

    // Desenha árvores de fundo (layer 1 - mais atrás)
    state.trees
      .filter((t) => t.layer === 1)
      .forEach((tree) => {
        drawTree(tree.x, canvas.height - CONFIG.groundHeight, tree.height, 0.6)
      })

    // Desenha ��rvores de fundo (layer 2)
    state.trees
      .filter((t) => t.layer === 2)
      .forEach((tree) => {
        drawTree(tree.x, canvas.height - CONFIG.groundHeight, tree.height, 0.8)
      })

    // Desenha chão
    const groundY = canvas.height - CONFIG.groundHeight
    ctx.fillStyle = COLORS.ground
    ctx.fillRect(0, groundY, canvas.width, CONFIG.groundHeight)

    // Detalhes do chão
    ctx.fillStyle = COLORS.groundDark
    state.ground.forEach((g) => {
      ctx.fillRect(g.x, groundY, g.width - 2, 5)
      // Grama
      for (let i = 0; i < 3; i++) {
        const gx = g.x + 10 + i * 15
        ctx.fillStyle = "#4ade80"
        ctx.beginPath()
        ctx.moveTo(gx, groundY)
        ctx.lineTo(gx + 3, groundY - 8)
        ctx.lineTo(gx + 6, groundY)
        ctx.fill()
      }
    })

    // Desenha obstáculos
    state.obstacles.forEach((obstacle) => {
      if (obstacle.type === "rock") {
        // Pedra
        ctx.fillStyle = COLORS.obstacle
        ctx.beginPath()
        ctx.moveTo(obstacle.x, groundY)
        ctx.lineTo(obstacle.x + obstacle.width / 2, obstacle.y)
        ctx.lineTo(obstacle.x + obstacle.width, groundY)
        ctx.fill()
        ctx.fillStyle = COLORS.obstacleDark
        ctx.beginPath()
        ctx.moveTo(obstacle.x + 5, groundY)
        ctx.lineTo(obstacle.x + obstacle.width / 2, obstacle.y + 5)
        ctx.lineTo(obstacle.x + obstacle.width / 2, groundY)
        ctx.fill()
      } else {
        // Tronco
        ctx.fillStyle = "#78350f"
        ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height)
        ctx.fillStyle = "#92400e"
        ctx.fillRect(obstacle.x + 3, obstacle.y + 3, obstacle.width - 6, obstacle.height - 3)
        // Anéis
        ctx.fillStyle = "#78350f"
        ctx.beginPath()
        ctx.ellipse(obstacle.x + obstacle.width / 2, obstacle.y, obstacle.width / 2, 5, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    })

    // Desenha moedas
    state.coins.forEach((coin) => {
      ctx.save()
      ctx.translate(coin.x, coin.y)

      // Efeito de rotação 3D simulado
      const scaleX = Math.abs(Math.cos(coin.rotation))
      ctx.scale(scaleX || 0.1, 1)

      // Moeda
      ctx.fillStyle = COLORS.coin
      ctx.beginPath()
      ctx.arc(0, 0, CONFIG.coinSize / 2, 0, Math.PI * 2)
      ctx.fill()

      // Brilho
      ctx.fillStyle = COLORS.coinShine
      ctx.beginPath()
      ctx.arc(-3, -3, CONFIG.coinSize / 4, 0, Math.PI * 2)
      ctx.fill()

      // Símbolo M
      if (scaleX > 0.3) {
        ctx.fillStyle = "#b45309"
        ctx.font = "bold 10px Arial"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("M", 0, 1)
      }

      ctx.restore()
    })

    // Desenha raposa
    const foxX = state.fox.x
    const foxY = state.fox.y
    if (state.fox.isJumping) {
      sprites.foxJump(ctx, foxX, foxY, CONFIG.foxSize)
    } else {
      sprites.foxRun[state.fox.frame](ctx, foxX, foxY, CONFIG.foxSize)
    }

    // Desenha partículas
    state.particles.forEach((p) => {
      ctx.fillStyle = p.color
      ctx.globalAlpha = p.life / 30
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6)
    })
    ctx.globalAlpha = 1
  }

  function drawTree(x, groundY, height, opacity) {
    ctx.globalAlpha = opacity

    // Tronco
    ctx.fillStyle = "#78350f"
    ctx.fillRect(x - 8, groundY - height * 0.4, 16, height * 0.4)

    // Copa (triângulos)
    ctx.fillStyle = COLORS.tree
    for (let i = 0; i < 3; i++) {
      const layerY = groundY - height * 0.4 - i * (height * 0.25)
      const layerWidth = 50 - i * 10
      ctx.beginPath()
      ctx.moveTo(x - layerWidth / 2, layerY)
      ctx.lineTo(x, layerY - height * 0.3)
      ctx.lineTo(x + layerWidth / 2, layerY)
      ctx.fill()
    }

    ctx.globalAlpha = 1
  }

  function getStats() {
    return {
      score: state.score,
      distance: Math.floor(state.distance / 10),
      coins: state.coinsCollected,
    }
  }

  function setDistance(meters) {
    // Converte metros para unidades internas do jogo (x10)
    state.distance = meters * 10
  }

  function setCoins(coins) {
    state.coinsCollected = coins
    state.score = coins * 10
  }

  return {
    init,
    start,
    stop,
    getStats,
    setDistance,
    setCoins, // Exporta nova função
    isRunning: () => gameRunning,
  }
})()

// Exporta para uso global
window.FoxRunnerGame = FoxRunnerGame
