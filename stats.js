// Funções relacionadas às estatísticas do usuário
let baseHashrateTotal = 0
let baseHashrateEfetivo = 0
let aresCondicionados = []
let flickerInterval = null
let mineracaoPorMoeda = {}
const saldosAcumulados = {} // Saldos do banco + pendentes

window.latestMiningData = null
window.isSpyMode = false // Adicionado para suporte ao modo espião
window.spyUserId = null // Adicionado para suporte ao modo espião

function stopHashrateFlicker() {
  if (flickerInterval) {
    clearInterval(flickerInterval)
    flickerInterval = null
  }
}

function startHashrateFlicker() {
  if (flickerInterval) clearInterval(flickerInterval)

  flickerInterval = setInterval(() => {
    const hashrateEl = document.getElementById("hashrate")
    const hashrateEfetivoEl = document.getElementById("hashrate-efetivo")

    if (hashrateEl && baseHashrateTotal > 0) {
      const variation = (Math.random() - 0.5) * (baseHashrateTotal * 0.01)
      hashrateEl.textContent = (baseHashrateTotal + variation).toFixed(2)
    }

    if (hashrateEfetivoEl && baseHashrateEfetivo > 0) {
      const variation = (Math.random() - 0.5) * (baseHashrateEfetivo * 0.02)
      hashrateEfetivoEl.textContent = (baseHashrateEfetivo + variation).toFixed(2)
    }
  }, 500) // Atualiza a cada 500ms
}

function renderAresCondicionados(ares) {
  const container = document.getElementById("ares-container")
  if (!container) return

  if (!ares || ares.length === 0) {
    container.innerHTML = `
      <div class="flex items-center gap-2 bg-card border border-border rounded px-3 py-1.5 opacity-50">
        <svg class="size-4 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 3v18M5.5 8.5c2-2 4.5-2.5 6.5-2.5s4.5.5 6.5 2.5M7 12c1.5-1.5 3.5-2 5-2s3.5.5 5 2M8.5 15.5c1-1 2.5-1.5 3.5-1.5s2.5.5 3.5 1.5"/>
        </svg>
        <span class="text-xs text-muted-foreground">Sem A/C</span>
      </div>
    `
    return
  }

  container.innerHTML = ares
    .map((ar) => {
      const gasPercent = (ar.gas_atual / ar.gas_max) * 100
      let borderColor = "border-cyan-500/50"
      let textColor = "text-cyan-400"
      let statusText = ""

      if (!ar.funcionando || ar.gas_atual <= 0) {
        borderColor = "border-red-500/50"
        textColor = "text-red-400"
        statusText = `<span class="text-[8px] text-red-400 uppercase">SEM GÁS</span>`
      } else if (gasPercent <= 30) {
        borderColor = "border-yellow-500/50"
        textColor = "text-yellow-400"
      }

      return `
      <div id="ac-card-${ar.id}" class="flex items-center gap-2 bg-card border ${borderColor} rounded px-3 py-1.5 ${!ar.funcionando ? "opacity-60" : ""}">
        <svg class="size-4 ${textColor}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 3v18M5.5 8.5c2-2 4.5-2.5 6.5-2.5s4.5.5 6.5 2.5M7 12c1.5-1.5 3.5-2 5-2s3.5.5 5 2M8.5 15.5c1-1 2.5-1.5 3.5-1.5s2.5.5 3.5 1.5"/>
        </svg>
        <div class="flex flex-col">
          <div class="flex items-center gap-1">
            <span class="text-xs text-muted-foreground uppercase leading-none">A/C</span>
            ${statusText}
          </div>
          <div class="flex items-center gap-1">
            <span class="text-sm font-bold ${textColor}" id="ac-gas-atual-${ar.id}">${Math.round(ar.gas_atual)}</span>
            <span class="text-[10px] text-muted-foreground">/</span>
            <span class="text-xs text-muted-foreground">${Math.round(ar.gas_max)}</span>
          </div>
        </div>
        <!-- Resfriamento -->
        <div class="flex flex-col items-center ml-1">
          <span class="text-[10px] text-muted-foreground">Resf.</span>
          <span class="text-xs font-bold ${ar.funcionando ? "text-cyan-400" : "text-red-400"}">${ar.funcionando ? ar.resfriamento : 0}°</span>
        </div>
        <!-- Mini barra de gás -->
        <div class="flex gap-0.5" id="ac-gas-bar-${ar.id}">
          ${Array(5)
            .fill(0)
            .map((_, i) => {
              const filled = i < Math.round((gasPercent / 100) * 5)
              const color =
                gasPercent > 50
                  ? "bg-cyan-500"
                  : gasPercent > 30
                    ? "bg-yellow-500"
                    : gasPercent > 10
                      ? "bg-orange-500"
                      : "bg-red-500"
              return `<div class="h-2 w-2 ${filled ? color : "bg-muted"} rounded-sm"></div>`
            })
            .join("")}
        </div>
      </div>
    `
    })
    .join("")
}

