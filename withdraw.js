const Withdraw = {
  token: null,
  walletRef: null,
  withdrawalLimits: null,

  async showModal(token, walletRef) {
    this.token = token
    this.walletRef = walletRef

    const modal = document.getElementById("withdraw-modal")
    const title = document.getElementById("withdraw-modal-title")
    const content = document.getElementById("withdraw-modal-content")

    if (!modal || !content || !token) return

    title.textContent = `Sacar ${token.simbolo}`
    modal.classList.remove("hidden")

    // Mostra loading enquanto busca os limites
    content.innerHTML = `
      <div class="flex items-center justify-center p-8">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    `

    // === BUSCA O VALOR MÍNIMO REAL DA API ===
    let minWithdraw = 0.00001 // fallback
    
    try {
      const response = await fetch("/api/wallet/withdrawal-limits", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        this.withdrawalLimits = data.limits
        
        // Encontra o limite específico para esta moeda
        const coinLimit = data.limits.find(l => l.simbolo === token.simbolo)
        
        if (coinLimit) {
          minWithdraw = coinLimit.minWithdrawAmount
          console.log(`[v0] Limite mínimo obtido da API: ${minWithdraw} ${token.simbolo}`)
        }
      }
    } catch (error) {
      console.error("[v0] Erro ao buscar limites de saque:", error)
      // Continua com o fallback
    }

    if (token.simbolo === "BRL") {
      content.innerHTML = this.renderPixForm(token, minWithdraw)
      this.bindPixFormEvents()
    } else {
      content.innerHTML = this.renderCryptoForm(token, minWithdraw)
      this.bindCryptoFormEvents()
    }
  },

  renderPixForm(token, minWithdraw) {
    return `
      <div class="space-y-4">
        <div class="p-3 bg-muted border border-border rounded-lg">
          <p class="text-sm text-muted-foreground">Saldo disponível:</p>
          <p class="text-2xl font-bold text-foreground">
             ${this.walletRef.formatBalance(token.available_balance, token.simbolo)}
          </p>
        </div>

        <div>
          <label class="text-sm text-muted-foreground block mb-2">Valor do saque (R$)</label>
          <div class="relative">
            <input
              id="withdraw-pix-amount"
              type="number"
              placeholder="${minWithdraw.toFixed(2)}"
              step="0.01" 
              class="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              id="withdraw-pix-max-btn"
              class="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-xs bg-accent hover:bg-accent/80 text-foreground rounded transition-colors"
            >
              MAX
            </button>
          </div>
          <p class="text-xs text-muted-foreground mt-1">Mínimo: R$ ${minWithdraw.toFixed(2)}</p>
        </div>

        <div>
          <label class="text-sm text-muted-foreground block mb-2">Tipo de Chave PIX</label>
          <select
            id="withdraw-pix-key-type"
            class="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Selecione o tipo</option>
            <option value="cpf">CPF</option>
            <option value="cnpj">CNPJ</option>
            <option value="email">E-mail</option>
            <option value="phone">Telefone</option>
            <option value="random">Chave Aleatória</option>
          </select>
        </div>

        <div>
          <label class="text-sm text-muted-foreground block mb-2">Chave PIX</label>
          <input
            id="withdraw-pix-key"
            type="text"
            placeholder="Digite sua chave PIX"
            class="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div id="withdraw-pix-status" class="hidden"></div>

        <div class="flex gap-2">
          <button
            id="btn-cancel-withdraw-pix"
            class="flex-1 px-4 py-3 bg-card hover:bg-accent text-foreground border border-border rounded-lg font-bold transition-colors"
          >
            Cancelar
          </button>
          <button
            id="btn-confirm-withdraw-pix"
            class="flex-1 px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold transition-colors"
          >
            Confirmar Saque
          </button>
        </div>
      </div>
    `
  },

  renderCryptoForm(token, minWithdraw) {
    const isUSDT = token.simbolo === "USDT"

    // === O PULO DO GATO ===
    // Para Crypto, usamos 8 casas decimais (0.00000001) como padrão.
    // Isso permite BTC, ETH e também USDT fracionado.
    const stepValue = "0.00000001"

    // Formata o texto do mínimo para não ficar feio (ex: 5 USDT e não 5.00000000 USDT)
    const displayMin = minWithdraw < 1 ? minWithdraw.toFixed(8) : minWithdraw

    return `
      <div class="space-y-4">
        <div class="p-3 bg-muted border border-border rounded-lg">
          <p class="text-sm text-muted-foreground">Saldo disponível:</p>
          <p class="text-2xl font-bold text-foreground">
            ${this.walletRef.formatBalance(token.available_balance, token.simbolo)}
          </p>
        </div>

        <div>
          <label class="text-sm text-muted-foreground block mb-2">Valor do saque</label>
          <div class="relative">
            <input
              id="withdraw-crypto-amount"
              type="text"
              inputmode="decimal"
              placeholder="${displayMin}"
              data-min="${minWithdraw}"
              class="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              id="withdraw-crypto-max-btn"
              class="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-xs bg-accent hover:bg-accent/80 text-foreground rounded transition-colors"
            >
              MAX
            </button>
          </div>
          <p class="text-xs text-muted-foreground mt-1">Mínimo: ${displayMin} ${token.simbolo}</p>
        </div>

        ${
          isUSDT
            ? `
        <div>
          <label class="text-sm text-muted-foreground block mb-2">Rede</label>
          <select
            id="withdraw-crypto-network"
            class="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Selecione a rede</option>
            <option value="usdtbsc">Binance Smart Chain (BEP20)</option>
            <option value="usdttrc20">Tron (TRC20)</option>
            <option value="usdterc20">Ethereum (ERC20)</option>
            <option value="polygon">Polygon</option>
          </select>
        </div>
        `
            : ""
        }

        <div>
          <label class="text-sm text-muted-foreground block mb-2">Endereço da Carteira</label>
          <input
            id="withdraw-crypto-address"
            type="text"
            placeholder="Cole o endereço aqui..."
            class="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
          />
        </div>

        <div id="withdraw-crypto-status" class="hidden"></div>

        <div class="flex gap-2">
          <button
            id="btn-cancel-withdraw-crypto"
            class="flex-1 px-4 py-3 bg-card hover:bg-accent text-foreground border border-border rounded-lg font-bold transition-colors"
          >
            Cancelar
          </button>
          <button
            id="btn-confirm-withdraw-crypto"
            class="flex-1 px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold transition-colors"
          >
            Confirmar Saque
          </button>
        </div>
      </div>
    `
  },

  bindPixFormEvents() {
    const amountInput = document.getElementById("withdraw-pix-amount")
    const maxBtn = document.getElementById("withdraw-pix-max-btn")
    const cancelBtn = document.getElementById("btn-cancel-withdraw-pix")
    const confirmBtn = document.getElementById("btn-confirm-withdraw-pix")

    maxBtn?.addEventListener("click", () => {
      if (amountInput) {
        amountInput.value = this.token.available_balance
      }
    })

    cancelBtn?.addEventListener("click", () => this.closeModal())
    confirmBtn?.addEventListener("click", () => this.handlePixWithdraw())
  },

  bindCryptoFormEvents() {
    const amountInput = document.getElementById("withdraw-crypto-amount")
    const maxBtn = document.getElementById("withdraw-crypto-max-btn")
    const cancelBtn = document.getElementById("btn-cancel-withdraw-crypto")
    const confirmBtn = document.getElementById("btn-confirm-withdraw-crypto")

    // Validação em tempo real do input
    amountInput?.addEventListener("input", (e) => {
      let value = e.target.value
      
      // Remove caracteres inválidos (apenas números, ponto e vírgula)
      value = value.replace(/[^\d.,]/g, '')
      
      // Substitui vírgula por ponto
      value = value.replace(/,/g, '.')
      
      // Permite apenas um ponto decimal
      const parts = value.split('.')
      if (parts.length > 2) {
        value = parts[0] + '.' + parts.slice(1).join('')
      }
      
      // Limita a 8 casas decimais
      if (parts.length === 2 && parts[1].length > 8) {
        value = parts[0] + '.' + parts[1].substring(0, 8)
      }
      
      e.target.value = value
      
      // Remove mensagem de erro ao digitar
      const statusDiv = document.getElementById("withdraw-crypto-status")
      if (statusDiv && value) {
        statusDiv.classList.add("hidden")
      }
    })

    maxBtn?.addEventListener("click", () => {
      if (amountInput) {
        // Usa saldo exato com 8 casas decimais
        amountInput.value = Number.parseFloat(this.token.available_balance).toFixed(8)
      }
    })

    cancelBtn?.addEventListener("click", () => this.closeModal())
    confirmBtn?.addEventListener("click", () => this.handleCryptoWithdraw())
  },

  async handlePixWithdraw() {
    const amount = Number.parseFloat(document.getElementById("withdraw-pix-amount")?.value || "0")
    const keyType = document.getElementById("withdraw-pix-key-type")?.value
    const pixKey = document.getElementById("withdraw-pix-key")?.value?.trim()

    // === BUSCA O MÍNIMO DA API ===
    let minWithdraw = 20 // fallback
    
    if (this.withdrawalLimits) {
      const coinLimit = this.withdrawalLimits.find(l => l.simbolo === this.token.simbolo)
      if (coinLimit) {
        minWithdraw = coinLimit.minWithdrawAmount
      }
    }

    if (!amount || amount <= 0) return this.showStatus("Valor inválido", "error", "pix")
    if (amount < minWithdraw) return this.showStatus(`Mínimo: R$ ${minWithdraw.toFixed(2)}`, "error", "pix")
    if (amount > this.token.available_balance) return this.showStatus("Saldo insuficiente", "error", "pix")
    if (!keyType || !pixKey) return this.showStatus("Dados do PIX incompletos", "error", "pix")
    if (!this.validatePixKey(pixKey, keyType)) return this.showStatus("Chave PIX inválida", "error", "pix")

    this.showStatus("Processando...", "loading", "pix")

    try {
      const response = await fetch("/api/wallet/withdraw/pix", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({ amount, pixKeyType: keyType, pixKey }),
      })
      const data = await response.json()
      if (data.success) {
        // Fecha modal imediatamente
        this.closeModal()
        
        // Atualiza saldo
        this.walletRef?.loadWallet()
        
        // Mostra notificação de sucesso
        this.showToast("Saque PIX confirmado! O processamento pode levar até 24 horas.", "success")
      } else {
        this.showStatus(data.message, "error", "pix")
      }
    } catch (e) {
      this.showStatus("Erro de conexão", "error", "pix")
    }
  },

  async handleCryptoWithdraw() {
    const amountInput = document.getElementById("withdraw-crypto-amount")
    const rawAmount = amountInput?.value?.trim() || "0"
    const address = document.getElementById("withdraw-crypto-address")?.value?.trim()
    const network = document.getElementById("withdraw-crypto-network")?.value
    
    console.log("[v0] Valor digitado:", rawAmount)
    
    // Converte para número com tratamento de vírgula
    const amountString = rawAmount.replace(/,/g, '.')
    const amount = Number.parseFloat(amountString)
    
    console.log("[v0] Valor convertido:", amount)
    
    const isUSDT = this.token.simbolo === "USDT"
    
    // === BUSCA O MÍNIMO DA API (ou usa o que foi carregado no showModal) ===
    let minWithdraw = 0.00001 // fallback
    
    if (this.withdrawalLimits) {
      const coinLimit = this.withdrawalLimits.find(l => l.simbolo === this.token.simbolo)
      if (coinLimit) {
        minWithdraw = coinLimit.minWithdrawAmount
      }
    }

    console.log("[v0] Mínimo requerido:", minWithdraw)
    console.log("[v0] Saldo disponível:", this.token.available_balance)

    // Validações básicas
    if (!rawAmount || rawAmount === "0") {
      console.log("[v0] Erro: Valor vazio")
      return this.showStatus("Digite um valor", "error", "crypto")
    }

    if (Number.isNaN(amount) || amount <= 0) {
      console.log("[v0] Erro: Valor inválido NaN ou negativo")
      return this.showStatus("Valor inválido", "error", "crypto")
    }
    
    // Validação de Mínimo com tolerância para erros de float
    const TOLERANCE = 0.00000001
    if (amount < (minWithdraw - TOLERANCE)) {
      console.log("[v0] Erro: Abaixo do mínimo")
      return this.showStatus(`Mínimo: ${minWithdraw} ${this.token.simbolo}`, "error", "crypto")
    }

    if (amount > (this.token.available_balance + TOLERANCE)) {
      console.log("[v0] Erro: Saldo insuficiente")
      return this.showStatus("Saldo insuficiente", "error", "crypto")
    }

    if (!address) {
      console.log("[v0] Erro: Endereço vazio")
      return this.showStatus("Endereço obrigatório", "error", "crypto")
    }

    if (isUSDT && !network) {
      console.log("[v0] Erro: Rede não selecionada")
      return this.showStatus("Selecione a rede", "error", "crypto")
    }

    // Converte para 8 casas decimais fixas
    const amountFixed = Number.parseFloat(amount.toFixed(8))
    
    console.log("[v0] Valor final (8 decimais):", amountFixed)
    console.log("[v0] Enviando para:", address)
    console.log("[v0] Rede:", network || "N/A")

    this.showStatus("Enviando solicitação...", "loading", "crypto")

    const payload = {
      coinSymbol: this.token.simbolo,
      amount: amountFixed,
      toAddress: address,
      network: network || null,
    }
    
    console.log("[v0] Payload completo:", JSON.stringify(payload))

    try {
      const response = await fetch("/api/payment/crypto/withdraw", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json()
      
      console.log("[v0] Resposta da API:", data)

      if (data.success) {
        // Fecha modal imediatamente
        this.closeModal()
        
        // Atualiza saldo
        this.walletRef?.loadWallet()
        
        // Mostra notificação de sucesso
        this.showToast("Saque confirmado! O processamento pode levar até 24 horas. Você será notificado quando for concluído.", "success")
      } else {
        this.showStatus(data.message || "Erro no saque", "error", "crypto")
      }
    } catch (error) {
      console.error("[v0] Erro na requisição:", error)
      this.showStatus("Erro de conexão.", "error", "crypto")
    }
  },

  validatePixKey(key, type) {
    switch (type) {
      case "cpf": return /^\d{11}$/.test(key.replace(/\D/g, ""))
      case "cnpj": return /^\d{14}$/.test(key.replace(/\D/g, ""))
      case "email": return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)
      case "phone": return /^\d{10,11}$/.test(key.replace(/\D/g, ""))
      case "random": return key.length >= 32
      default: return false
    }
  },

  showStatus(message, type, formType) {
    const statusDiv = document.getElementById(`withdraw-${formType}-status`)
    if (!statusDiv) return
    statusDiv.classList.remove("hidden")
    const classes = {
      loading: "bg-muted text-foreground",
      success: "bg-green-900/30 text-green-400 border border-green-900",
      error: "bg-red-900/30 text-red-400 border border-red-900",
    }
    statusDiv.className = `p-3 rounded-lg text-sm ${classes[type] || classes.loading}`
    statusDiv.textContent = message
  },

  closeModal() {
    const modal = document.getElementById("withdraw-modal")
    if (modal) modal.classList.add("hidden")
  },

  showToast(message, type = "success") {
    // Cria toast notification temporário
    const toast = document.createElement("div")
    toast.className = `fixed bottom-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-md ${
      type === "success" 
        ? "bg-green-900/90 text-green-100 border border-green-700" 
        : "bg-red-900/90 text-red-100 border border-red-700"
    }`
    toast.textContent = message
    
    document.body.appendChild(toast)
    
    // Remove após 5 segundos
    setTimeout(() => {
      toast.style.transition = "opacity 0.3s"
      toast.style.opacity = "0"
      setTimeout(() => toast.remove(), 300)
    }, 5000)
  },
}

window.Withdraw = Withdraw
