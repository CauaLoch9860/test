// Sistema de notificações
let notificationsData = []
let systemNotificationsData = []
let unreadCount = 0
let currentTab = "pessoal"

// Re-render notifications when language changes
window.addEventListener('languageChanged', (e) => {
  console.log("[v0] Language changed event received - lang:", e.detail?.language)
  console.log("[v0] Notifications data length:", notificationsData.length, "System:", systemNotificationsData.length)
  console.log("[v0] Current tab:", currentTab)
  
  if (notificationsData.length > 0 || systemNotificationsData.length > 0) {
    console.log("[v0] Re-rendering notifications with new language")
    if (currentTab === "pessoal") {
      renderNotifications()
    } else {
      renderSystemNotifications()
    }
  } else {
    console.log("[v0] No notifications to render yet")
  }
})

const notificationQueue = []
let isProcessingQueue = false
const NOTIFICATION_DELAY = 1000 // 1 segundo entre cada notificação

// Mapeamento de cores por tipo de notificação
const notificationColors = {
  payment: "#22c55e",
  info: "#3b82f6",
  system: "#8b5cf6",
  warning: "#f59e0b",
  success: "#10b981",
}

// --- FUNÇÃO DE IMAGEM DA MOEDA ---
function getCoinImage(coin) {
  const coinLower = coin?.toLowerCase() || "btc"
  
  if (coinLower === "mrn") {
    return "/images/coins/mine.png"
  }
  
  if (coinLower === "eth") {
    return "/images/coins/ethereum.png"
  }
  
  if (coinLower === "bnb") {
    return "/images/coins/binance.png"
  }
  
  return `/images/coins/${coinLower}.svg`
}

function getTierAvatar(tier) {
  const tierMap = {
    1: "bronze.png",
    2: "prata.png",
    3: "ouro.png",
    4: "platina.png",
    5: "diamante.png",
    6: "mestre.png",
  }
  const tierImage = tierMap[tier] || "bronze.png"
  return `images/${tierImage}`
}

// Carregar notificações do servidor
async function loadNotifications() {
  try {
    const response = await fetch("/api/notifications?limit=10")
    const data = await response.json()

    if (data.success) {
      notificationsData = data.notifications
      unreadCount = data.unread_count

      const badge = document.getElementById("notifications-badge")
      if (badge) {
        badge.textContent = unreadCount
        badge.style.display = unreadCount > 0 ? "inline-flex" : "none"
        badge.style.fontFamily = "'VT323', monospace"
        badge.style.fontSize = "14px"
        badge.style.paddingTop = "2px"
      }

      if (currentTab === "pessoal") {
        // Wait for i18n to be ready before rendering
        if (window.i18n && window.i18n.currentLanguage) {
          console.log("[v0] i18n ready - rendering notifications with lang:", window.i18n.currentLanguage)
          renderNotifications()
        } else {
          console.log("[v0] i18n not ready - waiting for languageChanged event")
          // Will be rendered by languageChanged listener
        }
      }
    }
  } catch (error) {
    console.error("Erro ao carregar notificações:", error)
  }
}