function renderMineracaoPorMoeda(mineracao) {
  const container = document.getElementById("mineracao-container")
  if (!container) return

  if (!mineracao || Object.keys(mineracao).length === 0) {
    container.innerHTML = `
      <div class="flex items-center gap-2 bg-card border border-border rounded px-3 py-1.5 opacity-50">
        <svg class="size-4 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/>
          <path d="M12 6v6l4 2"/>
        </svg>
        <span class="text-xs text-muted-foreground">Nenhuma moeda sendo minerada</span>
      </div>
    `
    return
  }

  container.innerHTML = Object.values(mineracao)
    .map((moeda) => {
      const ganhoPorHora = moeda.ganhoPorHora
      let ganhoFormatado
      if (ganhoPorHora >= 1) {
        ganhoFormatado = ganhoPorHora.toFixed(4).replace(/0+$/, "").replace(/\.$/, "")
      } else if (ganhoPorHora >= 0.0001) {
        ganhoFormatado = ganhoPorHora.toFixed(8).replace(/0+$/, "").replace(/\.$/, "")
      } else {
        ganhoFormatado = ganhoPorHora.toFixed(12).replace(/0+$/, "").replace(/\.$/, "")
      }

      return `
      <div class="flex items-center gap-2 bg-card border border-yellow-500/30 rounded px-3 py-1.5">
        <img src="/${moeda.icone}" alt="${moeda.simbolo}" class="size-5" onerror="this.style.display='none'">
        <div class="flex flex-col">
          <span class="text-xs text-muted-foreground uppercase leading-none">${moeda.simbolo}</span>
          <div class="flex items-center gap-1">
            <span class="text-sm font-bold text-yellow-400" id="mineracao-${moeda.simbolo.toLowerCase()}">${ganhoFormatado}</span>
            <span class="text-[10px] text-muted-foreground">/hora</span>
          </div>
        </div>
        <div class="flex flex-col items-center ml-1">
          <span class="text-[10px] text-muted-foreground">Placas</span>
          <span class="text-xs font-bold text-blue-400">${moeda.placas}</span>
        </div>
      </div>
    `
    })
    .join("")
}

function updateUIFromServer(data) {
  window.latestMiningData = { ...data }

  if (data.temperatura !== undefined) {
    const temperatureEl = document.getElementById("temperature")
    const coolingIcon = document.getElementById("cooling-icon")
    const coolingBar = document.getElementById("cooling-bar")

    if (temperatureEl) {
      const temp = data.temperatura
      temperatureEl.textContent = `${temp}°C`

      if (temp >= 30) {
        temperatureEl.className = "text-sm font-bold text-red-400"
        if (coolingIcon) coolingIcon.className = "size-5 text-red-500"
      } else if (temp >= 25) {
        temperatureEl.className = "text-sm font-bold text-yellow-400"
        if (coolingIcon) coolingIcon.className = "size-5 text-yellow-500"
      } else {
        temperatureEl.className = "text-sm font-bold text-green-400"
        if (coolingIcon) coolingIcon.className = "size-5 text-green-500"
      }

      if (coolingBar) updateCoolingBar(coolingBar, temp)
    }
  }

  if (data.energia !== undefined || data.energia_percent !== undefined) {
    const energyPercent = document.getElementById("energy-percent")
    const energyBar = document.getElementById("energy-bar")

    const energyPercentValue = data.energia_percent || 0

    if (energyPercent) {
      energyPercent.textContent = `${energyPercentValue}%`

      if (energyPercentValue <= 20) {
        energyPercent.className = "text-sm font-bold text-red-400 font-mono tracking-tight"
      } else {
        energyPercent.className = "text-sm font-bold text-green-400 font-mono tracking-tight"
      }
    }
  }

  if (data.eficiencia !== undefined) {
    const eficienciaPercent = document.getElementById("eficiencia-percent")
    if (eficienciaPercent) {
      eficienciaPercent.textContent = `${data.eficiencia}%`
      if (data.eficiencia >= 100) {
        eficienciaPercent.className = "text-xs font-bold text-green-400"
      } else if (data.eficiencia >= 70) {
        eficienciaPercent.className = "text-xs font-bold text-yellow-400"
      } else if (data.eficiencia >= 40) {
        eficienciaPercent.className = "text-xs font-bold text-orange-400"
      } else {
        eficienciaPercent.className = "text-xs font-bold text-red-400"
      }
    }
  }

  if (data.hashrateTotal !== undefined) {
    baseHashrateTotal = data.hashrateTotal
    baseHashrateEfetivo = data.hashrateEfetivo || data.hashrateTotal
    const hashrate = document.getElementById("hashrate")
    const hashrateEfetivoEl = document.getElementById("hashrate-efetivo")
    if (hashrate) hashrate.textContent = baseHashrateTotal.toFixed(2)
    if (hashrateEfetivoEl) hashrateEfetivoEl.textContent = baseHashrateEfetivo.toFixed(2)
    startHashrateFlicker()
  }

  if (data.mineracaoPorMoeda) {
    mineracaoPorMoeda = data.mineracaoPorMoeda
    renderMineracaoPorMoeda(mineracaoPorMoeda)
  }
}

