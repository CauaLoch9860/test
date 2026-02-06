// Módulo de Conversão de Moedas (Frontend Corrigido e Centralizado)
window.Conversao = {
  convertFromToken: null,
  availableTokens: [],
  prices: {},

  // Inicializa o modal de conversão
  async init(selectedToken, allTokens, prices) {
    this.convertFromToken = selectedToken
    this.availableTokens = allTokens || []
    this.prices = prices || {}

    if (!selectedToken) return

    this.createModalHTML()
    this.populateCurrencyOptions()
    this.setupEventListeners()
    this.openModal()
  },

  formatNumber(value, symbol) {
    if (!value && value !== 0) return "0.00"
    const num = Number(value)
    if (['BRL', 'USD', 'USDT'].includes(symbol?.toUpperCase())) {
        return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    }
    return num.toFixed(8).replace(/\.?0+$/, "")
  },

  createModalHTML() {
    const modalContent = document.getElementById("convert-modal-content")
    if (!modalContent || !this.convertFromToken) return

    const balance = this.formatNumber(this.convertFromToken.available_balance, this.convertFromToken.simbolo)
    
    modalContent.innerHTML = `
      <div class="space-y-3">
        <div class="p-3 bg-muted border border-border rounded-lg">
          <div class="flex items-center gap-2 mb-2">
            <div id="from-coin-icon" class="size-8 rounded-full bg-background border border-border flex items-center justify-center overflow-hidden shrink-0">
              ${this.convertFromToken.icone ? `<img src="${this.convertFromToken.icone}" alt="${this.convertFromToken.simbolo}" class="size-6 object-contain">` : `<span class="text-sm font-bold">${this.convertFromToken.simbolo.charAt(0)}</span>`}
            </div>
            <div class="flex-1">
              <p class="text-xs text-muted-foreground">Você tem</p>
              <p id="from-balance-display" class="text-sm font-bold text-foreground cursor-pointer hover:text-primary transition-colors" title="Usar saldo total">${balance} ${this.convertFromToken.simbolo}</p>
            </div>
          </div>
        </div>

        <div>
          <label class="text-xs text-muted-foreground block mb-2">Converter para</label>
          <div class="flex items-center gap-2 p-2 bg-card border border-border rounded-lg">
            <div id="to-coin-icon" class="size-6 rounded-full bg-muted flex items-center justify-center shrink-0">
              <span class="text-xs font-bold">?</span>
            </div>
            <select id="convert-to" class="flex-1 bg-transparent text-sm font-medium text-foreground outline-none cursor-pointer" style="color-scheme: dark;">
              <option value="" class="bg-gray-900 text-white">Selecione uma moeda...</option>
            </select>
          </div>
        </div>

        <div>
          <label class="text-xs text-muted-foreground block mb-2">Valor</label>
          <div class="grid grid-cols-4 gap-2 mb-2">
            <button class="percent-btn px-3 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-xs font-bold transition-colors" data-percent="25">25%</button>
            <button class="percent-btn px-3 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-xs font-bold transition-colors" data-percent="50">50%</button>
            <button class="percent-btn px-3 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-xs font-bold transition-colors" data-percent="75">75%</button>
            <button class="percent-btn px-3 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-xs font-bold transition-colors" data-percent="100">100%</button>
          </div>
          
          <div class="relative">
            <input
                type="number"
                id="convert-amount"
                class="w-full px-3 py-2 bg-card border border-border rounded-lg text-foreground text-sm focus:ring-1 focus:ring-primary outline-none transition-all"
                placeholder="0.00"
                step="any"
            />
            <span class="absolute right-3 top-2 text-xs text-muted-foreground font-bold pt-0.5">${this.convertFromToken.simbolo}</span>
          </div>
        </div>

        <div class="p-3 bg-accent/30 border border-border rounded-lg space-y-2">
          <div class="flex justify-between items-center">
            <span class="text-xs text-muted-foreground">Você receberá (Estimado)</span>
            <span id="convert-to-amount" class="text-sm font-bold text-foreground">0.00</span>
          </div>
          
          <div class="flex justify-between items-center">
            <span class="text-xs text-muted-foreground">Cotação</span>
            <span id="exchange-rate" class="text-xs font-medium text-foreground">-</span>
          </div>

          <div id="conversion-fee-display" class="hidden pt-2 border-t border-border mt-2">
            <div class="flex justify-between items-center text-xs">
              <span class="text-muted-foreground">Taxa:</span>
              <span id="fee-percentage" class="text-foreground font-medium">-</span>
            </div>
            <div id="fee-message-box" class="text-[10px] text-muted-foreground mt-1 text-right italic hidden"></div>
          </div>
        </div>
      </div>
    `
  },

  populateCurrencyOptions() {
    const toSelect = document.getElementById("convert-to")
    if (!toSelect || !this.convertFromToken) return

    toSelect.innerHTML = '<option value="" class="bg-gray-900 text-white">Selecione uma moeda...</option>'
    
    const filteredTokens = this.availableTokens.filter(t => t.simbolo !== this.convertFromToken.simbolo)
    
    filteredTokens.forEach(token => {
      const option = document.createElement("option")
      option.value = token.simbolo
      option.textContent = `${token.simbolo} - ${token.nome || token.simbolo}`
      option.className = "bg-gray-900 text-white" 
      toSelect.appendChild(option)
    })
    
    if (filteredTokens.length > 0) {
      toSelect.value = filteredTokens[0].simbolo
      this.updateToIcon(filteredTokens[0])
    }
  },

  updateToIcon(token) {
    const toIconEl = document.getElementById("to-coin-icon")
    if (!toIconEl || !token) return

    if (token.icone) {
      toIconEl.innerHTML = `<img src="${token.icone}" alt="${token.simbolo}" class="size-4 object-contain">`
    } else {
      toIconEl.innerHTML = `<span class="text-xs font-bold">${token.simbolo.charAt(0)}</span>`
    }
  },

  setupEventListeners() {
    const toSelect = document.getElementById("convert-to")
    const amountInput = document.getElementById("convert-amount")
    const percentBtns = document.querySelectorAll(".percent-btn")
    const confirmBtn = document.getElementById("confirm-convert")
    const balanceDisplay = document.getElementById("from-balance-display")

    if(balanceDisplay && amountInput) {
        balanceDisplay.addEventListener("click", () => {
             amountInput.value = this.convertFromToken.available_balance
             this.calculateConversion()
        })
    }

    if (toSelect) {
      toSelect.addEventListener("change", () => {
        const selectedSymbol = toSelect.value
        const selectedToken = this.availableTokens.find(t => t.simbolo === selectedSymbol)
        if (selectedToken) this.updateToIcon(selectedToken)
        this.calculateConversion()
      })
    }

    if (amountInput) {
      let timeout = null
      amountInput.addEventListener("input", () => {
        clearTimeout(timeout)
        timeout = setTimeout(() => this.calculateConversion(), 300)
      })
    }

    percentBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const percent = Number.parseFloat(btn.dataset.percent)
        const amount = (this.convertFromToken.available_balance * percent) / 100
        if (amountInput) {
          amountInput.value = amount.toFixed(8).replace(/\.?0+$/, "")
          this.calculateConversion()
        }
      })
    })

    if (confirmBtn) {
      const newBtn = confirmBtn.cloneNode(true)
      confirmBtn.parentNode.replaceChild(newBtn, confirmBtn)
      newBtn.addEventListener("click", () => this.executeConversion())
    }
  },

  async calculateConversion() {
    const toSelect = document.getElementById("convert-to")
    const amountInput = document.getElementById("convert-amount")
    const toAmountEl = document.getElementById("convert-to-amount")
    const exchangeRateEl = document.getElementById("exchange-rate")
    const feePercentageEl = document.getElementById("fee-percentage")
    const feeDisplayEl = document.getElementById("conversion-fee-display")
    const feeMessageBox = document.getElementById("fee-message-box")

    if (!toSelect || !amountInput || !this.convertFromToken) return

    const fromSymbol = this.convertFromToken.simbolo
    const toSymbol = toSelect.value
    const fromAmount = Number.parseFloat(amountInput.value) || 0

    if (!toSymbol || fromAmount <= 0) {
      toAmountEl.textContent = "0.00"
      exchangeRateEl.textContent = "-"
      if (feeDisplayEl) feeDisplayEl.style.display = "none"
      return
    }

    try {
      toAmountEl.innerHTML = `<span class="animate-pulse">Calculando...</span>`

      const response = await fetch("/api/wallet/conversion-preview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ fromSymbol, toSymbol, amount: fromAmount }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        toAmountEl.textContent = "0.00"
        exchangeRateEl.textContent = data.error || "Indisponível"
        if (feeDisplayEl) feeDisplayEl.style.display = "none"
        return
      }

      toAmountEl.textContent = `${this.formatNumber(data.convertedAmount, toSymbol)} ${toSymbol}`
      
      const rateFormatted = this.formatNumber(data.exchangeRate, toSymbol)
      exchangeRateEl.textContent = `1 ${fromSymbol} ≈ ${rateFormatted} ${toSymbol}`

      if (feeDisplayEl) feeDisplayEl.style.display = "block"
      
      if (toSymbol === 'MRN') {
         feePercentageEl.innerHTML = `<span class="text-green-500 font-bold text-xs">GRÁTIS (Incentivo) ✨</span>`
      } 
      else if (data.isExempt) {
         feePercentageEl.innerHTML = `<span class="text-green-500 font-bold text-xs">GRÁTIS (Isento) ✨</span>`
      } 
      else {
         const feePercent = (data.fee * 100).toFixed(1)
         feePercentageEl.innerHTML = `<span class="text-red-500 font-bold text-xs">-${feePercent}% (Dificuldade)</span>`
      }

      if (feeMessageBox) {
         if (data.message) {
            feeMessageBox.style.display = "block"
            feeMessageBox.textContent = data.message
         } else {
            feeMessageBox.style.display = "none"
         }
      }

    } catch (error) {
      console.error("[Conversao] Erro:", error)
      toAmountEl.textContent = "Erro"
    }
  },

  async executeConversion() {
    const toSelect = document.getElementById("convert-to")
    const amountInput = document.getElementById("convert-amount")
    const confirmBtn = document.getElementById("confirm-convert")

    if (!toSelect || !amountInput) return
    
    const amount = Number.parseFloat(amountInput.value) || 0
    if (amount <= 0) {
        alert("Digite um valor válido")
        return
    }

    confirmBtn.disabled = true
    confirmBtn.textContent = "Processando..."

    try {
      const response = await fetch("/api/wallet/convert", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          fromSymbol: this.convertFromToken.simbolo,
          toSymbol: toSelect.value,
          amount: amount,
        }),
      })

      const data = await response.json()

      if (data.success) {
        this.closeModal()
        window.dispatchEvent(new Event('wallet:updated'))
        alert(`Sucesso! Você recebeu ${this.formatNumber(data.convertedAmount, toSelect.value)} ${toSelect.value}`)
      } else {
        alert(`Erro: ${data.error || "Falha na conversão"}`)
      }
    } catch (error) {
      alert("Erro de conexão ao converter.")
    } finally {
      confirmBtn.disabled = false
      confirmBtn.textContent = "Confirmar Conversão"
    }
  },

  // === AQUI ESTÁ A CORREÇÃO DE CENTRALIZAÇÃO ===
  openModal() {
    const modal = document.getElementById("convert-modal")
    if (modal) {
        modal.classList.remove("hidden")
        modal.classList.add("flex")
        // Estas classes garantem que o filho (o conteúdo) fique no centro
        modal.classList.add("items-center", "justify-center") 
        
        setTimeout(() => document.getElementById("convert-amount")?.focus(), 100)
    }
    document.getElementById("close-convert-modal")?.addEventListener('click', () => this.closeModal())
    document.getElementById("cancel-convert")?.addEventListener('click', () => this.closeModal())
  },

  closeModal() {
    const modal = document.getElementById("convert-modal")
    if (modal) {
        modal.classList.add("hidden")
        modal.classList.remove("flex")
        // Removemos para limpar o estado (opcional, mas boa prática)
        modal.classList.remove("items-center", "justify-center")
    }
  }
}