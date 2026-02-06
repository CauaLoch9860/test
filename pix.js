const PIX = {
  showDepositModal(content, token, wallet) {
    // 1. ATUALIZAÇÃO VISUAL: Informando o limite no texto e no input
    content.innerHTML = `
      <div class="space-y-4">
        <div class="p-3 bg-muted border border-border rounded-lg">
          <div class="flex items-center gap-2 mb-2">
            <img src="/images/pix.png" alt="PIX" class="w-5 h-5" />
            <p class="text-sm text-foreground font-bold">Depósito via PIX</p>
          </div>
          <p id="pix-description" class="text-xs text-muted-foreground">
            Depósito instantâneo. Mín: R$ 20,00 | <strong>Máx: R$ 1.000,00</strong><br>
            <span class="text-yellow-500 text-[10px]">Para valores acima de 1K BRL, utilize Criptomoedas.</span>
          </p>
        </div>

        <div>
          <label class="text-sm text-muted-foreground block mb-2">Quanto deseja depositar? (BRL)</label>
          <div class="grid grid-cols-3 gap-2 mb-3">
            <button class="amount-btn px-4 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-sm font-bold transition-colors" data-amount="20">
              R$ 20
            </button>
            <button class="amount-btn px-4 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-sm font-bold transition-colors" data-amount="50">
              R$ 50
            </button>
            <button class="amount-btn px-4 py-2 bg-card hover:bg-accent border border-border text-foreground rounded-lg text-sm font-bold transition-colors" data-amount="100">
              R$ 100
            </button>
          </div>
          <input
            type="number"
            id="brl-amount-input"
            class="w-full px-4 py-2 bg-card border border-border rounded-lg text-foreground"
            placeholder="Ou digite o valor em reais"
            step="1"
            min="20"
            max="1000"
          />
        </div>

        <div class="flex gap-2">
          <button id="btn-cancel-deposit" class="flex-1 px-4 py-3 bg-card hover:bg-accent text-foreground border border-border rounded-lg font-bold transition-colors">
            Cancelar
          </button>
          <button id="btn-create-pix" class="flex-1 px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold transition-all">
            Gerar PIX
          </button>
        </div>

        <div id="pix-qrcode-section" class="hidden space-y-3">
          <div class="p-4 bg-card border-2 border-primary rounded-lg">
            <p class="text-sm font-bold text-center mb-3">QR Code PIX</p>
            <div id="pix-qrcode-container" class="flex justify-center mb-3"></div>
            <div class="space-y-2">
              <p class="text-xs text-muted-foreground text-center">Ou copie o código PIX:</p>
              <div class="flex gap-2">
                <input
                  type="text"
                  id="pix-code-text"
                  readonly
                  class="flex-1 px-3 py-2 bg-muted border border-border rounded text-xs text-foreground font-mono"
                />
                <button id="btn-copy-pix" class="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded text-xs font-bold">
                  Copiar
                </button>
              </div>
            </div>
          </div>
        </div>

        <div id="payment-status" class="hidden p-3 rounded-lg text-sm"></div>
      </div>
    `

    this.bindEvents(wallet)
  },

  bindEvents(wallet) {
    const amountInput = document.getElementById("brl-amount-input")
    const btnCreate = document.getElementById("btn-create-pix")
    const btnCancel = document.getElementById("btn-cancel-deposit")
    const amountBtns = document.querySelectorAll(".amount-btn")

    amountBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        amountInput.value = btn.dataset.amount
      })
    })

    btnCancel.addEventListener("click", () => wallet.closeDepositModal())

    btnCreate.addEventListener("click", async () => {
      const amount = Number.parseFloat(amountInput.value)
      
      // Validação Mínima (ALTERADO PARA 20)
      if (!amount || amount < 20) {
        wallet.showPaymentStatus("Valor mínimo: R$ 20,00", "error")
        return
      }

      // Validação Máxima (MANTIDO 1000)
      if (amount > 1000) {
        wallet.showPaymentStatus("Máximo PIX: R$ 1.000,00. Acima disso, use Cripto.", "error")
        return
      }

      await this.createPixPayment(amount, wallet)
    })
  },

  async createPixPayment(amount, wallet) {
    const btnCreate = document.getElementById("btn-create-pix")
    const btnCancel = document.getElementById("btn-cancel-deposit")
    const qrcodeSection = document.getElementById("pix-qrcode-section")

    try {
      btnCreate.disabled = true
      btnCreate.textContent = "Gerando PIX..."

      wallet.showPaymentStatus("Gerando pagamento PIX...", "info")

      console.log("[v0] [PIX] Checking WebSocket connection...")
      if (window.WebSocketClient && window.WebSocketClient.ws) {
        const wsState = window.WebSocketClient.ws.readyState
        console.log("[v0] [PIX] WebSocket state:", wsState === 1 ? "OPEN" : `CLOSED (${wsState})`)

        if (wsState !== 1) {
          console.log("[v0] [PIX] WebSocket not connected, reconnecting...")
          window.WebSocketClient.connect()
        }
      } else {
        console.error("[v0] [PIX] WebSocket not initialized!")
      }

      console.log("[v0] [PIX] Registering deposit_confirmed listener...")
      if (window.WebSocketClient && window.WebSocketClient.on) {
        window.WebSocketClient.on("deposit_confirmed", (data) => {
          console.log("[v0] [PIX] deposit_confirmed event received in pix.js!")
          this.onDepositConfirmed(data)
        })
        console.log("[v0] [PIX] Listener registered successfully")
      } else {
        console.error("[v0] [PIX] WebSocketClient.on() method not available!")
      }

      const response = await fetch("/api/payment/velana/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Erro ao criar PIX")
      }

      console.log("[v0] [PIX] PIX created successfully:", data.payment)
      console.log("[v0] [PIX] Waiting for WebSocket deposit_confirmed event...")

      document.getElementById("pix-description").classList.add("hidden")
      document.getElementById("brl-amount-input").closest("div").classList.add("hidden")
      btnCreate.classList.add("hidden")
      btnCancel.classList.add("hidden")
      document.getElementById("payment-status").classList.add("hidden")

      qrcodeSection.classList.remove("hidden")

      const qrcodeContainer = document.getElementById("pix-qrcode-container")
      qrcodeContainer.innerHTML = ""

      if (data.payment.pixQrCode) {
        const img = document.createElement("img")
        img.src = data.payment.pixQrCode
        img.alt = "QR Code PIX"
        img.className = "w-48 h-48 mx-auto"
        qrcodeContainer.appendChild(img)
      }

      const pixCodeInput = document.getElementById("pix-code-text")
      if (pixCodeInput && data.payment.pixQrCodeText) {
        pixCodeInput.value = data.payment.pixQrCodeText
      }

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

      this.activeWallet = wallet
    } catch (error) {
      console.error("[v0] Erro ao criar PIX:", error)
      wallet.showPaymentStatus(`Erro: ${error.message}`, "error")
      btnCreate.disabled = false
      btnCreate.textContent = "Gerar PIX"
    }
  },

  onDepositConfirmed(data) {
    console.log("[v0] [PIX] ===== DEPOSIT CONFIRMED RECEIVED =====")
    console.log("[v0] [PIX] Data:", data)

    const qrcodeSection = document.getElementById("pix-qrcode-section")
    if (qrcodeSection && !qrcodeSection.classList.contains("hidden")) {
      console.log("[v0] [PIX] QR Code section is visible, showing success message")

      // Replace QR code section with success message
      qrcodeSection.innerHTML = `
        <div class="p-6 bg-green-500/10 border-2 border-green-500 rounded-lg text-center space-y-3">
          <div class="flex justify-center">
            <svg class="w-16 h-16 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <p class="text-lg font-bold text-green-500">Pagamento Confirmado!</p>
          <p class="text-sm text-foreground">R$ ${data.amount.toFixed(2)} creditados com sucesso</p>
          <p class="text-xs text-muted-foreground">O modal será fechado automaticamente...</p>
        </div>
      `

      // Auto-close modal after 3 seconds
      setTimeout(() => {
        console.log("[v0] [PIX] Auto-closing modal...")
        if (this.activeWallet && this.activeWallet.closeDepositModal) {
          this.activeWallet.closeDepositModal()
        }
        // Reload balances
        if (this.activeWallet && this.activeWallet.loadBalances) {
          this.activeWallet.loadBalances()
        }
      }, 3000)
    } else {
      console.log("[v0] [PIX] QR Code section not found or hidden")
    }
  },
}

window.PIX = PIX