async function loadUserStats() {
  try {
    const targetUserId = window.isSpyMode && window.spyUserId ? window.spyUserId : null
    const miningEndpoint = targetUserId ? `/api/mining/status/${targetUserId}` : "/api/mining/status"

    const miningResponse = await fetch(miningEndpoint)

    if (miningResponse.ok) {
      const miningData = await miningResponse.json()

      if (miningData.success) {
        updateUIFromServer({
          temperatura: miningData.temperatura,
          eficiencia: miningData.eficiencia,
          energia: miningData.energia,
          energia_percent: miningData.energia_percent,
          hashrateTotal: miningData.hashrateTotal,
          hashrateEfetivo: miningData.hashrateEfetivo,
          mineracaoPorMoeda: miningData.mineracaoPorMoeda,
        })
      }
    }

    const statsEndpoint = targetUserId ? `/api/stats/${targetUserId}` : "/api/stats"

    const statsResponse = await fetch(statsEndpoint)

    if (statsResponse.ok) {
      const data = await statsResponse.json()
      if (data.success && data.stats) {
        if (data.stats.ares_condicionados) {
          aresCondicionados = data.stats.ares_condicionados.map((ar) => ({
            id: ar.id,
            nome: ar.nome,
            gas_atual: Number(ar.gas_atual) || 0,
            gas_max: Number(ar.gas_max) || 1000,
            funcionando: ar.funcionando,
            resfriamento: Number(ar.resfriamento) || 0,
            consumo_hora: (Number(data.stats.consumo_gas_total) || 0) / (data.stats.ares_condicionados.length || 1),
          }))
          renderAresCondicionados(aresCondicionados)
        }
      }
    }
  } catch (error) {
    console.error("[v0] Erro ao carregar stats:", error)
  }
}

function updateEnergyBar(barElement, percent) {
  const segments = barElement.querySelectorAll("div")
  const filledSegments = Math.ceil((percent / 100) * 5)

  segments.forEach((segment, index) => {
    if (index < filledSegments) {
      if (percent >= 80) {
        segment.className = "h-2 w-2 bg-green-500 rounded-sm"
      } else if (percent >= 50) {
        segment.className = "h-2 w-2 bg-yellow-500 rounded-sm"
      } else if (percent >= 20) {
        segment.className = "h-2 w-2 bg-orange-500 rounded-sm"
      } else {
        segment.className = "h-2 w-2 bg-red-500 rounded-sm"
      }
    } else {
      segment.className = "h-2 w-2 bg-muted rounded-sm"
    }
  })
}

function updateCoolingBar(barElement, temperatureCelsius) {
  const segments = barElement.querySelectorAll("div")

  // Máximo 50°C, mínimo 0°C
  const temp = Math.max(0, Math.min(50, temperatureCelsius))

  // Calcular quantos segmentos preencher (5 segmentos para 50°C)
  const filledSegments = Math.round((temp / 50) * 5)

  // Determinar cor baseada na temperatura
  let colorClass
  if (temp <= 20) {
    colorClass = "bg-green-500"
  } else if (temp <= 25) {
    colorClass = "bg-yellow-500"
  } else if (temp <= 30) {
    colorClass = "bg-orange-500"
  } else {
    colorClass = "bg-red-500"
  }

  segments.forEach((segment, index) => {
    if (index < filledSegments) {
      segment.className = `h-2 w-2 ${colorClass} rounded-sm`
    } else {
      segment.className = "h-2 w-2 bg-muted rounded-sm"
    }
  })
}