// Renderizar notificações PESSOAIS
function renderNotifications() {
  const container = document.getElementById("notifications-container")
  if (!container) return

  container.innerHTML = ""

  if (notificationsData.length === 0) {
    const allClearMsg = window.i18n ? window.i18n.t('notifications.allClear') : 'Tudo limpo por aqui!'
    const allReadMsg = window.i18n ? window.i18n.t('notifications.allRead') : 'Você leu todas as suas mensagens pessoais.'
    
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center h-[200px] text-center p-4 opacity-70 select-none">
        <h3 class="text-foreground mb-1" style="font-family: 'VT323', monospace; font-size: 20px;">${allClearMsg}</h3>
        <p class="text-muted-foreground max-w-[200px]" style="font-family: 'VT323', monospace; font-size: 16px;">${allReadMsg}</p>
      </div>
    `
    return
  }

  notificationsData.forEach((notification) => {
    const notificationEl = createNotificationElement(notification)
    container.appendChild(notificationEl)
  })

  if (notificationsData.length > 3) {
    const showAllBtn = document.createElement("button")
    showAllBtn.className =
      "w-full py-2 text-center text-muted-foreground hover:text-foreground transition-colors bg-background rounded"
    
    showAllBtn.style.fontFamily = "'VT323', monospace"
    showAllBtn.style.fontSize = "16px"
    
    showAllBtn.textContent = `Ver Todas (${notificationsData.length})`
    showAllBtn.onclick = () => showAllNotifications()
    container.appendChild(showAllBtn)
  }
}

// Criar elemento HTML de uma notificação PESSOAL
function createNotificationElement(notification) {
  const div = document.createElement("div")
  div.className = `bg-background rounded-lg p-3 border border-border hover:border-primary/50 transition-all ${
    notification.lido ? "opacity-60" : ""
  }`
  div.dataset.notificationId = notification.id

  const iconColor = "#eab308"
  const hasAction = notification.action_url && notification.action_label
  const iconAnimation = !notification.lido ? "animate-pulse" : ""

  const fontStyle = "font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;"

  div.innerHTML = `
    <div class="flex items-start gap-3">
      <div class="size-9 rounded-lg flex items-center justify-center flex-shrink-0 border border-border" style="background-color: ${iconColor}15;">
        <img 
          src="images/email.png" 
          alt="Notificação" 
          class="size-5 ${iconAnimation} object-contain"
        />
      </div>
      
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between gap-2 mb-1">
          <span class="uppercase tracking-wide text-foreground" style="${fontStyle} font-size: 14px; font-weight: 700;">${translateNotification(notification.titulo)}</span>
          <button class="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0" onclick="deleteNotification(${
            notification.id
          })">
            <svg class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <p class="text-muted-foreground leading-tight mb-1.5" style="${fontStyle} font-size: 13px; line-height: 1.4;">${translateNotification(notification.texto)}</p>
        
        <span class="text-muted-foreground/60 mt-1.5 block" style="${fontStyle} font-size: 12px;">${formatTimestamp(notification.horario)}</span>
        
        ${
          hasAction
            ? `
        <div class="mt-3 flex justify-center">
          <button 
            onclick="handleNotificationAction('${notification.action_url}', ${notification.id})" 
            class="px-8 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-white uppercase tracking-wider rounded shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 transition-all hover:-translate-y-0.5 flex items-center gap-2 group"
            style="${fontStyle} font-size: 12px; font-weight: 600;"
          >
            ${translateNotification(notification.action_label)}
            <svg class="size-3.5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M13 7l5 5m0 0l-5 5m5-5H6"/>
            </svg>
          </button>
        </div>
        `
            : ""
        }
      </div>
    </div>
  `

  if (!notification.lido) {
    div.onclick = (e) => {
      if (e.target.tagName === "BUTTON" || e.target.closest("button")) return
      markAsRead(notification.id)
    }
    div.style.cursor = "pointer"
  }

  return div
}

// Translation mappings for database notifications
const notificationTranslations = {
  'PRESENTE DE BOAS-VINDAS': {
    en: 'WELCOME GIFT',
    es: 'REGALO DE BIENVENIDA'
  },
  'BEM-VINDO AO MINERS!': {
    en: 'WELCOME TO MINERS!',
    es: '¡BIENVENIDO A MINERS!'
  },
  'SEJA UM USUÁRIO PREMIUM': {
    en: 'BECOME A PREMIUM USER',
    es: 'HAZTE USUARIO PREMIUM'
  },
  'Preparamos alguns itens especiais para você começar sua jornada! Confira seu estoque e comece a montar sua setup de mineração.': {
    en: 'We prepared some special items for you to start your journey! Check your stock and start building your mining setup.',
    es: 'Preparamos algunos artículos especiales para que comiences tu viaje! Revisa tu inventario y comienza a construir tu configuración de minería.'
  },
  'Olá! Seja muito bem-vindo ao nosso sistema de mineração. Estamos felizes em ter você conosco!': {
    en: 'Hello! Welcome to our mining system. We are happy to have you with us!',
    es: '¡Hola! Bienvenido a nuestro sistema de minería. ¡Estamos felices de tenerte con nosotros!'
  },
  'Torne-se Premium e desbloqueie recompensas exclusivas no check-in diário. Mais benefícios, mais ganhos. Não perca essa oportunidade!': {
    en: 'Become Premium and unlock exclusive rewards in daily check-in. More benefits, more earnings. Don\'t miss this opportunity!',
    es: '¡Hazte Premium y desbloquea recompensas exclusivas en el check-in diario! Más beneficios, más ganancias. ¡No pierdas esta oportunidad!'
  },
  'COLETAR': {
    en: 'COLLECT',
    es: 'RECOGER'
  },
  'Clique em coletar.': {
    en: 'Click to collect.',
    es: 'Haz clic para recoger.'
  },
  'Acesse seu <strong>Estoque</strong>!': {
    en: 'Access your <strong>Stock</strong>!',
    es: '¡Accede a tu <strong>Inventario</strong>!'
  },
  'Tudo pronto!<br>Estoque liberado.': {
    en: 'All set!<br>Stock unlocked.',
    es: '¡Todo listo!<br>Inventario desbloqueado.'
  },
  'OK, ENTENDI': {
    en: 'OK, GOT IT',
    es: 'OK, ENTENDIDO'
  },
  'Pular': {
    en: 'Skip',
    es: 'Saltar'
  }
}

function translateNotification(text) {
  if (!text) return text
  
  const lang = window.i18n?.currentLanguage || 'pt-br'
  
  // If Portuguese, return original
  if (lang === 'pt-br' || lang === 'pt') return text
  
  // Try exact match first
  if (notificationTranslations[text] && notificationTranslations[text][lang]) {
    return notificationTranslations[text][lang]
  }
  
  // Try partial match for texts with dynamic content (like usernames)
  // "Olá 88tt! Seja muito bem-vindo..." -> "Hello! Welcome to our mining system..."
  if (text.includes('Seja muito bem-vindo ao nosso sistema de mineração')) {
    const translation = notificationTranslations['Olá! Seja muito bem-vindo ao nosso sistema de mineração. Estamos felizes em ter você conosco!']
    if (translation && translation[lang]) {
      return translation[lang]
    }
  }
  
  // Match premium message
  if (text.includes('Torne-se Premium e desbloqueie recompensas exclusivas')) {
    const translation = notificationTranslations['Torne-se Premium e desbloqueie recompensas exclusivas no check-in diário. Mais benefícios, mais ganhos. Não perca essa oportunidade!']
    if (translation && translation[lang]) {
      return translation[lang]
    }
  }
  
  return text
}

function formatTimestamp(timestamp) {
  // If timestamp is already a formatted string (not a date), return it
  if (typeof timestamp === 'string' && timestamp.includes('notifications.')) {
    // This is a bug - the i18n key was saved instead of actual timestamp
    const match = timestamp.match(/^(\d+)/)
    if (match) {
      return `${match[1]}m ago`
    }
    return 'Just now'
  }
  
  const date = new Date(timestamp)
  
  // Check if date is valid
  if (isNaN(date.getTime())) {
    return 'Just now'
  }
  
  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  const nowText = window.i18n ? window.i18n.t('notifications.now') : 'Agora'

  if (diffMins < 1) return nowText
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  
  const locale = window.i18n?.currentLanguage === 'en' ? 'en-US' : window.i18n?.currentLanguage === 'es' ? 'es-ES' : 'pt-BR'
  return date.toLocaleDateString(locale)
}

async function markAsRead(notificationId) {
  try {
    const response = await fetch(`/api/notifications/${notificationId}/read`, {
      method: "PATCH",
    })

    if (response.ok) {
      const notification = notificationsData.find((n) => n.id === notificationId)
      if (notification) {
        notification.lido = true
        unreadCount = Math.max(0, unreadCount - 1)

        const badge = document.getElementById("notifications-badge")
        if (badge) {
          badge.textContent = unreadCount
          badge.style.display = unreadCount > 0 ? "inline-flex" : "none"
        }

        renderNotifications()
      }
    }
  } catch (error) {
    console.error("Erro ao marcar notificação como lida:", error)
  }
}

async function deleteNotification(notificationId) {
  try {
    const response = await fetch(`/api/notifications/${notificationId}`, {
      method: "DELETE",
    })

    if (response.ok) {
      const notification = notificationsData.find((n) => n.id === notificationId)
      if (notification && !notification.lido) {
        unreadCount = Math.max(0, unreadCount - 1)

        const badge = document.getElementById("notifications-badge")
        if (badge) {
          badge.textContent = unreadCount
          badge.style.display = unreadCount > 0 ? "inline-flex" : "none"
        }
      }
      notificationsData = notificationsData.filter((n) => n.id !== notificationId)

      if (notificationsData.length === 0 && currentTab === "pessoal") {
        renderNotifications()
      } else {
        renderNotifications()
      }
    }
  } catch (error) {
    console.error("Erro ao deletar notificação:", error)
  }
}

function showAllNotifications() {
  alert(`Você tem ${notificationsData.length} notificações no total.\n${unreadCount} não lidas.`)
}

function switchNotificationTab(tab) {
  currentTab = tab

  document.querySelectorAll(".notification-tab").forEach((btn) => {
    if (btn.dataset.tab === tab) {
      btn.classList.add("bg-background", "text-foreground", "border-b-2", "border-primary")
      btn.classList.remove("text-muted-foreground")
    } else {
      btn.classList.remove("bg-background", "text-foreground", "border-b-2", "border-primary")
      btn.classList.add("text-muted-foreground")
    }
  })

  if (tab === "pessoal") {
    renderNotifications()
  } else {
    renderSystemNotifications()
  }
}

async function loadSystemNotifications() {
  try {
    const response = await fetch("/api/notifications/system?limit=50")
    const data = await response.json()

    if (data.success) {
      systemNotificationsData = data.notifications
      if (currentTab === "sistema") {
        renderSystemNotifications()
      }
    }
  } catch (error) {
    console.error("Erro ao carregar notificações do sistema:", error)
  }
}

function renderSystemNotifications() {
  const container = document.getElementById("notifications-container")
  if (!container) return

  container.innerHTML = ""

  if (systemNotificationsData.length === 0) {
    const noActivityMsg = window.i18n ? window.i18n.t('notifications.noActivity') : 'Nenhuma atividade'
    const minersRestingMsg = window.i18n ? window.i18n.t('notifications.minersResting') : 'Os mineradores estão descansando no momento.'
    
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center h-[200px] text-center p-4 opacity-70 select-none">
        <h3 class="text-foreground mb-1" style="font-family: 'Silkscreen', cursive; font-size: 14px;">${noActivityMsg}</h3>
        <p class="text-muted-foreground max-w-[200px]" style="font-family: 'Silkscreen', cursive; font-size: 10px;">${minersRestingMsg}</p>
      </div>
    `
    return
  }

  systemNotificationsData.forEach((notification) => {
    const notificationEl = createSystemNotificationElement(notification)
    container.appendChild(notificationEl)
  })
}

