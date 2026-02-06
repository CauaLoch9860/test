// ==========================================
// MÓDULO TUTORIAL (VERSÃO ANTI-GHOST & BLINDADA)
// ==========================================
const TutorialInventario = {
  clonedElement: null,
  debugFrame: null,
  activeTooltip: null,
  isClosing: false,      // Trava para impedir duplo fechamento
  autoCloseTimer: null,  // Timer de segurança

  shouldRun() {
    return localStorage.getItem("tutorial_inventario_concluido") !== "1"
  },

  start() {
    if (!this.shouldRun()) return

    // [SEGURANÇA MÁXIMA]
    // Se JÁ existe um overlay na tela (porque o usuário clicou rápido demais), 
    // aborta imediatamente para não criar um segundo overlay em cima.
    if (document.getElementById("tutorial-overlay")) {
        console.log("[Tutorial] Tentativa de iniciar duplicado bloqueada.");
        return;
    }

    // Reseta estados
    this.isClosing = false
    if (this.autoCloseTimer) clearTimeout(this.autoCloseTimer)

    const isMobile = window.innerWidth < 1024

    // MOBILE: Busca o ícone do menu inferior
    // DESKTOP: Busca no menu lateral
    const menuTarget = isMobile 
      ? document.querySelector('.mobile-menu-item[data-page="inventario"]')
      : document.querySelector('.menu-item[data-page="inventario"]:not(.mobile-menu-item)')

    if (!menuTarget) {
      console.warn("[Tutorial] Botão de inventário não encontrado.")
      this.complete()
      return
    }

    menuTarget.scrollIntoView({ block: "center", behavior: "smooth" })

    setTimeout(() => {
      // Verifica de novo se não criou um overlay nesse meio tempo (100% seguro)
      if (document.getElementById("tutorial-overlay")) return;
      
      this.createSpotlight(menuTarget, isMobile)
      
      // [NOVO] Auto-close: Fecha sozinho após 5 segundos se o usuário travar/não clicar
      this.autoCloseTimer = setTimeout(() => {
        if (!this.isClosing) {
          console.log("[Tutorial] Fechamento automático por inatividade.")
          this.complete()
        }
      }, 5000)

    }, 500)
  },

  createSpotlight(originalElement, isMobile) {
    if (this.isClosing) return

    // 1. Overlay Escuro
    const overlay = document.createElement("div")
    overlay.id = "tutorial-overlay"
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background-color: rgba(0, 0, 0, 0.85);
      z-index: 9998;
      opacity: 0;
      transition: opacity 0.3s ease;
    `
    // Bloqueia cliques no overlay
    overlay.onclick = (e) => {
      e.preventDefault()
      e.stopPropagation()
    }

    document.body.appendChild(overlay)
    requestAnimationFrame(() => { overlay.style.opacity = "1" })

    const rect = originalElement.getBoundingClientRect()

    // 2. Cria a Moldura de Debug Visual
    this.createDebugFrame(rect)

    if (isMobile) {
      // MOBILE: Traz o elemento original para frente
      originalElement.style.setProperty('z-index', '10000', 'important')
      originalElement.style.setProperty('position', 'relative', 'important')
      
      this.clonedElement = originalElement
      this.createTooltipMobile(originalElement, rect)
    } else {
      // DESKTOP: Cria um clone VISÍVEL
      const clone = originalElement.cloneNode(true)
      this.clonedElement = clone
      
      clone.id = "tutorial-clone-inventario"
      clone.style.cssText = `
        position: fixed;
        top: ${rect.top}px;
        left: ${rect.left}px;
        width: ${rect.width}px;
        height: ${rect.height}px;
        z-index: 10000;
        margin: 0;
        cursor: pointer;
        pointer-events: auto;
        color: white !important;
      `
      
      const textElements = clone.querySelectorAll('*')
      textElements.forEach(el => {
        el.style.color = 'white'
      })

      // [FIX] once: true impede múltiplos disparos
      clone.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        this.complete()
        setTimeout(() => originalElement.click(), 50)
      }, { once: true })

      document.body.appendChild(clone)
      this.createTooltipDesktop(clone)
    }
  },

  createDebugFrame(rect) {
    if (this.isClosing) return

    const frame = document.createElement("div")
    frame.id = "tutorial-debug-frame"
    
    const padding = 8
    
    frame.style.cssText = `
      position: fixed;
      top: ${rect.top - padding}px;
      left: ${rect.left - padding}px;
      width: ${rect.width + (padding * 2)}px;
      height: ${rect.height + (padding * 2)}px;
      z-index: 9999;
      pointer-events: none;
      border: 3px solid #3b82f6;
      background-color: rgba(59, 130, 246, 0.1);
      border-radius: 8px;
      box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.3), 0 0 20px rgba(59, 130, 246, 0.4);
    `

    // Badge "NOVO ITEM"
    const badge = document.createElement("span")
    badge.innerText = "1"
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
      z-index: 10002;
      box-shadow: 0 2px 8px rgba(0,0,0,0.4);
    `

    frame.appendChild(badge)
    document.body.appendChild(frame)
    this.debugFrame = frame
  },

  createTooltipMobile(targetElement, rect) {
    if (this.isClosing) return

    const tooltip = document.createElement("div")
    tooltip.id = "tutorial-helper-tooltip"
    
    tooltip.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 0.8rem; font-family: 'VT323', monospace;">
        <div style="border-bottom: 1px dashed #3b82f6; padding-bottom: 6px; margin-bottom: 2px;">
           <strong style="color: #ffffff; letter-spacing: 1px;">SYSTEM_MSG:</strong>
        </div>
        <p style="font-size: 16px; line-height: 1.2; margin: 0; color: #e4e4e7;">
          Recompensa transferida para o <strong style="color: #60a5fa;">INVENTÁRIO</strong>.
        </p>
        <div style="display: flex; justify-content: flex-end; margin-top: 4px;">
           <button id="btn-entendi-inv" style="padding: 6px 20px; background: #3b82f6; color: white; border: 1px solid #60a5fa; border-radius: 0; font-weight: bold; cursor: pointer; font-size: 14px; font-family: 'VT323', monospace; box-shadow: 2px 2px 0 #1e3a8a;">CONFIRMAR</button>
        </div>
      </div>
    `
    
    const bottomPosition = window.innerHeight - rect.top + 25
    
    tooltip.style.cssText = `
      position: fixed;
      bottom: ${bottomPosition}px;
      left: 50%;
      transform: translateX(-50%);
      background-color: #09090b;
      border: 2px solid #3b82f6;
      color: white;
      padding: 12px;
      box-shadow: 0 0 0 2px rgba(0,0,0,0.8), 0 10px 20px rgba(0,0,0,0.9);
      z-index: 10001;
      width: 85%;
      max-width: 320px;
      opacity: 0;
      transition: all 0.2s steps(4, end);
    `

    document.body.appendChild(tooltip)
    
    const btn = document.getElementById("btn-entendi-inv")
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        this.complete()
      }, { once: true })
    }

    requestAnimationFrame(() => { tooltip.style.opacity = "1" })
    this.activeTooltip = tooltip
  },

  createTooltipDesktop(targetElement) {
    if (this.isClosing) return

    const tooltip = document.createElement("div")
    tooltip.id = "tutorial-helper-tooltip"
    
    tooltip.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 0.5rem; font-family: 'VT323', monospace;">
        <p style="font-size: 14px; margin: 0; color: #e4e4e7;">
          <strong style="color: #ffffff;">&gt;</strong> Itens enviados para o Inventário.
        </p>
        <div style="display: flex; justify-content: flex-end;">
           <button id="btn-entendi-inv" style="padding: 2px 10px; background: #3b82f6; color: white; border: none; font-weight: bold; cursor: pointer; font-size: 12px; font-family: 'VT323', monospace;">OK</button>
        </div>
      </div>
    `
    
    const rect = targetElement.getBoundingClientRect()
    let leftPos = rect.right + 20
    let topPos = rect.top

    tooltip.style.cssText = `
      position: fixed;
      left: ${leftPos}px;
      top: ${topPos}px;
      background-color: #09090b;
      border: 1px solid #3b82f6;
      color: white;
      padding: 8px 12px;
      z-index: 10001;
      min-width: 200px;
      box-shadow: 4px 4px 0 rgba(0,0,0,0.5);
    `

    document.body.appendChild(tooltip)
    
    const btn = document.getElementById("btn-entendi-inv")
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        this.complete()
      }, { once: true })
    }
    this.activeTooltip = tooltip
  },

  cleanup() {
    // 1. Limpa timer
    if (this.autoCloseTimer) {
        clearTimeout(this.autoCloseTimer)
        this.autoCloseTimer = null
    }

    // 2. [MATADORA DE FANTASMAS] 
    // Remove elementos buscando DIRETAMENTE no DOM, independente de variáveis internas.
    // Isso garante que se houver clones duplicados, eles serão removidos.
    
    const overlay = document.getElementById("tutorial-overlay")
    if (overlay) overlay.remove()

    const frame = document.getElementById("tutorial-debug-frame")
    if (frame) frame.remove()
    
    // Tenta remover o clone pelo ID
    const clone = document.getElementById("tutorial-clone-inventario")
    if (clone) clone.remove()
    
    // Remove tooltip
    const tooltip = document.getElementById("tutorial-helper-tooltip")
    if (tooltip) tooltip.remove()

    // 3. Limpeza de Mobile (style injection)
    const isMobile = window.innerWidth < 1024
    if (this.clonedElement && isMobile) {
      this.clonedElement.style.removeProperty('z-index')
      this.clonedElement.style.removeProperty('position')
    } else if (this.clonedElement && this.clonedElement.parentNode) {
       // Fallback caso sobre alguma referência
       this.clonedElement.remove()
    }
    
    this.clonedElement = null
    this.debugFrame = null
    this.activeTooltip = null
  },

  complete() {
    // [CRÍTICO] Previne execução múltipla e recursiva
    if (this.isClosing) return
    this.isClosing = true

    this.cleanup()
    localStorage.setItem("tutorial_inventario_concluido", "1")
  }
}

