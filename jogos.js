const games = [
  {
    id: "jogo-memoria",
    name: "Memory Game",
    difficulty: 1,
    image: "/images/memory.jpg",
    badge: "NOVO",
  },
  {
    id: "caca-moedas",
    name: "Snake-Coin",
    difficulty: 2,
    image: "/images/snake.jpg",
    badge: "NOVO",
  },
  {
    id: "crypto-catcher",
    name: "Crypto Catcher",
    difficulty: 2,
    image: "/images/ima.jpg",
    badge: "NOVO",
  },
  {
    id: "breakout-crypto",
    name: "Breakout Crypto",
    difficulty: 3,
    image: "/images/ball.jpg",
    badge: "NOVO",
  },
  {
    id: "space-invaders",
    name: "Space Invaders",
    difficulty: 3,
    image: "/images/13.png",
    badge: "NOVO",
    locked: true,
  },
  {
    id: "crypto-runner",
    name: "Crypto Runner",
    difficulty: 2,
    image: "/images/16.jpg",
    badge: "NOVO",
    locked: true,
  },
]

const gameStatus = {}

async function checkAllGamesStatus() {
  console.log("[v0] Verificando status de todos os jogos")
  for (const game of games) {
    if (game.locked) {
      console.log(`[v0] Jogo ${game.id} está bloqueado, pulando verificação de status`)
      continue
    }

    try {
      const response = await fetch(`/api/jogos/pode-jogar/${game.id}`)
      const data = await response.json()
      console.log(`[v0] Status do jogo ${game.id}:`, data)
      gameStatus[game.id] = data
      updateGameCardStatus(game.id, data)
    } catch (error) {
      console.error(`Erro ao verificar status do jogo ${game.id}:`, error)
      gameStatus[game.id] = { podeJogar: true }
    }
  }
}

function updateGameCardStatus(gameId, status) {
  const btnContainer = document.getElementById(`btn-container-${gameId}`)
  if (!btnContainer) return

  const btnFont = "font-family: 'VT323', monospace; font-size: 20px; text-transform: uppercase;"
  const timerFont = "font-family: 'Silkscreen', cursive; font-size: 12px;"

  if (status.podeJogar) {
    btnContainer.innerHTML = `
      <button onclick="openGame('${gameId}')" class="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-2 px-4 rounded transition-colors flex items-center justify-center gap-2" style="${btnFont}">
        <svg class="size-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z"/>
        </svg>
        START
      </button>
    `
  } else {
    const horasRestantes = Math.floor(status.tempoRestante / (1000 * 60 * 60))
    const minutosRestantes = Math.floor((status.tempoRestante % (1000 * 60 * 60)) / (1000 * 60))

    btnContainer.innerHTML = `
      <div class="w-full bg-zinc-700 text-zinc-400 font-bold py-2 px-4 rounded flex items-center justify-center gap-2 cursor-not-allowed" style="${timerFont}">
        <svg class="size-3 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/>
        </svg>
        ${horasRestantes}h ${minutosRestantes}m
      </div>
    `

    startCardCountdown(gameId, status.tempoRestante)
  }
}

function startCardCountdown(gameId, tempoRestante) {
  let remaining = tempoRestante
  const timerFont = "font-family: 'Silkscreen', cursive; font-size: 12px;"

  const interval = setInterval(() => {
    remaining -= 1000

    if (remaining <= 0) {
      clearInterval(interval)
      gameStatus[gameId] = { podeJogar: true }
      updateGameCardStatus(gameId, { podeJogar: true })
      return
    }

    const horasRestantes = Math.floor(remaining / (1000 * 60 * 60))
    const minutosRestantes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60))

    const btnContainer = document.getElementById(`btn-container-${gameId}`)
    if (btnContainer) {
      const timeSpan = btnContainer.querySelector("div")
      if (timeSpan && timeSpan.classList.contains("cursor-not-allowed")) {
        btnContainer.innerHTML = `
          <div class="w-full bg-zinc-700 text-zinc-400 font-bold py-2 px-4 rounded flex items-center justify-center gap-2 cursor-not-allowed" style="${timerFont}">
            <svg class="size-3 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/>
            </svg>
            ${horasRestantes}h ${minutosRestantes}m
          </div>
        `
      }
    }
  }, 1000)
}

function openGame(gameId) {
  const game = games.find((g) => g.id === gameId)
  if (game && game.locked) {
    return
  }

  const status = gameStatus[gameId]
  if (status && !status.podeJogar) {
    console.log(`[v0] Jogo ${gameId} está em cooldown, não pode jogar`)
    return
  }

  if (gameId === "jogo-memoria") {
    window.loadPage("jogo-memoria")

    setTimeout(() => {
      if (window.initMemoryGame) {
        window.initMemoryGame()
      } else {
        console.warn("[v0] initMemoryGame não disponível ainda")
      }
    }, 150)
  } else if (gameId === "caca-moedas") {
    window.loadPage("jogo-snake")
    setTimeout(() => {
      if (window.JogoSnake) {
        window.JogoSnake.init()
      }
    }, 150)
  } else if (gameId === "crypto-catcher") {
    window.loadPage("jogo-catcher")
    setTimeout(() => {
      if (window.JogoCatcher) {
        window.JogoCatcher.init()
      }
    }, 150)
  } else if (gameId === "breakout-crypto") {
    window.loadPage("jogo-breakout")
    setTimeout(() => {
      if (window.JogoBreakout) {
        window.JogoBreakout.init()
      }
    }, 150)
  } else if (gameId === "space-invaders") {
    window.loadPage("jogo-invaders")
    setTimeout(() => {
      if (window.JogoInvaders) {
        window.JogoInvaders.init()
      }
    }, 150)
  } else if (gameId === "crypto-runner") {
    window.loadPage("jogo-runner")
    setTimeout(() => {
      if (window.JogoRunner && window.JogoRunner.init) {
        window.JogoRunner.init()
      }
    }, 150)
  } else {
    alert("Este jogo estará disponível em breve!")
  }
}