function createSystemNotificationElement(notification) {
  const div = document.createElement("div")
  div.className =
    "bg-background rounded-lg p-2.5 border border-border notification-item hover:border-primary/50 transition-all"
  div.style.opacity = "0"
  div.style.transform = "translateY(-10px)"
  div.style.transition = "opacity 0.3s ease, transform 0.3s ease"

  // Fonte limpa para textos gerais
  const cleanFont = "font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;"
  
  // Fonte para o Nome de Usuário
  const usernameStyle = "font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-weight: 700; font-size: 11px; letter-spacing: 0;"

  let parsedData = {}
  if (notification.data) {
    try {
      parsedData = typeof notification.data === "string" ? JSON.parse(notification.data) : notification.data
    } catch (e) {
      console.error("Erro ao parsear data:", e)
    }
  }

  const isGameNotification = notification.type === "game" || notification.type === "game_reward"

  if (isGameNotification) {
    const rawUsername = notification.username || "Jogador"
    const username = String(rawUsername).toUpperCase()
    const gameName = notification.gameName || "Jogo"
    const rewardImage = notification.itemImage || notification.rewardImage
    const rewardName = notification.rewardDisplay || notification.itemName || "Recompensa"

    const isCoinsReward = notification.rewardType === "moeda" && notification.coinSymbol && notification.coinAmount

    const wonText = window.i18n ? window.i18n.t('notifications.won') : 'ganhou'
    
    div.innerHTML = `
      <div class="flex flex-col gap-1">
        <div class="flex items-center gap-2 flex-wrap" style="${cleanFont} font-size: 11px; letter-spacing: -0.5px;">
          <span class="text-muted-foreground">
            <span class="text-foreground" style="${usernameStyle}">@${username}</span>
            ${wonText}
          </span>
          ${
            isCoinsReward
              ? `
            <div class="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 rounded-full border border-emerald-500/30">
              <img src="${rewardImage}" alt="${notification.coinSymbol}" class="size-3" onerror="this.src='/images/coins/mine.png'">
              <span class="text-emerald-400 font-bold">+${notification.coinAmount}</span>
              <span class="text-emerald-400">${notification.coinSymbol}</span>
            </div>
          `
              : `
            <div class="flex items-center gap-1.5">
              ${rewardImage ? `<img src="${rewardImage}" alt="${rewardName}" class="size-4 object-contain">` : ""}
              <span class="text-emerald-400 font-bold">${rewardName}</span>
            </div>
          `
          }
          <span class="text-muted-foreground">
            no <span class="text-foreground">${gameName}</span>
          </span>
        </div>
        
        <span class="text-muted-foreground/60" style="${cleanFont} font-size: 9px;">${window.i18n ? window.i18n.t('notifications.now') : 'Agora'}</span>
      </div>
    `
  } else {
    const coin = parsedData.coin || notification.coin || "BTC"
    const amount = parsedData.amount || notification.amount || 0

    const rawUsername = parsedData.username || notification.username || "Minerador"
    const username = String(rawUsername).toUpperCase()

    const coinImage = getCoinImage(coin)

    const minedText = window.i18n ? window.i18n.t('notifications.mined') : 'minerou'
    
    div.innerHTML = `
      <div class="flex flex-col gap-1">
        <div class="flex items-center gap-2 flex-wrap" style="${cleanFont} font-size: 11px; letter-spacing: -0.5px;">
          <span class="text-muted-foreground">
            <span class="text-foreground" style="${usernameStyle}">@${username}</span>
            ${minedText}
          </span>
          <div class="flex items-center gap-1 px-2 py-0.5 bg-muted/50 rounded-full border border-border">
            <img src="${coinImage}" alt="${coin}" class="size-3" onerror="this.style.display='none'">
            <span style="font-family: ui-monospace, monospace; font-weight: 600; font-size: 11px;">${
              Number.parseFloat(amount) < 0.00000001 
                ? Number.parseFloat(amount).toExponential(4) 
                : Number.parseFloat(amount).toFixed(10).replace(/\.?0+$/, '')
            }</span>
            <span class="text-muted-foreground" style="font-size: 11px;">${coin}</span>
          </div>
        </div>
        
        <span class="text-muted-foreground/60" style="${cleanFont} font-size: 9px;">${window.i18n ? window.i18n.t('notifications.now') : 'Agora'}</span>
      </div>
    `
  }

  setTimeout(() => {
    div.style.opacity = "1"
    div.style.transform = "translateY(0)"
  }, 50)

  return div
}

