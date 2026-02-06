// WebSocket Client para atualização em tempo real
const WebSocketClient = {
  ws: null,
  userId: null,
  callbacks: {},
  reconnectAttempts: 0,
  maxReconnectAttempts: 5,

  init(userId) {
    this.userId = userId
    this.connect()
  },

  connect() {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
    const wsUrl = `${protocol}//${window.location.host}`

    this.ws = new WebSocket(wsUrl)
    window.ws = this.ws

    this.ws.onopen = () => {
      console.log("[WS] Conectado ao servidor")
      this.reconnectAttempts = 0
      // Registrar usuário
      this.ws.send(JSON.stringify({ type: "register", userId: this.userId }))
    }

    this.ws.onmessage = (event) => {
      try {
        const { event: eventName, data } = JSON.parse(event.data)

        // Chamar callbacks registrados
        if (this.callbacks[eventName]) {
          this.callbacks[eventName].forEach((cb) => cb(data))
        }

        if (eventName === "initial_state" && data) {
          this.handleInitialState(data)
        }
        if (eventName === "mining_tick" && data) {
          this.handleMiningTick(data)
        }
        if (eventName === "mining_saved" && data) {
          this.handleMiningSaved(data)
        }
        if (eventName === "gas_updated" && data) {
          this.handleGasUpdate(data)
        }
        if (eventName === "mining_refresh" && data) {
          this.handleMiningRefresh(data)
        }
        if (eventName === "energy_updated" && data) {
          this.handleEnergyUpdate(data)
        }
        if (eventName === "temperature_updated" && data) {
          this.handleTemperatureUpdate(data)
        }
        if (eventName === "mining_paused" && data) {
          this.handleMiningPaused(data)
        }
        if (eventName === "tier_updated" && data) {
          this.handleTierUpdate(data)
        }
        if (eventName === "saldos_updated" && data) {
          this.handleSaldosUpdate(data)
        }
        if (eventName === "inventario_updated" && data) {
          this.handleInventarioUpdate(data)
        }
        if (eventName === "new_system_notification" && data) {
          this.handleNewSystemNotification(data)
        }
        if (eventName === "ranking_updated" && data) {
          this.handleRankingUpdate(data)
        }
      } catch (e) {
        console.error("[WS] Erro ao processar mensagem:", e)
      }
    }

    this.ws.onclose = () => {
      console.log("[WS] Desconectado")
      this.tryReconnect()
    }

    this.ws.onerror = (error) => {
      console.error("[WS] Erro:", error)
    }
  },

  handleInitialState(data) {
    console.log("[WS] Estado inicial recebido do servidor")
    console.log("[v0] Initial saldosTotais:", data.saldosTotais)

    if (window.isSpyMode) {
      console.log("[WS] Spy mode ativo - ignorando initial_state para stats")
      // Atualizar apenas saldos
      if (data.saldosTotais && window.atualizarSaldosDoServidor) {
        window.atualizarSaldosDoServidor(data.saldosTotais)
      }
      return
    }

    // Atualiza UI de mineração
    if (window.updateUIFromServer) {
      window.updateUIFromServer(data)
    }

    if (data.saldosTotais && window.atualizarSaldosDoServidor) {
      window.atualizarSaldosDoServidor(data.saldosTotais)
    }
  },

  handleMiningTick(data) {
    console.log("[v0] Mining tick saldosTotais:", data.saldosTotais)

    if (window.isSpyMode) {
      console.log("[WS] Spy mode ativo - ignorando mining_tick para stats")
      // Atualizar apenas saldos
      if (data.saldosTotais && window.atualizarSaldosDoServidor) {
        window.atualizarSaldosDoServidor(data.saldosTotais)
      }
      return
    }

    // Atualiza UI de mineração
    if (window.updateUIFromServer) {
      window.updateUIFromServer(data)
    }

    if (data.saldosTotais && window.atualizarSaldosDoServidor) {
      window.atualizarSaldosDoServidor(data.saldosTotais)
    }

    // Atualizar tier apenas se NÃO estiver em spy mode
    if (data.tier && window.TierSystem && window.TierSystem.updateTierFromServer && !window.isSpyMode) {
      window.TierSystem.updateTierFromServer(data.tier)
    }
  },

  handleMiningSaved(data) {
    console.log("[WS] Mineração salva no banco")
    // Opcional: atualizar UI com confirmação visual
  },

  handleMiningRefresh(data) {
    console.log("[v0] Mining refresh recebido:", data)
    console.log("[v0] Temperatura:", data.temperatura, "Eficiencia:", data.eficiencia, "GHS:", data.hashrateTotal)

    if (window.isSpyMode) {
      console.log("[WS] Spy mode ativo - ignorando mining_refresh")
      return
    }

    if (window.updateUIFromServer) {
      // Garantir que todos os valores sejam atualizados
      window.updateUIFromServer({
        temperatura: data.temperatura,
        eficiencia: data.eficiencia,
        energia: data.energia,
        energia_percent: data.energia_percent,
        hashrateTotal: data.hashrateTotal,
        hashrateEfetivo: data.hashrateEfetivo,
        mineracaoPorMoeda: data.mineracaoPorMoeda,
      })
    }

    // Atualizar energia se veio no refresh
    if (data.energia !== undefined && data.energia_percent !== undefined) {
      const energyTextEl = document.getElementById("energy-percent")
      if (energyTextEl) {
        energyTextEl.textContent = `${Math.round(data.energia_percent)}%`
        if (data.energia_percent <= 20) {
          energyTextEl.className = "text-sm font-bold text-red-400 font-mono tracking-tight"
        } else {
          energyTextEl.className = "text-sm font-bold text-green-400 font-mono tracking-tight"
        }
      }

      const energyBarEl = document.getElementById("energy-bar")
      if (energyBarEl && window.updateEnergyBar) {
        window.updateEnergyBar(energyBarEl, data.energia_percent)
      }
    }

    // Atualiza saldos se vier
    if (data.saldosTotais && window.atualizarSaldosDoServidor) {
      window.atualizarSaldosDoServidor(data.saldosTotais)
    }
  },

  handleGasUpdate(data) {
    if (!data.ares_condicionados) return

    // Atualizar cards de A/C
    data.ares_condicionados.forEach((ar) => {
      const gasAtualEl = document.getElementById(`ac-gas-atual-${ar.id}`)
      const gasBarEl = document.getElementById(`ac-gas-bar-${ar.id}`)
      const acCardEl = document.getElementById(`ac-card-${ar.id}`)

      if (gasAtualEl) gasAtualEl.textContent = Math.round(ar.gas_atual)

      if (gasBarEl) {
        const percent = (ar.gas_atual / ar.gas_max) * 100
        const filledSegments = Math.round((percent / 100) * 5)
        const colorClass =
          percent > 50 ? "bg-cyan-500" : percent > 30 ? "bg-yellow-500" : percent > 10 ? "bg-orange-500" : "bg-red-500"

        const segments = gasBarEl.getElementsByClassName("segment")
        Array.from(segments).forEach((segment, index) => {
          segment.className =
            index < filledSegments ? `h-2 w-2 ${colorClass} rounded-sm` : "h-2 w-2 bg-muted rounded-sm"
        })
      }

      if (acCardEl) {
        if (!ar.funcionando) {
          acCardEl.className = "flex items-center gap-2 bg-card border border-red-500/50 rounded px-3 py-1.5 opacity-50"
        } else {
          const gasPercent = (ar.gas_atual / ar.gas_max) * 100
          const borderColor = gasPercent <= 30 ? "border-yellow-500/50" : "border-cyan-500/50"
          acCardEl.className = `flex items-center gap-2 bg-card border ${borderColor} rounded px-3 py-1.5`
        }
      }
    })
  },

  handleEnergyUpdate(data) {
    console.log("[v0] [WS] Evento energy_updated recebido:", data)

    if (window.isSpyMode) {
      console.log("[v0] [WS] Spy mode ativo - ignorando energy_updated")
      return
    }

    const energyPercent = data.energia_percent || 0
    const energyValue = data.energia || 0

    console.log(`[v0] [WS] Atualizando energia: ${energyValue.toFixed(2)} (${energyPercent.toFixed(1)}%)`)

    const energyTextEl = document.getElementById("energy-percent")
    if (energyTextEl) {
      energyTextEl.textContent = `${Math.round(energyPercent)}%`
      if (energyPercent <= 20) {
        energyTextEl.className = "text-sm font-bold text-red-400 font-mono tracking-tight"
      } else {
        energyTextEl.className = "text-sm font-bold text-green-400 font-mono tracking-tight"
      }
      console.log("[v0] [WS] Texto de energia atualizado")
    }
  },

  handleTemperatureUpdate(data) {
    console.log("[v0] [WS] Evento temperature_updated recebido:", data)

    if (window.isSpyMode) {
      console.log("[v0] [WS] Spy mode ativo - BLOQUEANDO temperature_updated do WebSocket")
      return
    }

    const temperatura = data.temperatura || 0
    const eficiencia = data.eficiencia || 0

    console.log(`[v0] [WS] Atualizando temperatura: ${temperatura}°C (eficiência ${eficiencia.toFixed(1)}%)`)

    // Atualizar texto da temperatura
    const tempTextEl = document.getElementById("temperature")
    if (tempTextEl) {
      tempTextEl.textContent = `${temperatura}°C`
      if (temperatura >= 30) {
        tempTextEl.className = "text-sm font-bold text-red-400"
      } else if (temperatura >= 25) {
        tempTextEl.className = "text-sm font-bold text-yellow-400"
      } else {
        tempTextEl.className = "text-sm font-bold text-green-400"
      }
      console.log("[v0] [WS] Texto de temperatura atualizado")
    } else {
      console.log("[v0] [WS] ERRO: elemento de texto de temperatura não encontrado")
    }

    const coolingIcon = document.getElementById("cooling-icon")
    if (coolingIcon) {
      if (temperatura >= 30) {
        coolingIcon.className = "size-5 text-red-500"
      } else if (temperatura >= 25) {
        coolingIcon.className = "size-5 text-yellow-500"
      } else {
        coolingIcon.className = "size-5 text-green-500"
      }
    }

    // Atualizar barra de temperatura/cooling
    const coolingBarEl = document.getElementById("cooling-bar")
    if (coolingBarEl && window.updateCoolingBar) {
      console.log("[v0] [WS] Chamando updateCoolingBar com temperatura:", temperatura)
      window.updateCoolingBar(coolingBarEl, temperatura)
    }
  },

  handleMiningPaused(data) {
    console.log("[WS] Mineração pausada:", data)

    if (window.isSpyMode) {
      console.log("[WS] Spy mode ativo - ignorando mining_paused")
      return
    }

    // Mostrar notificação
    if (window.showNotification) {
      window.showNotification(data.message || "Mineração pausada", "warning")
    } else {
      alert(data.message || "Mineração pausada")
    }
  },

  handleTierUpdate(data) {
    console.log("[v0] [WS] Evento tier_updated recebido:", data)

    if (window.isSpyMode) {
      console.log("[v0] [WS] Spy mode ativo - ignorando tier_updated")
      return
    }

    // Atualizar tier no TierSystem
    if (window.TierSystem && window.TierSystem.updateTierFromServer) {
      window.TierSystem.updateTierFromServer(data)
    } else {
      console.log("[v0] [WS] TierSystem não disponível, recarregando tier...")
      if (window.TierSystem && window.TierSystem.carregarTier) {
        window.TierSystem.carregarTier()
      }
    }
  },

  handleSaldosUpdate(data) {
    console.log("[v0] [WS] Evento saldos_updated recebido - saldos salvos no banco")

    if (window.isSpyMode) {
      console.log("[v0] [WS] Spy mode ativo - ignorando saldos_updated")
      return
    }

    // Atualizar saldos no frontend com os valores reais do banco
    if (window.CoinBalances && window.CoinBalances.carregarDoBanco) {
      window.CoinBalances.carregarDoBanco(data)
      console.log("[v0] [WS] Saldos atualizados do banco de dados")
    }
  },

  handleInventarioUpdate(data) {
    console.log("[v0] [WS] Evento inventario_updated recebido:", data.action)

    if (data.action === "item_used") {
      console.log("[v0] [WS] Item foi usado/consumido, recarregando inventário...")
      if (window.reloadInventario) {
        window.reloadInventario()
      }
    }
  },

  handleNewSystemNotification(data) {
    console.log("[v0] [WS] Nova notificação do sistema:", data)
    
    // Adicionar notificação ao array se estiver na aba sistema
    if (window.addSystemNotification) {
      window.addSystemNotification(data)
    }
  },

  handleRankingUpdate(data) {
    console.log("[WS] ranking_updated recebido")
    
    // Verificar se o container do ranking existe no DOM
    const container = document.getElementById("ranking-mineracao-container")
    if (!container) {
      console.log("[WS] Container do ranking nao existe, ignorando update")
      return
    }
    
    if (window.Ranking && typeof window.Ranking.loadMiningRanking === "function") {
      window.Ranking.loadMiningRanking()
    }
  },

  tryReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      console.log(`[WS] Tentando reconectar... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
      setTimeout(() => this.connect(), 2000 * this.reconnectAttempts)
    }
  },

  on(event, callback) {
    if (!this.callbacks[event]) {
      this.callbacks[event] = []
    }
    this.callbacks[event].push(callback)
  },

  off(event, callback) {
    if (this.callbacks[event]) {
      this.callbacks[event] = this.callbacks[event].filter((cb) => cb !== callback)
    }
  },
}

// Expor globalmente
window.WebSocketClient = WebSocketClient
