// Sistema de mineração em tempo real
var Mining = {
  taxaPorSegundo: {},
  saldosLocais: {},
  intervaloVisual: null,
  intervaloSync: null,

  init: function () {
    // Buscar status inicial
    this.fetchStatus()

    // Atualizar visualmente a cada 30 segundos (reduzido de 1s para melhor performance)
    this.intervaloVisual = setInterval(this.atualizarVisual.bind(this), 30000)

    // Sincronizar com banco a cada 30 segundos
    this.intervaloSync = setInterval(this.sincronizar.bind(this), 30000)

    window.addEventListener("beforeunload", this.sincronizarBeacon.bind(this))
    window.addEventListener("pagehide", this.sincronizarBeacon.bind(this))
  },

  recarregarTaxas: function () {
    
    this.sincronizar().then(() => {
      this.fetchStatus()
    })
  },

  fetchStatus: function () {
    
    return fetch("/api/mining/status")
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          this.taxaPorSegundo = data.taxaPorSegundo || {}

          if (window.saldosAtuais) {
            for (var simbolo in this.taxaPorSegundo) {
              var chave = "saldo_" + simbolo.toLowerCase()
              if (typeof this.saldosLocais[simbolo.toLowerCase()] === "undefined") {
                this.saldosLocais[simbolo.toLowerCase()] = Number.parseFloat(window.saldosAtuais[chave]) || 0
              }
            }
          }
        }
      })
  },

  atualizarVisual: function () {
    for (var simbolo in this.taxaPorSegundo) {
      var taxa = this.taxaPorSegundo[simbolo]
      var simboloLower = simbolo.toLowerCase()

      // Inicializar saldo local se não existir
      if (typeof this.saldosLocais[simboloLower] === "undefined") {
        var elemento = document.querySelector('[data-coin="' + simboloLower + '"] .coin-value')
        if (elemento) {
          this.saldosLocais[simboloLower] = Number.parseFloat(elemento.dataset.raw) || 0
        } else {
          this.saldosLocais[simboloLower] = 0
        }
      }

      // Adicionar taxa ao saldo local (multiplicado por 30 pois agora atualiza a cada 30s)
      this.saldosLocais[simboloLower] += taxa * 30

      // Atualizar display
      var elementoDisplay = document.querySelector('[data-coin="' + simboloLower + '"] .coin-value')
      if (elementoDisplay) {
        elementoDisplay.textContent = this.formatarSaldo(this.saldosLocais[simboloLower])
        elementoDisplay.dataset.raw = this.saldosLocais[simboloLower]
      }
    }
  },

  formatarSaldo: (valor) => {
    var num = Number.parseFloat(valor) || 0
    if (num === 0) return "0.00"
    if (num < 0.00001) return num.toFixed(8)
    if (num < 1) return num.toFixed(6)
    if (num < 1000) return num.toFixed(4)
    return num.toLocaleString("en-US", { maximumFractionDigits: 2 })
  },

  sincronizar: function () {
    
    return fetch("/api/mining/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ saldos: this.saldosLocais }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.saldosAtualizados) {
          // Atualiza window.saldosAtuais com os valores salvos no banco
          window.saldosAtuais = data.saldosAtualizados
        }
        return data
      })
  },

  sincronizarBeacon: function () {
    var dados = JSON.stringify({ saldos: this.saldosLocais })
    navigator.sendBeacon("/api/mining/sync", new Blob([dados], { type: "application/json" }))
  },
}

// Expõe globalmente
window.Mining = Mining