function addSystemNotification(data) {
  const isGameNotification = data.type === "game" || data.type === "game_reward"

  const newNotification = {
    username: data.username,
    type: data.type || "mining",
    coin: data.coin,
    amount: data.amount,
    game: data.game,
    gameName: data.gameName,
    rewardType: data.rewardType,
    rewardImage: data.rewardImage,
    rewardDisplay: data.rewardDisplay,
    itemName: data.itemName,
    itemImage: data.itemImage,
    message: data.message,
    horario: new Date().toISOString(),
  }

  if (isGameNotification) {
    notificationQueue.unshift(newNotification)
  } else {
    notificationQueue.push(newNotification)
  }

  if (!isProcessingQueue) {
    processNotificationQueue()
  }
}

async function processNotificationQueue() {
  if (notificationQueue.length === 0) {
    isProcessingQueue = false
    return
  }

  isProcessingQueue = true

  const notification = notificationQueue.shift()

  systemNotificationsData.unshift(notification)

  if (systemNotificationsData.length > 50) {
    systemNotificationsData = systemNotificationsData.slice(0, 50)
  }

  if (currentTab === "sistema") {
    const container = document.getElementById("notifications-container")
    if (container) {
      const emptyMessage = container.querySelector(".text-muted-foreground")
      // Verifica se é o texto "Nenhuma atividade" do novo layout
      if (
        emptyMessage &&
        (emptyMessage.textContent.includes("Nenhuma atividade") || emptyMessage.textContent.includes("descansando"))
      ) {
        container.innerHTML = ""
      }

      const notificationEl = createSystemNotificationElement(notification)
      container.insertBefore(notificationEl, container.firstChild)

      const items = container.querySelectorAll(".notification-item")
      if (items.length > 50) {
        for (let i = 50; i < items.length; i++) {
          items[i].remove()
        }
      }
    }
  }

  setTimeout(() => {
    processNotificationQueue()
  }, NOTIFICATION_DELAY)
}

