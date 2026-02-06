const Wallet = {
  tokens: [],
  selectedToken: null,
  prices: {}, // Armazenar cotações
  convertFromToken: null,
  coinRates: {}, // Armazenar cotações USD
  lastRateLoadTime: 0, // Track last rate load time for cache
  sortedTokensCache: null, // Add cache for sorted tokens order

  // ID 1=BTC, 2=LTC, 3=DOGE, 5=XMR, 6=KAS, 8=FLUX, 9=RVN, 10=USDT, 11=MRN, 12=BRL
  coinSettings: {
    1: { minWithdrawUSD: 10, canWithdraw: true, canDeposit: true }, // BTC
    2: { minWithdrawUSD: 10, canWithdraw: true, canDeposit: true }, // LTC
    3: { minWithdrawUSD: 5, canWithdraw: true, canDeposit: true }, // DOGE
    5: { minWithdrawUSD: 10, canWithdraw: true, canDeposit: true }, // XMR
    6: { minWithdrawUSD: 10, canWithdraw: true, canDeposit: true }, // KAS
    8: { minWithdrawUSD: 10, canWithdraw: true, canDeposit: true }, // FLUX
    9: { minWithdrawUSD: 10, canWithdraw: true, canDeposit: true }, // RVN
    10: { minWithdrawUSD: 5, canWithdraw: true, canDeposit: true }, // USDT
    11: { minWithdrawUSD: 5, canWithdraw: false, canDeposit: false }, // MRN
    12: { minWithdrawBRL: 1, minWithdrawUSD: 0, canWithdraw: true, canDeposit: true }, // BRL
  },

  async init() {
    const container = document.getElementById("tokens-list")
    await this.loadBalances()

    if (this.tokens.length > 0) {
      if (!this.selectedToken) {
        // Tenta selecionar MRN por padrão, senão pega o primeiro da lista
        const mrnToken = this.tokens.find((t) => t.simbolo.toUpperCase() === "MRN")
        this.selectedToken = mrnToken || this.tokens[0]
      } else {
        const updated = this.tokens.find((t) => t.simbolo === this.selectedToken.simbolo)
        if (updated) this.selectedToken = updated
      }
    }

    this.renderTokensList()
    this.bindEvents()
    this.updateTokenDetails()
  },

  renderTokensList() {
    const container = document.getElementById("tokens-list")
    if (!container) return

    if (this.tokens.length === 0) {
      const noTokensText = window.i18n ? window.i18n.t('wallet.noTokensFound') : 'Nenhum token encontrado'
      container.innerHTML = `<p class="text-center text-muted-foreground text-xs p-2 w-full">${noTokensText}</p>`
      return
    }

    if (!this.sortedTokensCache) {
      this.sortedTokensCache = this.sortTokensByPriority(this.tokens)
    }
    const sortedTokens = this.sortedTokensCache

    container.innerHTML = sortedTokens
      .map(
        (token) => {
          const isSelected = this.selectedToken?.simbolo === token.simbolo
          const borderClass = isSelected ? "border-cyan-500 bg-cyan-500/10 shadow-sm" : "border-border bg-card"
          
          return `
      <div class="wallet-token-item w-full p-px md:p-2 border ${borderClass} rounded-sm md:rounded-lg cursor-pointer transition-all active:scale-95" data-token-symbol="${token.simbolo}">
        <div class="flex flex-col md:flex-row items-center md:items-center gap-0 md:gap-3 mb-0 py-0.5 md:py-0">
          <div class="size-5 md:size-10 rounded-full bg-background border border-border flex items-center justify-center overflow-hidden shrink-0">
            ${
              token.icone
                ? `<img src="${token.icone}" alt="${token.nome}" class="size-3.5 md:size-7 object-contain" loading="lazy">`
                : `<span class="text-[8px] md:text-sm font-bold">${token.simbolo.charAt(0)}</span>`
            }
          </div>
          <div class="flex flex-col text-center md:text-left -mt-px md:mt-0">
            <span class="text-[5px] md:text-[10px] text-muted-foreground leading-none">${window.i18n ? window.i18n.t('wallet.balance') : 'Saldo'}</span>
            <span class="text-[6px] md:text-sm font-bold text-foreground truncate leading-none">${this.formatBalanceList(token.available_balance, token.simbolo)}</span>
          </div>
        </div>
      </div>
    `
        }
      )
      .join("")
  },

  sortTokensByPriority(tokens) {
    const priorityOrder = ["mrn", "usdt", "btc", "brl", "sol"]
    const priorityTokens = []
    const restTokens = []

    tokens.forEach((token) => {
      const symbolLower = token.simbolo.toLowerCase()
      if (priorityOrder.includes(symbolLower)) {
        priorityTokens.push({ token, priority: priorityOrder.indexOf(symbolLower) })
      } else {
        restTokens.push(token)
      }
    })

    // Sort priority tokens by their order
    priorityTokens.sort((a, b) => a.priority - b.priority)

    // Shuffle rest tokens randomly
    for (let i = restTokens.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[restTokens[i], restTokens[j]] = [restTokens[j], restTokens[i]]
    }

    // Combine priority + randomized rest
    return [...priorityTokens.map((p) => p.token), ...restTokens]
  },

  bindEvents() {
    // Delegação de eventos para a lista de tokens (mais leve para mobile)
    const container = document.getElementById("tokens-list")
    if (container) {
      // Remove listener antigo se existir
      if (this.handleTokenClick) {
        container.removeEventListener("click", this.handleTokenClick)
      }
      
      this.handleTokenClick = (e) => {
        const tokenItem = e.target.closest(".wallet-token-item")
        if (tokenItem) {
          const tokenSymbol = tokenItem.dataset.tokenSymbol
          this.selectToken(tokenSymbol)
        }
      }
      container.addEventListener("click", this.handleTokenClick)
    }

    const bindBtn = (id, callback) => {
      const el = document.getElementById(id)
      console.log(`[v0] bindBtn called for ${id}, element found:`, !!el)
      if (el) {
        // Clone para remover listeners antigos
        const newEl = el.cloneNode(true)
        el.parentNode.replaceChild(newEl, el)
        newEl.addEventListener("click", () => {
          console.log(`[v0] Button ${id} clicked`)
          callback()
        })
      }
    }

    /* REMOVIDO PARA EVITAR CLIQUE
    bindBtn("btn-deposit", () => {
      this.showDepositModal(this.selectedToken)
    })
    */
    
    bindBtn("btn-withdraw", () => window.Withdraw?.showModal(this.selectedToken, this))
    bindBtn("btn-convert", () => this.openConvertModal())
    bindBtn("btn-history", () => {
      console.log("[v0] Historico exists:", !!window.Historico)
      console.log("[v0] selectedToken:", this.selectedToken)
      if (window.Historico) {
        window.Historico.showModal(this.selectedToken)
      } else {
        console.error("[v0] window.Historico is not defined - historico.js may not be loaded")
        alert("Erro: Módulo de histórico não carregado. Recarregue a página.")
      }
    })
    bindBtn("btn-buy-mrn-eth", () => window.open("/payment-metamask.html", "_blank"))
    bindBtn("btn-buy-mrn", () => this.showBuyMRNModal())
    bindBtn("close-buy-mrn-modal", () => this.closeBuyMRNModal())
    bindBtn("close-withdraw-modal", () => window.Withdraw?.closeModal())
  },

  selectToken(tokenSymbol) {
    this.selectedToken = this.tokens.find((t) => t.simbolo === tokenSymbol)
    this.renderTokensList()
    this.updateTokenDetails()
  },

  updateTokenDetails() {
    if (!this.selectedToken) return

    const nameEl = document.getElementById("selected-token-name")
    const balanceEl = document.getElementById("selected-balance")
    const coinIconEl = document.getElementById("selected-coin-icon")
    const withdrawBtn = document.getElementById("btn-withdraw")
    const convertBtn = document.getElementById("btn-convert")
    const depositBtn = document.getElementById("btn-deposit")
    const actionButtonsContainer = document.getElementById("action-buttons-container")
    const noticeMrn = document.getElementById("notice-mrn")
    const noticeDefault = document.getElementById("notice-default")

    if (nameEl) nameEl.textContent = `${this.selectedToken.nome} (${this.selectedToken.simbolo})`

    if (balanceEl)
      balanceEl.textContent = this.formatBalance(this.selectedToken.available_balance, this.selectedToken.simbolo)

    if (coinIconEl) {
      if (this.selectedToken.icone) {
        coinIconEl.innerHTML = `<img src="${this.selectedToken.icone}" alt="${this.selectedToken.simbolo}" class="size-8 object-contain">`
      } else {
        coinIconEl.innerHTML = `<span class="text-sm font-bold">${this.selectedToken.simbolo.charAt(0)}</span>`
      }
    }

    const isMRN = this.selectedToken.simbolo.toUpperCase() === "MRN"

    const coinId = this.selectedToken.id
    const settings = this.coinSettings[coinId] || { minWithdrawBRL: 50, canWithdraw: true, canDeposit: true }

    if (actionButtonsContainer) {
      actionButtonsContainer.style.display = isMRN ? "none" : "grid"
    }

    if (withdrawBtn) {
      withdrawBtn.style.display = settings.canWithdraw === false ? "none" : "flex"
    }

    if (convertBtn) {
      convertBtn.style.display = isMRN ? "none" : "flex"
    }

    // ALTERADO: Força o botão de depósito a ficar oculto sempre
    if (depositBtn) {
      depositBtn.style.display = "none"
    }

    if (noticeMrn) {
      noticeMrn.classList.toggle("hidden", !isMRN)
      if (isMRN) {
        this.updateMRNMessage()
      }
    }

    if (noticeDefault) {
      noticeDefault.classList.toggle("hidden", isMRN)
      if (!isMRN) {
        this.updateDefaultNotice()
      }
    }
  },

  async updateMRNMessage() {
    try {
      const response = await fetch("/api/wallet/prices", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      if (!response.ok) {
        throw new Error("Failed to fetch prices")
      }

      const data = await response.json()
      const prices = data.prices || {}

      const usdtPriceBRL = prices.USDT?.brl || prices.MRN?.brl || 0
      const btcPriceBRL = prices.BTC?.brl || 0

      const mrnPriceEl = document.getElementById("mrn-price-value")

      if (mrnPriceEl) {
        if (usdtPriceBRL > 0) {
          // Calcula MRN em BTC se disponível
          const mrnInBtc = btcPriceBRL > 0 ? usdtPriceBRL / btcPriceBRL : 0

          const btcDisplay = mrnInBtc > 0 ? `${mrnInBtc.toFixed(8)} BTC | ` : ""
          mrnPriceEl.innerHTML = `1 MRN = ${btcDisplay}R$ ${usdtPriceBRL.toFixed(2)} | 1.00 USDT`
        } else {
          mrnPriceEl.textContent = window.i18n ? window.i18n.t('wallet.errorLoadingQuote') : "Erro ao carregar cotação"
        }
      }
    } catch (error) {
      console.error("Erro ao carregar informações MRN:", error)
      const mrnPriceEl = document.getElementById("mrn-price-value")
      if (mrnPriceEl) {
        mrnPriceEl.textContent = window.i18n ? window.i18n.t('wallet.errorLoadingQuote') : "Erro ao carregar cotação"
      }
    }
  },

  async updateDefaultNotice() {
    const minWithdrawalEl = document.getElementById("min-withdrawal-display")
    if (!minWithdrawalEl) return

    if (this.selectedToken.simbolo === "BRL") {
      const minBRL = this.selectedToken.min_withdrawal_usd || 1
      minWithdrawalEl.textContent = `R$ ${minBRL.toFixed(2)}`
      return
    }

    const minUSD = this.selectedToken.min_withdrawal_usd || 10
    const usdRate = this.selectedToken.usd_rate || 0

    if (usdRate > 0) {
      const minCrypto = minUSD / usdRate
      const symbol = this.selectedToken.simbolo.toUpperCase()

      // Stablecoins (USDT, USDC) - show clean integer
      if (symbol === "USDT" || symbol === "USDC") {
        minWithdrawalEl.textContent = `${Math.round(minCrypto)} ${symbol}`
      } else if (minCrypto >= 1) {
        // Values >= 1 - show 2 decimals
        minWithdrawalEl.textContent = `${minCrypto.toFixed(2)} ${symbol}`
      } else {
        // Small crypto amounts - show 8 decimals
        minWithdrawalEl.textContent = `${minCrypto.toFixed(8)} ${symbol}`
      }
    } else {
      // Fallback se não tiver cotação
      const minimumText = window.i18n ? window.i18n.t('wallet.minimum') : 'Mínimo'
      minWithdrawalEl.textContent = `${minimumText}: $${minUSD.toFixed(2)} USD`
    }
  },

  async loadBalances() {
    try {
      const response = await fetch("/api/wallet/balances", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })

      if (response.ok) {
        const data = await response.json()
        this.tokens = data.coins || []
        this.sortedTokensCache = null // Reset cache when new tokens loaded

        this.tokens.sort((a, b) => {
          const simboloA = a.simbolo.toUpperCase()
          const simboloB = b.simbolo.toUpperCase()

          const ordem = { BTC: 1, BRL: 2, USDT: 3 }

          const ordemA = ordem[simboloA] || 999
          const ordemB = ordem[simboloB] || 999

          if (ordemA !== ordemB) {
            return ordemA - ordemB
          }

          return simboloA.localeCompare(simboloB)
        })

        if (this.selectedToken) {
          const current = this.tokens.find((t) => t.simbolo === this.selectedToken.simbolo)
          if (current) this.selectedToken = current
        }

        this.renderTokensList()
        if (this.selectedToken) {
          this.updateTokenDetails()
        }
      }
    } catch (error) {
      console.error("Erro ao carregar balances:", error)
    }
  },

  formatBalance(value, symbol) {
    const num = Number.parseFloat(value || 0)
    const upperSymbol = (symbol || "").toUpperCase()

    if (upperSymbol === "BRL") {
      return num.toFixed(2)
    }

    if (upperSymbol === "MRN" || upperSymbol === "USDT" || upperSymbol === "USDC") {
      // Mostra sempre 8 casas decimais
      return num.toFixed(8)
    }

    // Para outras moedas, mostra 8 casas decimais
    return num.toFixed(8)
  },

  formatBalanceList(value, symbol) {
    const num = Number.parseFloat(value || 0)
    const upperSymbol = (symbol || "").toUpperCase()

    if (upperSymbol === "BRL") {
      return num.toFixed(2)
    }

    // Para lista de tokens, sempre mostra 8 casas decimais para criptos
    return num.toFixed(8)
  },

  showToast(message, type = "error", duration = 3000) {
    const toast = document.createElement("div")
    toast.className = `fixed bottom-4 right-4 px-3 py-2 bg-${type === "success" ? "success" : "primary"} text-${type === "success" ? "success-foreground" : "primary-foreground"} text-sm rounded-lg shadow-lg z-[9999] animate-in slide-in-from-bottom-5 fade-in duration-300`
    toast.textContent = message
    document.body.appendChild(toast)
    setTimeout(() => {
      toast.classList.add("fade-out", "slide-out-to-bottom-5")
      setTimeout(() => toast.remove(), 300)
    }, duration)
  },

  async showDepositModal(token) {
    if (!token) {
      return
    }

    await this.loadCoinRates()

    const modal = document.getElementById("deposit-modal")
    const content = document.getElementById("deposit-modal-content")
    const title = document.getElementById("deposit-modal-title")
    const closeBtn = document.getElementById("close-deposit-modal")

    if (!modal || !content) return

    modal.classList.remove("hidden")
    modal.classList.add("flex")

    const depositText = window.i18n ? window.i18n.t('wallet.deposit') : 'Depositar'
    title.textContent = `${depositText} ${token.nome}`

    closeBtn.onclick = () => this.closeDepositModal()

    // PIX integration para BRL
    if (token.simbolo === "BRL") {
      console.log("[v0] Tentando carregar PIX para BRL")
      console.log("[v0] window.PIX disponível:", !!window.PIX)
      console.log("[v0] window.PIX.showDepositModal tipo:", typeof window.PIX?.showDepositModal)
      
      if (window.PIX && typeof window.PIX.showDepositModal === 'function') {
        console.log("[v0] Chamando PIX.showDepositModal")
        window.PIX.showDepositModal(content, localStorage.getItem("token"), this)
        return
      } else {
        console.error("[v0] PIX module not loaded - window.PIX:", window.PIX)
        content.innerHTML = `
          <div class="p-4 text-center space-y-3">
            <p class="text-destructive">Erro: Módulo PIX não carregado.</p>
            <button onclick="location.reload()" class="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
              Recarregar Página
            </button>
          </div>
        `
        return
      }
    }

    // ... existing code for other cryptocurrencies ...
    if (token.simbolo === "USDT" || token.simbolo.includes("USDT")) {
      const chooseNetworkText = window.i18n ? window.i18n.t('wallet.chooseNetwork') : 'Escolha a rede para depositar USDT'
      const differentNetworksText = window.i18n ? window.i18n.t('wallet.differentNetworks') : 'Diferentes redes têm taxas diferentes. Escolha a que você possui USDT.'
      const selectBlockchainText = window.i18n ? window.i18n.t('wallet.selectBlockchain') : 'Selecione a rede blockchain:'
      const howMuchDepositText = window.i18n ? window.i18n.t('wallet.howMuchDeposit') : 'Quanto deseja depositar? (USDT)'
      const orTypeAmountText = window.i18n ? window.i18n.t('wallet.orTypeAmount') : 'Ou digite o valor em USDT'
      const cancelText = window.i18n ? window.i18n.t('wallet.cancel') : 'Cancelar'
      const createPaymentText = window.i18n ? window.i18n.t('wallet.createPayment') : 'Criar Pagamento'
      const balanceCreditedText = window.i18n ? window.i18n.t('wallet.balanceCredited') : 'O saldo será creditado automaticamente após confirmação na blockchain.'
      
      content.innerHTML = `
        <div class="space-y-4">
          <div class="p-3 bg-muted border border-border rounded-lg">
            <p class="text-sm text-foreground mb-2">${chooseNetworkText}</p>
            <p class="text-xs text-muted-foreground">
              ${differentNetworksText}
            </p>
          </div>

          <div>
            <label class="text-sm text-muted-foreground block mb-2">${selectBlockchainText}</label>
            <div class="grid grid-cols-3 gap-3 mb-4">
              <button class="network-btn p-3 border-2 border-border hover:border-green-500 bg-card hover:bg-green-500/10 rounded-lg transition-all" data-network="usdtbsc" data-name="BEP-20 (BSC)">
                <div class="flex flex-col items-center gap-2">
                  <img src="images/bep20.png" alt="BEP-20" class="w-10 h-10 object-contain">
                  <span class="font-bold text-sm">BEP-20</span>
                </div>
              </button>

              <button class="network-btn p-3 border-2 border-border hover:border-red-500 bg-card hover:bg-red-500/10 rounded-lg transition-all" data-network="usdttrc20" data-name="TRC-20 (Tron)">
                <div class="flex flex-col items-center gap-2">
                  <img src="images/trc20.png" alt="TRC-20" class="w-10 h-10 object-contain">
                  <span class="font-bold text-sm">TRC-20</span>
                </div>
              </button>

              <button class="network-btn p-3 border-2 border-border hover:border-blue-500 bg-card hover:bg-blue-500/10 rounded-lg transition-all" data-network="usdterc20" data-name="ERC-20 (Ethereum)">
                <div class="flex flex-col items-center gap-2">
                  <img src="images/erc20.png" alt="ERC-20" class="w-10 h-10 object-contain">
                  <span class="font-bold text-sm">ERC-20</span>
                </div>
              </button>
            </div>
          </div>

          <div id="amount-section" class="hidden">
            <label class="text-sm text-muted-foreground block mb-2">${howMuchDepositText}</label>
            <div class="grid grid-cols-3 gap-2 mb-3">
              <button class="amount-btn px-4 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-sm font-bold transition-colors" data-amount="10">
                10 USDT
              </button>
              <button class="amount-btn px-4 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-sm font-bold transition-colors" data-amount="50">
                50 USDT
              </button>
              <button class="amount-btn px-4 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-sm font-bold transition-colors" data-amount="100">
                100 USDT
              </button>
            </div>
            <input
              type="number"
              id="usdt-amount-input"
              class="w-full px-4 py-2 bg-card border border-border rounded-lg text-foreground"
              placeholder="${orTypeAmountText}"
              step="1"
              min="1"
            />
          </div>

          <div class="flex gap-2">
            <button id="btn-cancel-deposit" class="flex-1 px-4 py-3 bg-card hover:bg-accent text-foreground border border-border rounded-lg font-bold transition-colors">
              ${cancelText}
            </button>
            <button id="btn-create-payment" class="hidden flex-1 px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold transition-all">
              ${createPaymentText}
            </button>
          </div>

          <div class="p-3 bg-muted/50 border border-border rounded-lg text-xs text-muted-foreground">
            ${balanceCreditedText}
          </div>

          <div id="payment-status" class="hidden p-3 rounded-lg text-sm"></div>
        </div>
      `

      let selectedNetwork = null

      const networkBtns = content.querySelectorAll(".network-btn")
      const amountSection = document.getElementById("amount-section")
      const amountInput = document.getElementById("usdt-amount-input")
      const btnCreate = document.getElementById("btn-create-payment")
      const btnCancel = document.getElementById("btn-cancel-deposit")

      networkBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          networkBtns.forEach((b) => b.classList.remove("border-green-500", "bg-green-500/20"))
          btn.classList.add("border-green-500", "bg-green-500/20")
          selectedNetwork = btn.dataset.network
          amountSection.classList.remove("hidden")
          btnCreate.classList.remove("hidden")
          btnCreate.classList.add("flex")
        })
      })

      const amountBtns = content.querySelectorAll(".amount-btn")
      amountBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          amountInput.value = btn.dataset.amount
        })
      })

      btnCancel.addEventListener("click", () => this.closeDepositModal())

      btnCreate.addEventListener("click", async () => {
        const amount = Number.parseFloat(amountInput.value)
        if (!amount || amount <= 0) {
          this.showPaymentStatus("Por favor, digite um valor válido", "error")
          return
        }
        if (!selectedNetwork) {
          this.showPaymentStatus("Por favor, selecione uma rede", "error")
          return
        }
        await this.createNOWPayment(amount, selectedNetwork)
      })
    } else {
      const isBRL = token.simbolo === "BRL"
      const quickValues = isBRL ? [50, 100, 200, 1000] : [10, 50, 100, 200]
      const currencyLabel = isBRL ? "BRL" : "USD"
      const currencySymbol = isBRL ? "R$" : "$"

      // Fix for undeclared currencyMap variable: Define it here.
      const currencyMap = {
        BTC: { code: "btc" },
        ETH: { code: "eth" },
        BNB: { code: "bnbbsc" },
        USDT: { code: "usdtbsc" },
        LTC: { code: "ltc" },
        DOGE: { code: "doge" },
        SOL: { code: "sol" },
        TRX: { code: "trx" },
        BRL: { code: "brl" },
      }

      const depositText = window.i18n ? window.i18n.t('wallet.deposit') : 'Depositar'
      const suggestedValuesText = window.i18n ? window.i18n.t('wallet.suggestedValues') : 'Valores sugeridos'
      const howMuchDepositText = window.i18n ? window.i18n.t('wallet.howMuchDepositCrypto') : 'Quanto deseja depositar?'
      const enterValueText = window.i18n ? window.i18n.t('wallet.enterValue') : 'Digite o valor'
      const cancelText = window.i18n ? window.i18n.t('wallet.cancel') : 'Cancelar'
      const createPaymentText = window.i18n ? window.i18n.t('wallet.createPayment') : 'Criar Pagamento'
      const balanceCreditedText = window.i18n ? window.i18n.t('wallet.balanceCredited') : 'O saldo será creditado automaticamente após confirmação na blockchain.'
      
      content.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center gap-3 pb-3 border-b border-border">
            <div class="size-10 rounded-full bg-card border border-border flex items-center justify-center overflow-hidden">
              <img src="${token.icone}" alt="${token.nome}" class="size-8 object-contain">
            </div>
            <div>
              <h2 class="text-lg font-bold text-foreground">${depositText} ${token.nome}</h2>
              <p class="text-xs text-muted-foreground">${token.simbolo}</p>
            </div>
          </div>

          <div>
            <label class="text-sm text-muted-foreground block mb-2">${suggestedValuesText} (${currencyLabel}):</label>
            <div class="grid grid-cols-4 gap-2 mb-3">
              ${quickValues
                .map((value) => {
                  return `
                <button class="usd-value-btn px-2 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-xs font-bold transition-colors whitespace-nowrap" data-usd-value="${value}">
                  ${currencySymbol}${value}
                </button>
                `
                })
                .join("")}
            </div>
          </div>
          
          <div>
            <label class="text-sm text-muted-foreground block mb-2">${howMuchDepositText} (${token.simbolo})</label>
            <input
              type="number"
              id="amount-input"
              class="w-full px-4 py-2 bg-card border border-border rounded-lg text-foreground"
              placeholder="${enterValueText}"
              step="0.00000001"
              min="0"
            />
          </div>

          <div class="flex gap-2">
            <button id="btn-cancel-deposit" class="flex-1 px-4 py-3 bg-card hover:bg-accent text-foreground border border-border rounded-lg font-bold transition-colors">
              ${cancelText}
            </button>
            <button id="btn-create-payment" class="flex-1 px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold transition-all">
              ${createPaymentText}
            </button>
          </div>

          <div class="p-3 bg-muted/50 border border-border rounded-lg text-xs text-muted-foreground">
            ${isBRL ? balanceCreditedText.replace('blockchain', 'pagamento') : balanceCreditedText}
          </div>

          <div id="payment-status" class="hidden p-3 rounded-lg text-sm"></div>
        </div>
      `

      const amountInput = document.getElementById("amount-input")
      const usdBtns = content.querySelectorAll(".usd-value-btn")
      const btnCreate = document.getElementById("btn-create-payment")
      const btnCancel = document.getElementById("btn-cancel-deposit")

      let lastClickedButton = null

      usdBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const value = Number.parseFloat(btn.dataset.usdValue)
          const clickedButton = btn.dataset.usdValue

          if (isBRL) {
            // For BRL, values are direct without conversion
            const currentAmount = Number.parseFloat(amountInput.value) || 0

            if (lastClickedButton === clickedButton && currentAmount > 0) {
              amountInput.value = currentAmount + value
            } else {
              amountInput.value = value
            }
            lastClickedButton = clickedButton
          } else {
            // For crypto, convert USD to crypto amount using usd_rate
            const usdRate = token.usd_rate || 0

            if (usdRate > 0) {
              const currentAmount = Number.parseFloat(amountInput.value) || 0

              if (lastClickedButton === clickedButton && currentAmount > 0) {
                const additionalAmount = value / usdRate
                // Format to 8 decimals max, remove trailing zeros
                const newAmount = currentAmount + additionalAmount
                amountInput.value = Number(newAmount.toFixed(8))
              } else {
                // Format to 8 decimals max, remove trailing zeros
                amountInput.value = Number((value / usdRate).toFixed(8))
              }
              lastClickedButton = clickedButton
            }
          }
        })
      })

      btnCancel.addEventListener("click", () => this.closeDepositModal())

      btnCreate.addEventListener("click", async () => {
        const amount = Number.parseFloat(amountInput.value)
        if (!amount || amount <= 0) {
          this.showPaymentStatus("Por favor, digite um valor válido", "error")
          return
        }

        const coinConfig = currencyMap[token.simbolo] || {
          code: token.simbolo.toLowerCase(),
        }
        await this.createNOWPayment(amount, coinConfig.code)
      })
    }

    modal.classList.remove("hidden")
  },

  closeDepositModal() {
    const modal = document.getElementById("deposit-modal")
    if (modal) {
      modal.classList.add("hidden")
      modal.classList.remove("flex")
    }
  },

  showPaymentStatus(message, type = "error", duration = 3000) {
    const statusDiv = document.getElementById("payment-status")
    if (!statusDiv) return

    statusDiv.classList.remove("hidden")
    statusDiv.textContent = message
    statusDiv.className = `p-3 rounded-lg text-sm ${
      type === "success"
        ? "bg-success/20 text-success"
        : type === "info"
          ? "bg-primary/20 text-primary"
          : "bg-red-500/20 text-red-500"
    }`
    setTimeout(() => {
      statusDiv.classList.add("fade-out", "slide-out-to-bottom-5")
      setTimeout(() => statusDiv.classList.add("hidden"), 300)
    }, duration)
  },

  async createNOWPayment(amount, currency) {
    const statusDiv = document.getElementById("payment-status")
    statusDiv.classList.remove("hidden")
    statusDiv.className = "p-3 rounded-lg text-sm bg-blue-500/10 border border-blue-500/30 text-blue-400"
    statusDiv.innerHTML = `<span>⏳</span> Gerando pagamento...`

    try {
      const response = await fetch("/api/payment/nowpayments/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        credentials: "include",
        body: JSON.stringify({
          amount: amount,
          coinSymbol: this.selectedToken.simbolo,
          network: currency,
        }),
      })

      const data = await response.json()

      if (data.success) {
        this.showPaymentModal(data.payment)
      } else {
        this.showPaymentStatus(`Erro: ${data.message || "Falha ao criar pagamento"}`, "error")
      }
    } catch (error) {
      console.error("Erro ao criar pagamento:", error)
      this.showPaymentStatus("Erro ao processar pagamento. Tente novamente.", "error")
    }
  },

  async showPaymentModal(paymentData) {
    const content = document.getElementById("deposit-modal-content")
    const address = paymentData.payAddress || paymentData.pay_address
    const finalAmount = paymentData.payAmount || paymentData.pay_amount
    const invoiceUrl = paymentData.paymentUrl || paymentData.invoice_url
    // </CHANGE> Fixed to use payCurrency from backend instead of undefined currency field
    const currency = paymentData.payCurrency || paymentData.pay_currency || "USDT"

    if (!address) {
      this.showPaymentStatus("Endereço de pagamento não retornado pela API", "error")
      return
    }

    const qrCodeUrl = `https://quickchart.io/qr?text=${encodeURIComponent(address)}&size=200&margin=1`
    
    const paymentCreatedText = window.i18n ? window.i18n.t('wallet.paymentCreated') : 'Pagamento Criado!'
    const scanQrCodeText = window.i18n ? window.i18n.t('wallet.scanQrCode') : 'Escaneie o QR code ou copie o endereço abaixo'
    const closeText = window.i18n ? window.i18n.t('wallet.close') : 'Fechar'
    const balanceCreditedText = window.i18n ? window.i18n.t('wallet.balanceCredited') : 'O saldo será creditado automaticamente após confirmação na blockchain.'

    content.innerHTML = `
      <div class="space-y-3 sm:space-y-4 text-center max-h-[85vh] overflow-y-auto px-1">
        <div class="p-3 sm:p-4 bg-muted border border-border rounded-lg">
          <p class="text-sm text-foreground font-bold mb-1">${paymentCreatedText}</p>
          <p class="text-xs text-muted-foreground">
            ${scanQrCodeText}
          </p>
        </div>
        
        <div class="flex flex-col items-center gap-2 sm:gap-3">
          <div class="bg-white p-2 rounded-lg">
            <img src="${qrCodeUrl}" alt="QR Code" class="w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48" />
          </div>
          
          <div class="w-full p-2 sm:p-3 bg-card border border-border rounded-lg">
            <p class="text-xs text-muted-foreground mb-1">Valor a pagar:</p>
            <p class="text-lg sm:text-xl font-bold text-primary-foreground">${finalAmount} ${currency.toUpperCase()}</p>
          </div>

          <div class="w-full text-left">
            <p class="text-xs text-muted-foreground mb-1">Endereço de depósito:</p>
            <div class="flex gap-1 sm:gap-2">
              <input type="text" value="${address}" readonly class="w-full bg-black/20 border border-white/10 rounded px-2 py-1 text-xs text-gray-300 font-mono truncate" id="wallet-address-copy">
              <button onclick="navigator.clipboard.writeText('${address}'); this.innerText='Copiado!'" class="px-2 sm:px-3 py-1 bg-primary text-primary-foreground text-xs rounded hover:bg-primary/90 whitespace-nowrap flex-shrink-0">Copiar</button>
            </div>
          </div>

          <div class="w-full space-y-2 mt-2">
            ${
              invoiceUrl
                ? `
          <a
            href="${invoiceUrl}"
            target="_blank"
            class="block w-full px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold text-center transition-all"
          >
            Abrir Página da NOWPayments
          </a>`
                : ""
            }
            
            <button
              onclick="Wallet.closeDepositModal()"
              class="w-full px-4 py-3 bg-card hover:bg-accent text-foreground border border-border rounded-lg font-bold transition-colors"
            >
              ${closeText}
            </button>
          </div>
          
          <p class="text-[10px] text-muted-foreground">
            ${balanceCreditedText}
          </p>
        </div>
      </div>
    `
  },

  async createPixPayment(amount) {
    const statusDiv = document.getElementById("payment-status")
    const btnCreate = document.getElementById("btn-create-pix")
    const qrcodeSection = document.getElementById("pix-qrcode-section")

    try {
      btnCreate.disabled = true
      btnCreate.textContent = "Gerando PIX..."

      this.showPaymentStatus("Gerando pagamento PIX...", "info")

      const response = await fetch("/api/payment/velana/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ amount }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Erro ao criar PIX")
      }

      console.log("[v0] PIX created:", data.payment)

      // Hide amount input section
      document.getElementById("brl-amount-input").closest("div").classList.add("hidden")
      btnCreate.classList.add("hidden")

      // Show QR Code section
      qrcodeSection.classList.remove("hidden")

      // Generate QR Code
      const qrcodeContainer = document.getElementById("pix-qrcode-container")
      qrcodeContainer.innerHTML = ""

      if (data.payment.pixQrCode) {
        const img = document.createElement("img")
        img.src = data.payment.pixQrCode
        img.alt = "QR Code PIX"
        img.className = "w-48 h-48 mx-auto"
        qrcodeContainer.appendChild(img)
      }

      // Set PIX code text
      const pixCodeInput = document.getElementById("pix-code-text")
      if (pixCodeInput && data.payment.pixQrCodeText) {
        pixCodeInput.value = data.payment.pixQrCodeText
      }

      // Set expiration time
      const expiresAtEl = document.getElementById("pix-expires-at")
      if (expiresAtEl && data.payment.pixExpiresAt) {
        const expiresDate = new Date(data.payment.pixExpiresAt)
        expiresAtEl.textContent = expiresDate.toLocaleString("pt-BR")
      }

      // Copy button
      const btnCopy = document.getElementById("btn-copy-pix")
      if (btnCopy) {
        btnCopy.addEventListener("click", () => {
          pixCodeInput.select()
          document.execCommand("copy")
          btnCopy.textContent = "Copiado!"
          setTimeout(() => {
            btnCopy.textContent = "Copiar"
          }, 2000)
        })
      }

      this.showPaymentStatus(`PIX gerado com sucesso! Valor: R$ ${amount.toFixed(2)}`, "success")
    } catch (error) {
      console.error("[v0] Erro ao criar PIX:", error)
      this.showPaymentStatus(`Erro: ${error.message}`, "error")
      btnCreate.disabled = false
      btnCreate.textContent = "Gerar PIX"
    }
  },

  async openConvertModal() {
    // Delega a lógica de conversão para o módulo Conversao.js
    if (!window.Conversao) {
      console.error("[v0] Módulo Conversao.js não foi carregado")
      this.showToast("Erro ao abrir conversor. Recarregue a página.")
      return
    }
    
    await this.loadPrices()
    await window.Conversao.init(this.selectedToken, this.tokens, this.prices)
    return
  },
  
  // Código antigo removido - agora gerenciado por conversao.js
  async openConvertModalOLD() {
    const modal = document.getElementById("convert-modal")
    const closeBtn = document.getElementById("close-convert-modal")
    const cancelBtn = document.getElementById("cancel-convert")
    const confirmBtn = document.getElementById("confirm-convert")
    const toSelect = document.getElementById("convert-to")
    const amountInput = document.getElementById("convert-amount")
    const percentBtns = document.querySelectorAll(".percent-btn")
    const showCustomBtn = document.getElementById("show-custom-amount-btn")
    const fromNameEl = document.getElementById("convert-from-name")
    const fromBalanceDisplayEl = document.getElementById("from-balance-display")
    const fromIconEl = document.getElementById("from-coin-icon")

    if (!modal || !this.selectedToken) return

    this.convertFromToken = this.selectedToken

    await this.loadPrices()

    if (fromNameEl) fromNameEl.textContent = this.convertFromToken.simbolo

    if (fromBalanceDisplayEl) {
      const balance = this.formatBalance(this.convertFromToken.available_balance, this.convertFromToken.simbolo)
      fromBalanceDisplayEl.textContent = `${balance} ${this.convertFromToken.simbolo}`
    }

    if (fromIconEl) {
      if (this.convertFromToken.icone) {
        fromIconEl.innerHTML = `<img src="${this.convertFromToken.icone}" alt="${this.convertFromToken.simbolo}" class="size-6 object-contain">`
      } else {
        fromIconEl.innerHTML = `<span class="text-sm font-bold">${this.convertFromToken.simbolo.charAt(0)}</span>`
      }
    }

    if (toSelect) {
      const options = this.tokens
        .filter((token) => token.simbolo !== this.convertFromToken.simbolo)
        .map(
          (token) => `
        <option value="${token.simbolo}" data-icon="${token.icone || ""}">${token.nome} (${token.simbolo})</option>
      `,
        )
        .join("")

      toSelect.innerHTML = options
      toSelect.value = this.convertFromToken.simbolo === "BRL" ? "BTC" : "BRL"
    }

    modal.classList.remove("hidden")

    // Bind events after modal is shown and elements are available
    const closeModal = () => {
      if (modal) modal.classList.add("hidden")
      if (amountInput) {
        amountInput.classList.add("hidden")
        amountInput.value = ""
      }
      if (showCustomBtn) showCustomBtn.classList.remove("hidden")
      percentBtns.forEach((b) => b.classList.remove("bg-primary", "text-primary-foreground"))
    }

    let newToSelect = toSelect
    let newAmountInput = amountInput

    if (toSelect) {
      newToSelect = toSelect.cloneNode(true)
      toSelect.parentNode.replaceChild(newToSelect, toSelect)
      newToSelect.addEventListener("change", () => this.calculateConversion())
    }

    if (amountInput) {
      newAmountInput = amountInput.cloneNode(true)
      amountInput.parentNode.replaceChild(newAmountInput, amountInput)
      newAmountInput.addEventListener("input", () => {
        percentBtns.forEach((b) => b.classList.remove("bg-primary", "text-primary-foreground"))
        this.calculateConversion()
      })
    }

    if (showCustomBtn) {
      const newShowCustomBtn = showCustomBtn.cloneNode(true)
      showCustomBtn.parentNode.replaceChild(newShowCustomBtn, showCustomBtn)
      newShowCustomBtn.addEventListener("click", () => {
        if (newAmountInput) {
          newAmountInput.classList.remove("hidden")
          newAmountInput.focus()
        }
        newShowCustomBtn.classList.add("hidden")
        percentBtns.forEach((b) => b.classList.remove("bg-primary", "text-primary-foreground"))
      })
    }

    if (closeBtn) {
      const newCloseBtn = closeBtn.cloneNode(true)
      closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn)
      newCloseBtn.addEventListener("click", closeModal)
    }

    if (cancelBtn) {
      const newCancelBtn = cancelBtn.cloneNode(true)
      cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn)
      newCancelBtn.addEventListener("click", closeModal)
    }

    percentBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const percent = Number.parseFloat(btn.dataset.percent)
        const balance = Number.parseFloat(this.convertFromToken.available_balance)
        const amount = (balance * percent) / 100

        if (newAmountInput) {
          newAmountInput.value = this.formatBalance(amount, this.convertFromToken.simbolo)
          newAmountInput.classList.remove("hidden")
        }

        if (showCustomBtn) {
          const currentShowCustomBtn = document.getElementById("show-custom-amount-btn")
          if (currentShowCustomBtn) currentShowCustomBtn.classList.add("hidden")
        }

        percentBtns.forEach((b) => b.classList.remove("bg-primary", "text-primary-foreground"))
        btn.classList.add("bg-primary", "text-primary-foreground")

        this.calculateConversion()
      })
    })

    if (confirmBtn) {
      const newConfirmBtn = confirmBtn.cloneNode(true)
      confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn)
      newConfirmBtn.addEventListener("click", async () => {
        const amount = Number.parseFloat(newAmountInput.value) || 0

        if (amount <= 0) {
          this.showToast("Digite um valor válido para converter")
          return
        }

        const fromSymbol = this.convertFromToken.simbolo
        const toSymbol = newToSelect.value

        newConfirmBtn.disabled = true
        newConfirmBtn.textContent = "Convertendo..."

        try {
          const response = await fetch("/api/wallet/convert", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
            credentials: "include",
            body: JSON.stringify({
              fromSymbol,
              toSymbol,
              amount,
            }),
          })

          const data = await response.json()

          if (response.ok && data.success) {
            this.showToast(
              `Conversão realizada! Você recebeu ${data.convertedAmount.toFixed(toSymbol === "BRL" ? 2 : 8)} ${toSymbol}`,
            )
            closeModal()
            await this.loadBalances()
          } else {
            this.showToast(data.error || "Erro ao converter")
          }
        } catch (error) {
          console.error("Erro ao converter:", error)
          this.showToast("Erro ao processar conversão")
        } finally {
          newConfirmBtn.disabled = false
          newConfirmBtn.textContent = "Converter"
        }
      })
    }

    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.classList.contains("backdrop-blur-sm")) {
        closeModal()
      }
    })

    this.calculateConversion()
  },

  updateFromBalance() {
    const fromSelect = document.getElementById("convert-from")
    const balanceEl = document.getElementById("from-balance-value")

    if (!fromSelect || !balanceEl) return

    const selectedSymbol = fromSelect.value
    const token = this.tokens.find((t) => t.simbolo === selectedSymbol)

    if (token) {
      balanceEl.textContent = this.formatBalance(token.available_balance, token.simbolo)
    }
  },

  async loadPrices() {
    try {
      const response = await fetch("/api/wallet/prices", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })

      if (response.ok) {
        const data = await response.json()
        this.prices = data.prices || {}
      }
    } catch (error) {
      console.error("Erro ao carregar cotações:", error)
    }
  },

  async loadCoinRates() {
    try {
      const updateResponse = await fetch("/api/wallet/update-rates", { method: "POST" })
      const updateData = await updateResponse.json()

      if (updateData.cached) {
        console.log(
          "[Wallet] Usando cotações em cache, próxima atualização em:",
          new Date(updateData.nextUpdate).toLocaleTimeString(),
        )
      } else {
        console.log("[Wallet] Cotações atualizadas do CoinGecko")
      }

      const response = await fetch("/api/wallet/coin-rates")
      if (response.ok) {
        const data = await response.json()
        this.coinRates = data.rates || {}
        this.lastRateLoadTime = Date.now()
        console.log("[Wallet] Cotações USD carregadas:", Object.keys(this.coinRates).length, "moedas")
      }
    } catch (error) {
      console.error("[Wallet] Erro ao carregar cotações:", error)
    }
  },

  async calculateConversion() {
    const toSelect = document.getElementById("convert-to")
    const amountInput = document.getElementById("convert-amount")
    const toAmountEl = document.getElementById("convert-to-amount")
    const exchangeRateEl = document.getElementById("exchange-rate")
    const toIconEl = document.getElementById("to-coin-icon")
    const feePercentageEl = document.getElementById("fee-percentage")
    const feeFinalAmountEl = document.getElementById("fee-final-amount")
    const feeDisplayEl = document.getElementById("conversion-fee-display")

    if (!toSelect || !amountInput || !toAmountEl || !exchangeRateEl || !this.convertFromToken) return

    const fromSymbol = this.convertFromToken.simbolo
    const toSymbol = toSelect.value
    const fromAmount = Number.parseFloat(amountInput.value) || 0

    const toSymbolEl = document.getElementById("convert-to-symbol")
    if (toSymbolEl) toSymbolEl.textContent = toSymbol

    const toToken = this.tokens.find((t) => t.simbolo === toSymbol)
    if (toIconEl && toToken) {
      if (toToken.icone) {
        toIconEl.innerHTML = `<img src="${toToken.icone}" alt="${toToken.simbolo}" class="size-6 object-contain">`
      } else {
        toIconEl.innerHTML = `<span class="text-sm font-bold">${toToken.simbolo.charAt(0)}</span>`
      }
    }

    if (fromAmount === 0) {
      toAmountEl.textContent = "0.00"
      exchangeRateEl.textContent = "Digite um valor para ver a cotação"
      if (feeDisplayEl) feeDisplayEl.style.display = "none"
      return
    }

    try {
      const response = await fetch("/api/wallet/conversion-preview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          fromSymbol,
          toSymbol,
          amount: fromAmount,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          const decimals = toSymbol === "BRL" ? 2 : 8
          toAmountEl.textContent = data.convertedAmount.toFixed(decimals)

          const rateDecimals = toSymbol === "BRL" ? 2 : 8
          exchangeRateEl.textContent = `1 ${fromSymbol} = ${data.exchangeRate.toFixed(rateDecimals)} ${toSymbol}`

          if (feeDisplayEl) feeDisplayEl.style.display = "block"
          if (feePercentageEl) feePercentageEl.textContent = `${(data.fee * 100).toFixed(0)}%`
          if (feeFinalAmountEl) {
            feeFinalAmountEl.textContent = `${data.convertedAmount.toFixed(decimals)} ${toSymbol}`
          }
        }
      }
    } catch (error) {
      console.error("Erro ao calcular conversão:", error)
      toAmountEl.textContent = "0.00"
      exchangeRateEl.textContent = "Erro ao buscar cotação"
      if (feeDisplayEl) feeDisplayEl.style.display = "none"
    }
  },

  async handlePixForMRN(mrnAmount, prices, content) {
    console.log("[v0] Starting PIX flow for MRN purchase:", mrnAmount)
    
    // Calcular valor em BRL: 1 MRN = 1 USDT
    const usdtPriceBRL = prices.USDT?.brl || 5.4
    const brlAmount = mrnAmount * usdtPriceBRL
    
    console.log("[v0] Calculated BRL amount:", brlAmount)
    
    // Verificar limite PIX (máx 1000 BRL)
    if (brlAmount > 1000) {
      const statusDiv = document.getElementById("buy-mrn-status")
      statusDiv.textContent = "Valor excede limite PIX (R$ 1.000,00). Use criptomoedas para valores maiores."
      statusDiv.className = "p-3 rounded-lg text-sm bg-destructive/10 border border-destructive/30 text-destructive"
      return
    }
    
    try {
      // Verificar WebSocket
      if (window.WebSocketClient && window.WebSocketClient.ws) {
        const wsState = window.WebSocketClient.ws.readyState
        console.log("[v0] [PIX MRN] WebSocket state:", wsState === 1 ? "OPEN" : `CLOSED (${wsState})`)
        if (wsState !== 1) {
          console.log("[v0] [PIX MRN] Reconnecting WebSocket...")
          window.WebSocketClient.connect()
        }
      }
      
      // Registrar listener para crédito em MRN
      if (window.WebSocketClient && window.WebSocketClient.on) {
        window.WebSocketClient.on("deposit_confirmed", (data) => {
          console.log("[v0] [PIX MRN] deposit_confirmed received:", data)
          this.onPixMRNConfirmed(data, mrnAmount)
        })
      }
      
      // Criar pagamento PIX
      const response = await fetch("/api/payment/velana/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        credentials: "include",
        body: JSON.stringify({ 
          amount: brlAmount,
          coinSymbol: "MRN" // Indica que é uma compra de MRN via PIX
        }),
      })
      
      const data = await response.json()
      
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Erro ao criar PIX")
      }
      
      console.log("[v0] [PIX MRN] Payment created:", data.payment)
      
      // Atualizar UI com QR Code PIX
      content.innerHTML = `
        <div class="space-y-3 sm:space-y-4 max-h-[85vh] overflow-y-auto px-1">
          <div class="p-3 bg-muted border border-border rounded-lg">
            <div class="flex items-center gap-2 mb-2">
              <img src="/images/pix.png" alt="PIX" class="w-5 h-5" />
              <p class="text-sm text-foreground font-bold">Pagamento PIX para MRN</p>
            </div>
            <p class="text-xs text-muted-foreground">
              Pague R$ ${brlAmount.toFixed(2)} via PIX para receber ${mrnAmount} MRN
            </p>
          </div>
          
          <div id="pix-qrcode-section" class="space-y-3">
            <div class="p-4 bg-card border-2 border-primary rounded-lg">
              <p class="text-sm font-bold text-center mb-3">QR Code PIX</p>
              <div id="pix-qrcode-container" class="flex justify-center mb-3">
                ${data.payment.pixQrCode ? `<img src="${data.payment.pixQrCode}" alt="QR Code PIX" class="w-48 h-48 mx-auto">` : ''}
              </div>
              <div class="space-y-2">
                <p class="text-xs text-muted-foreground text-center">Ou copie o código PIX:</p>
                <div class="flex gap-2">
                  <input
                    type="text"
                    id="pix-code-text"
                    readonly
                    value="${data.payment.pixQrCodeText || ''}"
                    class="flex-1 px-3 py-2 bg-muted border border-border rounded text-xs text-foreground font-mono"
                  />
                  <button id="btn-copy-pix-mrn" class="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded text-xs font-bold">
                    Copiar
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          <div class="p-3 bg-muted/50 border border-border rounded-lg">
            <p class="text-xs text-muted-foreground text-center">
              Aguardando confirmação do pagamento...<br>
              Após confirmação, ${mrnAmount} MRN serão creditados automaticamente.
            </p>
          </div>
          
          <button id="btn-close-pix-mrn" class="w-full px-4 py-3 bg-card hover:bg-accent text-foreground border border-border rounded-lg font-bold transition-colors">
            Fechar
          </button>
        </div>
      `
      
      // Botão copiar PIX
      document.getElementById("btn-copy-pix-mrn")?.addEventListener("click", () => {
        const pixInput = document.getElementById("pix-code-text")
        if (pixInput) {
          pixInput.select()
          document.execCommand("copy")
          const btn = document.getElementById("btn-copy-pix-mrn")
          if (btn) {
            btn.textContent = "Copiado!"
            setTimeout(() => {
              btn.textContent = "Copiar"
            }, 2000)
          }
        }
      })
      
      // Botão fechar
      document.getElementById("btn-close-pix-mrn")?.addEventListener("click", () => {
        this.closeBuyMRNModal()
      })
      
    } catch (error) {
      console.error("[v0] Erro ao criar PIX para MRN:", error)
      const statusDiv = document.getElementById("buy-mrn-status")
      statusDiv.textContent = `Erro: ${error.message}`
      statusDiv.className = "p-3 rounded-lg text-sm bg-destructive/10 border border-destructive/30 text-destructive"
    }
  },
  
  onPixMRNConfirmed(data, expectedMrnAmount) {
    console.log("[v0] [PIX MRN] Payment confirmed, updating UI...")
    
    const qrcodeSection = document.getElementById("pix-qrcode-section")
    if (qrcodeSection && !qrcodeSection.classList.contains("hidden")) {
      qrcodeSection.innerHTML = `
        <div class="p-6 bg-green-500/10 border-2 border-green-500 rounded-lg text-center space-y-3">
          <div class="flex justify-center">
            <svg class="w-16 h-16 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <p class="text-lg font-bold text-green-500">Pagamento Confirmado!</p>
          <p class="text-sm text-foreground">${expectedMrnAmount} MRN creditados com sucesso</p>
          <p class="text-xs text-muted-foreground">O modal será fechado automaticamente...</p>
        </div>
      `
      
      // Auto-fechar e recarregar
      setTimeout(() => {
        this.closeBuyMRNModal()
        this.loadBalances()
      }, 3000)
    }
  },

  async showBuyMRNModal() {
    const modal = document.getElementById("buy-mrn-modal")
    const content = document.getElementById("buy-mrn-modal-content")
    const closeBtn = document.getElementById("close-buy-mrn-modal")

    if (!modal || !content) return

    modal.classList.remove("hidden")

    // Load prices
    let prices = {}
    try {
      const response = await fetch("/api/wallet/prices", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      if (response.ok) {
        const data = await response.json()
        prices = data.prices || {}
      }
    } catch (e) {
      console.error("Error loading prices:", e)
    }

    const order = { BTC: 1, USDT: 2, BRL: 3 }
    const sortedCoins = this.tokens
      .filter((t) => t.simbolo.toUpperCase() !== "MRN")
      .sort((a, b) => {
        const orderA = order[a.simbolo.toUpperCase()] || 999
        const orderB = order[b.simbolo.toUpperCase()] || 999
        if (orderA !== orderB) return orderA - orderB
        return (a.nome || a.name || "").localeCompare(b.nome || b.name || "")
      })

    const codeMap = {
      BTC: "btc",
      ETH: "eth",
      BNB: "bnbbsc",
      USDT: "usdtbsc",
      LTC: "ltc",
      DOGE: "doge",
      SOL: "sol",
      TRX: "trx",
      BRL: "brl",
    }

    const paymentOptionsHtml = sortedCoins
      .map((token) => {
        const code = codeMap[token.simbolo] || token.simbolo.toLowerCase()

        const iconHtml = token.icone
          ? `<img src="${token.icone}" alt="${token.simbolo}" class="w-3.5 h-3.5 sm:w-6 sm:h-6 object-contain">`
          : `<span class="text-[10px] sm:text-xs font-bold">${token.simbolo.charAt(0)}</span>`

        return `
        <button class="crypto-pay-btn p-1.5 sm:p-3 border-2 border-border hover:border-primary bg-card hover:bg-accent rounded transition-all flex flex-col items-center gap-0.5 sm:gap-1" data-symbol="${token.simbolo}" data-code="${code}" data-name="${token.nome}">
          <div class="w-5 h-5 sm:w-8 sm:h-8 bg-muted rounded-full flex items-center justify-center flex-shrink-0">
            ${iconHtml}
          </div>
          <span class="font-bold text-[10px] sm:text-sm text-foreground text-center leading-tight">${token.nome}</span>
        </button>
      `
      })
      .join("")

    content.innerHTML = `
      <div class="space-y-2 sm:space-y-4 max-h-[85vh] overflow-y-auto px-1">
        <div class="p-1.5 sm:p-3 bg-muted border border-border rounded-lg">
          <p class="text-xs sm:text-sm text-foreground">Quanto de MRN deseja comprar?</p>
        </div>
        
        <div>
          <label class="text-xs sm:text-sm text-muted-foreground block mb-1.5">Quantidade de MRN:</label>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 mb-2">
            <button class="mrn-amount-btn px-1.5 sm:px-3 py-1.5 sm:py-2 bg-card hover:bg-accent border border-border text-foreground rounded text-[10px] sm:text-sm font-bold transition-colors" data-amount="10">
              10 MRN
            </button>
            <button class="mrn-amount-btn px-1.5 sm:px-3 py-1.5 sm:py-2 bg-card hover:bg-accent border border-border text-foreground rounded text-[10px] sm:text-sm font-bold transition-colors" data-amount="50">
              50 MRN
            </button>
            <button class="mrn-amount-btn px-1.5 sm:px-3 py-1.5 sm:py-2 bg-card hover:bg-accent border border-border text-foreground rounded text-[10px] sm:text-sm font-bold transition-colors" data-amount="100">
              100 MRN
            </button>
            <button class="mrn-amount-btn px-1.5 sm:px-3 py-1.5 sm:py-2 bg-card hover:bg-accent border border-border text-foreground rounded text-[10px] sm:text-sm font-bold transition-colors" data-amount="500">
              500 MRN
            </button>
          </div>
          <input
            type="number"
            id="mrn-amount-input"
            class="w-full px-2 sm:px-4 py-1.5 sm:py-2 bg-card border border-border rounded text-foreground text-xs sm:text-sm"
            placeholder="Ou digite a quantidade"
            step="1"
            min="1"
          />
        </div>
        
        <div id="crypto-selection-section" class="hidden">
          <label class="text-xs sm:text-sm text-muted-foreground block mb-1.5">Selecione a moeda para pagamento:</label>
          <div class="grid grid-cols-3 gap-1.5 sm:gap-2 max-h-44 sm:max-h-64 overflow-y-auto">
            ${paymentOptionsHtml}
          </div>
        </div>
        
        <div id="conversion-preview" class="hidden p-1.5 sm:p-3 bg-muted border border-border rounded">
          <p class="text-[10px] sm:text-sm text-muted-foreground">Valor estimado:</p>
          <p id="conversion-value" class="text-sm sm:text-lg font-bold text-foreground"></p>
        </div>
        
        <div class="flex gap-1.5 sm:gap-2 sticky bottom-0 bg-background pt-2">
          <button id="btn-cancel-buy-mrn" class="flex-1 px-2 sm:px-4 py-2 sm:py-3 bg-card hover:bg-accent text-foreground border border-border rounded text-xs sm:text-base font-bold transition-colors">
            Cancelar
          </button>
          <button id="btn-confirm-buy-mrn" class="hidden flex-1 px-2 sm:px-4 py-2 sm:py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded text-xs sm:text-base font-bold transition-all">
            Gerar
          </button>
        </div>
        
        <div id="buy-mrn-status" class="hidden p-3 rounded-lg text-sm"></div>
      </div>
    `

    let selectedMrnAmount = 0
    let selectedCrypto = null
    let selectedCryptoAmount = 0 // Store the converted crypto amount

    // Amount button handlers
    content.querySelectorAll(".mrn-amount-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedMrnAmount = Number.parseFloat(btn.dataset.amount)
        document.getElementById("mrn-amount-input").value = selectedMrnAmount
        document.getElementById("crypto-selection-section").classList.remove("hidden")

        content.querySelectorAll(".mrn-amount-btn").forEach((b) => b.classList.remove("border-primary", "bg-accent"))
        btn.classList.add("border-primary", "bg-accent")

        if (selectedCrypto) {
          updateConversion()
        }
      })
    })

    // Amount input handler
    const amountInput = document.getElementById("mrn-amount-input")
    amountInput.addEventListener("input", () => {
      selectedMrnAmount = Number.parseFloat(amountInput.value) || 0
      if (selectedMrnAmount > 0) {
        document.getElementById("crypto-selection-section").classList.remove("hidden")
      }
      if (selectedCrypto) {
        updateConversion()
      }
    })

    // Crypto selection handlers
    content.querySelectorAll(".crypto-pay-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.symbol === "USDT") {
          showUSDTNetworkSelector()
        } else {
          selectedCrypto = {
            symbol: btn.dataset.symbol,
            code: btn.dataset.code,
            name: btn.dataset.name,
          }

          content
            .querySelectorAll(".crypto-pay-btn")
            .forEach((b) => b.classList.remove("border-primary", "bg-primary/20"))
          btn.classList.add("border-primary", "bg-primary/20")

          updateConversion()
        }
      })
    })

    function showUSDTNetworkSelector() {
      const cryptoSection = document.getElementById("crypto-selection-section")
      cryptoSection.innerHTML = `
        <div class="space-y-3">
          <button id="back-to-coins" class="text-xs sm:text-sm text-muted-foreground hover:text-foreground flex items-center gap-2">
            ← Voltar para todas as moedas
          </button>
          <label class="text-xs sm:text-sm text-muted-foreground block">Selecione a rede USDT:</label>
          <div class="grid grid-cols-3 gap-2">
            <button class="usdt-network-btn px-2 sm:px-3 py-2 border-2 border-border hover:border-primary bg-card hover:bg-accent rounded-lg transition-all" data-network="usdtbsc" data-network-name="BEP-20">
              <img src="images/bep20.png" alt="BEP-20" class="w-6 h-6 sm:w-8 sm:h-8 object-contain mb-1 mx-auto">
              <div class="text-xs sm:text-sm font-bold text-foreground">BEP-20</div>
            </button>
            <button class="usdt-network-btn px-2 sm:px-3 py-2 border-2 border-border hover:border-primary bg-card hover:bg-accent rounded-lg transition-all" data-network="usdttrc20" data-network-name="TRC-20">
              <img src="images/trc20.png" alt="TRC-20" class="w-6 h-6 sm:w-8 sm:h-8 object-contain mb-1 mx-auto">
              <div class="text-xs sm:text-sm font-bold text-foreground">TRC-20</div>
            </button>
            <button class="usdt-network-btn px-2 sm:px-3 py-2 border-2 border-border hover:border-primary bg-card hover:bg-accent rounded-lg transition-all" data-network="usdterc20" data-network-name="ERC-20">
              <img src="images/erc20.png" alt="ERC-20" class="w-6 h-6 sm:w-8 sm:h-8 object-contain mb-1 mx-auto">
              <div class="text-xs sm:text-sm font-bold text-foreground">ERC-20</div>
            </button>
          </div>
        </div>
      `

      // Back button handler
      document.getElementById("back-to-coins").addEventListener("click", () => {
        cryptoSection.innerHTML = `
          <label class="text-xs sm:text-sm text-muted-foreground block mb-2">Selecione a moeda para pagamento:</label>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 sm:max-h-64 overflow-y-auto">
            ${paymentOptionsHtml}
          </div>
        `
        // Re-attach event listeners
        cryptoSection.querySelectorAll(".crypto-pay-btn").forEach((b) => {
          b.addEventListener("click", () => {
            if (b.dataset.symbol === "USDT") {
              showUSDTNetworkSelector()
              return
            }
            selectedCrypto = {
              symbol: b.dataset.symbol,
              code: b.dataset.code,
              name: b.dataset.name,
            }
            cryptoSection
              .querySelectorAll(".crypto-pay-btn")
              .forEach((btn) => btn.classList.remove("border-primary", "bg-primary/20"))
            b.classList.add("border-primary", "bg-primary/20")
            updateConversion()
          })
        })
      })

      // Network selection handlers
      cryptoSection.querySelectorAll(".usdt-network-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const networkCode = btn.dataset.network
          selectedCrypto = {
            symbol: "USDT",
            network: networkCode,
            code: networkCode, // Add code field for NowPayments API
            name: `USDT (${btn.dataset.networkName})`,
          }

          cryptoSection.innerHTML = `
            <div class="p-3 bg-accent/50 border border-border rounded-lg text-sm text-foreground">
              Rede selecionada: <span class="font-bold">${btn.dataset.networkName}</span>
            </div>
          `

          updateConversion()
        })
      })
    }

    const updateConversion = () => {
      if (!selectedCrypto || selectedMrnAmount <= 0) return

      const conversionPreview = document.getElementById("conversion-preview")
      const conversionValue = document.getElementById("conversion-value")
      const confirmBtn = document.getElementById("btn-confirm-buy-mrn")

      if (selectedCrypto.symbol === "BRL") {
        // For BRL, use USDT price in BRL directly
        const usdtPriceBRL = prices.USDT?.brl || 5.4
        const brlAmount = selectedMrnAmount * usdtPriceBRL
        
        // Store BRL amount for later use
        selectedCryptoAmount = brlAmount

        // Format BRL amount
        const formattedAmount = Number.parseFloat(brlAmount.toFixed(2)).toString()

        conversionPreview.classList.remove("hidden")
        conversionValue.textContent = `${formattedAmount} BRL`
        confirmBtn.classList.remove("hidden")
        return
      }

      // MRN = USDT, so use USDT price to convert for crypto
      const usdtPriceUSD = prices.USDT?.usd || 1
      const cryptoPriceUSD = prices[selectedCrypto.symbol]?.usd || prices.USDT?.usd || 1

      const isStablecoin = selectedCrypto.symbol === "USDT" || selectedCrypto.symbol === "USDC"

      // NOWPayments minimum amounts per currency
      const minimumAmounts = {
        btc: 0.0002625,
        eth: 0.005,
        ltc: 0.03,
        doge: 20,
        bnb: 0.02,
        sol: 0.1,
        trx: 50,
        usdtbsc: 1,
        usdterc20: 5,
        usdttrc20: 1,
      }

      // For stablecoins (USDT, USDC), 1 MRN = 1 stablecoin exactly
      let cryptoAmount
      if (isStablecoin && Math.abs(usdtPriceUSD - 1) < 0.01 && Math.abs(cryptoPriceUSD - 1) < 0.01) {
        // If both are approximately 1 USD, use 1:1 conversion
        cryptoAmount = selectedMrnAmount
      } else {
        // MRN amount in USD (1 MRN = 1 USDT = ~1 USD)
        const mrnValueUSD = selectedMrnAmount * usdtPriceUSD
        // Convert to selected crypto
        cryptoAmount = cryptoPriceUSD > 0 ? mrnValueUSD / cryptoPriceUSD : selectedMrnAmount
      }
      
      // Store the crypto amount for later use when confirming
      selectedCryptoAmount = cryptoAmount

      const decimals = isStablecoin ? 2 : 8
      const displayName = selectedCrypto.symbol === "USDT" ? "USDT" : selectedCrypto.symbol

      // Format number without unnecessary decimals
      let formattedAmount = cryptoAmount.toFixed(decimals)
      if (isStablecoin) {
        // Remove trailing zeros and decimal point for whole numbers
        formattedAmount = Number.parseFloat(formattedAmount).toString()
      }

      conversionPreview.classList.remove("hidden")
      conversionValue.textContent = `${formattedAmount} ${displayName}`
      
      // Check if amount is below minimum
      const currencyCode = selectedCrypto.code?.toLowerCase()
      const minAmount = minimumAmounts[currencyCode]
      const statusDiv = document.getElementById("buy-mrn-status")
      
      if (minAmount && cryptoAmount < minAmount) {
        // Calculate how much MRN is needed to meet minimum
        const minMrnNeeded = Math.ceil((minAmount / cryptoAmount) * selectedMrnAmount)
        statusDiv.textContent = `Minimum ${minMrnNeeded} MRN for ${displayName}`
        statusDiv.className = "p-3 rounded-lg text-sm bg-yellow-500/20 border border-yellow-500 text-yellow-400"
        statusDiv.classList.remove("hidden")
        confirmBtn.classList.add("hidden")
      } else {
        statusDiv.classList.add("hidden")
        confirmBtn.classList.remove("hidden")
      }
    }

    // Cancel button
    document.getElementById("btn-cancel-buy-mrn").addEventListener("click", () => {
      this.closeBuyMRNModal()
    })

    // Confirm button
    document.getElementById("btn-confirm-buy-mrn").addEventListener("click", async () => {
      if (!selectedCrypto || selectedMrnAmount <= 0) {
        return
      }

      const statusDiv = document.getElementById("buy-mrn-status")
      statusDiv.textContent = "Gerando pagamento..."
      statusDiv.className = "p-3 rounded-lg text-sm bg-muted border border-border text-foreground"
      statusDiv.classList.remove("hidden")

      try {
        // Se BRL selecionado, usar fluxo PIX
        if (selectedCrypto.symbol === "BRL") {
          console.log("[v0] BRL selected, using PIX flow for MRN purchase")
          await this.handlePixForMRN(selectedMrnAmount, prices, content)
          return
        }

        const response = await fetch("/api/payment/nowpayments/create", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          credentials: "include",
          body: JSON.stringify({
            amount: selectedCryptoAmount, // Send the converted crypto amount (e.g., 0.00014737 BTC for 10 MRN)
            network: selectedCrypto.code, // Network code for NOWPayments (e.g., 'usdtbsc', 'btc', 'eth')
            coinSymbol: "MRN",
          }),
        })

        const data = await response.json()

        if (data.success && data.payment) {
          const payAddress = data.payment.payAddress || data.payment.pay_address
          const payAmount = data.payment.payAmount || data.payment.pay_amount
          const invoiceUrl = data.payment.invoiceUrl || data.payment.invoice_url

          const selectedToken = this.tokens.find((t) => t.simbolo === selectedCrypto.symbol)
          const iconUrl = selectedToken ? selectedToken.icone : null
          const iconHtml = iconUrl
            ? `<img src="${iconUrl}" alt="${selectedCrypto.symbol}" class="w-8 h-8 object-contain">`
            : `<span class="text-lg font-bold">${selectedCrypto.symbol.charAt(0)}</span>`
          
          const paymentCreatedText = window.i18n ? window.i18n.t('wallet.paymentCreated') : 'Pagamento Criado!'
          const closeText = window.i18n ? window.i18n.t('wallet.close') : 'Fechar'
          const balanceCreditedText = window.i18n ? window.i18n.t('wallet.balanceCredited') : 'O saldo será creditado automaticamente após confirmação na blockchain.'

          content.innerHTML = `
            <div class="space-y-3 sm:space-y-4 text-center max-h-[85vh] overflow-y-auto px-1">
              <div class="p-3 bg-muted border border-border rounded-lg">
                <p class="text-sm text-foreground font-bold">${paymentCreatedText}</p>
              </div>
              
              <div class="text-xs sm:text-sm text-muted-foreground">
                <p>Escaneie o QR Code ou copie o endereço abaixo</p>
              </div>
              
              <div class="flex flex-col items-center gap-2 sm:gap-3">
                <img
                  src="https://quickchart.io/qr?text=${encodeURIComponent(payAddress)}&size=200"
                  alt="QR Code"
                  class="w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 border-4 border-white rounded-lg shadow-lg bg-white p-2"
                />
              </div>
              
              <div class="p-2 sm:p-3 bg-card border border-border rounded-lg">
                <div class="flex items-center justify-center gap-2 mb-2">
                  <div class="w-6 h-6 sm:w-8 sm:h-8 bg-muted rounded-full flex items-center justify-center text-xs sm:text-sm">
                    ${iconHtml}
                  </div>
                  <p class="text-xs text-muted-foreground">Valor a pagar:</p>
                </div>
                <p class="text-lg sm:text-xl font-bold text-foreground">${payAmount} ${selectedCrypto.symbol}</p>
                <p class="text-xs text-muted-foreground mt-1">Para receber: ${selectedMrnAmount} MRN</p>
              </div>
              
              <div class="w-full p-3 bg-card border border-border rounded-lg">
                <p class="text-xs text-muted-foreground mb-1">Endereço:</p>
                <p class="text-xs text-foreground break-all font-mono text-left">${payAddress}</p>
                <button id="copy-mrn-address" class="mt-2 w-full px-3 py-2 bg-muted hover:bg-accent text-foreground text-xs rounded transition-colors">
                  Copiar Endereço
                </button>
              </div>
              
              ${
                invoiceUrl
                  ? `
              <a href="${invoiceUrl}" target="_blank" class="block w-full px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold text-center transition-colors">
                Abrir Página de Pagamento
              </a>
              `
                  : ""
              }
              
              <button id="btn-close-mrn-payment" class="w-full px-4 py-3 bg-card hover:bg-accent text-foreground border border-border rounded-lg font-bold transition-colors">
                ${closeText}
              </button>
              
              <p class="text-xs text-muted-foreground">
                ${balanceCreditedText}
              </p>
            </div>
          `

          document.getElementById("copy-mrn-address")?.addEventListener("click", () => {
            navigator.clipboard.writeText(payAddress)
            this.showToast("Endereço copiado!", "success")
          })

          document.getElementById("btn-close-mrn-payment")?.addEventListener("click", () => {
            this.closeBuyMRNModal()
          })
        } else {
          statusDiv.textContent = `Erro: ${data.message || "Falha ao criar pagamento"}`
          statusDiv.className = "p-3 rounded-lg text-sm bg-destructive/10 border border-destructive/30 text-destructive"
        }
      } catch (error) {
        console.error("Erro ao criar pagamento MRN:", error)
        statusDiv.textContent = "Erro ao processar pagamento. Tente novamente."
        statusDiv.className = "p-3 rounded-lg text-sm bg-destructive/10 border border-destructive/30 text-destructive"
      }
    })

    if (closeBtn) {
      closeBtn.onclick = () => this.closeBuyMRNModal()
    }
  },

  closeBuyMRNModal() {
    const modal = document.getElementById("buy-mrn-modal")
    if (modal) {
      modal.classList.add("hidden")
    }
  },

  // These functions are now in withdraw.js module
}

window.Wallet = Wallet
