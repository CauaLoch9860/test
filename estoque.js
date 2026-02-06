// ==========================================
// MÓDULO ESTOQUE (Atualizado - Vazio: Apenas Botão Neutro)
// ==========================================
const Estoque = {
  isOpen: false,
  items: [],
  currentPage: 0,
  get itemsPerPage() {
    // Mobile: 3 itens, Desktop: 6 itens
    return window.innerWidth < 1024 ? 3 : 6
  },
  loadItensCenario: null,
  activeMenu: null,
  itemBeingPlaced: null,
  ghostElement: null,
  configModalElement: null,
  moedas: [],
  pendingItem: null, // Item aguardando configuração antes de usar
  initialized: false,

  AC_SLOTS_FALLBACK: {
    ar_condicionado: { x: 42.77, y: 0 },
  },

  // Função para mostrar notificação bonita
  showNotification(message, type = 'success') {
    console.log("[v0] Mostrando notificação:", message)
    
    // Remover notificações anteriores
    const existingNotifications = document.querySelectorAll('.custom-notification')
    existingNotifications.forEach(n => n.remove())
    
    const notification = document.createElement('div')
    notification.className = 'custom-notification fixed top-4 left-1/2 -translate-x-1/2 z-[10000] animate-in fade-in slide-in-from-top-2 duration-300'
    
    const bgColor = type === 'success' ? 'bg-green-500/95' : type === 'error' ? 'bg-red-500/95' : 'bg-blue-500/95'
    const icon = type === 'success' 
      ? '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'
      : '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'
    
    notification.innerHTML = `
      <div class="${bgColor} text-white px-6 py-3 rounded-lg shadow-2xl border border-white/20 backdrop-blur-sm flex items-center gap-3 max-w-md">
        ${icon}
        <p class="font-semibold text-sm">${message}</p>
      </div>
    `
    
    document.body.appendChild(notification)
    
    // Remover após 3 segundos
    setTimeout(() => {
      notification.style.opacity = '0'
      notification.style.transform = 'translateX(-50%) translateY(-20px)'
      notification.style.transition = 'all 0.3s ease-out'
      setTimeout(() => notification.remove(), 300)
    }, 3000)
  },

  SLOT_CONFIG: {
    estante: { type: "pixel", getSlots: () => window.ShelfDrag?.SHELF_SLOTS || [] },
    rack: { type: "pixel", getSlots: () => window.RackDrag?.RACK_SLOTS || [] },
    placa1: {
      type: "pixel",
      getSlots: () => {
        const slots = []

        if (window.ShelfDrag?.GPU_SLOTS_ALL_SHELVES) {
          Object.entries(window.ShelfDrag.GPU_SLOTS_ALL_SHELVES).forEach(([shelfNum, data]) => {
            data.slots.forEach((slot) => {
              slots.push({
                x: data.baseLeft + slot.offsetLeft,
                y: data.baseTop + slot.offsetTop,
                parentType: "estante",
                shelfNum,
              })
            })
          })
        }

        if (window.RackDrag?.GPU_SLOTS_ALL_RACKS) {
          Object.entries(window.RackDrag.GPU_SLOTS_ALL_RACKS).forEach(([rackNum, data]) => {
            data.slots.forEach((slot) => {
              slots.push({
                x: data.baseLeft + slot.offsetLeft,
                y: data.baseTop + slot.offsetTop - 1,
                parentType: "rack",
                rackNum,
              })
            })
          })
        }

        return slots
      },
    },
    ar_condicionado: {
      type: "percent",
      getSlots: () => {
        const slot = window.ACDrag?.AC_SLOTS?.ar_condicionado || Estoque.AC_SLOTS_FALLBACK.ar_condicionado
        console.log("[v0] ar_condicionado slot:", slot)
        return slot ? [{ x: slot.x, y: slot.y }] : []
      },
    },
    pc1: {
      type: "pixel",
      getSlots: () => [{ x: 44.0, y: 55.0 }],
    },
    pc2: {
      type: "pixel",
      getSlots: () => [{ x: 44.0, y: 55.0 }],
    },
    personagem: {
      type: "pixel",
      getSlots: () => [{ x: 44.0, y: 55.0 }],
    },
    mesa: {
      type: "pixel",
      getSlots: () => [{ x: 43.0, y: 12.0 }],
    },
    cadeira: {
      type: "pixel",
      getSlots: () => [{ x: 46.0, y: 10.0 }],
    },
  },

  init(loadItensCenarioFunction) {
    this.loadItensCenario = loadItensCenarioFunction
    this.createConfigModal()

    this.isOpen = false
    this.currentPage = 0

    if (!this.initialized) {
      // Usar delegação de eventos no document para funcionar após recarga do HTML
      document.addEventListener("click", (e) => {
        // Toggle do estoque
        const toggleBtn = e.target.closest("#estoque-toggle")
        if (toggleBtn) {
          this.toggleEstoque()
          return
        }

        // Navegação prev
        const prevBtn = e.target.closest("#estoque-prev")
        if (prevBtn && !prevBtn.disabled) {
          this.navigate("prev")
          return
        }

        // Navegação next
        const nextBtn = e.target.closest("#estoque-next")
        if (nextBtn && !nextBtn.disabled) {
          this.navigate("next")
          return
        }

        // Fechar menu se clicar fora
        if (this.activeMenu && !e.target.closest(".estoque-item") && !e.target.closest(".estoque-menu")) {
          this.closeMenu()
        }
      })

      this.initialized = true
    }

    // Carregar itens do estoque
    this.loadItems()
  },

  toggleEstoque() {
    const content = document.getElementById("estoque-content")
    const chevron = document.getElementById("estoque-chevron")

    if (!content || !chevron) return

    this.isOpen = !this.isOpen

    if (this.isOpen) {
      content.classList.remove("hidden")
      chevron.classList.add("rotate-180")
    } else {
      content.classList.add("hidden")
      chevron.classList.remove("rotate-180")
    }
  },

  navigate(direction) {
    // Comportamento de carrossel: navega 1 item por vez
    const maxStartIndex = Math.max(0, this.items.length - this.itemsPerPage)

    if (direction === "prev" && this.currentPage > 0) {
      this.currentPage--
    } else if (direction === "next" && this.currentPage < maxStartIndex) {
      this.currentPage++
    }

    this.renderItems(this.items)
  },

  updateNavigationButtons() {
    const prevBtn = document.getElementById("estoque-prev")
    const nextBtn = document.getElementById("estoque-next")
    const maxStartIndex = Math.max(0, this.items.length - this.itemsPerPage)

    if (prevBtn) {
      if (this.currentPage <= 0) {
        prevBtn.disabled = true
        prevBtn.classList.add("opacity-30", "cursor-not-allowed")
        prevBtn.classList.remove("hover:bg-muted")
      } else {
        prevBtn.disabled = false
        prevBtn.classList.remove("opacity-30", "cursor-not-allowed")
        prevBtn.classList.add("hover:bg-muted")
      }
    }

    if (nextBtn) {
      if (this.currentPage >= maxStartIndex || this.items.length === 0) {
        nextBtn.disabled = true
        nextBtn.classList.add("opacity-30", "cursor-not-allowed")
        nextBtn.classList.remove("hover:bg-muted")
      } else {
        nextBtn.disabled = false
        nextBtn.classList.remove("opacity-30", "cursor-not-allowed")
        nextBtn.classList.add("hover:bg-muted")
      }
    }
  },

  async loadItems() {
    console.log("[v0] Estoque.loadItems() chamado")
    try {
      const response = await fetch("/api/estoque")
      const data = await response.json()
      console.log("[v0] Dados recebidos da API:", data)

      if (data.success) {
        this.items = data.itens
        this.currentPage = 0
        console.log("[v0] Total de itens carregados:", this.items.length)
        this.updateCount(this.items.length)
        this.renderItems(this.items)
      }
    } catch (error) {
      console.error("Erro ao carregar estoque:", error)
      this.updateCount(0)
    }
  },

  updateCount(count) {
    const countEl = document.getElementById("estoque-count")
    console.log("[v0] updateCount chamado com:", count, "Elemento encontrado:", !!countEl)
    if (countEl) {
      countEl.textContent = "(" + count + ")"
      console.log("[v0] Contador atualizado para:", countEl.textContent)
    } else {
      console.warn("[v0] Elemento estoque-count não encontrado no DOM!")
    }
  },

  renderItems(items) {
    const container = document.getElementById("estoque-items")
    if (!container) return

    // ==========================================
    // ÁREA EDITADA: VISUAL DE ESTOQUE VAZIO (APENAS BOTÃO NEUTRO)
    // ==========================================
    if (items.length === 0) {
      const goToShopText = window.i18n ? window.i18n.t('stock.goToShop') : 'IR PARA A LOJA'
      container.innerHTML = `
        <div class="flex items-center justify-center h-full w-full animate-in fade-in duration-300 py-4">
          
          <div class="w-full max-w-[280px] px-4">
            <button type="button" class="w-full flex items-center justify-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold py-2 px-4 lg:py-3 lg:px-6 rounded-sm uppercase tracking-wider transition-all transform active:scale-95 shadow-md border border-white/10 text-xs lg:text-sm" onclick="if(window.loadPage) window.loadPage('loja')">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 lg:h-5 lg:w-5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span class="whitespace-nowrap">${goToShopText}</span>
            </button>
          </div>

        </div>
      `
      this.updateCount(0)
      this.updateNavigationButtons()
      return
    }
    // ==========================================

    // Carrossel: currentPage agora representa o índice do primeiro item visível
    const startIndex = this.currentPage
    const endIndex = startIndex + this.itemsPerPage
    const pageItems = items.slice(startIndex, endIndex)

    container.className = "flex-1 flex items-center justify-start lg:gap-4 gap-2 overflow-hidden"

    container.innerHTML = pageItems
      .map((item) => {
        const nome = item.nome_personalizado || item.tipo
        const nomeTruncado = nome.length > 8 ? nome.substring(0, 8) + "..." : nome

        return `
            <div class="estoque-item relative flex-shrink-0 lg:w-20 w-16 lg:h-24 h-20 lg:p-2 p-1.5 bg-accent/50 border border-border rounded-lg cursor-pointer hover:border-primary transition-colors flex flex-col items-center justify-center"
                 data-estoque-id="${item.id}"
                 data-tipo="${item.tipo}"
                 data-tipo-item-id="${item.tipo_item_id}"
                 data-tipo-item="${item.tipo_item || ""}"
                 data-is-cenario="${item.is_cenario ? "true" : "false"}"
                 data-nome="${item.nome_personalizado || item.tipo}">
              <img src="${item.imagem}" alt="${nome}" class="lg:w-10 lg:h-10 w-8 h-8 object-contain pointer-events-none">
              <span class="lg:text-[10px] text-[9px] text-center text-foreground mt-1 truncate w-full">${nomeTruncado}</span>
              ${item.quantidade > 1 ? `<span class="text-[9px] text-muted-foreground">x${item.quantidade}</span>` : ""}
            </div>
          `
      })
      .join("")

    this.updateCount(items.length)
    this.updateNavigationButtons()

    this.setupClickEvents()
  },

  setupClickEvents() {
    const items = document.querySelectorAll(".estoque-item")

    items.forEach((item) => {
      item.addEventListener("click", (e) => {
        e.stopPropagation()
        this.showMenu(item)
      })

      item.addEventListener("contextmenu", (e) => {
        e.preventDefault()
        e.stopPropagation()
        this.showMenu(item)
      })
    })
  },

  showMenu(itemElement) {
    // Fechar menu anterior se existir
    this.closeMenu()

    const estoqueId = itemElement.dataset.estoqueId
    const nome = itemElement.dataset.nome

    const rect = itemElement.getBoundingClientRect()

    const menu = document.createElement("div")
    menu.className = "estoque-menu fixed z-[9999] bg-card border border-border rounded-lg shadow-lg py-1 min-w-[160px]"

    menu.style.left = `${rect.left + rect.width / 2}px`
    menu.style.top = `${rect.top - 8}px`
    menu.style.transform = "translate(-50%, -100%)"

    const useText = window.i18n ? window.i18n.t('stock.use') : 'Usar'
    const detailsText = window.i18n ? window.i18n.t('stock.details') : 'Detalhes'
    const sendToInventoryText = window.i18n ? window.i18n.t('stock.sendToInventory') : 'Enviar Inventário'
    
    menu.innerHTML = `
      <button class="menu-option w-full px-4 py-2 text-left text-sm hover:bg-accent transition-colors flex items-center gap-2" data-action="usar">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
        </svg>
        ${useText}
      </button>
      <button class="menu-option w-full px-4 py-2 text-left text-sm hover:bg-accent transition-colors flex items-center gap-2" data-action="detalhes">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
        ${detailsText}
      </button>
      <button class="menu-option w-full px-4 py-2 text-left text-sm hover:bg-accent transition-colors flex items-center gap-2" data-action="inventario">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path>
        </svg>
        ${sendToInventoryText}
      </button>
    `

    document.body.appendChild(menu)
    this.activeMenu = menu

    // Adicionar eventos aos botões do menu
    menu.querySelectorAll(".menu-option").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation()
        const action = btn.dataset.action
        this.handleMenuAction(action, estoqueId, nome, itemElement)
      })
    })
  },

  closeMenu() {
    if (this.activeMenu) {
      this.activeMenu.remove()
      this.activeMenu = null
    }
  },

  async handleMenuAction(action, estoqueId, nome, itemElement) {
    this.closeMenu()

    switch (action) {
      case "usar":
        await this.usarItem(estoqueId, itemElement)
        break
      case "detalhes":
        await this.mostrarDetalhes(estoqueId, itemElement)
        break
      case "inventario":
        await this.moverParaInventario(estoqueId)
        break
    }
  },

  async mostrarDetalhes(estoqueId, itemElement) {
    const tipoItemId = itemElement?.dataset?.tipoItemId
    const nome = itemElement?.dataset?.nome || "Item"

    console.log("[v0] mostrarDetalhes - estoqueId:", estoqueId, "tipoItemId:", tipoItemId, "nome:", nome)

    if (!tipoItemId) {
      const errorMsg = window.i18n ? window.i18n.t('stock.errorNoItemType') : 'Erro: Tipo de item não encontrado'
      alert(errorMsg)
      return
    }

    try {
      // Buscar dados do item no estoque (com saude_atual)
      const itemEstoque = this.items.find(i => i.id == estoqueId)
      const saudeAtual = itemEstoque?.saude_atual || null
      
      console.log("[v0] Saúde atual do item:", saudeAtual)
      
      // Buscar detalhes completos do tipo de item
      const response = await fetch(`/api/tipos-itens/${tipoItemId}`)
      console.log("[v0] Response status:", response.status)
      const data = await response.json()
      console.log("[v0] Data recebido:", data)

      if (!data.success) {
        const errorLoadingMsg = window.i18n ? window.i18n.t('stock.errorLoadingDetails') : 'Erro ao carregar detalhes do item'
        const unknownError = window.i18n ? window.i18n.t('stock.errorUnknown') : 'Erro desconhecido'
        alert(errorLoadingMsg + ": " + (data.error || unknownError))
        return
      }

      const item = data.item
      this.showDetalhesModal(item, nome, saudeAtual)
    } catch (error) {
      console.error("[v0] Erro ao buscar detalhes:", error)
      const errorMsg = window.i18n ? window.i18n.t('stock.errorLoading') : 'Erro ao carregar detalhes'
      alert(errorMsg + ": " + error.message)
    }
  },

  showDetalhesModal(item, nomePersonalizado, saudeAtual = null) {
    // Remover modal existente se houver
    const existingModal = document.getElementById("detalhes-modal")
    if (existingModal) existingModal.remove()

    const isGPU = item.ghs > 0
    const isAC = item.resfriamento > 0
    
    // Calcular porcentagem de saúde
    const saudeMaxima = item.saude_maxima || 2000
    const saudeReal = saudeAtual !== null ? saudeAtual : saudeMaxima
    const saudePercent = Math.round((saudeReal / saudeMaxima) * 100)
    const saudeColor = saudePercent > 70 ? 'text-green-400' : saudePercent > 40 ? 'text-yellow-400' : 'text-red-400'

    const modal = document.createElement("div")
    modal.id = "detalhes-modal"
    modal.className = "fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 backdrop-blur-sm"
    modal.innerHTML = `
      <div class="bg-card border border-border rounded-xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        <div class="relative p-6 flex flex-col items-center bg-muted/10 border-b border-border">
          <button id="detalhes-modal-close" class="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
          <div class="w-20 h-20 bg-black/20 rounded-lg p-2 flex items-center justify-center mb-3">
            <img src="${item.imagem}" alt="${item.nome}" class="w-full h-full object-contain">
          </div>
          <h3 class="text-base font-bold text-foreground text-center">${nomePersonalizado || item.nome}</h3>
        </div>

        <div class="p-4 space-y-3">

          ${
            isGPU
              ? `
            <div class="space-y-2">
              <!-- Barra de Saúde -->
              <div class="bg-muted/20 p-3 rounded-lg border border-border">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">${window.i18n ? window.i18n.t('stock.integrity') : 'Integridade'}</span>
                  <span class="text-xs font-bold ${saudeColor}">${saudePercent}%</span>
                </div>
                <div class="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div class="h-full ${saudePercent > 70 ? 'bg-green-500' : saudePercent > 40 ? 'bg-yellow-500' : 'bg-red-500'} transition-all" style="width: ${saudePercent}%"></div>
                </div>
                <div class="flex items-center justify-between mt-1">
                  <span class="text-[9px] text-muted-foreground">${saudeReal} / ${saudeMaxima}</span>
                </div>
              </div>
              
              <div class="grid grid-cols-3 gap-2">
                <div class="bg-muted/20 p-2 rounded-lg border border-border flex flex-col items-center justify-center gap-0.5">
                  <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">${window.i18n ? window.i18n.t('stock.hashrate') : 'Hashrate'}</span>
                  <span class="text-xs font-bold text-foreground">${item.ghs} <span class="text-[9px] text-muted-foreground">GH/s</span></span>
                </div>
                
                <div class="bg-muted/20 p-2 rounded-lg border border-border flex flex-col items-center justify-center gap-0.5">
                  <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">${window.i18n ? window.i18n.t('stock.heat') : 'Calor'}</span>
                  <span class="text-xs font-bold text-orange-400">+1<span class="text-[9px] text-orange-400/60">°C</span></span>
                </div>

                <div class="bg-muted/20 p-2 rounded-lg border border-border flex flex-col items-center justify-center gap-0.5">
                  <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">${window.i18n ? window.i18n.t('stock.temp') : 'Temp'}</span>
                  <span class="text-xs font-bold text-foreground">${item.temperatura_ideal || 25}<span class="text-[9px] text-muted-foreground">°C</span></span>
                </div>
              </div>
            </div>
          `
              : ""
          }

          ${
            isAC
              ? `
            <div class="grid grid-cols-3 gap-2">
              <div class="bg-muted/20 p-2 rounded-lg border border-border flex flex-col items-center justify-center gap-0.5">
                <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">${window.i18n ? window.i18n.t('stock.cooling') : 'Esfriamento'}</span>
                <span class="text-xs font-bold text-cyan-400">-${item.resfriamento}°C</span>
              </div>
              
              <div class="bg-muted/20 p-2 rounded-lg border border-border flex flex-col items-center justify-center gap-0.5">
                <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">${window.i18n ? window.i18n.t('stock.capacity') : 'Capacidade'}</span>
                <span class="text-xs font-bold text-foreground">${item.gas_max || 1000}</span>
              </div>

              <div class="bg-muted/20 p-2 rounded-lg border border-border flex flex-col items-center justify-center gap-0.5">
                <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">${window.i18n ? window.i18n.t('stock.consumption') : 'Consumo'}</span>
                <span class="text-xs font-bold text-yellow-400">${item.consumo_gas_hora || 10}/h</span>
              </div>
            </div>
          `
              : ""
          }
        </div>

        <div class="flex gap-2 p-4 border-t border-border bg-muted/5">
          <button id="detalhes-modal-close-btn" class="flex-1 px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg font-medium transition-colors text-sm">
            ${window.i18n ? window.i18n.t('stock.close') : 'Fechar'}
          </button>
        </div>
      </div>
    `

    document.body.appendChild(modal)

    const closeBtn = modal.querySelector("#detalhes-modal-close")
    const closeBtnBottom = modal.querySelector("#detalhes-modal-close-btn")
    
    const handleClose = () => modal.remove()
    closeBtn.addEventListener("click", handleClose)
    closeBtnBottom.addEventListener("click", handleClose)
    
    modal.addEventListener("click", (e) => {
      if (e.target === modal) handleClose()
    })
  },

  async carregarMoedasSuportadas(item, modal) {
    try {
      const moedaIds = [item.moeda_id_1, item.moeda_id_2, item.moeda_id_3, item.moeda_id_4].filter((id) => id)

      if (moedaIds.length === 0) {
        return
      }

      const response = await fetch(`/api/moedas/por-ids?ids=${moedaIds.join(",")}`)
      const data = await response.json()

      if (data.success && data.moedas) {
        const nomeMoedas = data.moedas.map((m) => m.simbolo.toUpperCase()).join(", ")
        const moedaSpan = modal.querySelector(".moedas-suportadas-value")
        if (moedaSpan) {
          moedaSpan.textContent = nomeMoedas
        }
        // Atualizar via texto direto no elemento
        const rows = modal.querySelectorAll(".flex.items-center.justify-between")
        rows.forEach((row) => {
          const label = row.querySelector(".text-muted-foreground")
          if (label && label.textContent === "Moedas Suportadas") {
            const value = row.querySelector(".font-medium")
            if (value) value.textContent = nomeMoedas
          }
        })
      }
    } catch (error) {
      console.error("[v0] Erro ao carregar moedas:", error)
    }
  },

  async encontrarSlotDisponivel(tipoItem, tipoItemCategoria) {
    const tipoNormalizado = (tipoItem || "").toLowerCase().trim()
    console.log("[v0] ========== ENCONTRAR SLOT ==========")
    console.log("[v0] encontrarSlotDisponivel - tipo normalizado:", tipoNormalizado)
    console.log("[v0] encontrarSlotDisponivel - categoria:", tipoItemCategoria)
    console.log("[v0] window.ShelfDrag existe?", !!window.ShelfDrag)
    console.log("[v0] window.ShelfDrag.SHELF_SLOTS:", window.ShelfDrag?.SHELF_SLOTS)

    let config = this.SLOT_CONFIG[tipoNormalizado]

    if (!config && tipoItemCategoria === "minerador") {
      console.log("[v0] Item é do tipo 'minerador', usando slots de placa1")
      config = this.SLOT_CONFIG["placa1"]
    }

    if (!config && tipoItemCategoria === "refrigeracao") {
      console.log("[v0] Item é do tipo 'refrigeracao', verificando slot de AC")
      config = this.SLOT_CONFIG["ar_condicionado"]

      // Verificar se o slot está ocupado
      if (config) {
        const slots = config.getSlots()
        if (slots && slots.length > 0) {
          const slot = slots[0]
          const ocupado = await this.isSlotOccupied(slot.x, slot.y, 2)
          if (ocupado) {
            console.log("[v0] Slot de AC ocupado")
            alert("O slot de ar condicionado já está ocupado. Remova o AC atual antes de equipar outro.")
            return null
          }
        }
      }
    }

    // Fallback: verificar se o nome come��a com "placa"
    if (!config && tipoNormalizado.startsWith("placa")) {
      console.log("[v0] Tipo de placa detectado pelo nome, usando slots de placa1")
      config = this.SLOT_CONFIG["placa1"]
    }

    if (!config && tipoNormalizado.includes("ar_condicionado")) {
      console.log("[v0] AC detectado pelo nome, usando slot de ar_condicionado")
      config = this.SLOT_CONFIG["ar_condicionado"]
    }

    if (!config) {
      console.warn(`[v0] Tipo "${tipoNormalizado}" não tem slots configurados`)
      console.log("[v0] Tipos disponíveis:", Object.keys(this.SLOT_CONFIG))
      return null
    }

    console.log("[v0] Config encontrada:", config)
    const slots = config.getSlots()
    console.log("[v0] Slots encontrados para", tipoNormalizado, ":", slots)
    console.log("[v0] Quantidade de slots:", slots?.length)

    if (!slots || slots.length === 0) {
      console.warn(`[v0] Nenhum slot encontrado para tipo "${tipoNormalizado}"`)
      console.warn(`[v0] Possível problema: window.ShelfDrag ou slots ainda não carregados`)
      return null
    }

    const tolerance = config.type === "percent" ? 2 : 5

    let slotsWithoutParent = 0
    let slotsOccupied = 0

    // Encontrar primeiro slot não ocupado E com estante/rack disponível
    for (const slot of slots) {
      const x = slot.snapLeft !== undefined ? slot.snapLeft : slot.x
      const y = slot.snapTop !== undefined ? slot.snapTop : slot.y

      // Verificar se o slot está ocupado
      const ocupado = await this.isSlotOccupied(x, y, tolerance)
      if (ocupado) {
        slotsOccupied++
        continue // Slot ocupado, pular para o próximo
      }

      // Se for um slot de GPU (placa), verificar se tem estante/rack disponível
      if (slot.parentType === "estante") {
        const shelfNum = slot.shelfNum
        const shelfData = window.ShelfDrag?.GPU_SLOTS_ALL_SHELVES?.[shelfNum]

        if (!shelfData) {
          console.log("[v0] Dados da estante", shelfNum, "não encontrados")
          continue
        }

        // Verificar se existe uma estante nessa posição
        const hasShelf = await this.hasParentInPosition(shelfData.baseLeft, shelfData.baseTop, tolerance, "estante")
        if (!hasShelf) {
          console.log("[v0] Estante", shelfNum, "não encontrada no cenário para o slot")
          slotsWithoutParent++
          continue // Não tem estante, pular para o próximo slot
        }

        console.log("[v0] Estante", shelfNum, "encontrada no cenário")
      } else if (slot.parentType === "rack") {
        const rackNum = slot.rackNum
        const rackData = window.RackDrag?.GPU_SLOTS_ALL_RACKS?.[rackNum]

        if (!rackData) {
          console.log("[v0] Dados do rack", rackNum, "não encontrados")
          continue
        }

        // Verificar se existe um rack nessa posição
        const hasRack = await this.hasParentInPosition(rackData.baseLeft, rackData.baseTop, tolerance, "rack")
        if (!hasRack) {
          console.log("[v0] Rack", rackNum, "não encontrado no cenário para o slot")
          slotsWithoutParent++
          continue // Não tem rack, pular para o próximo slot
        }

        console.log("[v0] Rack", rackNum, "encontrado no cenário")
      }

      // Slot disponível e tem estante/rack (se necessário)
      console.log("[v0] Slot disponível encontrado:", { x, y })
      return { x, y }
    }

    if (slotsWithoutParent > 0 && slotsOccupied === 0) {
      console.warn(`[v0] Nenhuma estante ou rack disponível para equipar a placa`)
    } else if (slotsOccupied > 0) {
      console.warn(`[v0] Todos os slots estão ocupados`)
    }

    console.warn(`[v0] Resumo - Slots ocupados: ${slotsOccupied}, Slots sem estante/rack: ${slotsWithoutParent}`)
    return null
  },

  async getItensNoCenario() {
    try {
      const response = await fetch("/api/itens-cenario")
      if (!response.ok) return []
      const data = await response.json()
      return data.itens || []
    } catch (error) {
      console.error("[v0] Erro ao buscar itens do cenário:", error)
      return []
    }
  },

  async usarItem(estoqueId, itemElement) {
    const tipo = itemElement.dataset.tipo
    const nome = itemElement.dataset.nome || "" // Pegar o nome também
    const isCenario = itemElement.dataset.isCenario === "true"
    const tipoItemId = itemElement.dataset.tipoItemId
    const tipoItemCategoria = itemElement.dataset.tipoItem

    console.log("[v0] Usando item:", { estoqueId, tipo, isCenario, tipoItemId })

    // ALTERADO: Verificação mais robusta (Agora detecta Gás também)
    // Verifica se é consumível pelo TIPO (bateria) OU pelo NOME (Super Bateria, Recarga, Gás etc)
    const isConsumivel =
      (tipo &&
        (tipo.toLowerCase().includes("recarga") ||
          tipo.toLowerCase().includes("bateria") ||
          tipo.toLowerCase().includes("gás") ||
          tipo.toLowerCase().includes("gas"))) ||
      (nome &&
        (nome.toLowerCase().includes("recarga") ||
          nome.toLowerCase().includes("bateria") ||
          nome.toLowerCase().includes("gás") ||
          nome.toLowerCase().includes("gas")))

    if (isConsumivel) {
      await this.consumirItemConsumivel(estoqueId, tipoItemId, tipo)
      return
    }

    if (isCenario) {
      const Cenarios = window.Cenarios
      if (Cenarios && Cenarios.equiparCenario) {
        const nomeCenario = itemElement.dataset.nome
        console.log("[v0] Equipando cenário:", nomeCenario)
        await Cenarios.equiparCenario(estoqueId, nomeCenario)
        this.loadItems()
      } else {
        console.error("[v0] Sistema de cenários não está disponível")
        alert("Sistema de cenários não está disponível")
      }
      return
    }

    if (this.isGpuType(tipo, tipoItemCategoria)) {
      await this.openConfigModalForItem(estoqueId, itemElement)
      return
    }

    const tipoNormalizado = (tipo || "").toLowerCase().trim()
    const isFixedPositionItem =
      tipoNormalizado.startsWith("pc") ||
      tipoNormalizado.startsWith("personagem") ||
      tipoNormalizado === "mesa" ||
      tipoNormalizado === "cadeira"

    console.log("[v0] tipoNormalizado:", tipoNormalizado)
    console.log("[v0] isFixedPositionItem:", isFixedPositionItem)

    if (isFixedPositionItem) {
      await this.usarItemPosicaoFixa(estoqueId, tipoNormalizado)
      return
    }

    // Para outros itens (AC, estante, etc), usar normalmente
    await this.usarItemDiretamente(estoqueId, itemElement)
  },

  async consumirItemConsumivel(estoqueId, tipoItemId, tipo) {
    try {
      console.log("[v0] Consumindo item consumível:", { estoqueId, tipoItemId, tipo })

      let response = await fetch(`/api/estoque/${estoqueId}/usar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      // Se não encontrou no estoque, tentar no inventário
      if (response.status === 404) {
        response = await fetch(`/api/inventario/${estoqueId}/usar`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        })
      }

      const data = await response.json()

      if (data.success) {
        // ALTERADO: Mostra a mensagem exata do servidor (que diz +50 ou +500 de energia, ou +50/+500 de gás)
        this.showNotification(data.message || `${tipo} consumido com sucesso!`, 'success')

        console.log("[v0] Item consumido:", data)

        // Se quiser atualizar a UI de energia instantaneamente aqui:
        if (data.energia) {
          console.log(`[v0] Nova energia: ${data.energia} (${data.energia_percent}%)`)
        }

        this.loadItems()
      } else {
        this.showNotification("Erro: " + (data.error || "Não foi possível consumir o item"), 'error')
        console.error("[v0] Erro ao consumir item:", data)
      }
    } catch (error) {
      console.error("[v0] Erro ao consumir item consumível:", error)
      this.showNotification("Erro ao consumir item: " + error.message, 'error')
    }
  },

  async usarItemPosicaoFixa(estoqueId, tipoNormalizado) {
    // Mostrar loading IMEDIATAMENTE quando o usuário clica para usar
    if (window.showLoadingOverlay) {
      window.showLoadingOverlay()
    }
    
    let posicao = null

    if (tipoNormalizado === "ar-condicionado") {
      posicao = { x: 44.0, y: 55.0 }
    } else if (tipoNormalizado === "mesa") {
      posicao = { x: 43.0, y: 12.0 }
    } else if (tipoNormalizado === "cadeira") {
      posicao = { x: 46.0, y: 10.0 }
    } else if (tipoNormalizado === "pc" || tipoNormalizado === "pc-gamer") {
      posicao = { x: 45.0, y: 22.7 }
    } else if (tipoNormalizado === "personagem") {
      posicao = { x: 46.0, y: 15.5 }
    }

    if (!posicao) {
      // Esconder loading se posição inválida
      if (window.hideLoadingOverlay) {
        window.hideLoadingOverlay()
      }
      
      console.error(`[v0] Posição fixa não encontrada para tipo: ${tipoNormalizado}`)
      alert(`Erro: posição não configurada para ${tipoNormalizado}`)
      return
    }

    console.log("[v0] Movendo item de posição fixa:", { estoqueId, tipoNormalizado, posicao })

    const result = await this.moverParaCenario(estoqueId, posicao.x, posicao.y)

    if (result.success) {
      console.log(`[v0] ${tipoNormalizado} movido com sucesso para o cenário!`)
      this.loadItems()

      // Recarregar o cenário se a função existir
      if (typeof this.loadItensCenario === "function") {
        this.loadItensCenario()
      }

      await this.notificarMudancaCenario()
    } else {
      const errorMsg = window.i18n ? window.i18n.t('stock.errorUsingItem') : 'Erro ao usar item'
      const unknownError = window.i18n ? window.i18n.t('stock.errorUnknown') : 'Erro desconhecido'
      alert(errorMsg + ": " + (result.error || unknownError))
    }
  },

  async usarItemComMoeda(estoqueId, moedaId) {
    // Mostrar loading IMEDIATAMENTE quando o usuário seleciona moeda
    if (window.showLoadingOverlay) {
      window.showLoadingOverlay()
      console.log("[v0] Loading mostrado em usarItemComMoeda")
    }
    
    const itemElement = document.querySelector(`[data-estoque-id="${estoqueId}"]`)
    const tipo = itemElement.dataset.tipo
    const tipoItemCategoria = itemElement.dataset.tipoItem

    const slot = await this.encontrarSlotDisponivel(tipo, tipoItemCategoria)

    if (!slot) {
      // Esconder loading se não encontrar slot
      if (window.hideLoadingOverlay) {
        window.hideLoadingOverlay()
      }
      
      if (tipoItemCategoria === "minerador" || tipo.startsWith("placa")) {
        alert(`Não é possível equipar esta placa! Você precisa primeiro colocar uma estante ou rack no ambiente.`)
      } else {
        alert(`Não há slots disponíveis para este item (${tipo}). Remova um item do cenário primeiro.`)
      }
      return
    }

    // Mover do estoque para o cenário
    const result = await this.moverParaCenarioComMoeda(estoqueId, slot.x, slot.y, moedaId)

    if (result.success) {
      console.log("[v0] Placa movida com moeda configurada!")
      if (typeof this.loadItensCenario === "function") {
        this.loadItensCenario()
      }
      if (window.Mining && typeof window.Mining.recarregarTaxas === "function") {
        window.Mining.recarregarTaxas()
      }
      await this.notificarMudancaCenario()
      
      // Fechar estoque automaticamente no mobile após equipar
      if (window.innerWidth < 1024 && this.isOpen) {
        this.toggleEstoque()
      }
    } else {
      const errorMsg = window.i18n ? window.i18n.t('stock.errorUsingItem') : 'Erro ao usar item'
      const unknownError = window.i18n ? window.i18n.t('stock.errorUnknown') : 'Erro desconhecido'
      alert(errorMsg + ": " + (result.error || unknownError))
    }
  },

  async usarItemDiretamente(estoqueId, itemElement) {
    // Mostrar loading IMEDIATAMENTE quando o usuário clica para equipar
    if (window.showLoadingOverlay) {
      window.showLoadingOverlay()
    }
    
    // Added itemElement parameter
    const tipo = itemElement.dataset.tipo
    const tipoItemCategoria = itemElement.dataset.tipoItem

    const slot = await this.encontrarSlotDisponivel(tipo, tipoItemCategoria)

    if (!slot) {
      // Esconder loading se não encontrar slot
      if (window.hideLoadingOverlay) {
        window.hideLoadingOverlay()
      }
      
      if (tipoItemCategoria === "minerador" || tipo.startsWith("placa")) {
        alert(`Não é possível equipar esta placa! Você precisa primeiro colocar uma estante ou rack no ambiente.`)
      } else {
        alert(`Não há slots disponíveis para este item (${tipo}). Remova um item do cenário primeiro.`)
      }
      return
    }

    const result = await this.moverParaCenario(estoqueId, slot.x, slot.y)

    if (result.success) {
      this.loadItems()
      
      // Recarregar o cenário se a função existir
      if (typeof this.loadItensCenario === "function") {
        this.loadItensCenario()
      }

      // Notificar mudança e aguardar o refresh completo
      await this.notificarMudancaCenario()
      
      // Fechar estoque automaticamente no mobile após equipar
      if (window.innerWidth < 1024 && this.isOpen) {
        this.toggleEstoque()
      }
    } else {
      // Esconder loading em caso de erro
      if (window.hideLoadingOverlay) {
        window.hideLoadingOverlay()
      }
      const errorMsg = window.i18n ? window.i18n.t('stock.errorUsingItem') : 'Erro ao usar item'
      const unknownError = window.i18n ? window.i18n.t('stock.errorUnknown') : 'Erro desconhecido'
      alert(errorMsg + ": " + (result.error || unknownError))
    }

    return result
  },

  async moverParaInventario(estoqueId) {
    try {
      const response = await fetch(`/api/estoque/${estoqueId}/mover-para-inventario`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      const data = await response.json()

      if (data.success) {
        // Recarregar estoque
        this.loadItems()
        const successMsg = window.i18n ? window.i18n.t('stock.successSentToInventory') : 'Item enviado para o inventário!'
        alert(successMsg)
      } else {
        const errorMsg = window.i18n ? window.i18n.t('stock.errorSendingToInventory') : 'Erro ao enviar para inventário'
        alert(errorMsg + ": " + data.error)
      }
    } catch (error) {
      console.error("Erro ao mover para inventário:", error)
      const errorMsg = window.i18n ? window.i18n.t('stock.errorSendingToInventory') : 'Erro ao enviar para inventário'
      alert(errorMsg)
    }
  },

  async moverParaCenario(estoqueId, posicaoX, posicaoY) {
    // Loading já foi mostrado por quem chamou esta função
    try {
      const response = await fetch(`/api/estoque/${estoqueId}/mover-para-cenario`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ posicao_x: posicaoX, posicao_y: posicaoY }),
      })

      const data = await response.json()

      if (data.success) {
        this.loadItems()
      }

      return data
    } catch (error) {
      console.error("Erro ao mover para cenário:", error)
      if (window.hideLoadingOverlay) {
        window.hideLoadingOverlay()
      }
      return { success: false, error: error.message }
    }
  },

  async moverParaCenarioComMoeda(estoqueId, posicaoX, posicaoY, moedaId) {
    // Loading já foi mostrado por quem chamou esta função
    try {
      const response = await fetch(`/api/estoque/${estoqueId}/mover-para-cenario`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ posicao_x: posicaoX, posicao_y: posicaoY, moeda_id: moedaId }),
      })

      const data = await response.json()

      if (data.success) {
        this.loadItems()
      }

      return data
    } catch (error) {
      console.error("Erro ao mover para cenário:", error)
      if (window.hideLoadingOverlay) {
        window.hideLoadingOverlay()
      }
      return { success: false, error: error.message }
    }
  },

  async notificarMudancaCenario() {
    try {
      const response = await fetch("/api/mining/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
      const data = await response.json()
      console.log("[v0] Mining refresh:", data.success ? "OK" : "ERRO")
      
      // Esconder loading após o refresh completo
      if (window.hideLoadingOverlay) {
        window.hideLoadingOverlay()
      }
    } catch (error) {
      console.error("[v0] Erro ao notificar mudança:", error)
      
      // Esconder loading mesmo em caso de erro
      if (window.hideLoadingOverlay) {
        window.hideLoadingOverlay()
      }
    }
  },

  loadEstoque() {
    return this.loadItems()
  },

  createConfigModal() {
    const configureMiningText = window.i18n ? window.i18n.t('stock.configureMining') : 'Configurar Mineração'
    const itemText = window.i18n ? window.i18n.t('stock.item') : 'Item:'
    const selectCoinDescText = window.i18n ? window.i18n.t('stock.selectCoinDescription') : 'Selecione a moeda que esta placa vai minerar antes de colocá-la no cenário.'
    const selectCoinLabelText = window.i18n ? window.i18n.t('stock.selectCoinLabel') : 'Selecione a moeda:'
    const loadingCoinsText = window.i18n ? window.i18n.t('stock.loadingCoins') : 'Carregando moedas...'
    const cancelText = window.i18n ? window.i18n.t('stock.cancel') : 'Cancelar'
    const confirmText = window.i18n ? window.i18n.t('stock.confirm') : 'Usar Placa'
    
    const modal = document.createElement("div")
    modal.id = "estoque-config-modal"
    modal.className = "fixed inset-0 z-[10000] hidden items-center justify-center bg-black/50"
    modal.innerHTML = `
      <div class="bg-card border border-border rounded-lg shadow-2xl w-full max-w-md mx-4 p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold text-foreground">${configureMiningText}</h3>
          <button id="estoque-config-modal-close" class="text-muted-foreground hover:text-foreground">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
        
        <div class="mb-4">
          <p class="text-sm text-muted-foreground mb-2">${itemText} <span id="estoque-config-item-nome" class="text-foreground font-medium"></span></p>
          <p class="text-sm text-muted-foreground">${selectCoinDescText}</p>
        </div>

        <div class="mb-4">
          <label class="block text-sm font-medium text-foreground mb-2">${selectCoinLabelText}</label>
          <div id="estoque-config-moedas-list" class="grid grid-cols-2 gap-2 max-h-[200px] overflow-y-auto">
            <div class="text-center text-muted-foreground py-4 col-span-2">${loadingCoinsText}</div>
          </div>
          <input type="hidden" id="estoque-config-moeda-select" value="" />
        </div>

        <div class="flex gap-2">
          <button id="estoque-config-cancel-btn" class="flex-1 px-4 py-2 border border-border rounded-lg text-foreground hover:bg-accent transition-colors">
            ${cancelText}
          </button>
          <button id="estoque-config-save-btn" class="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
            ${confirmText}
          </button>
        </div>
      </div>
    `

    modal.querySelector("#estoque-config-modal-close").addEventListener("click", () => this.closeConfigModal())
    modal.querySelector("#estoque-config-cancel-btn").addEventListener("click", () => this.closeConfigModal())
    modal.querySelector("#estoque-config-save-btn").addEventListener("click", () => this.confirmarUsarComMoeda())

    // Fecha ao clicar fora
    modal.addEventListener("click", (e) => {
      if (e.target === modal) this.closeConfigModal()
    })

    document.body.appendChild(modal)
    this.configModalElement = modal
  },

  closeConfigModal() {
    if (this.configModalElement) {
      this.configModalElement.classList.add("hidden")
      this.configModalElement.classList.remove("flex")
    }
    this.pendingItem = null
  },

  isGpuType(tipo, tipoItemCategoria) {
    if (tipoItemCategoria === "minerador") {
      return true
    }

    // Fallback: verificar pelo nome do item
    const gpuTypes = ["placa", "gpu", "placa1", "placa_video"]
    return gpuTypes.some((t) => tipo?.toLowerCase().includes(t))
  },

  async openConfigModalForItem(estoqueId, itemElement) {
    const tipo = itemElement.dataset.tipo
    const tipoItemId = itemElement.dataset.tipoItemId
    const nome = itemElement.dataset.nome || tipo

    this.pendingItem = { estoqueId, itemElement }

    const modal = this.configModalElement
    modal.querySelector("#estoque-config-item-nome").textContent = nome

    const moedasList = modal.querySelector("#estoque-config-moedas-list")
    const hiddenInput = modal.querySelector("#estoque-config-moeda-select")
    moedasList.innerHTML = '<div class="text-center text-muted-foreground py-4 col-span-2">Carregando moedas...</div>'
    hiddenInput.value = ""

    modal.classList.remove("hidden")
    modal.classList.add("flex")

    try {
      const response = await fetch(`/api/tipos-itens/${tipoItemId}/moedas`)
      const data = await response.json()

      if (data.success && data.moedas.length > 0) {
        this.moedas = data.moedas

        moedasList.innerHTML = data.moedas
          .map((moeda, index) => {
            const isFirst = index === 0
            const ganhoDiario = moeda.ganho_diario ? `${moeda.ganho_diario}/dia` : ""
            return `
            <div 
              class="moeda-option flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all ${isFirst ? "border-primary bg-primary/10" : "border-border"}"
              data-moeda-id="${moeda.id}"
            >
              <img src="/${moeda.icone}" alt="${moeda.nome}" class="w-6 h-6 object-contain" onerror="this.style.display='none'" />
              <div class="flex flex-col">
                <span class="text-sm font-medium text-foreground">${moeda.simbolo}</span>
                <span class="text-xs text-muted-foreground">${moeda.nome}</span>
                ${ganhoDiario ? `<span class="text-xs text-green-400">${ganhoDiario}</span>` : ""}
              </div>
            </div>
          `
          })
          .join("")

        // Selecionar a primeira moeda por padrão
        if (data.moedas.length > 0) {
          hiddenInput.value = data.moedas[0].id
        }

        moedasList.querySelectorAll(".moeda-option").forEach((option) => {
          option.addEventListener("click", () => {
            moedasList.querySelectorAll(".moeda-option").forEach((opt) => {
              opt.classList.remove("border-primary", "bg-primary/10")
              opt.classList.add("border-border")
            })
            option.classList.remove("border-border")
            option.classList.add("border-primary", "bg-primary/10")
            hiddenInput.value = option.dataset.moedaId
          })
        })
      } else {
        moedasList.innerHTML =
          '<div class="text-center text-muted-foreground py-4 col-span-2">Nenhuma moeda configurada para esta placa</div>'
      }
    } catch (error) {
      console.error("[v0] Erro ao carregar moedas:", error)
      moedasList.innerHTML = '<div class="text-center text-red-400 py-4 col-span-2">Erro ao carregar moedas</div>'
    }
  },

  async confirmarUsarComMoeda() {
    if (!this.pendingItem) return

    const { estoqueId } = this.pendingItem
    const moedaId = this.configModalElement.querySelector("#estoque-config-moeda-select").value

    if (!moedaId) {
      alert("Selecione uma moeda para minerar")
      return
    }

    this.closeConfigModal()

    // Agora usar o item normalmente, passando a moeda selecionada
    await this.usarItemComMoeda(estoqueId, moedaId)
  },

  async isSlotOccupied(x, y, tolerance) {
    const itensNoCenario = await this.getItensNoCenario()
    return itensNoCenario.some((item) => {
      const itemX = Number.parseFloat(item.posicao_x)
      const itemY = Number.parseFloat(item.posicao_y)
      return Math.abs(itemX - x) < tolerance && Math.abs(itemY - y) < tolerance
    })
  },

  async hasParentInPosition(x, y, tolerance, parentType) {
    const itensNoCenario = await this.getItensNoCenario()
    return itensNoCenario.some((item) => {
      if (item.tipo !== parentType) return false
      const itemX = Number.parseFloat(item.posicao_x)
      const itemY = Number.parseFloat(item.posicao_y)
      return Math.abs(itemX - x) < tolerance && Math.abs(itemY - y) < tolerance
    })
  },
}

window.Estoque = Estoque