window.addSystemNotification = addSystemNotification

// ====================================================================
// TUTORIAL INTERATIVO CORRIGIDO (AUTO START & POINTER EVENTS)
// ====================================================================
const TutorialNotificacoes = {
  targetNotificationId: null,
  activeTooltip: null,
  clonedElements: [],
  isLocked: false,

  preventDefault(e) {
    e.preventDefault();
  },

  init() {
    return localStorage.getItem("tutorial_notificacoes_concluido") !== "1"
  },

  startIfNeeded(notifications) {
    if (!this.init()) return

    const isMobile = window.innerWidth < 1024
    
    // No mobile, pula direto para o estoque (não tem interface de notificações)
    if (isMobile) {
      setTimeout(() => this.highlightEstoqueMobile(), 500)
      return
    }
    
    // Desktop: mostra notificações primeiro
    let notificationWithAction = notifications.find(
      (n) => n.titulo && n.titulo.toLowerCase().includes("presente de boas-vindas") && n.action_url,
    )

    if (!notificationWithAction) {
      notificationWithAction = notifications.find((n) => n.action_url && n.action_label)
    }

    if (!notificationWithAction) {
      // Se não tem notificação, vai direto para o estoque
      setTimeout(() => this.highlightEstoque(), 500)
      return
    }

    this.targetNotificationId = notificationWithAction.id

    if (currentTab !== "pessoal") {
      switchNotificationTab("pessoal")
      setTimeout(() => this.highlightNotification(), 500)
    } else {
      setTimeout(() => this.highlightNotification(), 200)
    }
  },

  lockScroll() {
    if (this.isLocked) return;
    this.isLocked = true;
    document.body.style.overflow = 'hidden';
    document.body.style.height = '100vh';
    document.body.style.touchAction = 'none';
    document.addEventListener('touchmove', this.preventDefault, { passive: false });
    document.addEventListener('wheel', this.preventDefault, { passive: false });
    document.addEventListener('scroll', this.preventDefault, { passive: false });
  },

  unlockScroll() {
    this.isLocked = false;
    document.body.style.overflow = '';
    document.body.style.height = '';
    document.body.style.touchAction = '';
    document.removeEventListener('touchmove', this.preventDefault);
    document.removeEventListener('wheel', this.preventDefault);
    document.removeEventListener('scroll', this.preventDefault);
  },

  createOverlay() {
    if (document.getElementById("tutorial-overlay")) return

    const overlay = document.createElement("div")
    overlay.id = "tutorial-overlay"
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background-color: rgba(0, 0, 0, 0.85);
      z-index: 9998;
      opacity: 0;
      transition: opacity 0.3s ease;
      pointer-events: auto;
    `
    // Permite clicar fora se for a etapa final
    overlay.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      // Se a etapa for "Tudo pronto", clicar no fundo também libera
      if (document.body.innerText.includes("Tudo pronto")) {
          this.complete();
      } else {
          this.shakeSpotlight();
      }
    };

    document.body.appendChild(overlay)
    requestAnimationFrame(() => { overlay.style.opacity = "1" })
  },

  shakeSpotlight() {
    const target = this.clonedElements.find(el => el.style.pointerEvents === 'auto');
    if (target) {
      target.style.animation = 'none';
      target.offsetHeight; 
      target.style.animation = 'tutorial-shake 0.5s cubic-bezier(.36,.07,.19,.97) both';
      setTimeout(() => {
        target.style.animation = 'tutorial-pulse 2s infinite';
      }, 500);
    }
  },

  highlightNotification() {
    const notificationsContainer = document.getElementById("notifications-container")
    if (!notificationsContainer) return
    const targetCard = notificationsContainer.querySelector(`[data-notification-id="${this.targetNotificationId}"]`)
    if (!targetCard) return

    targetCard.scrollIntoView({ block: "center", behavior: "smooth" })

    setTimeout(() => {
      this.createOverlay()
      this.createSpotlight(targetCard, "notification")
    }, 300)
  },

  highlightEstoqueMobile() {
    const estoqueButton = document.getElementById('estoque-toggle') || 
                          document.querySelector('.mobile-menu-item[data-page="inventario"]')
    
    const cenarioElement = document.getElementById("cenario-background") || 
                           document.querySelector(".cenario-container") || 
                           document.getElementById("game-area")
    
    if (!estoqueButton) {
      this.complete()
      return
    }

    if (cenarioElement) {
        cenarioElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }

    setTimeout(() => {
      this.lockScroll()
      this.createOverlay()

      if (cenarioElement) {
        this.createSpotlight(cenarioElement, "visual-context")
      }

      this.createSpotlight(estoqueButton, "estoque-mobile")
      estoqueButton.scrollIntoView({ behavior: 'smooth', block: 'center' })

    }, 600)
  },

  highlightEstoque() {
    this.cleanup() // Limpa overlay anterior
    
    const isMobile = window.innerWidth < 1024
    if (isMobile) {
        this.highlightEstoqueMobile();
        return;
    }
    
    // DESKTOP Lógica
    const cenarioElement = document.getElementById("cenario-background") || document.querySelector(".cenario-container");
    const estoqueElement = document.getElementById("estoque-toggle");

    if (!cenarioElement) {
      this.complete(); 
      return;
    }

    cenarioElement.scrollIntoView({ block: "center", behavior: "smooth" })

    setTimeout(() => {
      this.createOverlay()
      
      // Destaque visual (clicável para finalizar também)
      this.createSpotlight(cenarioElement, "scenario") 
      
      // Destaque do estoque se existir
      if (estoqueElement) this.createSpotlight(estoqueElement, "inventory") 

      const finalMessage = translateNotification('Tudo pronto!<br>Estoque liberado.')
      const buttonText = translateNotification('OK, ENTENDI')
      const textHTML = `
        <div style="display: flex; flex-direction: column; gap: 0.8rem; font-family: 'Silkscreen', cursive;">
          <p style="font-size: 12px; line-height: 1.4; margin: 0; color: white;">
              ${finalMessage}
          </p>
          <div style="display: flex; justify-content: flex-end;">
              <button onclick="TutorialNotificacoes.complete()" style="padding: 6px 16px; background: white; color: #3b82f6; border: none; border-radius: 4px; font-weight: normal; cursor: pointer; font-size: 11px; font-family: 'Silkscreen', cursive; text-transform: uppercase;">${buttonText}</button>
          </div>
        </div>
      `
      this.createTooltip(estoqueElement || cenarioElement, textHTML, "auto")
    }, 500)
  },

  createSpotlight(originalElement, type) {
    const rect = originalElement.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return

    const clone = originalElement.cloneNode(true)
    this.clonedElements.push(clone)

    clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"))
    clone.removeAttribute("id")

    const computedStyle = window.getComputedStyle(originalElement)

    // --- CONFIGURAÇÃO DE EVENTOS DE CLIQUE ---
    
    // 1. Notificação (Clickthrough para o botão original)
    if (type === "notification") {
      clone.onclick = (e) => {
        if (e.target.tagName === "BUTTON" || e.target.closest("button")) return
        originalElement.click()
      }
    } 
    // 2. Mobile Estoque (Abre de verdade e completa)
    else if (type === "estoque-mobile") {
      clone.style.pointerEvents = "auto"
      clone.style.zIndex = "10000"
      clone.onclick = (e) => {
        e.preventDefault(); e.stopPropagation();
        originalElement.click()
        this.complete()
      }
    } 
    // 3. Desktop Inventory (Abre de verdade e completa)
    else if (type === "inventory") {
      clone.style.pointerEvents = "auto"
      clone.style.cursor = "pointer"
      clone.style.zIndex = "10000"
      clone.onclick = (e) => {
        e.preventDefault(); e.stopPropagation();
        originalElement.click() 
        this.complete()
      }
    }
    // 4. Scenario (Desktop/Mobile) - AGORA TAMBÉM FINALIZA O TUTORIAL AO CLICAR
    else if (type === "visual-context" || type === "scenario") {
      clone.style.cursor = "pointer" 
      clone.style.pointerEvents = "auto" 
      clone.style.zIndex = "9999"
      clone.onclick = (e) => {
        e.preventDefault(); e.stopPropagation();
        this.complete(); // Clicar no cenário agora remove o tutorial
      }
    }
    else {
      clone.style.cursor = "default"
    }

    clone.style.cssText = `
        position: fixed;
        top: ${rect.top}px;
        left: ${rect.left}px;
        width: ${rect.width}px;
        height: ${rect.height}px;
        z-index: ${clone.style.zIndex || '9999'};
        margin: 0;
        padding: ${computedStyle.padding};
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 0 0 4px #3b82f6, 0 0 50px rgba(59, 130, 246, 0.5);
        background-color: ${computedStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' ? computedStyle.backgroundColor : '#1a1a1a'};
        border-radius: ${computedStyle.borderRadius};
        border: ${computedStyle.border};
        animation: tutorial-pulse 2s infinite;
        cursor: ${clone.style.cursor || 'default'};
        transform: none;
        box-sizing: border-box;
    `
    if (originalElement.tagName === 'IMG') clone.style.objectFit = computedStyle.objectFit;

    document.body.appendChild(clone)

    // Badge para inventory (desktop)
    if (type === "inventory") {
      const badge = document.createElement("span")
      badge.style.cssText = `
        position: absolute;
        top: -8px;
        right: -8px;
        background: #ef4444;
        color: white;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: bold;
        z-index: 10001;
        animation: tutorial-pulse 2s infinite;
      `
      badge.innerText = "1"
      clone.appendChild(badge)
    }

    // Tooltips
    if (type === "estoque-mobile") {
      const translatedText = translateNotification('Acesse seu <strong>Estoque</strong>!')
      const content = `
        <div style="display: flex; flex-direction: column; gap: 0.5rem; font-family: 'Silkscreen', cursive;">
          <p style="font-size: 11px; line-height: 1.4; margin: 0; color: white;">${translatedText}</p>
        </div>`
      this.createTooltip(clone, content, "auto")
  } else if (type === "notification") {
const translatedText = translateNotification('Clique em coletar.')
const content = `<span style="font-family: 'Silkscreen', cursive; font-size: 11px;">${translatedText}</span>`
this.createTooltip(clone, content, "left")
this.createSkipButton()
}
  },

  createTooltip(targetElement, content, position) {
    if (this.activeTooltip) this.activeTooltip.remove()

    const tooltip = document.createElement("div")
    tooltip.id = "tutorial-helper-tooltip"
    tooltip.innerHTML = content
    tooltip.style.cssText = `
      position: fixed;
      background-color: #3b82f6;
      color: white;
      padding: 12px;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.5);
      z-index: 10002;
      max-width: 280px;
      opacity: 0;
      transition: all 0.3s ease;
      pointer-events: auto; /* IMPORTANTE: Permite clique no botão dentro do tooltip */
    `
    const rect = targetElement.getBoundingClientRect()
    let topPos = rect.bottom + 15
    let leftPos = rect.left + (rect.width / 2) - 140
    
    if (leftPos < 10) leftPos = 10
    if (leftPos + 280 > window.innerWidth) leftPos = window.innerWidth - 290
    if (topPos + 100 > window.innerHeight) topPos = rect.top - 80 

    if (position === 'left') {
          tooltip.style.top = `${rect.top}px`
          tooltip.style.left = `${rect.left - 200}px`
    } else {
        tooltip.style.top = `${topPos}px`
        tooltip.style.left = `${leftPos}px`
    }
    document.body.appendChild(tooltip)
    requestAnimationFrame(() => tooltip.style.opacity = "1")
    this.activeTooltip = tooltip
  },

  createSkipButton() {
    const skipButton = document.createElement("button")
    skipButton.id = "tutorial-skip-button"
    skipButton.innerText = translateNotification('Pular')
    skipButton.style.cssText = "position: fixed; bottom: 20px; right: 20px; color: white; text-decoration: underline; background: none; border: none; cursor: pointer; z-index: 10002; font-size: 11px; font-family: 'Silkscreen', cursive;"
    skipButton.onclick = () => this.skip()
    document.body.appendChild(skipButton)
  },

  cleanup() {
    this.unlockScroll();
    const overlay = document.getElementById("tutorial-overlay")
    if (overlay) {
      overlay.style.opacity = "0"
      setTimeout(() => overlay.remove(), 300)
    }
    this.clonedElements.forEach((el) => {
      el.style.opacity = "0"
      setTimeout(() => el.remove(), 300)
    })
    this.clonedElements = []
    const ids = ["tutorial-skip-button", "tutorial-helper-tooltip"]
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) el.remove()
    })
    if (this.activeTooltip) this.activeTooltip.remove()
  },

  complete() {
    this.cleanup()
    localStorage.setItem("tutorial_notificacoes_concluido", "1")
  },

  skip() { this.complete() },
}

window.TutorialNotificacoes = TutorialNotificacoes

// =========================================================================
// CORREÇÃO CRÍTICA NA TRANSIÇÃO DA NOTIFICAÇÃO
// =========================================================================
function handleNotificationAction(url, notificationId) {
  // Verifica se o tutorial está ativo ANTES de deletar a notificação
  const tutorialOverlay = document.getElementById("tutorial-overlay")
  const isTutorialActive = !!tutorialOverlay;

  deleteNotification(notificationId)

  // Se o tutorial estava ativo, limpamos a etapa atual (Notificação)
  if (isTutorialActive) {
    TutorialNotificacoes.cleanup()
  }

  const notificationsSidebar = document.getElementById("notifications-sidebar")
  if (notificationsSidebar) {
    notificationsSidebar.classList.add("translate-x-full")
  }

  // Aguarda a sidebar fechar para iniciar a próxima etapa (Cenário/Estoque)
  setTimeout(() => {
    // Se o tutorial estava ativo antes do clique, continuamos para a próxima etapa
    if (isTutorialActive) {
        console.log("[v0] Tutorial: Transição para etapa de Estoque/Cenário")
        TutorialNotificacoes.highlightEstoque()
    } else {
        // Fluxo normal (sem tutorial) - Abre o estoque automaticamente se for desktop
        const isMobile = window.innerWidth < 1024
        if (!isMobile) {
             const estoqueToggle = document.getElementById("estoque-toggle")
             if (estoqueToggle) estoqueToggle.click()
        }
    }
  }, 300)
}

document.addEventListener("DOMContentLoaded", () => {
  loadNotifications().then(() => {
    if (notificationsData.length === 0) {
      currentTab = "sistema"
      switchNotificationTab("sistema")
    }
    
    // START AUTOMÁTICO RESTAURADO
    TutorialNotificacoes.startIfNeeded(notificationsData)
  })

  loadSystemNotifications()

  setInterval(() => {
    if (currentTab === "pessoal") {
      loadNotifications()
    }
  }, 30000)

  setInterval(() => {
    if (currentTab === "sistema") {
      loadSystemNotifications()
    }
  }, 15000)
})
