// Sistema de Tier/ELO do usuário
const TierSystem = (() => {
  let tierAtual = null
  let updateInterval = null
  
  // Estado interno para controlar o alvo atual
  let activeTargetId = null 
  let activeTargetName = null

  const TIER_COLORS = {
    Bronze: "#CD7F32",
    Prata: "#C0C0C0",
    Ouro: "#FFD700",
    Platina: "#E5E4E2",
    Diamante: "#B9F2FF",
    Mestre: "#8A2BE2",
  }

  const TIER_IMAGES = {
    Bronze: "/images/elo/bronzeee.gif",
    Prata: "/images/elo/prataa.gif",
    Ouro: "/images/elo/ouro.gif",
    Platina: "/images/elo/platina.gif",
    Diamante: "/images/elo/diamante.gif",
    Mestre: "/images/elo/mestre.gif",
  }

  async function carregarTier(userId = null, username = null) {
    try {
      if (userId !== undefined) {
        activeTargetId = userId
        if (username) activeTargetName = username
        if (userId === null) activeTargetName = null 
      }

      const url = activeTargetId ? `/api/tier/${activeTargetId}` : "/api/tier/meu"
      
      const res = await fetch(url, { method: "GET", credentials: "include" })
      const data = await res.json()
      
      if (data.success && data.tier) {
        tierAtual = data.tier
        renderizarTier()
      }
    } catch (err) {
      console.error("[v0] Erro ao carregar tier:", err)
    }
  }

  function updateTierFromServer(data) {
    if (activeTargetId) return 

    tierAtual = {
      tier: data.tier,
      tier_nome: data.tier_nome,
      total_ghs: data.total_ghs,
      ghs_atual: data.ghs_atual,
      ghs_proximo_tier: data.ghs_proximo_tier,
      ghs_max: data.ghs_max,
      progresso_percent: data.progresso_percent,
      cor: data.cor,
    }

    renderizarTier()
  }

  function renderizarTier() {
    if (!tierAtual) return

    const containerSidebar = document.getElementById("tier-widget-sidebar")
    const containerMobile = document.getElementById("tier-widget-mobile")
    
    if (!containerSidebar && !containerMobile) return

    const proximoTier = getProximoTier(tierAtual.tier_nome)
    const hasProximoTier = proximoTier !== tierAtual.tier_nome

    const imagemTier = TIER_IMAGES[tierAtual.tier_nome]
    const imagemProximoTier = hasProximoTier ? TIER_IMAGES[proximoTier] : null

    const ghsAtualFormatado = Number(tierAtual.total_ghs || 0).toLocaleString("pt-BR", {
      minimumFractionDigits: 0, maximumFractionDigits: 0,
    })

    const ghsProximoFormatado = Number(tierAtual.ghs_max || 48).toLocaleString("pt-BR", {
      minimumFractionDigits: 0, maximumFractionDigits: 0,
    })

    const xpAtualFormatado = ghsAtualFormatado; // Declared variable
    const xpProximoFormatado = ghsProximoFormatado; // Declared variable

    const isSpying = !!activeTargetId
    
    // Header Text
    let headerText = "SEU ELO"
    if (isSpying && activeTargetName) {
        headerText = `@${activeTargetName.toUpperCase()}`
    } else {
        const elUsername = document.getElementById("user-display-name")
        if (elUsername && elUsername.textContent && !elUsername.textContent.includes("Carregando")) {
            headerText = `@${elUsername.textContent.trim().toUpperCase()}`
        }
    }
    
    const isMobile = !!containerMobile && window.innerWidth < 1024
    
    // --- MARCA D'ÁGUA OTIMIZADA (ANTI-FRAUDE / SPY MODE) ---
    const spyWatermark = isSpying ? `
      <div class="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200%] h-[300%] flex flex-wrap content-center justify-center gap-x-16 gap-y-12 transform -rotate-[15deg] opacity-[0.08]">
          ${`<div class="flex items-center gap-3">
               <img src="images/spy.png" class="size-6 grayscale opacity-70">
               <span class="text-xl font-black font-sans text-white tracking-widest whitespace-nowrap">SPY MODE</span>
             </div>`.repeat(isMobile ? 12 : 20)}
        </div>
      </div>
    ` : ''
    
    let tierHTML = ''

    // =================================================================================
    // LAYOUT MOBILE
    // =================================================================================
    if (isMobile) {
        tierHTML = `
        <div class="flex flex-col w-full bg-card/95 backdrop-blur-sm relative overflow-hidden">
            
            <div class="w-full h-px bg-border/50 shadow-sm relative z-10"></div>
            ${spyWatermark}

            <div class="flex items-center justify-between px-2 py-2 gap-1 relative z-10">
                
                ${isSpying ? `<div class="absolute inset-0 bg-blue-500/5 pointer-events-none -z-10"></div>` : ''}

                <div class="flex flex-col items-center justify-center shrink-0" style="width: 60px;">
                    <img src="${imagemTier}" alt="${tierAtual.tier_nome}" class="w-12 h-12 object-contain drop-shadow-sm"/>
                    <div class="-mt-1.5">
                         <img src="/images/${tierAtual.tier_nome.toLowerCase()}txt.png" class="h-3 object-contain drop-shadow-md"/>
                    </div>
                </div>

                <div class="flex-1 flex flex-col justify-center gap-1 px-1">
                    <div class="flex items-center justify-between mb-0.5">
                        <span class="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1">
                           ${headerText}
                        </span>
                        <span class="text-[10px] font-mono text-white/90 font-bold">${tierAtual.progresso_percent}%</span>
                    </div>

                    <div class="w-full h-2.5 rounded-full overflow-hidden border border-white/10 bg-black/60 shadow-inner relative">
                        <div class="h-full transition-all duration-700 ease-out relative"
                                style="width: ${tierAtual.progresso_percent}%; 
                                background: ${isSpying ? 'linear-gradient(90deg, #3b82f6 0%, #60a5fa 100%)' : 'linear-gradient(90deg, #0f8f5c 0%, #12ff8a 100%)'};">
                                <div class="absolute right-0 top-0 bottom-0 w-1 bg-white/50 blur-[1px]"></div>
                        </div>
                    </div>

                    <div class="flex justify-between items-center text-[9px] font-mono text-muted-foreground">
                        <span>${ghsAtualFormatado} GH/s</span>
                        <span class="opacity-50">${ghsProximoFormatado} GH/s</span>
                    </div>
                </div>

                <div class="flex flex-col items-center justify-center shrink-0 opacity-80" style="width: 60px;">
                    ${imagemProximoTier ? `
                        <img src="${imagemProximoTier}" class="w-12 h-12 object-contain drop-shadow-sm"/>
                        <div class="-mt-1.5">
                            <img src="/images/${proximoTier.toLowerCase()}txt.png" class="h-3 object-contain drop-shadow-md"/>
                        </div>
                    ` : '<span class="text-2xl">🏆</span>'}
                </div>

            </div>
        </div>
        `
    } 
    // =================================================================================
    // LAYOUT DESKTOP
    // =================================================================================
    else {
        tierHTML = `
          <div class="flex flex-col w-full h-full">
            <div class="flex items-center justify-between mb-2 pl-1 w-full">
               <div class="flex items-center gap-2 uppercase text-white" style="font-family: 'VT323', monospace; font-size: 20px; text-shadow: 0 0 2px currentColor;">
                 <span class="size-1.5 ${isSpying ? "bg-blue-500" : "bg-yellow-500"} rotate-45 inline-block"></span>
                 <span>${headerText}</span>
               </div>
               <div class="text-xs text-muted-foreground/40 font-mono tracking-widest pt-1 mr-3">TEMP. 1</div>
            </div>

            <div class="relative bg-accent/50 p-3 flex flex-col items-center justify-center text-center overflow-hidden rounded-lg border border-white/5">
              ${spyWatermark}
              <div class="relative flex flex-col items-center gap-1 z-10 w-full">
                <div class="w-full flex justify-center">
                  <div class="flex items-center justify-center overflow-visible" style="width: 120px; height: 90px;">
                    <img src="${imagemTier}" alt="${tierAtual.tier_nome}" class="w-full h-full object-contain drop-shadow-2xl"/>
                  </div>
                </div>
                <div class="flex justify-center -mt-2 mb-2">
                  <img src="/images/${tierAtual.tier_nome.toLowerCase()}txt.png" alt="${tierAtual.tier_nome}" class="h-6 object-contain"/>
                </div>
                <div class="w-full mt-1 max-w-sm mx-auto">
                  <div class="flex items-center gap-2 mb-1">
                    <div class="flex-1 flex flex-col justify-center">
                      <div class="text-center mb-0.5 text-white text-xs font-bold font-sans tracking-wide drop-shadow-md">
                        ${tierAtual.progresso_percent}%
                      </div>
                      <div class="w-full h-2 rounded-full overflow-hidden border border-white/10 bg-black/60">
                        <div class="h-full transition-all duration-500 relative"
                          style="width: ${tierAtual.progresso_percent}%; background: ${isSpying ? '#3b82f6' : 'linear-gradient(90deg, #0f8f5c 0%, #12ff8a 50%, #39d98a 100%)'};">
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="flex items-center justify-center gap-1 mt-1 text-muted-foreground text-[10px] font-bold font-sans tracking-wider uppercase">
                    <span class="text-white/90">${ghsAtualFormatado} GH/s</span>
                    <span class="text-white/30">/</span>
                    <span class="text-white/60">${ghsProximoFormatado} GH/s</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        `
    }

    if (containerSidebar && !isMobile) containerSidebar.innerHTML = tierHTML
    if (containerMobile && isMobile) containerMobile.innerHTML = tierHTML
  }

  function getProximoTier(tierAtual) {
    const tiers = ["Bronze", "Prata", "Ouro", "Platina", "Diamante", "Mestre"]
    const index = tiers.indexOf(tierAtual)
    if (index === -1 || index === tiers.length - 1) return tierAtual
    return tiers[index + 1]
  }

  function init() {
    carregarTier(null) 
    updateInterval = setInterval(() => { if (!activeTargetId) carregarTier(null) }, 30000)
    
    // Escutar atualizações de tier via WebSocket
    if (window.notifications) {
      window.notifications.on('tier_updated', (data) => {
        console.log('[TIER] Tier atualizado via WebSocket:', data)
        updateTierFromServer(data)
      })
    }
  }

  function destroy() {
    if (updateInterval) { clearInterval(updateInterval); updateInterval = null }
  }

  function carregarTierSpyMode(userId) {
    let name = "Desconhecido"
    const bannerName = document.querySelector("#spy-banner .username-target")
    if(bannerName) name = bannerName.textContent 
    else if (window.spyedUsername) name = window.spyedUsername
    carregarTier(userId, name)
  }

  function exitSpyMode() {
    carregarTier(null, null)
  }

  return { init, destroy, carregarTier, carregarTierSpyMode, exitSpyMode, updateTierFromServer, getTierAtual: () => tierAtual }
})()

window.TierSystem = TierSystem