function updateGasBar(barElement, gasAtual, gasMax) {
  const segments = barElement.querySelectorAll("div")
  const percent = (gasAtual / gasMax) * 100
  const filledSegments = Math.round((percent / 100) * 5)

  // Determinar cor baseada no nível de gás
  let colorClass
  if (percent > 50) {
    colorClass = "bg-cyan-500"
  } else if (percent > 30) {
    colorClass = "bg-yellow-500"
  } else if (percent > 10) {
    colorClass = "bg-orange-500"
  } else {
    colorClass = "bg-red-500"
  }

  segments.forEach((segment, index) => {
    if (index < filledSegments) {
      segment.className = `h-2 w-2 ${colorClass} rounded-sm`
    } else {
      segment.className = "h-2 w-2 bg-muted rounded-sm"
    }
  })
}

function handleGasUpdate(data) {
  if (!data.ares_condicionados) return

  // Atualizar o array local de ares
  aresCondicionados = data.ares_condicionados.map((ar) => ({
    id: ar.id,
    nome: ar.nome,
    gas_atual: Number(ar.gas_atual) || 0,
    gas_max: Number(ar.gas_max) || 1000,
    funcionando: ar.funcionando,
    resfriamento: Number(ar.resfriamento) || 0,
    consumo_hora: (Number(data.consumo_gas_total) || 0) / (data.ares_condicionados.length || 1),
  }))

  // Atualizar a UI
  aresCondicionados.forEach((ar) => {
    const gasAtualEl = document.getElementById(`ac-gas-atual-${ar.id}`)
    const gasBarEl = document.getElementById(`ac-gas-bar-${ar.id}`)
    const acCardEl = document.getElementById(`ac-card-${ar.id}`)

    if (gasAtualEl) gasAtualEl.textContent = Math.round(ar.gas_atual)
    if (gasBarEl) updateGasBar(gasBarEl, ar.gas_atual, ar.gas_max)

    // Atualizar status visual se acabou o gás
    if (!ar.funcionando && acCardEl) {
      acCardEl.className = "flex items-center gap-2 bg-card border border-red-500/50 rounded px-3 py-1.5 opacity-50"
    } else if (ar.funcionando && acCardEl) {
      const gasPercent = (ar.gas_atual / ar.gas_max) * 100
      let borderColor = "border-cyan-500/50"
      if (gasPercent <= 30) {
        borderColor = "border-yellow-500/50"
      }
      acCardEl.className = `flex items-center gap-2 bg-card border ${borderColor} rounded px-3 py-1.5`
    }
  })

  console.log("[v0] Gás atualizado via WebSocket:", aresCondicionados)
}

document.addEventListener("click", async (e) => {
  const acCard = e.target.closest('[id^="ac-card-"]')
  if (!acCard) return

  // Evitar múltiplos cliques rápidos
  if (acCard.dataset.loading) return
  acCard.dataset.loading = "true"

  // Simular feedback visual de clique
  const originalBorder = acCard.className
  acCard.style.opacity = "0.7"

  try {
    // Mostrar feedback ao usuário
    console.log("[v0] Buscando recargas de A/C no inventário...")

    // Buscar inventário para encontrar recarga
    const inventarioResp = await fetch("/api/inventario")
    if (!inventarioResp.ok) {
      alert("Erro ao buscar inventário")
      return
    }

    const { itens } = await inventarioResp.json()
    const recarga = itens.find((i) => i.tipo === "Recarga Ar Condicionado" || i.nome === "Recarga Ar Condicionado")

    if (!recarga) {
      alert("Você não possui recargas de ar condicionado no inventário")
      return
    }

    // Usar a recarga
    const useResp = await fetch(`/api/inventario/${recarga.id}/usar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    })

    const useData = await useResp.json()

    if (!useData.success) {
      alert(useData.error || "Erro ao usar recarga")
      return
    }

    console.log("[v0] Recarga aplicada com sucesso:", useData.message)
    alert(useData.message)
  } catch (error) {
    console.error("[v0] Erro ao recarregar A/C:", error)
    alert("Erro ao recarregar")
  } finally {
    acCard.style.opacity = "1"
    acCard.className = originalBorder
    delete acCard.dataset.loading
  }
})

window.loadUserStats = loadUserStats
window.updateUIFromServer = updateUIFromServer
window.stopHashrateFlicker = stopHashrateFlicker // Expor função globalmente
window.updateEnergyBar = updateEnergyBar // Expor função de atualizar barra de energia globalmente
window.updateCoolingBar = updateCoolingBar // Expor função de atualizar barra de temperatura globalmente
