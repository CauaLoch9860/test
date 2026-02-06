// Módulo de Inventário
const Inventario = {
  itens: [],
  categoriaAtual: "todos",
  paginaAtual: 1,
  itensPorPagina: 12,
  WebSocketClient: window.WebSocketClient || undefined,
  eventsBound: false,
  itemSelecionado: null,
  openText: window.i18n ? window.i18n.t('inventory.open') : 'ABRIR',

  // LISTA DE IDs QUE SÃO CONSIDERADOS SKINS/FIGURINHAS
  // Se criar mais figurinhas, adicione os IDs aqui (ex: 49, 50...)
  skinIds: [44, 45, 46, 47, 48],

  init() {
    console.log("[Inventario] Inicializando...")
    const container = document.getElementById("inventario-container")
    if (!container) {
      console.log("[Inventario] Container não encontrado, abortando init")
      return
    }

    this.bindEvents()
    this.loadInventario()
    this.criarMenuOpcoes()

    if (typeof this.WebSocketClient !== "undefined") {
      this.WebSocketClient.on("inventario_updated", () => {
        console.log("[Inventario] WebSocket: inventário atualizado")
        this.loadInventario()
      })
    }
  },

  criarMenuOpcoes() {
    const menuAntigo = document.getElementById("menu-opcoes-inventario")
    if (menuAntigo) menuAntigo.remove()

    const menu = document.createElement("div")
    menu.id = "menu-opcoes-inventario"
    menu.className = "fixed hidden bg-card border border-border rounded-lg shadow-xl overflow-hidden z-50 min-w-[180px]"

    const fontStyle = "font-family: 'VT323', monospace; font-size: 18px; text-transform: uppercase;"
    
    const useInStockText = window.i18n ? window.i18n.t('inventory.useInStock') : 'Usar no Estoque'
    const destroyText = window.i18n ? window.i18n.t('inventory.destroy') : 'Destruir'

    menu.innerHTML = `
      <button data-action="usar-estoque" class="w-full px-4 py-2.5 text-left hover:bg-cyan-500/20 transition-colors flex items-center gap-3" style="${fontStyle}">
        <svg class="size-4 text-cyan-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M20 7l-8-4-8 4m16 0l-8 4m0 0l-8-4"/>
        </svg>
        <span class="whitespace-nowrap">${useInStockText}</span>
      </button>
      
      <button data-action="destruir" class="w-full px-4 py-2.5 text-left hover:bg-red-500/20 transition-colors flex items-center gap-3 text-red-400" style="${fontStyle}">
        <svg class="size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
        </svg>
        <span class="whitespace-nowrap">${destroyText}</span>
      </button>
    `
    document.body.appendChild(menu)
  },

  abrirMenuOpcoes(itemId, buttonElement) {
    const item = this.itens.find((i) => i.id == itemId)
    if (!item) return

    this.itemSelecionado = item
    const menu = document.getElementById("menu-opcoes-inventario")
    if (!menu) return

    // Verificar tipos especiais
    const isBox = item.tipo && item.tipo.toLowerCase() === "box"
    const isPasseTemporada = item.tipo_item_id === 43
    // Verifica se o ID está na nossa lista de skins
    const isFigurinha = this.skinIds.includes(item.tipo_item_id)

    // Ocultar/mostrar botão de usar no estoque baseado no tipo
    const btnUsarEstoque = menu.querySelector('[data-action="usar-estoque"]')
    if (btnUsarEstoque) {
      if (isBox || isPasseTemporada || isFigurinha) {
        btnUsarEstoque.style.display = "none"
      } else {
        btnUsarEstoque.style.display = "flex"
      }
    }

    const rect = buttonElement.getBoundingClientRect()
    let x = rect.left
    let y = rect.top - 10

    const menuWidth = 180
    const menuHeight = 130

    if (x + menuWidth > window.innerWidth) {
      x = window.innerWidth - menuWidth - 10
    }
    if (y < 10) {
      y = rect.bottom + 10
    }

    menu.style.left = `${x}px`
    menu.style.top = `${y}px`
    menu.classList.remove("hidden")
  },

  fecharMenuOpcoes() {
    const menu = document.getElementById("menu-opcoes-inventario")
    if (menu) {
      menu.classList.add("hidden")
    }
    this.itemSelecionado = null
  },

  bindEvents() {
    if (this.eventsBound) {
      console.log("[Inventario] Eventos já registrados, ignorando...")
      return
    }
    this.eventsBound = true
    console.log("[Inventario] Registrando eventos...")

    const inventarioContainer = document.getElementById("inventario-container")
    if (inventarioContainer) {
      inventarioContainer.addEventListener("contextmenu", (e) => {
        e.preventDefault()
        const card = e.target.closest(".inventario-item-card")
        if (card) {
          const itemId = card.dataset.itemId
          if (itemId) {
            const btnOpcoes = card.querySelector(".btn-opcoes-inventario")
            if (btnOpcoes) {
              this.abrirMenuOpcoes(itemId, btnOpcoes)
            }
          }
        }
      })
    }

    document.addEventListener("click", (e) => {
      const btnAbrirBox = e.target.closest(".btn-abrir-box")
      if (btnAbrirBox) {
        e.preventDefault()
        e.stopPropagation()
        const itemId = btnAbrirBox.dataset.id
        this.abrirBox(itemId)
        return
      }

      const btnOpcoes = e.target.closest(".btn-opcoes-inventario")
      if (btnOpcoes) {
        e.preventDefault()
        e.stopPropagation()
        const itemId = btnOpcoes.dataset.id

        const isBoxButton = btnOpcoes.textContent.includes("ABRIR")
        if (isBoxButton) {
          this.abrirBox(itemId)
        } else {
          this.abrirMenuOpcoes(itemId, btnOpcoes)
        }
        return
      }

      const btnDetalhes = e.target.closest(".btn-detalhes-inventario")
      if (btnDetalhes) {
        e.preventDefault()
        e.stopPropagation()
        const itemId = btnDetalhes.dataset.id
        this.mostrarDetalhes(itemId)
        return
      }

      const card = e.target.closest(".inventario-item-card")
      if (card && !e.target.closest(".btn-opcoes-inventario, .btn-abrir-box, .btn-detalhes-inventario")) {
        const itemId = card.dataset.itemId
        if (itemId) {
          this.mostrarDetalhes(itemId)
          return
        }
      }

      const menu = document.getElementById("menu-opcoes-inventario")
      if (menu && !menu.classList.contains("hidden") && !e.target.closest("#menu-opcoes-inventario")) {
        this.fecharMenuOpcoes()
        return
      }

      const action = e.target.closest("[data-action]")
      if (action && this.itemSelecionado) {
        e.stopPropagation()
        const actionType = action.dataset.action

        if (actionType === "usar-estoque") {
          this.moverParaEstoque(this.itemSelecionado.id)
        } 
        else if (actionType === "destruir") {
          this.destruirItem(this.itemSelecionado.id)
        }

        this.fecharMenuOpcoes()
        return
      }

      const tab = e.target.closest(".inventario-tab")
      if (tab) {
        this.setCategoria(tab.dataset.categoria)
        return
      }

      const btnUsarEstoque = e.target.closest(".menu-usar-estoque")
      if (btnUsarEstoque) {
        this.moverParaEstoque(btnUsarEstoque.dataset.id)
        this.fecharTodosMenus()
        return
      }

      const btnDestruir = e.target.closest(".menu-destruir")
      if (btnDestruir) {
        this.destruirItem(btnDestruir.dataset.id)
        this.fecharTodosMenus()
        return
      }

      const btnComprar = e.target.closest("#btn-comprar-pecas")
      if (btnComprar) {
        this.abrirLoja()
        return
      }

      const btnPaginacao = e.target.closest(".inventario-pagination-btn")
      if (btnPaginacao) {
        const pagina = Number.parseInt(btnPaginacao.dataset.pagina)
        if (!isNaN(pagina)) {
          this.irParaPagina(pagina)
        }
        return
      }

      const btnPrev = e.target.closest("#inventario-prev")
      if (btnPrev) {
        this.paginaAnterior()
        return
      }

      const btnNext = e.target.closest("#inventario-next")
      if (btnNext) {
        this.proximaPagina()
        return
      }

      this.fecharTodosMenus()
    })
  },

  async loadInventario() {
    try {
      console.log("[v0] Inventario: Buscando itens...")
      const response = await fetch("/api/inventario")
      const data = await response.json()
      console.log("[v0] Inventario: Resposta recebida:", data)

      if (data.success) {
        this.itens = data.itens
        console.log("[v0] Inventario: Itens carregados:", this.itens.length)
        this.updateCounts()
        this.renderItens()
      } else {
        console.error("[v0] Inventario: Erro na resposta:", data)
      }
    } catch (error) {
      console.error("[Inventario] Erro ao carregar:", error)
    }
  },

  setCategoria(categoria) {
    this.categoriaAtual = categoria
    this.paginaAtual = 1

    document.querySelectorAll(".inventario-tab").forEach((tab) => {
      tab.style.fontFamily = "'VT323', monospace"
      tab.style.fontSize = "18px"
      tab.style.textTransform = "uppercase"

      if (tab.dataset.categoria === categoria) {
        tab.classList.add("active", "border-foreground", "bg-foreground/10", "text-foreground")
        tab.classList.remove("border-border", "bg-card", "text-muted-foreground")
      } else {
        tab.classList.remove("active", "border-foreground", "bg-foreground/10", "text-foreground")
        tab.classList.add("border-border", "bg-card", "text-muted-foreground")
      }
    })

    this.renderItens()
  },

  updateCounts() {
    const counts = {
      todos: this.itens.length,
      gpus: this.itens.filter((i) => i.ghs > 0).length,
      acs: this.itens.filter((i) => i.resfriamento > 0).length,
      prateleiras: this.itens.filter((i) => i.tipo && i.tipo.toLowerCase().includes("prateleira")).length,
      outros: this.itens.filter(
        (i) => !i.ghs && !i.resfriamento && !(i.tipo && i.tipo.toLowerCase().includes("prateleira")),
      ).length,
    }

    Object.keys(counts).forEach((key) => {
      const el = document.querySelector(`.inventario-count-${key}`)
      if (el) {
        el.textContent = counts[key]
        el.style.fontFamily = "'Silkscreen', cursive"
        el.style.fontSize = "10px"
      }
    })
  },

  getItensFiltrados() {
    const itens =
      this.categoriaAtual === "todos"
        ? this.itens
        : this.itens.filter((item) => {
            switch (this.categoriaAtual) {
              case "gpus":
                return item.ghs > 0
              case "acs":
                return item.resfriamento > 0
              case "prateleiras":
                return item.tipo && item.tipo.toLowerCase().includes("prateleira")
              case "outros":
                return !item.ghs && !item.resfriamento && !(item.tipo && item.tipo.toLowerCase().includes("prateleira"))
              default:
                return true
            }
          })

    const agrupaveis = ["box", "skin", "outros"]

    const grouped = {}
    itens.forEach((item) => {
      const key = item.tipo_item_id
      const shouldGroup = agrupaveis.includes(item.tipo?.toLowerCase?.())

      if (shouldGroup) {
        if (!grouped[key]) {
          grouped[key] = { ...item, quantidade: 0, ids: [] }
        }
        grouped[key].quantidade += item.quantidade || 1
        grouped[key].ids.push(item.id)
      } else {
        const uniqueKey = `${key}_${item.id}`
        grouped[uniqueKey] = { ...item, ids: [item.id] }
      }
    })

    return Object.values(grouped)
  },

  getTotalPaginas() {
    const itensFiltrados = this.getItensFiltrados()
    return Math.ceil(itensFiltrados.length / this.itensPorPagina)
  },

  getItensPaginados() {
    const itensFiltrados = this.getItensFiltrados()
    const inicio = (this.paginaAtual - 1) * this.itensPorPagina
    const fim = inicio + this.itensPorPagina
    return itensFiltrados.slice(inicio, fim)
  },

  irParaPagina(pagina) {
    const totalPaginas = this.getTotalPaginas()
    if (pagina < 1 || pagina > totalPaginas) return

    this.paginaAtual = pagina
    this.renderItens()
  },

  paginaAnterior() {
    if (this.paginaAtual > 1) {
      this.paginaAtual--
      this.renderItens()
    }
  },

  proximaPagina() {
    const totalPaginas = this.getTotalPaginas()
    if (this.paginaAtual < totalPaginas) {
      this.paginaAtual++
      this.renderItens()
    }
  },

  renderItens() {
    const container = document.getElementById("inventario-container")
    if (!container) return

    const itensFiltrados = this.getItensFiltrados()

    if (itensFiltrados.length === 0) {
      container.innerHTML = this.renderEstadoVazio()
      return
    }

    const itensPaginados = this.getItensPaginados()
    const totalPaginas = this.getTotalPaginas()

    container.innerHTML = `
      <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 sm:gap-3">
        ${itensPaginados.map((item) => this.renderItemCard(item)).join("")}
      </div>
      
      ${totalPaginas > 1 ? this.renderPaginacao(totalPaginas) : ""}
    `
  },

  renderPaginacao(totalPaginas) {
    const botoesPaginas = []

    if (this.paginaAtual > 2) {
      botoesPaginas.push(1)
      if (this.paginaAtual > 3) {
        botoesPaginas.push("...")
      }
    }

    for (let i = Math.max(1, this.paginaAtual - 1); i <= Math.min(totalPaginas, this.paginaAtual + 1); i++) {
      botoesPaginas.push(i)
    }

    if (this.paginaAtual < totalPaginas - 1) {
      if (this.paginaAtual < totalPaginas - 2) {
        botoesPaginas.push("...")
      }
      botoesPaginas.push(totalPaginas)
    }

    const pagStyle = "font-family: 'VT323', monospace; font-size: 18px;"

    return `
      <div class="flex items-center justify-center gap-2 mt-6">
        <button id="inventario-prev" class="px-3 py-2 border border-border rounded-lg hover:border-foreground/50 transition-colors ${this.paginaAtual === 1 ? "opacity-50 cursor-not-allowed" : ""}" ${this.paginaAtual === 1 ? "disabled" : ""}>
          <svg class="size-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M15 18l-6-6 6-6"/>
          </svg>
        </button>
        
        ${botoesPaginas
          .map((pagina) => {
            if (pagina === "...") {
              return `<span class="px-3 py-2 text-muted-foreground" style="${pagStyle}">...</span>`
            }

            const isAtiva = pagina === this.paginaAtual
            return `
              <button class="inventario-pagination-btn px-3 py-2 rounded-lg ${
                isAtiva
                  ? "bg-foreground text-background font-bold"
                  : "border border-border hover:border-foreground/50 text-foreground"
              } transition-colors" data-pagina="${pagina}" style="${pagStyle}">
                ${pagina}
              </button>
            `
          })
          .join("")}
        
        <button id="inventario-next" class="px-3 py-2 border border-border rounded-lg hover:border-foreground/50 transition-colors ${this.paginaAtual === totalPaginas ? "opacity-50 cursor-not-allowed" : ""}" ${this.paginaAtual === totalPaginas ? "disabled" : ""}>
          <svg class="size-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M9 18l6-6-6-6"/>
          </svg>
        </button>
      </div>
    `
  },

  renderEstadoVazio() {
    const titleFont = "font-family: 'VT323', monospace;"
    const noItemsText = window.i18n ? window.i18n.t('inventory.noItems') : 'VOCÊ NÃO TEM NENHUMA PEÇA'
    const buyPartsText = window.i18n ? window.i18n.t('inventory.buyParts') : 'COMPRAR PEÇAS'

    return `
      <div class="flex flex-col items-center justify-center py-16 text-center">
        <h3 class="text-foreground mb-8 uppercase" style="${titleFont} font-size: 28px; text-shadow: 0 0 1px currentColor;">${noItemsText}</h3>
        
        <div class="flex items-center justify-between gap-4 mb-8 opacity-60">
          <svg class="size-16 text-foreground" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
            <rect x="2" y="6" width="20" height="12" rx="2"/>
            <path d="M6 10h4v4H6z"/>
          </svg>
          <svg class="size-16 text-foreground" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
            <rect x="2" y="4" width="20" height="16" rx="2"/>
            <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
          </svg>
          <svg class="size-16 text-foreground" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 6v6l4 2"/>
          </svg>
        </div>
        
        <img src="/images/hamster-empty.png" alt="Inventário vazio" class="w-64 h-auto mb-8 opacity-80" onerror="this.style.display='none'">
        
        <button id="btn-comprar-pecas" class="flex items-center gap-2 px-8 py-3 bg-foreground hover:bg-foreground/90 text-background rounded-lg transition-colors" style="${titleFont} font-size: 20px;">
          <svg class="size-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="9" cy="21" r="1"/>
            <circle cx="20" cy="21" r="1"/>
            <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
          </svg>
          ${buyPartsText}
        </button>
      </div>
    `
  },

  renderItemCard(item) {
    const nome = item.nome_personalizado || item.nome || item.tipo || "Item"
    const imagem = item.imagem || "/images/placeholder.png"
    const quantidade = item.quantidade || 1

    const isBox = item.tipo && item.tipo.toLowerCase() === "box"
    
    const boxText = window.i18n ? window.i18n.t('inventory.box') : 'BOX'
    const gpuText = window.i18n ? window.i18n.t('inventory.gpu') : 'GPU'
    const acText = window.i18n ? window.i18n.t('inventory.ac') : 'AC'
    const shelfText = window.i18n ? window.i18n.t('inventory.shelf') : 'Prateleira'
    const itemText = window.i18n ? window.i18n.t('inventory.item') : 'Item'
    const infoText = window.i18n ? window.i18n.t('inventory.info') : 'INFO'

    let badge = ""
    let badgeColor = "bg-muted text-foreground"
    if (isBox) {
      badge = boxText
      badgeColor = "bg-yellow-600 text-white"
    } else if (item.ghs > 0) {
      badge = gpuText
      badgeColor = "bg-zinc-600 text-white"
    } else if (item.resfriamento > 0) {
      badge = acText
      badgeColor = "bg-zinc-700 text-white"
    } else if (item.tipo && item.tipo.toLowerCase().includes("prateleira")) {
      badge = shelfText
      badgeColor = "bg-zinc-700 text-white"
    } else {
      badge = itemText
      badgeColor = "bg-muted text-foreground"
    }

    const nameFont =
      "font-family: 'VT323', monospace; font-size: 20px; text-transform: uppercase; text-shadow: 0 0 1px currentColor;"
    const badgeFont = "font-family: 'Silkscreen', cursive; font-size: 10px;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 16px; text-transform: uppercase;"
    const quantidadeFont = "font-family: 'VT323', monospace; font-size: 16px; font-weight: bold;"

    const actionButtons = `
      <button class="btn-opcoes-inventario flex-1 px-1 py-0.5 ${isBox ? "bg-yellow-600 hover:bg-yellow-500" : "bg-zinc-700 hover:bg-zinc-600"} text-white rounded text-xs transition-colors" data-id="${item.id}" style="${btnFont}">
        ${isBox ? this.openText : "⋮"}
      </button>
      
      <button class="btn-detalhes-inventario flex-1 px-1 py-0.5 border border-border hover:border-foreground/50 text-muted-foreground hover:text-foreground rounded text-xs transition-colors" data-id="${item.id}" style="${btnFont}">
        ${infoText}
      </button>
    `
    
    return `
      <div class="group relative bg-card border border-border rounded-lg overflow-hidden hover:border-foreground/50 transition-colors inventario-item-card" data-item-id="${item.id}">
        ${
          quantidade > 1
            ? `
          <div class="absolute top-2 right-2 bg-cyan-500 text-background px-2 py-1 rounded-md text-sm font-bold z-10 shadow-lg" style="${quantidadeFont}">
            x${quantidade}
          </div>
        `
            : ""
        }
        
        <div class="aspect-square bg-accent/30 flex items-center justify-center p-2">
          <img src="${imagem}" alt="${nome}" class="w-full h-full max-w-32 max-h-32 object-contain mx-auto" onerror="this.src='/images/placeholder.png'" />
        </div>
        
        <div class="p-2 space-y-1">
          <div class="flex items-center justify-between gap-1 min-h-[20px]">
            <h3 class="text-foreground truncate flex-1 text-xs" style="${nameFont}">${nome}</h3>
            <span class="${badgeColor} px-1.5 py-0.5 rounded text-center shrink-0 text-xs" style="${badgeFont}">${badge}</span>
          </div>
          
          <div class="flex gap-1">
            ${actionButtons}
          </div>
        </div>
      </div>
    `
  },

  fecharTodosMenus() {
    document.querySelectorAll(".inventario-dropdown-menu").forEach((menu) => {
      menu.classList.add("hidden")
    })
  },

  async destruirItem(inventarioId) {
    if (!confirm("ATENÇÃO: Esta ação é irreversível! Deseja realmente destruir este item?")) return

    try {
      const response = await fetch(`/api/inventario/${inventarioId}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (data.success) {
        this.loadInventario()
      } else {
        alert(data.error || "Erro ao destruir item")
      }
    } catch (error) {
      console.error("[Inventario] Erro ao destruir:", error)
      alert("Erro ao destruir item")
    }
  },

  async moverParaEstoque(inventarioId) {
    try {
      const response = await fetch(`/api/inventario/${inventarioId}/mover-para-estoque`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      const data = await response.json()

      if (data.success) {
        this.loadInventario()
      } else {
        alert(data.error || "Erro ao mover item")
      }
    } catch (error) {
      console.error("[Inventario] Erro ao mover para estoque:", error)
      alert("Erro ao mover item para o estoque")
    }
  },

  async usarPasseTemporada(inventarioId) {
    if (!confirm("Deseja ativar o Passe de Temporada e ganhar 30 dias de VIP?")) return

    try {
      console.log("[v0] Usando Passe de Temporada, inventarioId:", inventarioId)
      const response = await fetch(`/api/inventario/${inventarioId}/usar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      console.log("[v0] Response status:", response.status)
      
      if (!response.ok) {
        const text = await response.text()
        console.error("[v0] Response error:", text)
        alert(`Erro ao ativar VIP: ${response.status} - ${text}`)
        return
      }

      const data = await response.json()
      console.log("[v0] Response data:", data)

      if (data.success) {
        alert(data.message || "VIP ativado com sucesso!")
        this.loadInventario()
        setTimeout(() => window.location.reload(), 1000)
      } else {
        alert(data.error || "Erro ao ativar VIP")
      }
    } catch (error) {
      console.error("[Inventario] Erro ao ativar passe temporada:", error)
      alert("Erro ao ativar VIP. Verifique o console para mais detalhes.")
    }
  },

  // FUNÇÃO GENÉRICA PARA EQUIPAR SKIN
  async usarFigurinha(inventarioId) {
    if (!confirm("Deseja equipar este visual? O item será consumido.")) return

    try {
      console.log("[v0] Equipando skin, inventarioId:", inventarioId)
      const response = await fetch(`/api/inventario/${inventarioId}/usar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      const data = await response.json()

      if (data.success) {
        alert(data.message || "Visual equipado com sucesso!")
        this.loadInventario()
        setTimeout(() => window.location.reload(), 1000)
      } else {
        alert(data.error || "Erro ao equipar visual")
      }
    } catch (error) {
      console.error("[Inventario] Erro ao equipar visual:", error)
      alert("Erro ao equipar visual.")
    }
  },

  async mostrarDetalhes(inventarioId) {
    const item = this.itens.find((i) => i.id == inventarioId)
    if (!item) return

    const nome = item.nome || "Item sem nome"
    const imagem = item.imagem || "placeholder.svg"
    let detalhesHTML = ""

    const titleFont = "font-family: 'VT323', monospace; font-size: 24px; text-transform: uppercase;"
    const labelFont = "font-family: 'VT323', monospace; font-size: 16px; text-transform: uppercase;"
    const valueFont = "font-family: 'Silkscreen', cursive; font-size: 11px;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 18px; text-transform: uppercase;"
    
    // VERIFICADORES DE TIPO (USANDO A LISTA DE IDs)
    const isBox = item.tipo && item.tipo.toLowerCase() === "box"
    const isPasseTemporada = item.tipo_item_id === 43
    // Aqui checamos se o ID está na nossa lista de figurinhas
    const isFigurinha = this.skinIds.includes(item.tipo_item_id)

    if (isBox) {
      try {
        const response = await fetch(`/api/box/recompensas/${item.tipo_item_id}`)
        const data = await response.json()

        console.log("[v0] Recompensas recebidas:", data)

        const recompensas = data.success ? data.recompensas : data

        if (recompensas && recompensas.length > 0) {
          detalhesHTML = `
            <div class="space-y-3">
              <h4 class="text-foreground mb-2 text-left" style="${labelFont}">Itens Possíveis:</h4>
              <div class="flex flex-wrap gap-2 justify-start">
                ${recompensas
                  .map((recompensa) => {
                    return `
                      <div class="flex flex-col items-center gap-1">
                        <img src="${recompensa.imagem}" alt="${recompensa.nome}" class="w-8 h-8 object-contain" />
                        <span class="text-foreground text-center text-xs leading-tight" style="${valueFont}">${recompensa.nome}</span>
                      </div>
                    `
                  })
                  .join("")}
              </div>
            </div>
          `
        } else {
          detalhesHTML = `
            <div class="space-y-3">
              <div class="p-3 bg-accent/30 rounded-lg text-center">
                <span class="text-muted-foreground" style="${valueFont}">Nenhum detalhe adicional</span>
              </div>
            </div>
          `
        }
      } catch (error) {
        console.error("Erro ao buscar recompensas:", error)
        detalhesHTML = `
          <div class="space-y-3">
            <div class="p-3 bg-accent/30 rounded-lg text-center">
              <span class="text-muted-foreground" style="${valueFont}">Erro ao carregar recompensas</span>
            </div>
          </div>
        `
      }
    } else if (item.ghs > 0) {
      const heatGeneratedText = window.i18n ? window.i18n.t('inventory.heatGenerated') : 'Calor Gerado'
      
      detalhesHTML = `
        <div class="space-y-3">
          <div class="flex items-center justify-between p-3 bg-accent/30 rounded-lg">
            <span class="text-muted-foreground" style="${labelFont}">Hashrate</span>
            <span class="text-amber-400" style="${valueFont}">${item.ghs} GH/s</span>
          </div>
          <div class="flex items-center justify-between p-3 bg-accent/30 rounded-lg">
            <span class="text-muted-foreground" style="${labelFont}">${heatGeneratedText}</span>
            <span class="text-orange-400" style="${valueFont}">+1°C</span>
          </div>
        </div>
      `
    } else if (item.resfriamento > 0) {
      const gasAtual = item.gas_atual !== null ? Number(item.gas_atual) : 0
      const gasMax = item.gas_max || 1000
      const gasPercent = Math.min(100, (gasAtual / gasMax) * 100)

      detalhesHTML = `
        <div class="space-y-3">
          <div class="p-3 bg-accent/30 rounded-lg">
            <div class="flex items-center justify-between mb-2">
              <span class="text-muted-foreground" style="${labelFont}">Nível de Gás</span>
              <span class="" style="${valueFont}">${gasAtual.toFixed(0)} / ${gasMax}</span>
            </div>
            <div class="w-full bg-background rounded-full h-2">
              <div class="h-2 rounded-full transition-all ${gasPercent > 50 ? "bg-zinc-400" : gasPercent > 20 ? "bg-zinc-500" : "bg-red-500"}" style="width: ${gasPercent}%"></div>
            </div>
          </div>
          <div class="flex items-center justify-between p-3 bg-accent/30 rounded-lg">
            <span class="text-muted-foreground" style="${labelFont}">Resfriamento</span>
            <span class="text-emerald-400" style="${valueFont}">-${item.resfriamento}°C</span>
          </div>
        </div>
      `
    } else {
      detalhesHTML = `
        <div class="space-y-3">
          <div class="p-3 bg-accent/30 rounded-lg text-center">
            <span class="text-muted-foreground" style="${valueFont}">Nenhum detalhe adicional</span>
          </div>
        </div>
      `
    }

    const modalHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" id="modal-detalhes-inventario">
        <div class="bg-background rounded-lg max-w-md w-full overflow-hidden">
          <div class="flex items-center justify-between p-4 border-b border-border bg-accent/20">
            <h2 class="text-foreground" style="${titleFont}">${nome}</h2>
            <button class="text-foreground hover:text-foreground/70 transition-colors" id="fechar-modal-detalhes">
              <svg class="size-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <div class="p-4">
            <div class="bg-accent/30 rounded-lg p-2 mb-4 flex items-center justify-center">
              <img src="${imagem}" alt="${nome}" class="w-40 h-40 object-contain" />
            </div>

            ${detalhesHTML}
          </div>

          <div class="p-4 border-t border-border bg-accent/10">
            ${
              isBox
                ? `<button class="w-full py-3 bg-yellow-500 hover:bg-yellow-400 text-black rounded-lg transition-colors font-bold" style="${titleFont}" id="btn-abrir-box-modal" data-id="${item.id}">${this.openText}</button>`
                : isPasseTemporada
                ? `<button class="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors font-bold" style="${titleFont}" id="btn-usar-passe-modal" data-id="${item.id}">ATIVAR VIP</button>`
                : isFigurinha
                ? `<button class="w-full py-3 bg-green-600 hover:bg-green-500 text-white rounded-lg transition-colors font-bold" style="${titleFont}" id="btn-usar-figurinha-modal" data-id="${item.id}">EQUIPAR SKIN</button>`
                : `<button class="w-full py-3 bg-foreground hover:bg-foreground/90 text-background rounded-lg transition-colors" style="${titleFont}" id="btn-mover-estoque-modal" data-id="${item.id}">${window.i18n ? window.i18n.t('inventory.moveToStock') : 'MOVER PARA ESTOQUE'}</button>`
            }
          </div>
        </div>
      </div>
    `

    const modal = document.createElement("div")
    modal.innerHTML = modalHTML
    document.body.appendChild(modal)

    const btnAbrirBoxModal = modal.querySelector("#btn-abrir-box-modal")
    if (btnAbrirBoxModal) {
      btnAbrirBoxModal.addEventListener("click", (e) => {
        e.stopPropagation()
        const itemId = btnAbrirBoxModal.dataset.id
        modal.remove()
        this.abrirBox(itemId)
      })
    }

    const btnUsarPasseModal = modal.querySelector("#btn-usar-passe-modal")
    if (btnUsarPasseModal) {
      btnUsarPasseModal.addEventListener("click", async (e) => {
        e.stopPropagation()
        const itemId = btnUsarPasseModal.dataset.id
        modal.remove()
        await this.usarPasseTemporada(itemId)
      })
    }

    const btnUsarFigurinhaModal = modal.querySelector("#btn-usar-figurinha-modal")
    if (btnUsarFigurinhaModal) {
      btnUsarFigurinhaModal.addEventListener("click", async (e) => {
        e.stopPropagation()
        const itemId = btnUsarFigurinhaModal.dataset.id
        modal.remove()
        await this.usarFigurinha(itemId)
      })
    }

    const btnMoverEstoqueModal = modal.querySelector("#btn-mover-estoque-modal")
    if (btnMoverEstoqueModal) {
      btnMoverEstoqueModal.addEventListener("click", (e) => {
        e.stopPropagation()
        const itemId = btnMoverEstoqueModal.dataset.id
        if (itemId) {
          this.moverParaEstoque(itemId)
          modal.remove()
        }
      })
    }

    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("#fechar-modal-detalhes")) {
        modal.remove()
      }
    })
  },

  abrirLoja() {
    const menuSellBtn = document.getElementById("menu-sell")
    if (menuSellBtn) {
      menuSellBtn.click()
    }
  },

  async abrirBox(inventarioId) {
    const item = this.itens.find((i) => i.id == inventarioId)
    if (!item) return

    try {
      const response = await fetch(`/api/box/abrir/${inventarioId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      const data = await response.json()

      if (data.success) {
        this.mostrarRecompensasBox(data.recompensas || [], data.bau)
        this.loadInventario()
      } else {
        alert(data.error || "Erro ao abrir baú")
      }
    } catch (error) {
      console.error("[Inventario] Erro ao abrir box:", error)
      alert("Erro ao abrir baú. Verifique se as recompensas foram configuradas.")
    }
  },

  mostrarRecompensasBox(recompensas, bauInfo) {
    const titleFont = "font-family: 'VT323', monospace; font-size: 24px; text-transform: uppercase;"
    const itemFont = "font-family: 'VT323', monospace; font-size: 20px; text-transform: uppercase;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 20px; text-transform: uppercase;"
    const TEMPO_ANIMACAO = 2500

    const audio = new Audio("/images/open.mp3")
    audio.volume = 0.5

    audio.play().catch((err) => {
      console.log("[v0] Autoplay bloqueado:", err)
    })

    const modal = document.createElement("div")
    modal.className = "fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"

    const styles = document.createElement("style")
    styles.innerHTML = `
      @keyframes floatUp {
        0% { transform: translateY(20px) scale(0.5); opacity: 0; }
        100% { transform: translateY(-60px) scale(1); opacity: 1; }
      }
      .animate-float-up {
        animation: floatUp 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
      }
    `
    document.head.appendChild(styles)

    modal.innerHTML = `
      <div class="bg-background rounded-lg max-w-md w-full overflow-hidden shadow-2xl relative" style="min-height: 500px;">
        <div class="flex items-center justify-center p-6 border-b bg-gradient-to-r from-yellow-500/20 to-orange-500/20">
          <h3 class="text-yellow-400 status-text" style="${titleFont}">ABRINDO BAÚ...</h3>
        </div>
        
        <div class="relative w-full h-[350px] flex items-end justify-center pb-10 p-4">
          <div class="glow-bg absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-yellow-500/20 rounded-full blur-2xl opacity-0 transition-opacity duration-700"></div>

          <div class="premio-container absolute bottom-2 left-0 right-0 z-30 flex flex-col items-center justify-center opacity-0 pointer-events-none">
             ${recompensas
               .map(
                 (reward) => `
                <div class="flex flex-col items-center">
                  <p class="text-white mb-0 text-2xl drop-shadow-[0_4px_4px_rgba(0,0,0,1)] tracking-wider" style="${itemFont}">
                    ${reward.nome} ${reward.quantidade > 1 ? `<span class="text-yellow-400">x${reward.quantidade}</span>` : ""}
                  </p>

                  <div class="relative">
                    <img src="/${reward.imagem || "images/placeholder.png"}" alt="${reward.nome}" class="w-40 h-40 object-contain drop-shadow-2xl filter brightness-110">
                  </div>
                </div>
              `,
               )
               .join("")}
          </div>

          <img src="/${bauInfo.animacao_abertura || bauInfo.imagem}" alt="Baú" class="chest-img w-64 h-64 object-contain relative z-10">
        </div>
        
        <div class="p-4 border-t border-border bg-accent/10">
          <button class="btn-fechar-recompensas w-full py-3 bg-yellow-500 hover:bg-yellow-400 text-black rounded-lg transition-colors font-bold scale-0 opacity-0" style="${btnFont}">
            COLETAR RECOMPENSAS
          </button>
        </div>
      </div>
    `
    document.body.appendChild(modal)

    const chestImg = modal.querySelector(".chest-img")
    const premioContainer = modal.querySelector(".premio-container")
    const glowBg = modal.querySelector(".glow-bg")
    const btnColetar = modal.querySelector(".btn-fechar-recompensas")
    const statusText = modal.querySelector(".status-text")

    if (bauInfo.animacao_abertura) chestImg.src = `/${bauInfo.animacao_abertura}?t=${Date.now()}`

    setTimeout(() => {
      if (bauInfo.imagem_aberto) chestImg.src = `/${bauInfo.imagem_aberto}`

      premioContainer.classList.remove("opacity-0", "pointer-events-none")
      premioContainer.classList.add("animate-float-up")
      glowBg.classList.remove("opacity-0")

      if (statusText) statusText.textContent = "RECOMPENSA ENCONTRADA!"
      statusText.classList.add("text-white")

      btnColetar.classList.remove("scale-0", "opacity-0")
      btnColetar.classList.add("scale-100", "opacity-100")
    }, TEMPO_ANIMACAO)

    const fechar = () => {
      audio.pause()
      audio.currentTime = 0

      modal.classList.add("opacity-0", "transition-opacity", "duration-300")
      setTimeout(() => {
        modal.remove()
        styles.remove()
      }, 300)
    }
    btnColetar.addEventListener("click", fechar)
  },

  getRaridadeColor(raridade) {
    const cores = {
      comum: "gray-400",
      incomum: "green-400",
      raro: "blue-400",
      epico: "purple-400",
      lendario: "yellow-400",
    }
    return cores[raridade?.toLowerCase()] || "gray-400"
  },
}

if (document.getElementById("inventario-container")) {
  Inventario.init()
}

window.Inventario = Inventario