async function loadCoins() {
  try {
    const response = await fetch("/api/moedas")
    const data = await response.json()

    if (data.success && data.moedas) {
      const gameCoinsContainer = document.getElementById("game-coins-container")
      const cryptoCoinsContainer = document.getElementById("crypto-coins-container")

      const gameCoins = data.moedas.filter((m) => m.simbolo === "mrn")
      const cryptoCoins = data.moedas.filter((m) => m.simbolo !== "mrn")

      if (gameCoinsContainer) {
        gameCoinsContainer.innerHTML = gameCoins
          .map(
            (coin) => `
          <img src="${coin.icone}" alt="${coin.simbolo.toUpperCase()}" class="size-6" title="${coin.nome}">
        `,
          )
          .join("")
      }

      if (cryptoCoinsContainer) {
        cryptoCoinsContainer.innerHTML = cryptoCoins
          .map(
            (coin) => `
          <img src="${coin.icone}" alt="${coin.simbolo.toUpperCase()}" class="size-6" title="${coin.nome}">
        `,
          )
          .join("")
      }
    }
  } catch (error) {
    console.error("Erro ao carregar moedas:", error)
  }
}

function renderGameCard(game) {
  const maxDifficulty = 5
  const difficultyBars = Array.from({ length: maxDifficulty }, (_, i) => {
    const isActive = i < game.difficulty
    return `<div class="h-1.5 w-3 rounded-sm ${isActive ? "bg-emerald-500" : "bg-zinc-700"}"></div>`
  }).join("")

  const titleFont = "font-family: 'VT323', monospace; font-size: 24px; text-transform: uppercase;"
  const badgeFont = "font-family: 'Silkscreen', cursive; font-size: 10px;"
  const labelFont = "font-family: 'VT323', monospace; font-size: 18px;"
  const numberFont = "font-family: 'Silkscreen', cursive; font-size: 12px;"
  const btnFont = "font-family: 'VT323', monospace; font-size: 20px; text-transform: uppercase;"

  let badgeHtml = ""
  if (game.badge === "NOVO") {
    badgeHtml =
      `<div class="absolute top-2 left-2 bg-emerald-500 text-black font-bold px-2 py-0.5 rounded shadow-md" style="${badgeFont}">NOVO</div>`
  } else if (game.badge === "QUENTE") {
    badgeHtml =
      `<div class="absolute top-2 left-2 bg-yellow-500 text-black font-bold px-2 py-0.5 rounded shadow-md" style="${badgeFont}">QUENTE</div>`
  }

  const isLocked = game.locked
  const imageClass = isLocked ? "grayscale opacity-50" : ""
  const cardClass = isLocked ? "cursor-not-allowed" : ""

  const lockOverlay = isLocked
    ? `
    <div class="absolute inset-0 flex items-center justify-center bg-black/50">
      <svg class="w-16 h-16 text-zinc-400" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
      </svg>
    </div>
  `
    : ""

  const buttonHtml = isLocked
    ? `
    <div class="w-full bg-zinc-700 text-zinc-400 font-bold py-2 px-4 rounded flex items-center justify-center gap-2 cursor-not-allowed" style="${btnFont}">
      <svg class="size-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
      </svg>
      BLOQUEADO
    </div>
  `
    : `
    <button onclick="openGame('${game.id}')" class="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-2 px-4 rounded transition-colors flex items-center justify-center gap-2" style="${btnFont}">
      <svg class="size-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M8 5v14l11-7z"/>
      </svg>
      START
    </button>
  `

  return `
    <div class="bg-zinc-900/50 border border-zinc-800 rounded-lg overflow-hidden hover:border-zinc-700 transition-colors relative ${cardClass}">
      ${badgeHtml}
      
      <div class="relative">
        <img src="${game.image}" alt="${game.name}" class="w-full h-40 object-cover ${imageClass}">
        ${lockOverlay}
      </div>

      <div class="p-4">
        <h3 class="text-white leading-none mb-2 truncate" style="${titleFont}">${game.name}</h3>
        <div class="flex items-center justify-between mb-3">
          <span class="text-zinc-400" style="${labelFont}">dificuldade:</span>
          <div class="flex items-center gap-1">
            <div class="flex gap-0.5">
              ${difficultyBars}
            </div>
            <span class="text-white font-bold ml-2" style="${numberFont}">${game.difficulty}</span>
          </div>
        </div>

        <div id="btn-container-${game.id}">
          ${buttonHtml}
        </div>
      </div>
    </div>
  `
}

function initJogos() {
  const gamesGrid = document.getElementById("games-grid")
  if (!gamesGrid) return

  gamesGrid.innerHTML = games.map((game) => renderGameCard(game)).join("")

  loadCoins()

  checkAllGamesStatus()
}

window.Jogos = {
  init: initJogos,
}
window.openGame = openGame

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initJogos)
} else {
  initJogos()
}
