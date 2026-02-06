const Historico = {
  currentCoin: null,
  transactions: [],
  isLoading: false,
  currentPage: 1,
  itemsPerPage: 4,

  /**
   * Abre o modal de histórico para a moeda selecionada
   * @param {Object} token - Token/moeda selecionada
   */
  async showModal(token) {
    if (!token) {
      console.error("[Historico] Token não fornecido")
      return
    }

    console.log("[v0] Historico.showModal called with token:", token)

    this.currentCoin = token
    this.transactions = []
    this.currentPage = 1

    const modal = document.getElementById("historico-modal")
    if (!modal) {
      console.error("[Historico] Modal #historico-modal não encontrado no DOM")
      return
    }

    console.log("[v0] Modal found, showing it...")

    // Exibir modal
    modal.classList.remove("hidden")
    modal.classList.add("flex")

    // Atualizar título do modal
    const titleEl = document.getElementById("historico-modal-title")
    if (titleEl) {
      const historyText = window.i18n ? window.i18n.t('historico.title') : 'Histórico'
      titleEl.textContent = `${historyText} - ${token.nome} (${token.simbolo})`
    }

    // Bind eventos de fechamento
    this.bindCloseEvents()

    // Carregar histórico
    await this.loadHistory()
  },

  /**
   * Renderiza o conteúdo do histórico
   */
  renderHistory() {
    const container = document.getElementById("historico-modal-content")
    if (!container) return

    const i18n = window.i18n
    const loadingText = i18n ? i18n.t('historico.loading') : 'Carregando histórico...'
    const emptyTitle = i18n ? i18n.t('historico.empty') : 'Nenhuma transação encontrada'
    const emptyDesc = i18n ? i18n.t('historico.emptyDesc') : 'Quando você fizer depósitos ou saques, eles aparecerão aqui.'

    // Estado de carregamento
    if (this.isLoading) {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center py-12">
          <div class="animate-spin rounded-full size-12 border-4 border-accent border-t-foreground mb-4"></div>
          <p class="text-sm text-muted-foreground">${loadingText}</p>
        </div>
      `
      return
    }

    // Estado vazio
    if (this.transactions.length === 0) {
      container.innerHTML = `
        <div class="flex flex-col items-center justify-center py-12">
          <svg class="size-16 text-muted-foreground/50 mb-4" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
          </svg>
          <p class="text-base font-semibold text-foreground mb-1">${emptyTitle}</p>
          <p class="text-sm text-muted-foreground">${emptyDesc}</p>
        </div>
      `
      return
    }
    this.currentCoin = null
    this.transactions = []
  },

  /**
   * Bind dos eventos de fechamento
   */
  bindCloseEvents() {
    const modal = document.getElementById("historico-modal")
    const closeBtn = document.getElementById("close-historico-modal")
    const cancelBtn = document.getElementById("cancel-historico")
    
    if (closeBtn) {
      closeBtn.onclick = (e) => {
        e.preventDefault()
        e.stopPropagation()
        this.closeModal()
      }
    }
    
    if (cancelBtn) {
      cancelBtn.onclick = (e) => {
        e.preventDefault()
        e.stopPropagation()
        this.closeModal()
      }
    }

    // Fechar ao clicar no backdrop
    if (modal) {
      modal.onclick = (e) => {
        if (e.target === modal) {
          this.closeModal()
        }
      }
    }
  },

  /**
   * Carrega o histórico de transações da API
   */
  async loadHistory() {
    if (!this.currentCoin) return

    this.isLoading = true
    this.renderLoading()

    try {
      const response = await fetch(`/api/wallet/history/${this.currentCoin.simbolo}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })

      if (!response.ok) {
        throw new Error("Erro ao carregar histórico")
      }

      const data = await response.json()
      this.transactions = data.transactions || []
      this.renderHistory()
    } catch (error) {
      console.error("[Historico] Erro ao carregar:", error)
      this.renderError(error.message)
    } finally {
      this.isLoading = false
    }
  },

  /**
   * Renderiza o estado de carregamento
   */
  renderLoading() {
    const content = document.getElementById("historico-modal-content")
    if (!content) return

    const loadingText = window.i18n ? window.i18n.t('historico.loading') : 'Carregando histórico...'

    content.innerHTML = `
      <div class="flex flex-col items-center justify-center py-12 space-y-3">
        <div class="size-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p class="text-sm text-muted-foreground">${loadingText}</p>
      </div>
    `
  },

  /**
   * Renderiza mensagem de erro
   * @param {String} message - Mensagem de erro
   */
  renderError(message) {
    const content = document.getElementById("historico-modal-content")
    if (!content) return

    const errorText = window.i18n ? window.i18n.t('historico.error') : 'Erro ao carregar histórico'

    content.innerHTML = `
      <div class="p-4 bg-destructive/10 border border-destructive rounded-lg">
        <div class="flex items-start gap-2">
          <svg class="size-5 text-destructive shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
          </svg>
          <div>
            <h3 class="text-sm font-bold text-destructive mb-1">${errorText}</h3>
            <p class="text-xs text-muted-foreground">${message}</p>
          </div>
        </div>
      </div>
    `
  },

  /**
   * Renderiza o histórico de transações
   */
  renderHistory() {
    const content = document.getElementById("historico-modal-content")
    if (!content) return

    // Se não houver transações
    if (this.transactions.length === 0) {
      const noTransactionsText = window.i18n ? window.i18n.t('historico.noTransactions') : 'Nenhuma transação encontrada'
      const noTransactionsDesc = window.i18n ? window.i18n.t('historico.noTransactionsDesc') : 'Você ainda não realizou depósitos ou saques nesta moeda.'

      content.innerHTML = `
        <div class="flex flex-col items-center justify-center py-12 space-y-3">
          <div class="size-16 rounded-full bg-muted flex items-center justify-center">
            <svg class="size-8 text-muted-foreground" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
          </div>
          <div class="text-center">
            <h3 class="text-sm font-bold text-foreground mb-1">${noTransactionsText}</h3>
            <p class="text-xs text-muted-foreground">${noTransactionsDesc}</p>
          </div>
        </div>
      `
      return
    }

    // Calcular paginação
    const totalPages = Math.ceil(this.transactions.length / this.itemsPerPage)
    const startIndex = (this.currentPage - 1) * this.itemsPerPage
    const endIndex = startIndex + this.itemsPerPage
    const paginatedTransactions = this.transactions.slice(startIndex, endIndex)

    // Renderizar lista de transações
    const depositText = window.i18n ? window.i18n.t('historico.deposit') : 'Depósito'
    const withdrawText = window.i18n ? window.i18n.t('historico.withdraw') : 'Saque'
    const statusPending = window.i18n ? window.i18n.t('historico.statusPending') : 'Pendente'
    const statusCompleted = window.i18n ? window.i18n.t('historico.statusCompleted') : 'Concluído'
    const statusFailed = window.i18n ? window.i18n.t('historico.statusFailed') : 'Falhou'
    const statusCancelled = window.i18n ? window.i18n.t('historico.statusCancelled') : 'Cancelado'

    const transactionsHtml = paginatedTransactions.map((tx) => {
      const isDeposit = tx.type === 'deposit' || tx.tipo === 'deposito'
      const typeText = isDeposit ? depositText : withdrawText
      const typeColor = isDeposit ? 'text-green-600' : 'text-red-600'
      const typeIcon = isDeposit 
        ? '<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m0 0l-4-4m4 4l4-4"></path>' 
        : '<path stroke-linecap="round" stroke-linejoin="round" d="M12 20V4m0 0l4 4m-4-4l-4 4"></path>'

      // Status (mapear 'confirmed' para 'completed')
      const txStatus = (tx.status || '').toLowerCase()
      let statusText = statusPending
      let statusColor = 'text-yellow-600 bg-yellow-500/10 border-yellow-500/30'
      
      if (txStatus === 'completed' || txStatus === 'concluido' || txStatus === 'confirmed') {
        statusText = statusCompleted
        statusColor = 'text-green-600 bg-green-500/10 border-green-500/30'
      } else if (txStatus === 'failed' || txStatus === 'falhou' || txStatus === 'error') {
        statusText = statusFailed
        statusColor = 'text-red-600 bg-red-500/10 border-red-500/30'
      } else if (txStatus === 'cancelled' || txStatus === 'cancelado') {
        statusText = statusCancelled
        statusColor = 'text-gray-600 bg-gray-500/10 border-gray-500/30'
      }

      // Formatar valor
      const amount = Number.parseFloat(tx.amount || tx.valor || 0)
      const formattedAmount = this.formatAmount(amount, this.currentCoin.simbolo)

      // Formatar data
      const date = new Date(tx.created_at || tx.data_criacao)
      const formattedDate = this.formatDate(date)

      return `
        <div class="p-3 md:p-4 border border-border rounded-lg bg-card hover:bg-accent/30 transition-colors">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-start gap-3 flex-1 min-w-0">
              <div class="size-10 md:size-12 rounded-full bg-accent border border-border flex items-center justify-center shrink-0">
                <svg class="size-5 md:size-6 ${typeColor}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  ${typeIcon}
                </svg>
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1 flex-wrap">
                  <h4 class="text-sm md:text-base font-semibold text-foreground">${typeText}</h4>
                  <span class="px-2.5 py-1 rounded-full text-[11px] md:text-xs font-semibold ${statusColor} border whitespace-nowrap">
                    ${statusText}
                  </span>
                </div>
                <p class="text-xs md:text-sm text-muted-foreground mb-1">${formattedDate}</p>
                ${tx.hash || tx.tx_hash ? `<p class="text-[10px] md:text-xs text-muted-foreground/80 font-mono truncate" title="${tx.hash || tx.tx_hash}">Hash: ${(tx.hash || tx.tx_hash).substring(0, 20)}...</p>` : ''}
              </div>
            </div>
            <div class="text-right shrink-0">
              <p class="text-base md:text-lg font-bold ${typeColor} whitespace-nowrap">${isDeposit ? '+' : '-'}${formattedAmount}</p>
              <p class="text-xs md:text-sm text-muted-foreground font-medium">${this.currentCoin.simbolo}</p>
            </div>
          </div>
        </div>
      `
    }).join('')

    // Renderizar controles de paginação
    const paginationHtml = totalPages > 1 ? this.renderPagination(totalPages) : ''

    content.innerHTML = `
      <div class="space-y-3">
        <div class="space-y-2">
          ${transactionsHtml}
        </div>
        ${paginationHtml}
      </div>
    `
  },

  /**
   * Renderiza os controles de paginação
   * @param {Number} totalPages - Total de páginas
   * @returns {String} HTML dos controles de paginação
   */
  renderPagination(totalPages) {
    const pages = []
    const maxVisiblePages = 5
    
    let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2))
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)
    
    // Ajustar se estivermos no final
    if (endPage - startPage < maxVisiblePages - 1) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1)
    }

    // Botão anterior
    const prevDisabled = this.currentPage === 1
    pages.push(`
      <button 
        onclick="window.Historico.goToPage(${this.currentPage - 1})"
        class="px-3 py-2 rounded-md border border-border bg-card hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        ${prevDisabled ? 'disabled' : ''}
      >
        <svg class="size-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M15 19l-7-7 7-7"></path>
        </svg>
      </button>
    `)

    // Primeira página
    if (startPage > 1) {
      pages.push(`
        <button 
          onclick="window.Historico.goToPage(1)"
          class="px-3 py-2 rounded-md border border-border bg-card hover:bg-accent transition-colors text-sm font-medium"
        >
          1
        </button>
      `)
      if (startPage > 2) {
        pages.push(`<span class="px-2 text-muted-foreground">...</span>`)
      }
    }

    // Páginas numeradas
    for (let i = startPage; i <= endPage; i++) {
      const isActive = i === this.currentPage
      pages.push(`
        <button 
          onclick="window.Historico.goToPage(${i})"
          class="px-3 py-2 rounded-md border transition-colors text-sm font-medium ${
            isActive 
              ? 'border-primary bg-primary text-primary-foreground' 
              : 'border-border bg-card hover:bg-accent'
          }"
        >
          ${i}
        </button>
      `)
    }

    // Última página
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        pages.push(`<span class="px-2 text-muted-foreground">...</span>`)
      }
      pages.push(`
        <button 
          onclick="window.Historico.goToPage(${totalPages})"
          class="px-3 py-2 rounded-md border border-border bg-card hover:bg-accent transition-colors text-sm font-medium"
        >
          ${totalPages}
        </button>
      `)
    }

    // Botão próximo
    const nextDisabled = this.currentPage === totalPages
    pages.push(`
      <button 
        onclick="window.Historico.goToPage(${this.currentPage + 1})"
        class="px-3 py-2 rounded-md border border-border bg-card hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        ${nextDisabled ? 'disabled' : ''}
      >
        <svg class="size-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M9 5l7 7-7 7"></path>
        </svg>
      </button>
    `)

    return `
      <div class="flex items-center justify-center gap-1 pt-3 border-t border-border">
        ${pages.join('')}
      </div>
    `
  },

  /**
   * Navega para uma página específica
   * @param {Number} page - Número da página
   */
  goToPage(page) {
    const totalPages = Math.ceil(this.transactions.length / this.itemsPerPage)
    if (page < 1 || page > totalPages) return
    
    this.currentPage = page
    this.renderHistory()
  },

  /**
   * Formata o valor da transação
   * @param {Number} value - Valor a ser formatado
   * @param {String} symbol - Símbolo da moeda
   * @returns {String} Valor formatado
   */
  formatAmount(value, symbol) {
    const num = Number.parseFloat(value || 0)
    const upperSymbol = (symbol || "").toUpperCase()

    if (upperSymbol === "BRL") {
      return num.toFixed(2)
    }

    if (upperSymbol === "MRN" || upperSymbol === "USDT" || upperSymbol === "USDC") {
      return num.toFixed(8)
    }

    return num.toFixed(8)
  },

  /**
   * Formata a data da transação
   * @param {Date} date - Data a ser formatada
   * @returns {String} Data formatada
   */
  formatDate(date) {
    if (!date || isNaN(date.getTime())) {
      return '-'
    }

    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    // Textos de tempo
    const justNowText = window.i18n ? window.i18n.t('historico.justNow') : 'Agora mesmo'
    const minutesAgoText = window.i18n ? window.i18n.t('historico.minutesAgo') : 'min atrás'
    const hoursAgoText = window.i18n ? window.i18n.t('historico.hoursAgo') : 'h atrás'
    const daysAgoText = window.i18n ? window.i18n.t('historico.daysAgo') : 'd atrás'

    if (diffMins < 1) {
      return justNowText
    } else if (diffMins < 60) {
      return `${diffMins} ${minutesAgoText}`
    } else if (diffHours < 24) {
      return `${diffHours} ${hoursAgoText}`
    } else if (diffDays < 7) {
      return `${diffDays} ${daysAgoText}`
    } else {
      // Formatar data completa
      const day = String(date.getDate()).padStart(2, '0')
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const year = date.getFullYear()
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      
      return `${day}/${month}/${year} ${hours}:${minutes}`
    }
  },

  /**
   * Fecha o modal
   */
  closeModal() {
    const modal = document.getElementById("historico-modal")
    if (modal) {
      modal.classList.add("hidden")
    }
    
    // Limpar dados
    this.transactions = []
    this.currentPage = 1
    this.currentCoin = null
  },

  /**
   * Atualiza a lista de transações (útil para refresh)
   */
  async refresh() {
    if (this.currentCoin) {
      await this.loadHistory()
    }
  },
}

// Exportar para uso global
if (typeof window !== 'undefined') {
  window.Historico = Historico
}