// ==========================================
// DAILY CHECKIN (OTIMIZADO MOBILE & CENTRALIZADO)
// ==========================================
const DailyCheckin = {
  visibleCount: 5,
  currentIndex: 0,
  stepPx: 112,
  isClaiming: false, // Flag para evitar race condition no claim

  userData: null,
  rewards: [],

  container: null,
  trackEl: null,
  prevBtn: null,
  nextBtn: null,
  rangeEl: null,

  async loadCheckinStatus() {
    // Tenta usar cache primeiro para renderizar rápido
    if (window.latestCheckinData) {
      this.userData = window.latestCheckinData.data
      this.rewards = window.latestCheckinData.data.rewards || []
      this.renderCheckin()
      this.setupCarousel()
      this.updateNavUI()
    }

    try {
      console.log("[v0] ========== LOADING CHECKIN ==========")
      const response = await fetch("/api/checkin/status")
      const data = await response.json()

      console.log("[v0] Checkin API response:", data)

      if (!data.success) {
        throw new Error(data.message || "Falha ao carregar check-in")
      }

      this.userData = data.data
      this.rewards = data.data.rewards || []

      window.latestCheckinData = data

      this.renderCheckin()
      this.setupCarousel()
      this.updateNavUI()
    } catch (err) {
      console.error("[v0] Error loading checkin:", err)
      if (this.container) {
        this.container.innerHTML = `
          <div class="flex items-center justify-center py-8">
            <div class="text-center text-destructive">
              <span class="text-sm" style="font-family: 'VT323', monospace; font-size: 16px;">❌ Erro ao carregar check-in</span>
            </div>
          </div>
        `
      }
    }
  },

  canClaimItem(reward) {
    return reward.can_claim === true
  },

  renderCheckin() {
    this.container = document.getElementById("checkin-diario-container")
    if (!this.container) return

    const claimedCount = this.userData?.claimed_count || 0
    const vipStatus = this.userData?.vip_status || { isActive: false }
    
    const totalRewards = this.rewards.length || 30;
    const progressPercent = Math.min(100, (claimedCount / totalRewards) * 100);

    const rewardsHTML = this.rewards
      .map((reward) => {
        const isClaimed = reward.is_claimed
        const isNext = reward.is_next
        const canClaim = reward.can_claim
        const isVipOnly = reward.is_vip_only || false
        const isUserVip = vipStatus.isActive

        const rewardContent = `
          <img src="/${reward.imagem}" alt="${reward.nome}" class="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 object-contain drop-shadow-md" />
          <div class="font-medium text-white/90 text-center px-0.5 sm:px-1 truncate w-full tracking-wide" style="font-family: 'VT323', monospace; font-size: 10px; sm:font-size: 11px; md:font-size: 13px; text-transform: uppercase; line-height: 1.1;">${reward.nome}</div>
        `

        const dayBadgeHTML = canClaim
          ? `<button class="flex items-center justify-center w-full h-6 sm:h-7 rounded-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all duration-200 uppercase tracking-wide sm:tracking-widest shadow-md shadow-emerald-900/40 border border-emerald-400/30" style="font-family: 'VT323', monospace; font-size: 11px; sm:font-size: 13px;">
              Resgatar
            </button>`
          : isClaimed
            ? `<div class="flex items-center justify-center w-full h-6 sm:h-7 font-bold text-zinc-500 uppercase tracking-wide sm:tracking-widest border border-zinc-800 bg-zinc-900/50 rounded-sm" style="font-family: 'VT323', monospace; font-size: 9px; sm:font-size: 11px; md:font-size: 12px;">
                <svg class="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="square" stroke-linejoin="miter" d="M5 13l4 4L19 7"/></svg>
                COLETADO
              </div>`
            : `<div class="flex items-center justify-center w-full h-6 sm:h-7 rounded-sm font-bold bg-zinc-800/80 text-zinc-500 border border-zinc-700/50" style="font-family: 'VT323', monospace; font-size: 11px; sm:font-size: 13px;">
                DIA ${reward.sequence_day}
              </div>`

        const badgeClasses = isVipOnly
          ? "bg-orange-600 text-white border border-orange-400/40 shadow-sm"
          : "bg-emerald-600 text-white border border-emerald-400/40 shadow-sm";

        return `
          <div class="checkin-card group flex flex-col items-center gap-1.5 sm:gap-2 flex-shrink-0 w-20 sm:w-24 md:w-28 cursor-pointer" data-item-id="${reward.id}">
            
            <div class="w-full flex justify-center px-0.5 mb-0.5">
                 <span class="font-bold px-2 sm:px-3 py-[2px] rounded-sm uppercase tracking-wider sm:tracking-widest ${badgeClasses}" style="font-family: 'VT323', monospace; font-size: 10px; sm:font-size: 11px; md:font-size: 12px;">
                  ${isVipOnly ? "VIP" : "FREE"}
                </span>
            </div>

            <div class="relative w-full aspect-square rounded-sm border transition-all duration-200
              ${
                isClaimed
                  ? "bg-zinc-900/30 border-zinc-800 opacity-60 grayscale-[0.5]"
                  : canClaim 
                    ? "bg-gradient-to-b from-zinc-800 to-zinc-900 border-green-500/50 shadow-[0_0_15px_-3px_rgba(34,197,94,0.25)]" 
                    : "bg-zinc-900 border-zinc-800 group-hover:border-zinc-700"
              }
              flex flex-col items-center justify-center gap-1 p-2 overflow-hidden"
            >
              ${rewardContent}
              
              ${
                isVipOnly && !isUserVip && isNext
                  ? `<div class="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-[2px] z-10 border border-orange-500/20">
                      <div class="text-center">
                        <svg class="size-5 text-orange-500 mx-auto mb-1 drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20"><path d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"/></svg>
                        <div class="font-bold text-orange-400 uppercase tracking-widest" style="font-family: 'VT323', monospace; font-size: 12px;">Bloqueado</div>
                      </div>
                    </div>`
                  : ""
              }
            </div>

            ${dayBadgeHTML}
          </div>
        `
      })
      .join("")

    this.container.innerHTML = `
      <div class="space-y-4">
        
        <div class="bg-zinc-900/80 border border-white/5 rounded-sm p-3 sm:p-4 relative overflow-hidden">
            <div class="absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 bg-primary/5 blur-[50px] rounded-full pointer-events-none"></div>
            
            <div class="flex items-center justify-between relative z-10">
                <div>
                    <div class="flex items-end gap-1.5 sm:gap-2">
                          <span class="font-bold text-white leading-none tracking-tight" style="font-family: 'VT323', monospace; font-size: 24px; sm:font-size: 28px;">${claimedCount}</span>
                          <span class="font-bold text-zinc-400 uppercase tracking-wide sm:tracking-widest mb-0.5" style="font-family: 'VT323', monospace; font-size: 13px; sm:font-size: 16px;">Coletados</span>
                    </div>
                    <div class="text-zinc-500 font-medium hidden sm:block" style="font-family: 'VT323', monospace; font-size: 14px;">Mantenha a sequência diária!</div>
                </div>
                
                <div class="text-right">
                    <div class="font-bold text-emerald-400 tracking-wide" style="font-family: 'VT323', monospace; font-size: 16px; sm:font-size: 18px;">${progressPercent.toFixed(0)}%</div>
                    
                    <div class="w-20 sm:w-28 h-2 bg-zinc-800 rounded-full mt-1 overflow-hidden border border-zinc-700">
                        
                        <div class="h-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-green-400 shadow-[0_0_12px_rgba(52,211,153,0.5)] relative" style="width: ${progressPercent}%">
                             <div class="absolute right-0 top-0 bottom-0 w-0.5 bg-white/30 mix-blend-overlay"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="relative bg-zinc-950/40 rounded-sm border border-white/5 p-1.5 sm:p-2 shadow-inner">
          <div id="checkin-viewport" class="overflow-hidden">
            <div id="checkin-track" class="flex items-start justify-start gap-2 sm:gap-2.5 md:gap-3 py-1.5 sm:py-2 px-0.5 sm:px-1 scroll-smooth overflow-x-hidden">
              ${rewardsHTML}
            </div>
          </div>
          
          <div class="absolute right-0 top-0 bottom-0 w-8 sm:w-12 bg-gradient-to-l from-black/80 to-transparent pointer-events-none"></div>
        </div>

        <div class="flex items-center justify-between px-1 border-t border-white/5 pt-2">
           <button id="checkin-prev" type="button"
            class="size-8 flex items-center justify-center rounded-sm bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all border border-zinc-700 hover:border-zinc-600 shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" class="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="square" stroke-linejoin="miter" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div id="checkin-range" class="uppercase tracking-[0.2em] font-bold text-zinc-600" style="font-family: 'VT323', monospace; font-size: 14px;"></div>

          <button id="checkin-next" type="button"
            class="size-8 flex items-center justify-center rounded-sm bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all border border-zinc-700 hover:border-zinc-600 shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" class="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="square" stroke-linejoin="miter" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    `
  },

  setupCarousel() {
    this.trackEl = document.getElementById("checkin-track")
    this.prevBtn = document.getElementById("checkin-prev")
    this.nextBtn = document.getElementById("checkin-next")
    this.rangeEl = document.getElementById("checkin-range")

    if (!this.trackEl || !this.prevBtn || !this.nextBtn || !this.rangeEl) {
      console.error("[v0] Missing carousel elements")
      return
    }

    const firstCard = this.trackEl.querySelector(".checkin-card")
    if (firstCard) {
      const rect = firstCard.getBoundingClientRect()
      const style = window.getComputedStyle(this.trackEl)
      const gap = Number.parseFloat(style.gap || style.columnGap || "12") || 12
      this.stepPx = rect.width + gap
    }

    this.prevBtn.addEventListener("click", () => {
      this.go(-1)
    })
    this.nextBtn.addEventListener("click", () => {
      this.go(1)
    })

    this.trackEl.addEventListener("click", (e) => {
      const card = e.target.closest(".checkin-card")
      if (!card) return

      const itemId = Number(card.dataset.itemId)
      const reward = this.rewards.find((r) => r.id === itemId)

      if (!reward) return

      // Se clicou no botão "Resgatar", faz o claim
      const isButton = e.target.tagName === "BUTTON" || e.target.closest("button")
      
      if (isButton && reward.can_claim && !this.isClaiming) {
        this.claimDailyReward()
      } else if (!isButton) {
        // Se clicou na imagem/card, abre modal de detalhes
        this.openDetailsModal(reward)
      }
    })

    let raf = null
    this.trackEl.addEventListener("scroll", () => {
      if (raf) cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const idx = Math.round(this.trackEl.scrollLeft / this.stepPx)
        if (idx !== this.currentIndex) {
          this.currentIndex = idx
          this.updateNavUI()
        }
      })
    })
  },

  go(dir) {
    const newIndex = this.currentIndex + dir
    const maxIndex = Math.max(0, this.rewards.length - this.visibleCount + 1)

    this.currentIndex = Math.max(0, Math.min(maxIndex, newIndex))

    this.scrollToIndex(true)
    this.updateNavUI()
  },

  scrollToIndex(smooth = true) {
    if (!this.trackEl) return
    const left = this.currentIndex * this.stepPx
    this.trackEl.scrollTo({ left, behavior: smooth ? "smooth" : "auto" })
  },

  updateNavUI() {
    if (!this.prevBtn || !this.nextBtn || !this.rangeEl) return

    const maxIndex = Math.max(0, this.rewards.length - this.visibleCount + 1)

    this.prevBtn.disabled = this.currentIndex === 0
    this.nextBtn.disabled = this.currentIndex >= maxIndex

    if (this.prevBtn.disabled) {
      this.prevBtn.classList.add("opacity-30", "cursor-not-allowed")
      this.prevBtn.classList.remove("hover:bg-zinc-700", "hover:text-white", "hover:border-zinc-600")
    } else {
      this.prevBtn.classList.remove("opacity-30", "cursor-not-allowed")
      this.prevBtn.classList.add("hover:bg-zinc-700", "hover:text-white", "hover:border-zinc-600")
    }

    if (this.nextBtn.disabled) {
      this.nextBtn.classList.add("opacity-30", "cursor-not-allowed")
      this.nextBtn.classList.remove("hover:bg-zinc-700", "hover:text-white", "hover:border-zinc-600")
    } else {
      this.nextBtn.classList.remove("opacity-30", "cursor-not-allowed")
      this.nextBtn.classList.add("hover:bg-zinc-700", "hover:text-white", "hover:border-zinc-600")
    }

    const start = Math.min(this.currentIndex + 1, this.rewards.length)
    const end = Math.min(this.currentIndex + this.visibleCount, this.rewards.length)
    this.rangeEl.textContent = `${start}−${end} / ${this.rewards.length}`
  },

  openDetailsModal(reward) {
    // Cria modal se não existir
    let modal = document.getElementById("modal-checkin-details")
    if (!modal) {
      modal = document.createElement("div")
      modal.id = "modal-checkin-details"
      // ALTERADO: "items-center" e "p-4" garantem centralização com margem no mobile
      modal.className = "fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 hidden"
      
      modal.innerHTML = `
        <div class="bg-zinc-900 border border-zinc-700 rounded-xl w-full sm:max-w-md max-h-[85vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
          
          <div class="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-950/50 rounded-t-xl">
            <h3 class="text-white font-bold uppercase tracking-widest text-lg" style="font-family: 'VT323', monospace;">Detalhes do Item</h3>
            <button id="modal-checkin-details-close" class="text-zinc-400 hover:text-white transition-colors p-1 bg-zinc-800/50 rounded-md">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div id="modal-checkin-details-content" class="p-4 overflow-y-auto flex-1 overscroll-contain"></div>
          
          <div class="p-3 border-t border-zinc-800 bg-zinc-950/30 text-center rounded-b-xl">
             <span class="text-zinc-600 text-xs uppercase tracking-widest" style="font-family: 'VT323', monospace;">Mineroom System</span>
          </div>
        </div>
      `
      document.body.appendChild(modal)

      // Event listener para fechar modal
      const closeBtn = document.getElementById("modal-checkin-details-close")
      closeBtn.addEventListener("click", () => {
        modal.classList.add("hidden")
        modal.classList.remove("flex")
      })

      // Fechar ao clicar fora
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          modal.classList.add("hidden")
          modal.classList.remove("flex")
        }
      })
    }

    const content = document.getElementById("modal-checkin-details-content")
    
    const isMinerador = reward.tipo_item === "minerador" || reward.tipo_item === "gpu"
    const isRefrigeracao = reward.tipo_item === "refrigeracao"

    // CONFIGURAÇÃO DE FONTES (RESPONSIVAS VIA CLASS)
    const titleFont = "font-family: 'VT323', monospace; text-transform: uppercase;" 
    const labelFont = "font-family: 'VT323', monospace; text-transform: uppercase;"
    const valueFont = "font-family: 'Silkscreen', cursive;"

    // --- Montagem das Moedas ---
    let moedasHtml = ""
    if (isMinerador && reward.moedas && reward.moedas.length > 0) {
      moedasHtml = `
        <div class="col-span-2 mb-2 p-2 bg-black/20 rounded border border-zinc-800/50">
          <p class="text-zinc-400 text-xs mb-1.5" style="${labelFont}">Minera:</p>
          <div class="flex flex-wrap gap-2">
            ${reward.moedas.map(moeda => `
              <div class="flex items-center gap-1.5 px-2 py-1 bg-emerald-900/20 border border-emerald-500/30 text-emerald-400 rounded text-xs">
                <img src="${moeda.icone}" alt="${moeda.simbolo}" class="w-3.5 h-3.5 object-contain">
                <span style="${valueFont}">${moeda.simbolo || moeda.nome}</span>
              </div>
            `).join("")}
          </div>
        </div>
      `
    }

    // --- Montagem dos Atributos (Grid) ---
    let statsItems = []

    if (isMinerador && reward.hashrate) {
      const hashrate = Number(reward.hashrate) || 0
      let formatted = hashrate >= 1000000000 
        ? `${(hashrate / 1000000000).toFixed(2)} GH/s`
        : hashrate >= 1000000
        ? `${(hashrate / 1000000).toFixed(2)} MH/s`
        : `${hashrate.toFixed(2)} H/s`
      
      statsItems.push({ label: "Hashrate", value: formatted, color: "text-emerald-400" })
    }

    if (isMinerador && reward.temperatura_ideal !== null) {
      const temp = Number(reward.temperatura_ideal) || 25
      statsItems.push({ label: "Temp. Ideal", value: `${temp}°C`, color: "text-blue-400" })
    }

    if (isRefrigeracao) {
      if (reward.resfriamento !== null) {
        const resfr = Number(reward.resfriamento) || 0
        statsItems.push({ label: "Resfriamento", value: `-${Math.abs(resfr)}°C`, color: "text-cyan-400" })
      }
      if (reward.gas_max !== null) {
        const gasMax = Number(reward.gas_max) || 0
        statsItems.push({ label: "Gás Máximo", value: `${Math.round(gasMax)} un.`, color: "text-zinc-300" })
      }
    }

    // Grid 2 colunas para mobile
    const statsHtml = statsItems.length > 0 ? `
      <div class="grid grid-cols-2 gap-2 mb-2">
        ${statsItems.map(stat => `
          <div class="bg-zinc-800/30 p-2 rounded border border-zinc-800 flex flex-col">
            <span class="text-zinc-500 text-[10px] sm:text-xs" style="${labelFont}">${stat.label}</span>
            <span class="${stat.color} text-sm" style="${valueFont}">${stat.value}</span>
          </div>
        `).join("")}
      </div>
    ` : "";

    // --- Montagem Final ---
    content.innerHTML = `
      <div class="flex items-start gap-4 mb-4">
        <div class="w-20 h-20 sm:w-24 sm:h-24 bg-zinc-950/50 rounded-lg flex-shrink-0 flex items-center justify-center overflow-hidden border border-zinc-700/50 shadow-inner">
          <img src="/${reward.imagem}" alt="${reward.nome}" class="w-full h-full object-contain p-2">
        </div>
        
        <div class="flex-1 min-w-0 pt-1">
          <h4 class="text-white leading-tight mb-2 text-xl sm:text-2xl truncate" style="${titleFont}">${reward.nome}</h4>
          
          <div class="flex flex-wrap gap-2">
            ${reward.is_vip_only ? `
              <span class="inline-block px-2 py-0.5 bg-orange-900/30 border border-orange-500/50 text-orange-400 rounded text-xs tracking-wider font-bold" style="${labelFont}">VIP ITEM</span>
            ` : `
              <span class="inline-block px-2 py-0.5 bg-emerald-900/30 border border-emerald-500/50 text-emerald-400 rounded text-xs tracking-wider font-bold" style="${labelFont}">FREE ITEM</span>
            `}
            
            <span class="inline-block px-2 py-0.5 bg-zinc-800 border border-zinc-600 text-zinc-400 rounded text-xs tracking-wider" style="${labelFont}">DIA ${reward.sequence_day}</span>
          </div>
        </div>
      </div>

      <div class="space-y-2">
        ${moedasHtml}
        ${statsHtml}
      </div>

      ${reward.is_claimed ? `
        <div class="mt-4 p-2 bg-emerald-950/20 border border-emerald-500/20 rounded text-center animate-pulse">
          <div class="flex items-center justify-center gap-2 text-emerald-500">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
              <path stroke-linecap="square" stroke-linejoin="miter" d="M5 13l4 4L19 7"/>
            </svg>
            <span class="font-bold text-sm tracking-widest uppercase" style="${labelFont}">Item Já Coletado</span>
          </div>
        </div>
      ` : ""}
    `

    modal.classList.remove("hidden")
    modal.classList.add("flex")
  },

  async claimDailyReward() {
    // [TRAVA] Evita múltiplos cliques simultâneos
    if (this.isClaiming) return
    this.isClaiming = true
    
    // Bloqueia visualmente o container
    if (this.container) this.container.style.pointerEvents = "none"

    try {
      const response = await fetch("/api/checkin/claim", { method: "POST" })
      const data = await response.json()

      if (!response.ok || !data.success) {
        if (data.requires_vip) {
          alert("⭐ " + data.message)
        } else {
          alert(data.message || "Erro ao resgatar recompensa")
        }
        await this.loadCheckinStatus()
        return
      }

      await new Promise((resolve) => setTimeout(resolve, 300))
      await this.loadCheckinStatus()

      setTimeout(() => {
        TutorialInventario.start()
      }, 1000)

    } catch (error) {
      console.error("[CHECKIN] Claim error:", error)
      alert("Não foi possível resgatar a recompensa")
      await this.loadCheckinStatus()
    } finally {
      // [LIBERA] Reseta a trava
      this.isClaiming = false
      if (this.container) this.container.style.pointerEvents = "auto"
    }
  },

  showCheckinError(message) {
    const container = document.getElementById("checkin-diario-container")
    if (!container) return
    container.innerHTML = `
      <div class="p-4 text-center text-red-400">
        <span class="text-sm" style="font-family: 'VT323', monospace; font-size: 16px;">${message}</span>
      </div>
    `
  },

  init() {
    const container = document.getElementById("checkin-diario-container")
    if (!container) return setTimeout(() => this.init(), 300)
    this.container = container
    this.loadCheckinStatus()
  },
}

window.DailyCheckin = DailyCheckin