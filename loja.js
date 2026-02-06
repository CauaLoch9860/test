// Loja Module
window.Loja = (() => {
  console.log("[Loja] Carregada v11 - Modal com Lista Completa de Itens")

  let currentTipoItem = "minerador"
  let produtos = []
  let currentSort = "price-asc" // Ordenação padrão: menor preço primeiro
  
  // Translation mappings for database product names and descriptions
  const productTranslations = {
    'Super Recarga Gás': {
      en: 'Super Gas Refill',
      es: 'Super Recarga Gas'
    },
    'Recarga de gás para ar condicionado. Adiciona +500 de gás.': {
      en: 'Gas refill for air conditioning. Adds +500 gas.',
      es: 'Recarga de gas para aire acondicionado. Añade +500 de gas.'
    },
    'Super Bateria': {
      en: 'Super Battery',
      es: 'Super Batería'
    },
    'Bateria recarregável que restaura 5000 pontos de energia': {
      en: 'Rechargeable battery that restores 5000 energy points',
      es: 'Batería recargable que restaura 5000 puntos de energía'
    }
  }
  
  function translateProduct(text) {
    if (!text) return text
    
    const lang = window.i18n?.currentLanguage || 'pt-br'
    
    // If Portuguese, return original
    if (lang === 'pt-br' || lang === 'pt') return text
    
    if (productTranslations[text] && productTranslations[text][lang]) {
      return productTranslations[text][lang]
    }
    
    return text
  }

  async function fetchProdutos(tipoItem) {
    try {
      const response = await fetch(`/api/loja/produtos?tipo_item=${tipoItem}`)
      const data = await response.json()

      if (data.success) {
        produtos = data.produtos
        renderItems()
      } else {
        console.error("Erro ao buscar produtos:", data.error)
      }
    } catch (error) {
      console.error("Erro ao buscar produtos:", error)
    }
  }

  function formatHashrate(value) {
    let text = ""
    if (value >= 1000000) {
      text = (value / 1000000).toFixed(0) + " Gh/s"
    } else if (value >= 1000) {
      text = (value / 1000).toFixed(0) + " Mh/s"
    } else {
      text = value + " h/s"
    }

    const cleanTechFont =
      "font-family: 'Roboto Mono', 'Courier New', monospace; font-size: 11px; font-weight: 700; letter-spacing: -0.5px;"
    return `<span style="${cleanTechFont}">${text}</span>`
  }

  function renderProductCard(product) {
    const card = document.createElement("div")
    card.className =
      "bg-card/50 border border-border rounded-lg overflow-hidden flex flex-col cursor-pointer hover:border-primary/50 transition-colors"

    const isMinerador = product.tipo_item === "minerador"
    const isRefrigeracao = product.tipo_item === "refrigeracao"
    const isBox = product.tipo_item === "box"

    // Fontes
    const titleFont = "font-family: 'VT323', monospace; font-size: 22px; text-transform: uppercase;"
    const techFont = "font-family: 'Silkscreen', cursive; font-size: 10px;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 18px; text-transform: uppercase;"
    const priceFont = "font-family: 'Silkscreen', cursive; font-size: 16px; text-shadow: 0 1px 2px rgba(0,0,0,0.5);"

    let moedasHtml = ""
    if (isMinerador && product.moedas && product.moedas.length > 0) {
      moedasHtml = `
        <div class="flex items-center gap-1.5 flex-wrap">
          ${product.moedas
            .map(
              (m) => `
            <div class="flex items-center gap-1" title="${m.nome}">
              <img src="${m.icone}" alt="${m.simbolo}" class="w-4 h-4 object-contain">
            </div>
          `,
            )
            .join("")}
        </div>
      `
    }

    let temperaturaHtml = ""
    if (isMinerador && product.temperatura_ideal !== null && product.temperatura_ideal !== undefined) {
      temperaturaHtml = `<div class="text-zinc-400" style="${techFont}">Temp: <span class="text-zinc-200">${product.temperatura_ideal}°C</span></div>`
    }

    let specsHtml = ""
    if (isRefrigeracao) {
      const specs = []
      if (product.resfriamento !== null && product.resfriamento !== undefined) {
        specs.push(
          `<div style="${techFont}"><span class="text-zinc-400">Resfria:</span> <span class="text-blue-400">+${Math.round(product.resfriamento)}°</span></div>`,
        )
      }
      if (product.gas_max !== null && product.gas_max !== undefined) {
        specs.push(
          `<div style="${techFont}"><span class="text-zinc-400">Gás Max:</span> <span class="text-zinc-200">${Math.round(product.gas_max)}</span></div>`,
        )
      }
      specsHtml = specs.join(" ")
    }

    let hashrateBarHtml = ""
    if (isMinerador && product.hashrate) {
      hashrateBarHtml = `
        <div class="w-full bg-black/60 py-0.5 flex items-center justify-center border-t border-white/5 shrink-0">
          <span class="text-emerald-400 leading-none">
            ${formatHashrate(product.hashrate)}
          </span>
        </div>
      `
    }

    let descricaoHtml = ""
    if (!isMinerador && !isRefrigeracao && product.descricao) {
      const translatedDesc = translateProduct(product.descricao)
      descricaoHtml = `<p class="text-zinc-400 mt-1 leading-tight" style="font-family: 'VT323', monospace; font-size: 16px;">${translatedDesc}</p>`
    }

    const possibleItemsText = window.i18n ? window.i18n.t('lojaJS.possibleItems') : 'ITENS POSSIVEIS:'
    const loadingText = window.i18n ? window.i18n.t('lojaJS.loading') : 'Carregando...'
    const gasConsumptionText = window.i18n ? window.i18n.t('lojaJS.gasConsumption') : 'Consumo de Gás:'
    
    let boxRewardsHtml = ""
    if (isBox) {
      boxRewardsHtml = `
        <div class="box-rewards-container px-3 pb-2 border-t border-border bg-accent/5">
          <p class="text-zinc-400 text-left py-2" style="font-family: 'VT323', monospace; font-size: 14px;">${possibleItemsText}</p>
          <div class="flex items-center justify-start gap-2 flex-wrap min-h-[40px]">
            <span class="text-zinc-500 text-xs">${loadingText}</span>
          </div>
        </div>
      `
    }

    let consumoGasHtml = ""

    card.innerHTML = `
      <div class="px-3 pt-3 pb-2 flex gap-3">
        <div class="relative flex-shrink-0">
          <div class="w-24 h-24 bg-zinc-800 rounded-lg overflow-hidden border border-zinc-700 flex flex-col">
            <div class="flex-1 flex items-center justify-center p-1 w-full overflow-hidden">
                <img src="${product.imagem}" alt="${product.nome}" class="max-w-full max-h-full object-contain">
            </div>
            ${hashrateBarHtml}
          </div>
        </div>
        
        <div class="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <h3 class="text-gray-100 leading-none mb-1" style="${titleFont}">${translateProduct(product.nome)}</h3>
            ${descricaoHtml}
            <div class="mb-2">${moedasHtml}</div>
            <div class="space-y-0.5">
              ${temperaturaHtml}
              ${specsHtml}
            </div>
          </div>
        </div>
      </div>
      
      ${product.vendavel ? `<div class="text-center text-zinc-500 py-1 border-t border-border" style="${techFont}">${window.i18n ? window.i18n.t('lojaJS.canBeSold') : 'Pode ser vendido'}</div>` : ""}
      
      ${boxRewardsHtml}
      
      <div class="flex items-center justify-center gap-3 py-2 border-t border-border bg-accent/10">
        <button class="qty-minus size-6 bg-zinc-700 hover:bg-zinc-600 rounded flex items-center justify-center text-white transition-colors text-sm font-bold">-</button>
        <input type="number" class="qty-input w-12 bg-zinc-900 border border-zinc-700 rounded text-center text-white py-0.5" style="${techFont} font-size: 12px;" value="1" min="1">
        <button class="qty-plus size-6 bg-zinc-700 hover:bg-zinc-600 rounded flex items-center justify-center text-white transition-colors text-sm font-bold">+</button>
      </div>
      
      <div class="flex items-center justify-center gap-2 py-2 border-t border-border bg-accent/20">
        <img src="images/coins/mine.png" alt="MNR" class="size-5 object-contain">
        
        <span class="total-price text-white" style="${priceFont}">${product.preco.toFixed(2)} MNR</span>
      </div>
      
      <div class="flex justify-center p-2 border-t border-border">
        <button class="btn-buy w-full py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded transition-colors shadow-lg shadow-emerald-900/20" data-id="${product.id}" style="${btnFont}">
          ${window.i18n ? window.i18n.t('lojaJS.buy') : 'COMPRAR'}
        </button>
      </div>
      
      <div class="flex justify-center pb-2">
        <button class="btn-details text-center text-zinc-500 hover:text-white hover:underline transition-colors" style="font-family: 'VT323', monospace; font-size: 14px;">
          ${window.i18n ? window.i18n.t('lojaJS.viewDetails') : 'VER DETALHES'}
        </button>
      </div>
    `

    const qtyInput = card.querySelector(".qty-input")
    const totalPrice = card.querySelector(".total-price")
    const minusBtn = card.querySelector(".qty-minus")
    const plusBtn = card.querySelector(".qty-plus")
    const buyBtn = card.querySelector(".btn-buy")
    const detailsBtn = card.querySelector(".btn-details")

    function updateTotal() {
      const qty = Number.parseInt(qtyInput.value) || 1
      const total = qty * product.preco
      totalPrice.textContent = total.toFixed(2) + " MNR"
    }

    minusBtn.addEventListener("click", (e) => {
      e.stopPropagation()
      const current = Number.parseInt(qtyInput.value) || 1
      if (current > 1) {
        qtyInput.value = current - 1
        updateTotal()
      }
    })

    plusBtn.addEventListener("click", (e) => {
      e.stopPropagation()
      const current = Number.parseInt(qtyInput.value) || 1
      qtyInput.value = current + 1
      updateTotal()
    })

    qtyInput.addEventListener("change", (e) => {
      e.stopPropagation()
      if (Number.parseInt(qtyInput.value) < 1) qtyInput.value = 1
      updateTotal()
    })

    qtyInput.addEventListener("click", (e) => e.stopPropagation())

    buyBtn.addEventListener("click", (e) => {
      e.stopPropagation()
      const qty = Number.parseInt(qtyInput.value) || 1
      openBuyModal(product, qty)
    })

    detailsBtn.addEventListener("click", (e) => {
      e.stopPropagation()
      openDetailsModal(product)
    })

    card.addEventListener("click", (e) => {
      if (
        !e.target.closest(".qty-minus") &&
        !e.target.closest(".qty-plus") &&
        !e.target.closest(".qty-input") &&
        !e.target.closest(".btn-buy") &&
        !e.target.closest(".btn-details")
      ) {
        openDetailsModal(product)
      }
    })

    if (isBox) {
      loadBoxRewards(card, product.tipo_item_id)
    }

    return card
  }

  async function loadBoxRewards(card, boxTipoItemId) {
    try {
      const response = await fetch(`/api/box/recompensas/${boxTipoItemId}`)
      const data = await response.json()

      const rewardsContainer = card.querySelector(".box-rewards-container > div:last-child")

      if (!rewardsContainer) return

      if (data.success && data.recompensas.length > 0) {
        const MAX_ITEMS = 6
        const totalItems = data.recompensas.length
        const hasMore = totalItems > MAX_ITEMS

        const itemsToShow = hasMore ? data.recompensas.slice(0, MAX_ITEMS) : data.recompensas

        let html = itemsToShow
          .map(
            (r) => `
            <div class="flex flex-col items-center gap-1" title="${r.nome}">
              <img src="${r.imagem}" alt="${r.nome}" class="w-8 h-8 object-contain">
            </div>
          `,
          )
          .join("")

        if (hasMore) {
          const remaining = totalItems - MAX_ITEMS
          html += `
            <div class="w-8 h-8 flex items-center justify-center bg-zinc-800/50 rounded border border-zinc-700/50 text-zinc-400 hover:bg-zinc-700/50 transition-colors cursor-help" title="+${remaining} outros itens (ver detalhes)">
               <span style="font-family: 'Silkscreen', cursive; font-size: 10px;">+${remaining}</span>
            </div>
          `
        }

        rewardsContainer.innerHTML = html
      } else {
        rewardsContainer.innerHTML = `<span class="text-zinc-500 text-xs">Nenhum item configurado</span>`
      }
    } catch (error) {
      console.error("[v0] Erro ao carregar recompensas do baú:", error)
      const rewardsContainer = card.querySelector(".box-rewards-container > div:last-child")
      if (rewardsContainer) {
        rewardsContainer.innerHTML = `<span class="text-red-500 text-xs">Erro ao carregar</span>`
      }
    }
  }

  function openDetailsModal(product) {
    const modal = document.getElementById("modal-loja-details")
    const content = document.getElementById("modal-loja-details-content")

    const isMinerador = product.tipo_item === "minerador"
    const isRefrigeracao = product.tipo_item === "refrigeracao"
    const isBox = product.tipo_item === "box"

    const titleFont = "font-family: 'VT323', monospace; font-size: 26px; text-transform: uppercase;"
    const labelFont = "font-family: 'VT323', monospace; font-size: 18px; text-transform: uppercase;"
    const cleanTechFont = "font-family: 'Roboto Mono', 'Courier New', monospace; font-size: 13px; font-weight: 600;"
    const valueFont = "font-family: 'Silkscreen', cursive; font-size: 12px;"
    const descFont = "font-family: 'VT323', monospace; font-size: 18px;"

    const mineableCoinsText = window.i18n ? window.i18n.t('lojaJS.mineableCoins') : 'Moedas Mineráveis:'
    const idealTemperatureText = window.i18n ? window.i18n.t('lojaJS.idealTemperature') : 'Temperatura Ideal:'
    const priceText = window.i18n ? window.i18n.t('lojaJS.price') : 'Preço:'
    
    let moedasHtml = ""
    if (isMinerador && product.moedas && product.moedas.length > 0) {
      moedasHtml = `
        <div class="mb-3">
          <p class="text-zinc-400 mb-2" style="${labelFont}">${mineableCoinsText}</p>
          <div class="flex flex-wrap gap-2">
            ${product.moedas
              .map(
                (moeda) => `
              <div class="flex items-center gap-1.5 px-2 py-1 bg-emerald-600/20 border border-emerald-500/50 text-emerald-400 rounded">
                <img src="${moeda.icone}" alt="${moeda.simbolo}" class="w-4 h-4 object-contain">
                <span style="${valueFont}">${moeda.simbolo || moeda.nome}</span>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      `
    }

    let consumoGasHtml = ""

    let temperaturaHtml = ""
    if (isMinerador && product.temperatura_ideal !== null && product.temperatura_ideal !== undefined) {
      temperaturaHtml = `
        <div class="flex justify-between py-2 border-t border-border">
          <span class="text-zinc-400" style="${labelFont}">${idealTemperatureText}</span>
          <span class="text-zinc-300" style="${valueFont}">${product.temperatura_ideal}°C</span>
        </div>
      `
    }

    const coolingText = window.i18n ? window.i18n.t('lojaJS.cooling') : 'Resfria:'
    const maxGasText = window.i18n ? window.i18n.t('lojaJS.maxGas') : 'Gás Máximo:'
    
    let refrigeracaoSpecsHtml = ""
    if (isRefrigeracao) {
      const specs = []
      if (product.resfriamento !== null && product.resfriamento !== undefined) {
        specs.push(`
          <div class="flex justify-between py-2 border-t border-border">
            <span class="text-zinc-400" style="${labelFont}">${coolingText}</span>
            <span class="text-blue-400" style="${valueFont}">+${Math.round(product.resfriamento)}°C</span>
          </div>
        `)
      }
      if (product.gas_max !== null && product.gas_max !== undefined) {
        specs.push(`
          <div class="flex justify-between py-2 border-t border-border">
            <span class="text-zinc-400" style="${labelFont}">${maxGasText}</span>
            <span class="text-zinc-300" style="${valueFont}">${Math.round(product.gas_max)} un.</span>
          </div>
        `)
      }
      refrigeracaoSpecsHtml = specs.join("")
    }

    let hashrateHtml = ""
    if (isMinerador && product.hashrate) {
      hashrateHtml = `
        <div class="flex justify-between py-2 border-t border-border">
          <span class="text-zinc-400" style="${labelFont}">Hashrate:</span>
          <span class="text-emerald-400">${formatHashrate(product.hashrate)}</span>
        </div>
      `
    }

    // --- NOVO: Container para itens do Box no modal ---
    const chestContentsText = window.i18n ? window.i18n.t('lojaJS.chestContents') : 'CONTEÚDO COMPLETO DO BAÚ:'
    const loadingText = window.i18n ? window.i18n.t('lojaJS.loading') : 'Carregando...'
    
    let boxContentHtml = ""
    if (isBox) {
      boxContentHtml = `
            <div class="mt-4 pt-3 border-t border-border">
                <p class="text-zinc-400 mb-2" style="${labelFont}">${chestContentsText}</p>
                <div id="modal-box-rewards-list" class="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
                     <div class="col-span-full text-center text-zinc-500 py-4 flex items-center justify-center gap-2">
                        <span class="animate-pulse">${loadingText}</span>
                     </div>
                </div>
            </div>
        `
    }

    content.innerHTML = `
      <div class="flex items-center gap-4 mb-4">
        <div class="w-24 h-24 bg-zinc-800 rounded-lg flex items-center justify-center overflow-hidden border border-zinc-700">
          <img src="${product.imagem}" alt="${translateProduct(product.nome)}" class="w-full h-full object-contain">
        </div>
        <div class="flex-1">
          <h4 class="text-white leading-none" style="${titleFont}">${translateProduct(product.nome)}</h4>
          ${isMinerador && product.hashrate ? `<p class="text-zinc-400">${formatHashrate(product.hashrate)}</p>` : ""}
        </div>
      </div>

      ${moedasHtml}
      ${hashrateHtml}
      ${consumoGasHtml}
      ${temperaturaHtml}
      ${refrigeracaoSpecsHtml}
      
      <div class="flex justify-between py-2 border-t border-border mt-2">
        <span class="text-zinc-400" style="${labelFont}">Preço:</span>
        <span class="text-white" style="${valueFont} font-size: 14px;">${product.preco.toFixed(2)} MNR</span>
      </div>
      
      ${boxContentHtml}

      ${product.descricao ? `<p class="text-zinc-300 mt-4 p-3 bg-zinc-800/50 rounded leading-tight" style="${descFont}">${translateProduct(product.descricao)}</p>` : ""}
    `

    // --- Lógica para buscar os itens SE for Box ---
    if (isBox) {
      // Função interna para carregar e renderizar no modal
      ;(async () => {
        try {
          const response = await fetch(`/api/box/recompensas/${product.tipo_item_id}`)
          const data = await response.json()
          const container = document.getElementById("modal-box-rewards-list")

          if (!container) return

          if (data.success && data.recompensas.length > 0) {
            container.innerHTML = data.recompensas
              .map(
                (r) => `
                        <div class="bg-zinc-900/50 p-2 rounded border border-zinc-700/50 flex flex-col items-center gap-1 hover:border-zinc-500 transition-colors group" title="${r.nome}">
                            <img src="${r.imagem}" alt="${r.nome}" class="w-10 h-10 object-contain group-hover:scale-110 transition-transform">
                            <span class="text-[10px] text-zinc-400 text-center truncate w-full" style="font-family: 'Silkscreen', cursive;">${r.nome}</span>
                        </div>
                    `,
              )
              .join("")
          } else {
            container.innerHTML = `<div class="col-span-full text-center text-zinc-500 text-sm">Nenhum item encontrado.</div>`
          }
        } catch (e) {
          console.error("Erro ao carregar detalhes do box:", e)
          const container = document.getElementById("modal-box-rewards-list")
          if (container)
            container.innerHTML = `<div class="col-span-full text-center text-red-500 text-sm">Erro ao carregar lista.</div>`
        }
      })()
    }

    modal.classList.remove("hidden")
    modal.classList.add("flex")
  }

  async function openBuyModal(product, qty) {
    const modal = document.getElementById("modal-loja-buy")
    const content = document.getElementById("modal-loja-content")
    const total = qty * product.preco

    const isMinerador = product.tipo_item === "minerador"

    const titleFont = "font-family: 'VT323', monospace; font-size: 24px; text-transform: uppercase;"
    const labelFont = "font-family: 'VT323', monospace; font-size: 18px; text-transform: uppercase;"
    const valueFont = "font-family: 'Silkscreen', cursive; font-size: 14px;"
    const btnFont = "font-family: 'VT323', monospace; font-size: 20px; text-transform: uppercase;"

    let hashrateInfo = ""
    if (isMinerador && product.hashrate) {
      hashrateInfo = `<p class="text-zinc-400">${formatHashrate(product.hashrate)}</p>`
    }

    const quantityText = window.i18n ? window.i18n.t('lojaJS.quantity') : 'Quantidade:'
    const totalText = window.i18n ? window.i18n.t('lojaJS.total') : 'Total:'
    const confirmPurchaseText = window.i18n ? window.i18n.t('lojaJS.confirmPurchase') : 'CONFIRMAR COMPRA'
    
    content.innerHTML = `
      <div class="flex items-center gap-4 mb-4">
        <div class="w-20 h-20 bg-zinc-800 rounded-lg flex items-center justify-center overflow-hidden border border-zinc-700">
          <img src="${product.imagem}" alt="${translateProduct(product.nome)}" class="w-full h-full object-contain">
        </div>
        <div>
          <h4 class="text-white leading-none mb-1" style="${titleFont}">${translateProduct(product.nome)}</h4>
          ${hashrateInfo}
          <p class="text-white" style="${valueFont} font-size: 11px; margin-top: 4px;">${product.preco.toFixed(2)} MNR cada</p>
        </div>
      </div>
      
      <div id="error-container" class="hidden mb-4"></div>
      
      <div class="flex justify-between items-center py-3 border-t border-b border-border mb-4">
        <span class="text-zinc-400" style="${labelFont}">${quantityText}</span>
        <span class="text-white" style="${valueFont}">${qty}</span>
      </div>
      
      <div class="flex justify-between items-center mb-6">
        <span class="text-zinc-400" style="${labelFont}">${totalText}</span>
        <span class="text-emerald-400" style="${valueFont} font-size: 18px;">${total.toFixed(2)} MNR</span>
      </div>
      
      <button id="confirm-loja-buy" class="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors shadow-lg shadow-emerald-900/20" style="${btnFont}">
        ${confirmPurchaseText}
      </button>
    `

    modal.classList.remove("hidden")
    modal.classList.add("flex")

    document.getElementById("confirm-loja-buy").addEventListener("click", async () => {
      const errorContainer = document.getElementById("error-container")
      const confirmBtn = document.getElementById("confirm-loja-buy")
      
      try {
        errorContainer.classList.add("hidden")
        confirmBtn.disabled = true
        confirmBtn.textContent = window.i18n ? window.i18n.t('lojaJS.loading') : 'Carregando...'
        
        const response = await fetch("/api/loja/comprar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            loja_id: product.id,
            quantidade: qty,
          }),
        })

        const data = await response.json()
        
        confirmBtn.disabled = false
        confirmBtn.textContent = window.i18n ? window.i18n.t('lojaJS.confirmPurchase') : 'CONFIRMAR COMPRA'

        if (data.success) {
          alert(`✅ ${data.message}`)
          modal.classList.add("hidden")
          modal.classList.remove("flex")
        } else {
          // Parse insufficient balance message
          const errorMsg = data.error || ''
          const match = errorMsg.match(/você tem ([\d.]+) MRN mas precisa de ([\d.]+) MRN/i)
          
          if (match) {
            const currentBalance = match[1]
            const neededBalance = match[2]
            const insufficientText = window.i18n ? window.i18n.t('lojaJS.insufficientBalance') : 'Saldo insuficiente!'
            const youHaveText = window.i18n ? window.i18n.t('lojaJS.youHave') : 'Você tem'
            const butNeedText = window.i18n ? window.i18n.t('lojaJS.butNeed') : 'mas precisa de'
            
            errorContainer.innerHTML = `
              <div class="p-4 bg-red-900/20 border-2 border-red-500/50 rounded-lg">
                <div class="flex items-center gap-3 mb-2">
                  <div class="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center">
                    <svg class="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                  </div>
                  <h5 class="text-red-400 font-bold" style="${titleFont}">${insufficientText}</h5>
                </div>
                <p class="text-red-300 text-sm" style="${labelFont}">
                  ${youHaveText} <span class="font-bold">${currentBalance} MNR</span> ${butNeedText} <span class="font-bold">${neededBalance} MNR</span>
                </p>
              </div>
            `
          } else {
            errorContainer.innerHTML = `
              <div class="p-4 bg-red-900/20 border-2 border-red-500/50 rounded-lg">
                <p class="text-red-400 text-center" style="${labelFont}">${errorMsg}</p>
              </div>
            `
          }
          
          errorContainer.classList.remove("hidden")
        }
      } catch (error) {
        console.error("[v0] Erro ao comprar:", error)
        confirmBtn.disabled = false
        confirmBtn.textContent = window.i18n ? window.i18n.t('lojaJS.confirmPurchase') : 'CONFIRMAR COMPRA'
        
        const errorText = window.i18n ? window.i18n.t('lojaJS.loading') : 'Erro ao processar compra'
        errorContainer.innerHTML = `
          <div class="p-4 bg-red-900/20 border-2 border-red-500/50 rounded-lg">
            <p class="text-red-400 text-center" style="${labelFont}">${errorText}</p>
          </div>
        `
        errorContainer.classList.remove("hidden")
      }
    })
  }

  function renderItems() {
    const container = document.getElementById("loja-items")
    if (!container) return

    container.innerHTML = ""

    if (produtos.length === 0) {
      container.innerHTML = `
        <div class="col-span-3 flex items-center justify-center py-12">
          <p class="text-zinc-400" style="font-family: 'VT323', monospace; font-size: 20px;">Nenhum produto disponível nesta categoria</p>
        </div>
      `
      return
    }

    // Ordenar produtos com prioridade para baús na ordem: id 31, 38, 40
    const chestOrder = [31, 38, 40]
    let produtosOrdenados = [...produtos].sort((a, b) => {
      const aChestIndex = chestOrder.indexOf(a.id)
      const bChestIndex = chestOrder.indexOf(b.id)
      
      // Se ambos são baús na lista de prioridade, ordena por prioridade
      if (aChestIndex !== -1 && bChestIndex !== -1) {
        return aChestIndex - bChestIndex
      }
      
      // Se apenas A é baú prioritário, vem primeiro
      if (aChestIndex !== -1) return -1
      
      // Se apenas B é baú prioritário, vem primeiro
      if (bChestIndex !== -1) return 1
      
      // Para outros produtos, aplica ordenação por preço ou ID
      if (currentSort === "price-asc") {
        // Ordena por preço crescente (menor primeiro)
        return (a.preco || 0) - (b.preco || 0)
      } else if (currentSort === "price-desc") {
        // Ordena por preço decrescente (maior primeiro)
        return (b.preco || 0) - (a.preco || 0)
      } else {
        // Ordenação padrão por ID
        return a.id - b.id
      }
    })

    produtosOrdenados.forEach((product) => {
      const card = renderProductCard(product)
      container.appendChild(card)
    })
  }

  function setupEventListeners() {
    // Event listener para ordenação por preço
    const sortSelect = document.querySelector('select[name="sort"]') || document.getElementById('sort-price')
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        const value = e.target.value
        if (value === "price-asc" || value === "low-high" || value === "bajo-alto") {
          currentSort = "price-asc"
        } else if (value === "price-desc" || value === "high-low" || value === "alto-bajo") {
          currentSort = "price-desc"
        } else {
          currentSort = null
        }
        renderItems()
      })
    }

    document.querySelectorAll(".loja-category").forEach((btn) => {
      btn.style.fontFamily = "'VT323', monospace"
      btn.style.fontSize = "18px"
      btn.style.textTransform = "uppercase"

      btn.addEventListener("click", () => {
        document.querySelectorAll(".loja-category").forEach((b) => {
          b.classList.remove("bg-emerald-500/20", "border-emerald-500/50", "text-emerald-400")
          b.classList.add("bg-card/50", "border-border", "text-foreground")
        })
        btn.classList.remove("bg-card/50", "border-border", "text-foreground")
        btn.classList.add("bg-emerald-500/20", "border-emerald-500/50", "text-emerald-400")

        const categoryMap = {
          mineradores: "minerador",
          racks: "prateleira",
          caixas: "box",
          reforcos: "refrigeracao",
          skins: "skin",
          outros: "outros",
        }

        const category = btn.dataset.category
        currentTipoItem = categoryMap[category]
        fetchProdutos(currentTipoItem)
      })
    })

    const modal = document.getElementById("modal-loja-buy")
    const closeBtn = document.getElementById("modal-loja-close")

    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        modal.classList.add("hidden")
        modal.classList.remove("flex")
      })
    }

    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          modal.classList.add("hidden")
          modal.classList.remove("flex")
        }
      })
    }

    const detailsModal = document.getElementById("modal-loja-details")
    const detailsCloseBtn = document.getElementById("modal-loja-details-close")

    if (detailsCloseBtn) {
      detailsCloseBtn.addEventListener("click", () => {
        detailsModal.classList.add("hidden")
        detailsModal.classList.remove("flex")
      })
    }

    if (detailsModal) {
      detailsModal.addEventListener("click", (e) => {
        if (e.target === detailsModal) {
          detailsModal.classList.add("hidden")
          detailsModal.classList.remove("flex")
        }
      })
    }
  }

  function init() {
    fetchProdutos(currentTipoItem)
    setupEventListeners()
  }

  return {
    init,
  }
})()
