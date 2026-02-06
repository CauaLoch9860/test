window.latestRankingData = window.latestRankingData || null

const Ranking = {
  currentPage: 0,
  itemsPerPage: 5,
  allRanking: [],
  isLoading: false,
  currentUserId: null,
  lastDataSignature: null,
  isInitialized: false,

  async loadMiningRanking() {
    const container = document.getElementById("ranking-mineracao-container")
    if (!container || this.isLoading) return

    this.isLoading = true

    try {
      const response = await fetch("/api/ranking/mineracao")
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const data = await response.json()

      if (data.success && data.ranking) {
        this.allRanking = data.ranking
        this.currentUserId = data.currentUserId 
        window.latestRankingData = data.ranking
        this.renderMiningRanking()
      }
    } catch (error) {
      console.error("[Ranking] Erro:", error)
    } finally {
      this.isLoading = false
    }
  },

  renderMiningRanking() {
    const container = document.getElementById("ranking-mineracao-container")
    if (!container) return

    if (this.allRanking.length === 0) {
      const emptyMsg = window.i18n ? window.i18n.t('ranking.noMiners') : 'Nenhum minerador ativo no momento'
      container.innerHTML = `
        <div class="p-4 text-center text-muted-foreground" style="font-family: 'VT323', monospace; font-size: 18px;">
          <span>${emptyMsg}</span>
        </div>
      `
      return
    }

    const startIdx = this.currentPage * this.itemsPerPage
    const endIdx = startIdx + this.itemsPerPage
    const paginated = this.allRanking.slice(startIdx, endIdx)

    const rankingHTML = paginated
      .map((user, index) => {
        const realIndex = startIdx + index
        const isTop3 = realIndex < 3
        const isFeatured = realIndex === 0

        // Cores de Eficiência
        let efficiencyColor = "text-green-400" 
        if (user.eficiencia < 90) efficiencyColor = "text-yellow-400"
        if (user.eficiencia < 80) efficiencyColor = "text-red-400"

        const avatarImage = user.charImage || "images/chars/default.png"
        const avatarHTML = `<img src="${avatarImage}" alt="${user.username}" class="w-full h-full object-cover" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(user.username)}&background=random&color=fff&size=128'">`

        const displayName =
          user.username.length > 8 ? user.username.substring(0, 8).toUpperCase() : user.username.toUpperCase()

        const isCurrentUser = this.currentUserId && (String(user.userId) === String(this.currentUserId))
        
        const youLabel = window.i18n ? window.i18n.t('ranking.you') : 'VOCÊ'
        const spyOrYouBadge = isCurrentUser 
          ? `<div class="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded text-xs bg-muted hover:bg-muted/80 transition-colors border border-transparent hover:border-white/10" style="font-family: 'VT323', monospace; font-size: 14px;">
               <span class="text-green-400">#${youLabel}</span>
             </div>`
          : `<button 
               onclick="window.Ranking.showConfirmModal(${user.userId}, '${user.username}')"
               class="flex items-center gap-1 px-2 py-1.5 rounded text-xs bg-muted hover:bg-accent transition-colors border border-transparent hover:border-white/10"
               title="Espiar cenário de ${user.username}">
               <img src="images/spy.png" alt="Spy" class="size-5 object-contain opacity-80 hover:opacity-100 transition-opacity">
             </button>`

        // ======================= DESTAQUE (#1) =======================
        if (isFeatured) {
          return `
            <div class="flex items-center gap-2 ranking-item">
              <div class="flex items-center justify-center rounded text-xl px-2 h-14 bg-muted text-muted-foreground" style="font-family: 'VT323', monospace;">#${user.posicao}</div>
              
              <div class="w-14 h-14 rounded-lg overflow-hidden bg-muted flex items-center justify-center flex-shrink-0 border-2 border-secondary relative">
                ${avatarHTML}
              </div>
              
              <div class="flex-1 flex items-center justify-between py-3 px-3 rounded-lg bg-accent/80 border border-transparent">
                <div class="flex flex-col min-w-0">
                  <div class="flex items-baseline gap-2">
                    <span class="text-2xl truncate text-foreground" style="font-family: 'VT323', monospace; text-shadow: 0 0 1px currentColor;">${displayName}</span>
                  </div>
                  <div class="flex items-center gap-2 text-sm text-muted-foreground mt-1" style="font-family: 'VT323', monospace;">
                    <span class="${efficiencyColor}">${user.eficiencia}% ${window.i18n ? window.i18n.t('ranking.efficiency') : 'efic'}</span>
                    <span>•</span>
                    <span>${user.temperatura}°C</span>
                  </div>
                </div>
                
                <div class="flex items-center gap-2.5 flex-shrink-0">
                  <div class="flex flex-col items-end" style="font-family: 'VT323', monospace;">
                    <span class="text-lg text-foreground whitespace-nowrap" style="text-shadow: 0 0 1px currentColor;">
                      ${user.hashrateEfetivo} GH/s
                    </span>
                    <span class="text-xs text-muted-foreground mt-0.5 whitespace-nowrap">de ${user.hashrateTotal} GH/s</span>
                  </div>
                  
                  ${spyOrYouBadge}
                </div>
              </div>
            </div>
          `
        }

        // ======================= NORMAL (#2+) =======================
        return `
          <div class="flex items-center gap-2 ranking-item">
            <div class="flex items-center justify-center rounded text-lg px-2 h-12 ${isTop3 ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground"}" style="font-family: 'VT323', monospace;">#${user.posicao}</div>
            
            <div class="w-14 h-14 rounded-lg overflow-hidden bg-muted flex items-center justify-center flex-shrink-0 ${isTop3 ? "border-2 border-secondary" : "border border-border"} relative">
              ${avatarHTML}
            </div>
            
            <div class="flex-1 flex items-center justify-between py-2 px-2.5 rounded hover:bg-accent/50 transition-colors">
              <div class="flex flex-col min-w-0">
                <div class="flex items-baseline gap-2">
                  <span class="text-xl truncate text-foreground" style="font-family: 'VT323', monospace; text-shadow: 0 0 1px currentColor;">${displayName}</span>
                </div>
                <div class="flex items-center gap-2 text-sm text-muted-foreground mt-0.5" style="font-family: 'VT323', monospace;">
                  <span class="${efficiencyColor}">${user.eficiencia}% efic</span>
                  <span>•</span>
                  <span>${user.temperatura}°C</span>
                </div>
              </div>
              
              <div class="flex items-center gap-2.5 flex-shrink-0">
                <div class="flex flex-col items-end" style="font-family: 'VT323', monospace;">
                  <span class="text-base text-foreground whitespace-nowrap" style="text-shadow: 0 0 1px currentColor;">
                    ${user.hashrateEfetivo} GH/s
                  </span>
                  <span class="text-xs text-muted-foreground mt-0.5 whitespace-nowrap">de ${user.hashrateTotal} GH/s</span>
                </div>
                
                ${spyOrYouBadge}
              </div>
            </div>
          </div>
        `
      })
      .join("")

    const hasNextPage = endIdx < this.allRanking.length
    const hasPrevPage = this.currentPage > 0

    container.innerHTML = `
      <div class="space-y-4">
        ${rankingHTML}
        
        <div class="flex items-center justify-center gap-2 pt-4 border-t border-border">
          <button id="ranking-prev" class="flex items-center gap-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${hasPrevPage ? "bg-accent hover:bg-muted text-foreground cursor-pointer" : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"}">
            <svg xmlns="http://www.w3.org/2000/svg" class="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <span class="text-base text-muted-foreground" style="font-family: 'VT323', monospace;">${this.currentPage + 1}</span>
          <button id="ranking-next" class="flex items-center gap-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${hasNextPage ? "bg-accent hover:bg-muted text-foreground cursor-pointer" : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"}">
            <svg xmlns="http://www.w3.org/2000/svg" class="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    `

    const prevBtn = document.getElementById("ranking-prev")
    const nextBtn = document.getElementById("ranking-next")

    if (hasPrevPage && prevBtn) {
      prevBtn.addEventListener("click", () => {
        this.currentPage--
        this.lastDataSignature = null 
        this.renderMiningRanking()
      })
    }

    if (hasNextPage && nextBtn) {
      nextBtn.addEventListener("click", () => {
        this.currentPage++
        this.lastDataSignature = null
        this.renderMiningRanking()
      })
    }
  },

  showRankingError(message) {
    const container = document.getElementById("ranking-mineracao-container")
    if (!container) return

    container.innerHTML = `
      <div class="p-4 text-center text-red-400" style="font-family: 'VT323', monospace; font-size: 18px;">
        <span>${message}</span>
      </div>
    `
  },

  init() {
    const container = document.getElementById("ranking-mineracao-container")
    if (!container) return
    
    this.isInitialized = true
    this.loadMiningRanking()
  },

  showConfirmModal(userId, username) {
    const existingModal = document.getElementById("spy-confirm-modal")
    if (existingModal) existingModal.remove()
    
    const spyMode = window.i18n ? window.i18n.t('ranking.spyMode') : 'MODO ESPIÃO'
    const spyConfirm = window.i18n ? window.i18n.t('ranking.spyConfirm') : 'Você está prestes a espiar a sala de:'
    const confirmIntrusion = window.i18n ? window.i18n.t('ranking.confirmIntrusion') : 'Deseja confirmar a intrusão?'
    const cancelBtnText = window.i18n ? window.i18n.t('ranking.cancel') : 'CANCELAR'
    const confirmBtnText = window.i18n ? window.i18n.t('ranking.confirm') : 'CONFIRMAR'
    
    const modal = document.createElement("div")
    modal.id = "spy-confirm-modal"
    modal.className = "fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-200"
    
    modal.innerHTML = `
      <div class="bg-card border border-border rounded-xl shadow-2xl w-full max-w-[350px] mx-4 overflow-hidden transform scale-100 transition-all">
        <div class="bg-gradient-to-r from-primary/10 to-transparent px-4 py-3 border-b border-border flex items-center justify-center gap-2">
          <img src="images/spy.png" alt="Spy Mode" class="size-6 object-contain">
          <h3 class="text-xl font-bold text-foreground tracking-wide" style="font-family: 'VT323', monospace;">${spyMode}</h3>
        </div>
        <div class="px-5 py-5 text-center">
          <p class="text-lg text-muted-foreground leading-snug mb-2" style="font-family: 'VT323', monospace;">
            ${spyConfirm}
          </p>
          <div class="bg-muted/50 rounded py-1 px-3 mb-3 inline-block">
            <span class="text-foreground text-xl font-bold tracking-wide font-sans">@${username.toUpperCase()}</span>
          </div>
          <p class="text-base text-muted-foreground/80" style="font-family: 'VT323', monospace;">
            ${confirmIntrusion}
          </p>
        </div>
        <div class="flex gap-3 px-5 pb-5">
          <button id="spy-cancel-btn" class="flex-1 px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded border border-transparent hover:border-border transition-all text-lg" style="font-family: 'VT323', monospace;">${cancelBtnText}</button>
          <button id="spy-confirm-btn" class="flex-1 px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded shadow-lg shadow-primary/20 transition-all text-lg" style="font-family: 'VT323', monospace;">${confirmBtnText}</button>
        </div>
      </div>
    `
    document.body.appendChild(modal)

    const cancelBtn = document.getElementById("spy-cancel-btn")
    const confirmBtn = document.getElementById("spy-confirm-btn")

    const closeModal = () => modal.remove()

    cancelBtn.addEventListener("click", closeModal)
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal()
    })
    confirmBtn.addEventListener("click", () => {
      closeModal()
      this.spyUser(userId, username)
    })

    const escHandler = (e) => {
      if (e.key === "Escape") {
        closeModal()
        document.removeEventListener("keydown", escHandler)
      }
    }
    document.addEventListener("keydown", escHandler)
  },

  async spyUser(userId, username) {
    try {
      const cenarioContainer = document.getElementById("cenario-container")
      const prateleiraContainer = document.getElementById("prateleiras-container")

      if (cenarioContainer && prateleiraContainer && typeof window.spyCenario === "function") {
        window.spyCenario(userId, username)
        setTimeout(() => {
          const cenarioElement = document.getElementById("cenario-background") || document.getElementById("cenario-container") || document.querySelector(".cenario-container")
          if (cenarioElement) cenarioElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, 300)
      } else {
        sessionStorage.setItem("spyMode", JSON.stringify({ userId: userId, username: username }))
        if (typeof window.loadPage === "function") {
          await window.loadPage("dashboard")
          setTimeout(() => {
            const cenarioElement = document.getElementById("cenario-background") || document.getElementById("cenario-container") || document.querySelector(".cenario-container")
            if (cenarioElement) cenarioElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }, 800)
        }
      }
    } catch (error) {
      console.error("[v0] Erro ao espiar usuário:", error)
    }
  },
}

window.Ranking = Ranking
