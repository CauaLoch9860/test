// Market Module - Design Simples & Retro
const Market = (() => {
  let currentView = "buy" // buy, sell, orders
  let anunciosCache = [] // Cache para armazenar anúncios carregados

  function init() {
    bindEvents()
    loadStats()
    renderBuyView()
  }

  function bindEvents() {
    document.getElementById("menu-buy")?.addEventListener("click", () => switchView("buy"))
    document.getElementById("menu-sell")?.addEventListener("click", () => switchView("sell"))
    document.getElementById("menu-orders")?.addEventListener("click", () => switchView("orders"))

    // Filtros de categoria
    document.querySelectorAll('input[name="category"]').forEach((radio) => {
      radio.addEventListener("change", renderBuyView)
    })

    // Busca
    document.getElementById("market-search")?.addEventListener("input", renderBuyView)

    // Ordenação
    document.getElementById("market-order")?.addEventListener("change", renderBuyView)

    // Modal comprar
    document.getElementById("modal-buy-close")?.addEventListener("click", closeModalBuy)
    document.getElementById("modal-buy")?.addEventListener("click", (e) => {
      if (e.target.id === "modal-buy") closeModalBuy()
    })

    // Modal vender
    document.getElementById("modal-sell-close")?.addEventListener("click", closeModalSell)
    document.getElementById("modal-sell")?.addEventListener("click", (e) => {
      if (e.target.id === "modal-sell") closeModalSell()
    })

    document.getElementById("modal-market-details-close")?.addEventListener("click", closeModalDetails)
    document.getElementById("modal-market-details")?.addEventListener("click", (e) => {
      if (e.target.id === "modal-market-details") closeModalDetails()
    })
  }

  function switchView(view) {
    currentView = view

    // Update menu buttons
    document
      .getElementById("menu-buy")
      ?.classList.remove("bg-emerald-500/20", "border-emerald-500/50", "text-emerald-400")
    document.getElementById("menu-buy")?.classList.add("bg-card/50", "border-border", "text-foreground")

    document
      .getElementById("menu-sell")
      ?.classList.remove("bg-emerald-500/20", "border-emerald-500/50", "text-emerald-400")
    document.getElementById("menu-sell")?.classList.add("bg-card/50", "border-border", "text-foreground")

    document
      .getElementById("menu-orders")
      ?.classList.remove("bg-emerald-500/20", "border-emerald-500/50", "text-emerald-400")
    document.getElementById("menu-orders")?.classList.add("bg-card/50", "border-border", "text-foreground")

    const activeBtn = document.getElementById(`menu-${view}`)
    activeBtn?.classList.remove("bg-card/50", "border-border", "text-foreground")
    activeBtn?.classList.add("bg-emerald-500/20", "border-emerald-500/50", "text-emerald-400")

    // Aplicar fonte nos botões do menu ao trocar
    document.querySelectorAll(".market-menu-btn").forEach(btn => {
        btn.style.fontFamily = "'VT323', monospace";
        btn.style.fontSize = "18px";
        btn.style.textTransform = "uppercase";
    });

    if (view === "buy") renderBuyView()
    else if (view === "sell") renderSellView()
    else if (view === "orders") renderOrdersView()
  }

  async function loadStats() {
    try {
      const response = await fetch("/api/market/stats")
      const data = await response.json()
    } catch (error) {
      console.error("[v0] Erro ao carregar stats:", error)
    }
  }

  async function renderBuyView() {
    const container = document.getElementById("market-items")
    if (!container) return

    const categoria = document.querySelector('input[name="category"]:checked')?.value || "all"
    const search = document.getElementById("market-search")?.value || ""
    const order = document.getElementById("market-order")?.value || "date-desc"

    // Estilos de Fonte
    const titleFont = "font-family: 'VT323', monospace; text-transform: uppercase;"
    const infoFont = "font-family: 'Silkscreen', cursive; font-size: 11px;"
    const priceFont = "font-family: 'Silkscreen', cursive; font-size: 14px; md:font-size: 18px;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 18px; text-transform: uppercase;"
    const labelFont = "font-family: 'VT323', monospace; font-size: 12px; md:font-size: 18px;"

    try {
      const url = `/api/market/anuncios?categoria=${categoria}&search=${search}&order=${order}`

      const response = await fetch(url)

      const data = await response.json()

      const anuncios = data.anuncios || []
      anunciosCache = anuncios // Salvar no cache

      if (anuncios.length === 0) {
        container.innerHTML = `<div class="text-center text-muted-foreground py-8" style="${titleFont} font-size: 20px;">Nenhum item encontrado</div>`
        return
      }

      container.innerHTML = anuncios
        .map((a, index) => {
          const isMinerador = a.tipo_item === "minerador"
          const isRefrigeracao = a.tipo_item === "refrigeracao"

          let infoLine = ""
          if (isMinerador && a.ghs) {
            infoLine = `${a.ghs} GH/s`
          } else if (isRefrigeracao && a.resfriamento) {
            infoLine = `Resfria: +${a.resfriamento}°`
          }

          let moedasIconsHtml = ""
          if (isMinerador && a.moedas && a.moedas.length > 0) {
            moedasIconsHtml = `
              <div class="flex items-center gap-0.5 mt-1">
                ${a.moedas.map((m) => `<img src="${m.icone}" alt="${m.simbolo}" class="w-3 h-3 md:w-4 md:h-4 object-contain" title="${m.nome}">`).join("")}
              </div>
            `
          }

          return `
        <div class="flex items-start gap-2 md:gap-4 p-2 md:p-3 bg-card/30 border border-border rounded-lg hover:border-emerald-500/30 transition-colors cursor-pointer" data-anuncio-index="${index}">
          
          <div class="relative w-16 md:w-32 h-14 md:h-24 bg-zinc-800/50 rounded overflow-hidden flex items-center justify-center flex-shrink-0 border border-zinc-700/50">
            <img src="${a.imagem}" alt="${a.nome}" class="max-w-full max-h-full object-contain">
          </div>

          <div class="flex-1 min-w-0 flex flex-col justify-between">
            <div>
              <h3 class="text-foreground leading-tight mb-0.5 uppercase" style="${titleFont} font-size: 13px; md:font-size: 28px;">${a.nome}</h3>
              ${infoLine ? `<p class="text-muted-foreground text-xs md:text-base" style="${infoFont}">${infoLine}</p>` : ""}
              <div class="flex gap-1 mt-1">
                ${moedasIconsHtml}
              </div>
            </div>
            
            <div class="text-muted-foreground text-xs md:text-base mt-1" style="${labelFont} font-size: 10px; md:font-size: 16px;">
                <span>Qt: ${a.quantidade}</span> • <span class="uppercase">${a.vendedor_nome}</span>
            </div>
          </div>

          <div class="flex-shrink-0 flex flex-col gap-1 md:gap-2 items-end">
            <div class="text-center">
              <div class="text-muted-foreground text-[10px] md:text-xs" style="${labelFont} font-size: 9px; md:font-size: 12px;">Preço</div>
              <div class="text-white text-xs md:text-base" style="${priceFont} font-size: 11px; md:font-size: 14px; white-space: nowrap;">${a.preco_unitario} MNR</div>
            </div>
            <button class="btn-comprar px-2 md:px-6 py-1 md:py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors shadow-sm text-xs md:text-base" data-id="${a.id}" style="${btnFont} font-size: 12px; md:font-size: 16px;">
              BUY
            </button>
          </div>

        </div>
      `
        })
        .join("")

      container.querySelectorAll("[data-anuncio-index]").forEach((card) => {
        card.addEventListener("click", (e) => {
          // Não abrir modal se clicar no botão comprar
          if (e.target.closest(".btn-comprar")) {
            const anuncioId = Number.parseInt(e.target.dataset.id)
            openBuyModal(anuncioId)
            return
          }
          const index = Number.parseInt(card.dataset.anuncioIndex)
          const anuncio = anunciosCache[index]
          if (anuncio) {
            openDetailsModal(anuncio)
          }
        })
      })
    } catch (error) {
      console.error("Erro ao carregar anúncios:", error)
      container.innerHTML = `<div class="text-center text-red-500 py-8" style="${titleFont} font-size: 20px;">Erro ao carregar itens</div>`
    }
  }

  async function renderSellView() {
    const container = document.getElementById("market-items")
    if (!container) return

    // IDs de itens que não podem ser vendidos
    const itemsNaoVendaveis = [1, 2, 9, 17, 18, 21, 22]

    // Fontes
    const titleFont = "font-family: 'VT323', monospace; text-transform: uppercase;"
    const infoFont = "font-family: 'Silkscreen', cursive; font-size: 11px;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 18px; text-transform: uppercase;"
    const labelFont = "font-family: 'VT323', monospace; font-size: 12px; md:font-size: 18px;"

    container.innerHTML = `<div class="text-center text-muted-foreground py-8" style="${labelFont}">Carregando inventário...</div>`

    try {
      const response = await fetch("/api/market/meu-inventario")
      const data = await response.json()
      // Filtra usando tipo_item_id (ID da tabela tipos_itens)
      const items = (data.items || []).filter((item) => {
        const tipoItemId = item.tipo_item_id
        return !itemsNaoVendaveis.includes(tipoItemId)
      })

      if (items.length === 0) {
        container.innerHTML = `<div class="text-center text-muted-foreground py-8" style="${titleFont} font-size: 20px;">Seu inventário está vazio</div>`
        return
      }

      container.innerHTML = items
        .map((item) => {
          const isMinerador = item.tipo_item === "minerador"
          const isRefrigeracao = item.tipo_item === "refrigeracao"

          let infoLine = ""
          if (isMinerador && item.ghs) {
            infoLine = `${item.ghs} GH/s`
          } else if (isRefrigeracao && item.resfriamento) {
            infoLine = `Resfria: +${item.resfriamento}°`
          }

          return `
        <div class="flex items-start gap-2 md:gap-4 p-2 md:p-3 bg-card/30 border border-border rounded-lg hover:border-emerald-500/30 transition-colors cursor-pointer" onclick='Market.openSellModal(${JSON.stringify(item).replace(/'/g, "&apos;")})'>
          
          <div class="relative w-16 md:w-32 h-14 md:h-24 bg-zinc-800/50 rounded overflow-hidden flex items-center justify-center flex-shrink-0 border border-zinc-700/50">
            <img src="${item.imagem}" alt="${item.nome}" class="max-w-full max-h-full object-contain">
          </div>

          <div class="flex-1 min-w-0">
            <h3 class="text-foreground leading-tight uppercase" style="${titleFont} font-size: 12px; md:font-size: 24px;">${item.nome_personalizado || item.nome}</h3>
            <p class="text-muted-foreground text-xs md:text-base mt-1" style="${labelFont} font-size: 10px; md:font-size: 14px;">
              Disp: ${item.quantidade}
            </p>
          </div>

          <div class="flex-shrink-0">
            <button class="px-2 md:px-6 py-1 md:py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors shadow-sm text-xs md:text-base" style="${btnFont} font-size: 12px; md:font-size: 16px;">
              ANUNCIAR
            </button>
          </div>

        </div>
      `
        })
        .join("")
    } catch (error) {
      console.error("[v0] Erro ao carregar inventário:", error)
      container.innerHTML = `<div class="text-center text-red-500 py-8" style="${titleFont} font-size: 20px;">Erro ao carregar inventário</div>`
    }
  }

  async function renderOrdersView() {
    const container = document.getElementById("market-items")
    if (!container) return

    // Fontes
    const titleFont = "font-family: 'VT323', monospace; text-transform: uppercase;"
    const infoFont = "font-family: 'Silkscreen', cursive; font-size: 11px;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 16px; text-transform: uppercase;"
    const labelFont = "font-family: 'VT323', monospace; font-size: 12px; md:font-size: 18px;"

    container.innerHTML = `<div class="text-center text-muted-foreground py-8" style="${labelFont}">Carregando anúncios...</div>`

    try {
      const response = await fetch("/api/market/meus-anuncios")
      const data = await response.json()
      const anuncios = data.anuncios || []

      if (anuncios.length === 0) {
        container.innerHTML = `<div class="text-center text-muted-foreground py-8" style="${titleFont} font-size: 20px;">Você não tem anúncios</div>`
        return
      }

      container.innerHTML = anuncios
        .map(
          (a) => `
        <div class="flex items-start gap-2 md:gap-4 p-2 md:p-3 bg-card/30 border border-border rounded-lg">
          
          <div class="relative w-16 md:w-24 h-14 md:h-20 bg-zinc-800/50 rounded overflow-hidden flex items-center justify-center flex-shrink-0 border border-zinc-700/50">
            <img src="${a.imagem}" alt="${a.nome}" class="w-full h-full object-contain">
          </div>

          <div class="flex-1 min-w-0">
            <h3 class="text-foreground leading-tight uppercase" style="${titleFont} font-size: 12px; md:font-size: 24px;">${a.nome}</h3>
            <p class="text-muted-foreground text-xs md:text-base mt-1" style="${labelFont} font-size: 10px; md:font-size: 14px;">
              Qtd: ${a.quantidade} | Preço: ${a.preco_unitario} MNR/un | <span class="${a.status === "ativo" ? "text-emerald-400" : "text-zinc-400"} uppercase">${a.status}</span>
            </p>
          </div>

          <div class="flex-shrink-0">
            ${
              a.status === "ativo"
                ? `
              <button onclick="Market.cancelarAnuncio(${a.id})" class="px-2 md:px-4 py-1 md:py-1.5 bg-red-600 hover:bg-red-500 text-white rounded transition-colors text-xs md:text-base" style="${btnFont} font-size: 12px; md:font-size: 14px;">
                CANCEL
              </button>
            `
                : ""
            }
          </div>

        </div>
      `,
        )
        .join("")
    } catch (error) {
      console.error("Erro ao carregar anúncios:", error)
      container.innerHTML = `<div class="text-center text-red-500 py-8" style="${titleFont} font-size: 20px;">Erro ao carregar anúncios</div>`
    }
  }

  async function openBuyModal(anuncioId) {
    try {
      const response = await fetch(`/api/market/anuncios`)
      const data = await response.json()
      const anuncio = (data.anuncios || []).find((a) => a.id === anuncioId)

      if (!anuncio) {
        alert("Anúncio não encontrado")
        return
      }

      // Fontes compactadas
      const titleFont = "font-family: 'VT323', monospace; font-size: 16px; text-transform: uppercase;"
      const labelFont = "font-family: 'VT323', monospace; font-size: 12px;"
      const valueFont = "font-family: 'Silkscreen', cursive; font-size: 11px;"
      const btnFont = "font-family: 'VT323', monospace; font-size: 14px; text-transform: uppercase;"
      
      const quantityText = window.i18n ? window.i18n.t('marketplace.quantity') : 'Quantidade'
      const totalText = window.i18n ? window.i18n.t('lojaJS.total') : 'Total:'
      const cancelText = window.i18n ? window.i18n.t('marketplace.cancel') : 'Cancelar'
      const buyText = window.i18n ? window.i18n.t('marketplace.buy') : 'Comprar'

      const content = document.getElementById("modal-buy-content")
      if (content) {
        content.innerHTML = `
          <div class="flex flex-col gap-2">
            <div class="flex items-start gap-2">
              <div class="w-14 h-14 bg-zinc-800 rounded flex items-center justify-center border border-zinc-700 flex-shrink-0">
                  <img src="${anuncio.imagem}" alt="${anuncio.nome}" class="w-full h-full object-contain">
              </div>
              <div class="min-w-0">
                <h4 class="text-foreground leading-tight uppercase text-xs" style="${titleFont}">${anuncio.nome}</h4>
                <p class="text-zinc-400 text-xs" style="${valueFont}">${anuncio.ghs ? `${anuncio.ghs} GH/s` : ""}</p>
                <p class="text-zinc-500 text-xs mt-0.5" style="${labelFont} font-size: 10px;">Vendedor: ${anuncio.vendedor_nome}</p>
              </div>
            </div>
            
            <div class="flex flex-col gap-1">
              <label class="text-muted-foreground text-xs" style="${labelFont}">Qtd (máx: ${anuncio.quantidade}):</label>
              <input type="number" id="buy-qty" value="1" min="1" max="${anuncio.quantidade}"
                class="px-2 py-1 bg-card border border-border rounded text-foreground text-xs focus:outline-none focus:border-emerald-500/50"
                style="${valueFont}"
                oninput="Market.updateBuyTotal(${anuncio.preco_unitario})">
            </div>

            <div class="flex items-center justify-between border-t border-border pt-2 mt-1">
              <span class="text-muted-foreground text-xs" style="${labelFont}">Total:</span>
              <span id="buy-total" class="text-white text-xs" style="${valueFont}">${anuncio.preco_unitario} MNR</span>
            </div>

            <div class="flex gap-1.5 mt-1">
              <button onclick="Market.closeModalBuy()" class="flex-1 bg-muted hover:bg-muted/80 text-foreground py-1.5 rounded transition-colors text-xs" style="${btnFont} font-size: 12px;">
                Cancelar
              </button>
              <button onclick="Market.confirmBuy(${anuncioId})" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-1.5 rounded transition-colors text-xs" style="${btnFont} font-size: 12px;">
                Comprar
              </button>
            </div>
          </div>
        `
      }

      document.getElementById("modal-buy")?.classList.remove("hidden")
      document.getElementById("modal-buy")?.classList.add("flex")
    } catch (error) {
      console.error("[v0] Erro ao abrir modal de compra:", error)
      alert("Erro ao carregar detalhes do anúncio")
    }
  }

  function updateBuyTotal(precoUnitario) {
    const qty = Number.parseInt(document.getElementById("buy-qty")?.value || 1)
    const total = (precoUnitario * qty).toFixed(2)
    const totalEl = document.getElementById("buy-total")
    if (totalEl) {
      totalEl.textContent = `${total} MNR`
    }
  }

  async function confirmBuy(anuncioId) {
    const quantidade = Number.parseInt(document.getElementById("buy-qty")?.value || 1)

    try {
      const response = await fetch("/api/market/comprar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ anuncio_id: anuncioId, quantidade }),
      })

      const data = await response.json()

      if (data.success) {
        alert(data.message || "Compra realizada com sucesso!")
        closeModalBuy()
        renderBuyView()
      } else {
        alert(data.error || "Erro ao processar compra")
      }
    } catch (error) {
      console.error("[v0] Erro ao comprar:", error)
      alert("Erro ao processar compra")
    }
  }

  function openSellModal(item) {
    const content = document.getElementById("modal-sell-content")
    
    // Fontes compactadas
    const titleFont = "font-family: 'VT323', monospace; font-size: 16px; text-transform: uppercase;"
    const labelFont = "font-family: 'VT323', monospace; font-size: 12px;"
    const valueFont = "font-family: 'Silkscreen', cursive; font-size: 11px;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 14px; text-transform: uppercase;"

    if (content) {
      content.innerHTML = `
        <div class="flex flex-col gap-2">
          <div class="flex items-start gap-2">
            <div class="w-14 h-14 bg-zinc-800 rounded flex items-center justify-center border border-zinc-700 flex-shrink-0">
                <img src="${item.imagem}" alt="${item.nome}" class="w-full h-full object-contain">
            </div>
            <div class="min-w-0">
              <h4 class="text-foreground leading-tight uppercase text-xs" style="${titleFont}">${item.nome_personalizado || item.nome}</h4>
              <p class="text-zinc-400 text-xs" style="${valueFont}">${item.ghs ? `${item.ghs} GH/s` : ""}</p>
              <p class="text-zinc-500 text-xs mt-0.5" style="${labelFont} font-size: 10px;">Disp: ${item.quantidade}</p>
            </div>
          </div>
          
          <div class="flex gap-2">
            <div class="flex-1">
              <label class="text-muted-foreground text-xs" style="${labelFont}">Qtd</label>
              <input type="number" id="sell-quantity" min="1" max="${item.quantidade}" value="1" class="w-full px-2 py-1 bg-card border border-border rounded text-xs" style="${valueFont}">
            </div>
            <div class="flex-1">
              <label class="text-muted-foreground text-xs" style="${labelFont}">Preço</label>
              <input type="number" id="sell-price" min="0.01" step="0.01" value="1.00" class="w-full px-2 py-1 bg-card border border-border rounded text-xs" style="${valueFont}">
            </div>
          </div>

          <div class="text-muted-foreground bg-zinc-800/50 p-1.5 rounded text-center border border-zinc-700/50 text-xs" style="${labelFont} font-size: 10px;">
            Taxa: 18% | Receberá: 82%
          </div>

          <button onclick="Market.confirmSell(${item.inventario_id})" class="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors text-xs" style="${btnFont} font-size: 12px;">
            Vender
          </button>
        </div>
      `
    }

    document.getElementById("modal-sell")?.classList.remove("hidden")
    document.getElementById("modal-sell")?.classList.add("flex")
  }

  async function confirmSell(inventarioId) {
    const quantidade = Number.parseInt(document.getElementById("sell-quantity")?.value || 1)
    const precoUnitario = Number.parseFloat(document.getElementById("sell-price")?.value || 0)

    if (quantidade <= 0 || precoUnitario <= 0) {
      alert("Quantidade e preço devem ser maiores que zero")
      return
    }

    try {
      const payload = { inventario_id: inventarioId, quantidade, preco_unitario: precoUnitario }

      const response = await fetch("/api/market/anunciar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (data.success) {
        alert(data.message || "Item anunciado com sucesso!")
        closeModalSell()
        renderSellView()
      } else {
        alert(data.error || "Erro ao anunciar item")
      }
    } catch (error) {
      console.error("[v0] Erro ao anunciar:", error)
      alert("Erro ao anunciar item")
    }
  }

  async function cancelarAnuncio(anuncioId) {
    if (!confirm("Deseja cancelar este anúncio? O item será devolvido ao seu inventário.")) {
      return
    }

    try {
      const response = await fetch("/api/market/cancelar-anuncio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ anuncio_id: anuncioId }),
      })

      const data = await response.json()

      if (data.success) {
        alert(data.message || "Anúncio cancelado!")
        renderOrdersView()
      } else {
        alert(data.error || "Erro ao cancelar anúncio")
      }
    } catch (error) {
      console.error("[v0] Erro ao cancelar:", error)
      alert("Erro ao cancelar anúncio")
    }
  }

  function closeModalBuy() {
    document.getElementById("modal-buy")?.classList.add("hidden")
    document.getElementById("modal-buy")?.classList.remove("flex")
  }

  function closeModalSell() {
    document.getElementById("modal-sell")?.classList.add("hidden")
    document.getElementById("modal-sell")?.classList.remove("flex")
  }

  function closeModalDetails() {
    document.getElementById("modal-market-details")?.classList.add("hidden")
    document.getElementById("modal-market-details")?.classList.remove("flex")
  }

  function openDetailsModal(anuncio) {
    const modal = document.getElementById("modal-market-details")
    const content = document.getElementById("modal-market-details-content")

    const isMinerador = anuncio.tipo_item === "minerador"
    const isRefrigeracao = anuncio.tipo_item === "refrigeracao"

    // Fontes
    const titleFont = "font-family: 'VT323', monospace; font-size: 26px; text-transform: uppercase;"
    const labelFont = "font-family: 'VT323', monospace; font-size: 18px; text-transform: uppercase;"
    const valueFont = "font-family: 'Silkscreen', cursive; font-size: 12px;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 20px; text-transform: uppercase;"
    const descFont = "font-family: 'VT323', monospace; font-size: 16px;"

    const mineableCoinsText = window.i18n ? window.i18n.t('marketplace.mineableCoins') : 'MOEDAS MINERÁVEIS:'
    const idealTemperatureText = window.i18n ? window.i18n.t('marketplace.idealTemperature') : 'TEMPERATURA IDEAL:'
    const hashrateText = window.i18n ? window.i18n.t('marketplace.hashrate') : 'HASHRATE:'
    const gasConsumptionText = window.i18n ? window.i18n.t('marketplace.gasConsumption') : 'CONSUMO DE GÁS:'

    let moedasHtml = ""
    if (isMinerador && anuncio.moedas && anuncio.moedas.length > 0) {
      moedasHtml = `
        <div class="mb-2">
          <p class="text-zinc-400 mb-1 text-xs" style="${labelFont} font-size: 12px;">${mineableCoinsText}</p>
          <div class="flex flex-wrap gap-1">
            ${anuncio.moedas
              .map(
                (moeda) => `
              <div class="flex items-center gap-0.5 px-1.5 py-0.5 bg-emerald-600/20 border border-emerald-500/50 text-emerald-400 rounded text-xs">
                <img src="${moeda.icone}" alt="${moeda.simbolo}" class="w-3 h-3 object-contain">
                <span style="${valueFont} font-size: 10px;">${moeda.simbolo || moeda.nome}</span>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      `
    }

    let temperaturaHtml = ""
    if (isMinerador && anuncio.temperatura_ideal) {
      temperaturaHtml = `
        <div class="flex justify-between py-2 border-t border-border">
          <span class="text-zinc-400" style="${labelFont}">${idealTemperatureText}</span>
          <span class="text-zinc-300" style="${valueFont}">${anuncio.temperatura_ideal}°C</span>
        </div>
      `
    }

    let refrigeracaoSpecsHtml = ""
    if (isRefrigeracao) {
      const specs = []
      if (anuncio.resfriamento) {
        specs.push(`
          <div class="flex justify-between py-2 border-t border-border">
            <span class="text-zinc-400" style="${labelFont}">Resfriamento:</span>
            <span class="text-blue-400" style="${valueFont}">+${Math.round(anuncio.resfriamento)}°C</span>
          </div>
        `)
      }
      if (anuncio.gas_max) {
        specs.push(`
          <div class="flex justify-between py-2 border-t border-border">
            <span class="text-zinc-400" style="${labelFont}">Gás Máximo:</span>
            <span class="text-zinc-300" style="${valueFont}">${Math.round(anuncio.gas_max)} un.</span>
          </div>
        `)
      }
      refrigeracaoSpecsHtml = specs.join("")
    }

    let hashrateHtml = ""
    if (isMinerador && anuncio.hashrate) {
      hashrateHtml = `
        <div class="flex justify-between py-2 border-t border-border">
          <span class="text-zinc-400" style="${labelFont}">${hashrateText}</span>
          <span class="text-zinc-300" style="${valueFont}">${anuncio.hashrate} GH/s</span>
        </div>
      `
    }

    let consumoGasHtml = ""
    if (isMinerador && anuncio.consumo_gas) {
      consumoGasHtml = `
        <div class="flex justify-between py-2 border-t border-border">
          <span class="text-zinc-400" style="${labelFont}">${gasConsumptionText}</span>
          <span class="text-zinc-300" style="${valueFont}">${anuncio.consumo_gas} un.</span>
        </div>
      `
    }

    content.innerHTML = `
      <div class="flex items-center gap-4 mb-4">
        <div class="w-24 h-24 bg-zinc-800 rounded-lg flex items-center justify-center overflow-hidden border border-zinc-700">
          <img src="${anuncio.imagem}" alt="${anuncio.nome}" class="w-full h-full object-contain">
        </div>
        <div class="flex-1">
          <h4 class="text-white leading-none mb-1" style="${titleFont}">${anuncio.nome}</h4>
          ${isMinerador && anuncio.ghs ? `<p class="text-zinc-400" style="${valueFont}">${anuncio.ghs} GH/s</p>` : ""}
          <p class="text-zinc-500 mt-2" style="${labelFont} font-size: 14px;">Vendedor: ${anuncio.vendedor_nome}</p>
        </div>
      </div>

      ${moedasHtml}
      ${temperaturaHtml}
      ${refrigeracaoSpecsHtml}
      
      <div class="flex justify-between py-2 border-t border-border mt-2">
        <span class="text-zinc-400" style="${labelFont}">${window.i18n ? window.i18n.t('marketplace.availableQty') : 'QTD DISPONÍVEL:'}</span>
        <span class="text-white" style="${valueFont}">${anuncio.quantidade}</span>
      </div>
      
      <div class="flex justify-between py-2 border-t border-border">
        <span class="text-zinc-400" style="${labelFont}">${window.i18n ? window.i18n.t('marketplace.unitPrice') : 'PREÇO UNITÁRIO:'}</span>
        <span class="text-white" style="${valueFont} font-size: 14px;">${anuncio.preco_unitario} MNR</span>
      </div>

      ${anuncio.descricao ? `<p class="text-zinc-300 mt-4 p-3 bg-zinc-800/50 rounded leading-tight" style="${descFont}">${anuncio.descricao}</p>` : ""}

      <button onclick="Market.openBuyModal(${anuncio.id})" class="w-full mt-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors shadow-lg" style="${btnFont}">
        ${window.i18n ? window.i18n.t('marketplace.buy').toUpperCase() : 'COMPRAR'}
      </button>
    `

    modal.classList.remove("hidden")
    modal.classList.add("flex")
  }

  return {
    init,
    openBuyModal,
    openSellModal,
    confirmBuy,
    confirmSell,
    cancelarAnuncio,
    updateBuyTotal,
    closeModalBuy,
    closeModalSell,
    closeModalDetails, // Exportar nova função
  }
})()

window.Market = Market
