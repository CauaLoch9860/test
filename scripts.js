var slotsEstante = []

function loadMoveis() {
  fetch("/api/movimentar-item", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  })
    .then((response) => response.json())
    .then((data) => {
      renderMoveisFixos(data)
      renderItensCenario(data)
    })
    .catch((error) => console.error("Erro ao carregar móveis:", error))
}

function renderMoveisFixos(itens) {
  var container = document.getElementById("prateleiras-container")
  if (!container) {
    console.log("[v0] Container prateleiras-container não encontrado")
    return
  }

  console.log("[v0] renderMoveisFixos - buscando personagem (tipo_item_id 21)")

  itens.forEach((item) => {
    if (item.tipo_item_id !== 21) return

    console.log("[v0] Personagem encontrado, renderizando")

    var img = document.createElement("img")
    img.src = item.imagem
    img.className = "item-draggable absolute cursor-grab active:cursor-grabbing"
    img.setAttribute("data-item-id", item.id)
    img.setAttribute("data-moeda-id", item.moeda_id || "")
    img.setAttribute("data-tipo", "personagem")
    img.setAttribute("data-tipo-item-id", item.tipo_item_id || "")
    img.setAttribute("data-nome", item.nome || "Personagem")
    
    // Valores padrão desktop - CSS do home-content.html controla mobile
    img.style.height = "18%"
    img.style.width = "auto"
    img.style.top = "15.5%"
    img.style.left = "46%"
    img.style.zIndex = "30"
    img.style.pointerEvents = "auto"

    container.appendChild(img)
  })
}

function renderItensCenario(data) {
  var container = document.getElementById("prateleiras-container")
  if (!container) return

  // Limpa o container
  container.innerHTML = ""
  console.log("[v0] renderItensCenario iniciado com", data.length, "itens")

  // --- Renderizadores Externos (Plugins) ---
  // Estes plugins desenham os slots vazios (quadradinhos tracejados)
  if (window.ShelfDrag && window.ShelfDrag.renderSlotPrateleira) window.ShelfDrag.renderSlotPrateleira(container, data)
  if (window.ShelfDrag && window.ShelfDrag.renderGpuSlots) window.ShelfDrag.renderGpuSlots(container, data)
  if (window.RackDrag && window.RackDrag.renderSlotRack) window.RackDrag.renderSlotRack(container, data)
  if (window.RackDrag && window.RackDrag.renderGpuSlotsForRacks) window.RackDrag.renderGpuSlotsForRacks(container, data)

  // --- 1. RENDERIZAR MESA (Camada de Fundo) ---
  data.forEach((item) => {
    if (item.tipo !== "mesa") return
    if (item.posicao_x > 100 || item.posicao_y > 100) return

    var img = document.createElement("img")
    img.src = item.imagem
    img.className = "item-draggable absolute cursor-grab active:cursor-grabbing"
    img.setAttribute("data-item-id", item.id)
    img.setAttribute("data-moeda-id", item.moeda_id || "")
    img.setAttribute("data-tipo", item.tipo)
    img.setAttribute("data-tipo-item-id", item.tipo_item_id || "")
    img.setAttribute("data-nome", item.nome || "Mesa")
    
    // Valores padrão desktop - CSS do home-content.html controla mobile
    img.style.height = "28%"
    img.style.width = "auto"
    img.style.top = item.posicao_y + "%"
    img.style.left = item.posicao_x + "%"
    img.style.zIndex = "80"
    img.style.pointerEvents = "auto"
    
    container.appendChild(img)
  })

  // --- 2. RENDERIZAR PERSONAGEM (Raposa) ---
  // A função renderMoveisFixos já cuida disso, chamamos apenas para garantir ordem
  renderMoveisFixos(data)

  // --- 3. RENDERIZAR PC (Z-Index 90) ---
  data.forEach((item) => {
    if (item.tipo_item_id !== 22) return

    var img = document.createElement("img")
    img.src = item.imagem
    img.className = "item-draggable absolute cursor-grab active:cursor-grabbing"
    img.setAttribute("data-item-id", item.id)
    img.setAttribute("data-moeda-id", item.moeda_id || "")
    img.setAttribute("data-tipo", "pc")
    img.setAttribute("data-tipo-item-id", item.tipo_item_id || "")
    img.setAttribute("data-nome", item.nome || "PC")
    img.style.height = "8%"
    img.style.width = "auto"
    img.style.top = "26.5%"
    img.style.left = "44%"
    img.style.zIndex = "90"
    img.style.pointerEvents = "auto"
    container.appendChild(img)
  })

  // --- 4. RENDERIZAR ITENS GERAIS E PLACAS (Z-Index Variável) ---
  const isMobile = window.innerWidth < 1024

  // Filtra itens válidos e ordena visualmente (de cima para baixo) para o z-index natural
  const itemsParaRenderizar = data
    .filter((item) => item.posicao_x <= 100 && item.posicao_y <= 100)
    .filter((item) => item.tipo_item_id !== 21 && item.tipo_item_id !== 22 && item.tipo !== "mesa")
    .sort((a, b) => a.posicao_y - b.posicao_y)

  itemsParaRenderizar.forEach((item) => {
    var img = document.createElement("img")
    img.src = item.imagem
    img.className = "item-draggable absolute cursor-grab active:cursor-grabbing"

    // Atributos de Dados
    img.setAttribute("data-item-id", item.id)
    img.setAttribute("data-moeda-id", item.moeda_id || "")
    img.setAttribute("data-tipo", item.tipo)
    img.setAttribute("data-tipo-item-id", item.tipo_item_id || "")
    img.setAttribute("data-tipo-item", item.tipo_item || "")
    img.setAttribute("data-nome", item.nome || item.tipo || "Item")
    img.style.pointerEvents = "auto"

    // Verificações de Tipo
    const isPlaca = item.tipo.startsWith("placa") || (item.imagem && item.imagem.includes("placa"))
    const isMinerador = item.tipo_item === "minerador"
    const isPlacaOuMinerador = isPlaca || isMinerador

    // Posições base vindas do banco/drag
    let posY = Number(item.posicao_y)
    let posX = Number(item.posicao_x)

    // --- LÓGICA DE POSICIONAMENTO MOBILE SIMPLIFICADA ---
    if (isPlacaOuMinerador) {
      if (isMobile) {
        console.log("[v0] MOBILE - Placa detectada:", item.nome, "| Posição Y original:", posY, "| Posição X original:", posX)
        
        // DETECÇÃO DE LINHA RELATIVA À ESTANTE (funciona para todas estantes)
        // Encontrar qual estante a placa pertence e calcular posição relativa
        let relativeY = null
        let shelfBaseTop = null
        
        // Bases das estantes (de shelf-drag.js GPU_SLOTS_ALL_SHELVES)
        const shelfBases = [
          { baseTop: 12.68, baseLeft: 66.26 }, // Estante 1
          { baseTop: 12.15, baseLeft: 20.3 },  // Estante 2
          { baseTop: 12.68, baseLeft: 83.37 }, // Estante 3
          { baseTop: 12.19, baseLeft: 2.28 },  // Estante 4
          { baseTop: 55, baseLeft: 66.26 },    // Estante 5
          { baseTop: 55, baseLeft: 20.3 },     // Estante 6
          { baseTop: 55, baseLeft: 83.37 },    // Estante 7
          { baseTop: 55, baseLeft: 2.28 },     // Estante 8
          { baseTop: 55, baseLeft: 44 },       // Estante 9
        ]
        
        // Encontrar a estante mais próxima baseado na posição
        for (const base of shelfBases) {
          const yDiff = Math.abs(posY - base.baseTop)
          const xDiff = Math.abs(posX - base.baseLeft)
          // Se está próximo desta estante (dentro de ~35% Y e ~15% X)
          if (yDiff < 35 && xDiff < 15) {
            shelfBaseTop = base.baseTop
            relativeY = posY - base.baseTop // Posição relativa dentro da estante
            break
          }
        }
        
        if (relativeY !== null) {
          // Detectar linha baseado em offsetTop relativo
          // Linha 1: offsetTop 6 → relativeY ~4-8
          // Linha 2: offsetTop 14 → relativeY ~12-16
          // Linha 3: offsetTop 22.5 → relativeY ~20-25
          // Linha 4: offsetTop 30.5 → relativeY ~28-33
          const isFirstRow = relativeY >= 3 && relativeY <= 9
          const isSecondRow = relativeY >= 11 && relativeY <= 17
          const isThirdRow = relativeY >= 19 && relativeY <= 26
          const isFourthRow = relativeY >= 27 && relativeY <= 34
          
          if (isFirstRow) {
            console.log("[v0] ✓ Linha 1 detectada! RelY:", relativeY, "| Ajuste Y: +0.5")
            img.setAttribute("data-row", "0")
            posY = posY + 0.5
          } else if (isSecondRow) {
            console.log("[v0] ✓ Linha 2 detectada! RelY:", relativeY)
            img.setAttribute("data-row", "1")
          } else if (isThirdRow) {
            console.log("[v0] ✓ Linha 3 detectada! RelY:", relativeY, "| Ajuste Y: -0.2")
            img.setAttribute("data-row", "3")
            posY = posY - 0.2
          } else if (isFourthRow) {
            console.log("[v0] ✓ Linha 4 detectada! RelY:", relativeY, "| Ajuste Y: -1")
            img.setAttribute("data-row", "4")
            posY = posY - 1
          }
        }
        
        // EMPURRÃO LATERAL PARA TODAS AS PLACAS (8% largura)
        // Detectar coluna baseado em X relativo à estante
        // offsetLeft 9 (~7-11% relativo) = direita
        // offsetLeft 2 (~0-5% relativo) = esquerda
        let relativeX = null
        let matchingBase = null
        if (shelfBaseTop !== null) {
          matchingBase = shelfBases.find(b => b.baseTop === shelfBaseTop && Math.abs(posX - b.baseLeft) < 15)
          if (matchingBase) {
            relativeX = posX - matchingBase.baseLeft
          }
        }
        
        if (relativeX !== null) {
          const isDireita = relativeX >= 7 && relativeX <= 12  // offsetLeft 9
          const isEsquerda = relativeX >= 0 && relativeX <= 5  // offsetLeft 2
          
          if (isDireita) {
            console.log("[v0] ✓ Placa DIREITA - empurrão +0.5%")
            posX = posX + 0.5
          } else if (isEsquerda) {
            console.log("[v0] ✓ Placa ESQUERDA - empurrão -0.5%")
            posX = posX - 0.5
          }
        }
        
        // MOVER PLACAS JUNTO COM ESTANTES DO LADO DIREITO
        // Se a placa pertence a uma estante do lado direito (baseLeft > 60)
        // Aplicar o mesmo ajuste de -6% que foi aplicado nas estantes
        if (matchingBase && matchingBase.baseLeft > 60) {
          console.log("[v0] ✓ Placa em estante direita (baseLeft:", matchingBase.baseLeft, ") - movendo -6% com a estante")
          posX = posX - 6
        }
        
        // No Mobile:
        // 1. Ajuste fino de Y (-2.2) para centralizar visualmente na prateleira
        // 2. Ajuste fino de X (+1) para centralizar no slot
        // 3. Z-Index alto (60) para ficar NA FRENTE da imagem da estante
        posY = posY - 2.2
        posX = posX + 1
        img.style.zIndex = "60"
        
        console.log("[v0] Posição Y final:", posY, "| data-row:", img.getAttribute("data-row") || "null")
      } else {
        // No Desktop:
        // Ajuste padrão antigo
        posY = posY - 1
        posX = posX - 0.5
      }
      // Marca que a posição foi ajustada visualmente
      img.setAttribute("data-adjusted-position", "true")
    }

    // Aplica Offsets Customizados (se houver no banco)
    if (item.offset_x_customizado) posX += Number(item.offset_x_customizado)
    if (item.offset_y_customizado) posY += Number(item.offset_y_customizado)

    // AJUSTE ESPECIAL: Mover estantes do lado direito para esquerda no mobile
    // Para evitar corte na borda direita da tela
    const isEstante = item.tipo_item_id === 1 || item.tipo === "estante"
    if (isMobile && isEstante && posX > 60) {
      console.log("[v0] Estante direita detectada (X:", posX, ") - movendo -6% para esquerda")
      posX = posX - 6 // Move 6% para esquerda
    }

    // Aplica posições finais
    img.style.top = posY + "%"
    img.style.left = posX + "%"

  // --- DEFINIÇÃO DE TAMANHOS ---
  if (item.altura_customizada && item.largura_customizada) {
  img.style.height = item.altura_customizada + "%"
  img.style.width = item.largura_customizada + "%"
  // Se for placa e não for mobile, usa z-index 40 (mobile já definiu 60 acima)
  if (isPlaca && !isMobile) img.style.zIndex = "40"
  } else if (item.tipo_item_id === 6) { // Ar Condicionado
  img.style.height = "10%"
  img.style.width = "8%"
  img.style.zIndex = "50"
  } else if (item.tipo_item_id === 1) { // Estante Vazia
  img.style.height = "40%"
  img.style.width = "auto"
  // CSS do home-content.html controla z-index no mobile
  } else if (item.tipo === "rack") { // Rack
  img.style.height = "25%"
  img.style.width = "27%"
  } else if (isPlaca) { // Placa Padrão
  img.style.height = "5%"
  // Largura condicional: 8% no mobile, 7% no desktop
  if (isMobile) {
    img.style.width = "8%" // Mobile: largura maior com empurrão lateral
  } else {
    img.style.width = "7%" // Desktop: largura padrão
    img.style.zIndex = "40"
  }
  } else if (item.tipo === "cadeira") { // Cadeira
  img.style.height = "32%"
  img.style.width = "auto"
  } else { // Default
  img.style.height = "40%"
  img.style.width = "auto"
  }

    container.appendChild(img)
  })

  console.log("[v0] Itens renderizados no container:", container.children.length)

  // Reinicializa o Drag após renderizar
  if (window.DragCommon) window.DragCommon.initItemDrag()
  if (window.ACDrag) window.ACDrag.initItemDrag()
}

function loadUserData(retries = 3) {
  return fetch("/api/user")
    .then(async (response) => {
      if (response.status === 403) {
        // Verifica se é ban
        const data = await response.json()
        if (data.banned && window.BanHandler) {
          window.BanHandler.checkBanResponse(data)
          throw new Error("Usuário banido")
        }
      }
      
      if (response.ok) {
        return response.json()
      }
      throw new Error(`HTTP ${response.status}`)
    })
    .then(async (data) => {
      console.log("[v0] User API response:", data)
      if (data.success && data.user) {
        // Initialize i18n system with user's language preference
        if (window.i18n && data.user.language) {
          console.log("[v0] Initializing i18n with user language:", data.user.language)
          await window.i18n.initialize(data.user.language)
        } else if (window.i18n) {
          // No saved language, detect from browser
          console.log("[v0] No saved language, detecting from browser")
          await window.i18n.initialize()
          
          // Save detected language to database
          const detectedLang = window.i18n.getCurrentLanguage()
          await window.i18n.setLanguage(detectedLang, true)
        } else {
          console.warn("[v0] i18n system not loaded yet")
        }

        var nameElement = document.getElementById("user-display-name")
        var emailElement = document.getElementById("user-display-email")
        // O avatarElement não deve ser atualizado aqui, pois o Layout já cuida disso
        // var avatarElement = document.getElementById("user-avatar")

        if (nameElement) nameElement.textContent = data.user.username
        if (emailElement) emailElement.textContent = data.user.email

        /* COMENTADO: Isso estava sobrescrevendo a imagem do personagem
        if (avatarElement && data.user.tier) {
          console.log("[v0] User tier value:", data.user.tier)
          const tier = Number.parseInt(data.user.tier, 10)
          
          const tierMap = {
            1: "bronze",
            2: "prata",
            3: "ouro",
            4: "platina",
            5: "diamante",
            6: "mestre",
          }

          const avatarFile = tierMap[tier] || "bronze"
          avatarElement.src = `images/${avatarFile}.png`
          avatarElement.alt = avatarFile
        }
        */
      }
    })
    .catch((error) => {
      console.error("[v0] Erro ao carregar usuario:", error)

      if (retries > 0) {
        const delay = (4 - retries) * 1000 // 1s, 2s, 3s
        console.log(`[v0] Tentando novamente em ${delay}ms... (${retries} tentativas restantes)`)
        setTimeout(() => {
          loadUserData(retries - 1)
        }, delay)
      } else {
        console.error("[v0] Falha ao carregar dados do usuário após múltiplas tentativas")
      }
    })
}

function updateEnergyBar(barElement, percent) {
  return
}

function updateCoolingBar(barElement, temperatura) {
  return
}

function logout() {
  return fetch("/api/logout", { method: "POST" })
    .then((response) => {
      if (response.ok) {
        window.location.href = "/login"
      }
    })
    .catch((error) => {
      console.error("[v0] Erro ao fazer logout:", error)
    })
}

function initDashboard() {
  console.log("[v0] initDashboard chamado")

  if (window.loadUserStats) {
    console.log("[v0] Chamando loadUserStats IMEDIATAMENTE")
    window.loadUserStats()
  }

  if (window.Cenarios && typeof window.Cenarios.init === "function") {
    console.log("[v0] Inicializando sistema de cenários")
    window.Cenarios.init()
  }

  if (window.Estoque) {
    console.log("[v0] Inicializando Estoque")
    window.Estoque.init(window.loadItensCenario)
  } else {
    console.warn("[v0] window.Estoque não está disponível!")
  }

  if (window.OrganizeMode && typeof window.OrganizeMode.init === "function") {
    window.OrganizeMode.init()
  }

  if (window.ContextMenu && typeof window.ContextMenu.init === "function") {
    window.ContextMenu.init()
  }
}

function loadPage(page) {
  // Scroll para o topo sempre que mudar de página (especialmente útil no mobile)
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  })
  
  var pageContent = document.getElementById("page-content")
  var homeStats = document.getElementById("home-stats")

  var contentArea = document.getElementById("content-area")
  if (contentArea) {
    contentArea.dataset.currentPage = page
  }

  if (homeStats) {
    homeStats.style.display = page === "dashboard" ? "block" : "none"
  }

  switch (page) {
    case "dashboard":
      console.log("[v0] Carregando dashboard")

      fetch("pages/home-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML do dashboard carregado")
          pageContent.innerHTML = html
          
          // Update translations for new content
          if (window.i18n) {
            if (typeof window.i18n.updatePageTranslations === 'function') {
              window.i18n.updatePageTranslations()
            } else if (typeof window.i18n.updateInterface === 'function') {
              window.i18n.updateInterface()
            }
          }

          if (homeStats) {
            fetch("menu/home-stats.html")
              .then((res) => res.text())
              .then((statsHtml) => {
                homeStats.innerHTML = statsHtml
                
                // Update translations for stats
                if (window.i18n) {
                  window.i18n.updatePageTranslations()
                }

                // --- CORREÇÃO AQUI ---
                // Força a classe pixel-font imediatamente após o HTML carregar
                // Isso evita que o fetch sobrescreva sua correção manual
                var eficElement = document.getElementById("eficiencia-percent")
                if (eficElement) {
                  eficElement.classList.add("pixel-font")
                }
                // ---------------------

                setTimeout(() => {
                  console.log("[v0] DOM renderizado, carregando temperatura...")

                  // Load fresh data from API
                  if (window.loadUserStats) {
                    console.log("[v0] Chamando loadUserStats para buscar temperatura atual")
                    window.loadUserStats()
                  }

                  // Also apply cached data if available
                  if (window.latestMiningData && window.updateUIFromServer) {
                    console.log("[v0] Aplicando latestMiningData do cache")
                    window.updateUIFromServer(window.latestMiningData)

                    // Reaplicar classe caso o updateUIFromServer tenha removido
                    var eficElement = document.getElementById("eficiencia-percent")
                    if (eficElement) eficElement.classList.add("pixel-font")
                  }
                }, 100)
              })
          }

          setTimeout(() => {
            initDashboard()
            if (window.initCalculadora) window.initCalculadora()

            // Ranking: Tentar inicializar com retry se container nao existir
            const initRanking = (attempts = 0) => {
              const container = document.getElementById("ranking-mineracao-container")
              if (container && window.Ranking) {
                window.Ranking.init()
              } else if (attempts < 5) {
                setTimeout(() => initRanking(attempts + 1), 200)
              }
            }
            initRanking()

            if (window.DailyCheckin) window.DailyCheckin.init()
            if (window.TierSystem) window.TierSystem.carregarTier()
          }, 100)
        })
      break

    case "inventario":
      console.log("[v0] Carregando inventario")
      fetch("pages/inventario-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML do inventario carregado")
          pageContent.innerHTML = html
          
          // Update translations for new content
          if (window.i18n) {
            if (typeof window.i18n.updatePageTranslations === 'function') {
              window.i18n.updatePageTranslations()
            } else if (typeof window.i18n.updateInterface === 'function') {
              window.i18n.updateInterface()
            }
          }

          console.log("[v0] Aguardando 100ms antes de inicializar Inventario")
          setTimeout(() => {
            if (window.Inventario && typeof window.Inventario.init === "function") {
              console.log("[v0] Inicializando Inventario")
              window.Inventario.init()
            } else {
              console.warn("[v0] window.Inventario não está disponível!")
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading inventario:", error)
        })
      break

    case "wallet":
      console.log("[v0] Carregando wallet")
      fetch("pages/wallet-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML do wallet carregado")
          pageContent.innerHTML = html
          
          // Update translations for new content
          if (window.i18n) {
            if (typeof window.i18n.updatePageTranslations === 'function') {
              window.i18n.updatePageTranslations()
            } else if (typeof window.i18n.updateInterface === 'function') {
              window.i18n.updateInterface()
            }
          }

          console.log("[v0] Aguardando 100ms antes de inicializar Wallet")
          setTimeout(() => {
            if (window.Wallet && typeof window.Wallet.init === "function") {
              console.log("[v0] Inicializando Wallet")
              window.Wallet.init()
            } else {
              console.warn("[v0] window.Wallet não está disponível!")
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading wallet:", error)
        })
      break

    case "market":
      console.log("[v0] Carregando market")
      fetch("pages/market-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML do market carregado")
          pageContent.innerHTML = html
          
          // Update translations for new content
          if (window.i18n) {
            if (typeof window.i18n.updatePageTranslations === 'function') {
              window.i18n.updatePageTranslations()
            } else if (typeof window.i18n.updateInterface === 'function') {
              window.i18n.updateInterface()
            }
          }

          setTimeout(() => {
            if (window.Market && typeof window.Market.init === "function") {
              console.log("[v0] Inicializando Market")
              window.Market.init()
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading market:", error)
        })
      break

    case "loja":
      console.log("[v0] Carregando loja")
      fetch("pages/loja-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML da loja carregado")
          pageContent.innerHTML = html
          
          // Update translations for new content
          if (window.i18n) {
            if (typeof window.i18n.updatePageTranslations === 'function') {
              window.i18n.updatePageTranslations()
            } else if (typeof window.i18n.updateInterface === 'function') {
              window.i18n.updateInterface()
            }
          }

          // Scroll para o topo após carregar conteúdo
          setTimeout(() => {
            window.scrollTo({ top: 0, behavior: 'instant' })
            
            if (window.Loja && typeof window.Loja.init === "function") {
              console.log("[v0] Inicializando Loja")
              window.Loja.init()
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading loja:", error)
        })
      break

    case "jogos":
      console.log("[v0] Carregando jogos")
      fetch("pages/jogos-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML dos jogos carregado")
          pageContent.innerHTML = html
          
          // Update translations for new content
          if (window.i18n) {
            if (typeof window.i18n.updatePageTranslations === 'function') {
              window.i18n.updatePageTranslations()
            } else if (typeof window.i18n.updateInterface === 'function') {
              window.i18n.updateInterface()
            }
          }

          setTimeout(() => {
            if (window.Jogos && typeof window.Jogos.init === "function") {
              console.log("[v0] Inicializando Jogos")
              window.Jogos.init()
            }
          }, 200)
        })
        .catch((error) => {
          console.error("[v0] Error loading jogos:", error)
        })
      break

  case "jogo-memoria":
    console.log("[v0] Carregando jogo de memória")
    fetch("pages/jogo-memoria-content.html")
      .then((res) => res.text())
      .then((html) => {
        console.log("[v0] HTML do jogo de memória carregado")
        pageContent.innerHTML = html
        
        // Update translations for new content
        if (window.i18n) {
          window.i18n.updatePageTranslations()
        }
        
        setTimeout(() => {
          if (window.initMemoryGame && typeof window.initMemoryGame === "function") {
            console.log("[v0] Inicializando Jogo da Memória")
            window.initMemoryGame()
          } else {
            console.warn("[v0] window.initMemoryGame não está disponível!")
          }
        }, 200)
      })
      .catch((error) => {
        console.error("[v0] Error loading jogo-memoria:", error)
      })
    break

    case "jogo-snake":
      console.log("[v0] Carregando jogo Caça-Moedas")
      fetch("pages/jogo-snake-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML do jogo Caça-Moedas carregado")
          pageContent.innerHTML = html
          
          // Update translations for new content
          if (window.i18n) {
            if (typeof window.i18n.updatePageTranslations === 'function') {
              window.i18n.updatePageTranslations()
            } else if (typeof window.i18n.updateInterface === 'function') {
              window.i18n.updateInterface()
            }
          }

          setTimeout(() => {
            if (window.JogoSnake && typeof window.JogoSnake.init === "function") {
              console.log("[v0] Inicializando JogoSnake")
              window.JogoSnake.init()
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading jogo-snake:", error)
        })
      break

    case "jogo-catcher":
      console.log("[v0] Carregando jogo Crypto Catcher")
      fetch("pages/jogo-catcher-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML do jogo Crypto Catcher carregado")
          pageContent.innerHTML = html
          
          // Update translations for new content
          if (window.i18n) {
            if (typeof window.i18n.updatePageTranslations === 'function') {
              window.i18n.updatePageTranslations()
            } else if (typeof window.i18n.updateInterface === 'function') {
              window.i18n.updateInterface()
            }
          }

          setTimeout(() => {
            if (window.JogoCatcher && typeof window.JogoCatcher.init === "function") {
              console.log("[v0] Inicializando JogoCatcher")
              window.JogoCatcher.init()
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading jogo-catcher:", error)
        })
      break

    case "jogo-breakout":
      console.log("[v0] Carregando jogo Breakout Crypto")
      fetch("pages/jogo-breakout-content.html")
        .then((res) => res.text())
  .then((html) => {
  console.log("[v0] HTML do jogo Breakout Crypto carregado")
  pageContent.innerHTML = html
  
  // Update translations for new content
  if (window.i18n) {
    window.i18n.updatePageTranslations()
  }
  
  setTimeout(() => {
            if (window.JogoBreakout && typeof window.JogoBreakout.init === "function") {
              console.log("[v0] Inicializando JogoBreakout")
              window.JogoBreakout.init()
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading jogo-breakout:", error)
        })
      break

    case "jogo-invaders":
      console.log("[v0] Carregando jogo Space Invaders")
      fetch("pages/jogo-invaders-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML do jogo Space Invaders carregado")
          pageContent.innerHTML = html

          setTimeout(() => {
            if (window.JogoInvaders && typeof window.JogoInvaders.init === "function") {
              console.log("[v0] Inicializando JogoInvaders")
              window.JogoInvaders.init()
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading jogo-invaders:", error)
        })
      break

    case "jogo-runner":
      console.log("[v0] Carregando jogo Crypto Runner")
      fetch("pages/jogo-runner-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML do jogo Crypto Runner carregado")
          pageContent.innerHTML = html

          setTimeout(() => {
            if (window.JogoRunner && typeof window.JogoRunner.init === "function") {
              console.log("[v0] Inicializando JogoRunner")
              window.JogoRunner.init()
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading jogo-runner:", error)
        })
      break

    case "expedicao":
      console.log("[v0] Carregando expedição")
      fetch("pages/expedicao-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML da expedição carregado")
          pageContent.innerHTML = html

          setTimeout(() => {
            if (window.Expedicao && typeof window.Expedicao.init === "function") {
              console.log("[v0] Inicializando Expedicao")
              window.Expedicao.init()
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading expedicao:", error)
        })
      break

    case "convidar":
      console.log("[v0] Carregando convidar")
      fetch("pages/convidar-content.html")
        .then((res) => res.text())
        .then((html) => {
          console.log("[v0] HTML do convidar carregado")
          pageContent.innerHTML = html
          
          // Update translations for new content
          if (window.i18n) {
            if (typeof window.i18n.updatePageTranslations === 'function') {
              window.i18n.updatePageTranslations()
            } else if (typeof window.i18n.updateInterface === 'function') {
              window.i18n.updateInterface()
            }
          }

          setTimeout(() => {
            if (window.Convidar && typeof window.Convidar.init === "function") {
              console.log("[v0] Inicializando Convidar")
              window.Convidar.init()
            }
          }, 100)
        })
        .catch((error) => {
          console.error("[v0] Error loading convidar:", error)
        })
      break

    default:
      pageContent.innerHTML =
        '<div class="flex flex-col items-center justify-center py-16 text-center"><h3 class="text-2xl font-display text-foreground mb-4">Pagina em Desenvolvimento</h3><p class="text-muted-foreground">Esta funcionalidade estara disponivel em breve.</p></div>'
      break
  }
}

window.loadPage = loadPage

document.addEventListener("click", (e) => {
  var menuItem = e.target.closest(".menu-item[data-page]")
  if (!menuItem) return

  e.preventDefault()
  var page = menuItem.dataset.page

  document.querySelectorAll(".menu-item").forEach((item) => {
    item.classList.remove("bg-accent", "text-foreground")
    item.classList.add("hover:bg-accent/50", "text-muted-foreground")
  })
  menuItem.classList.add("bg-accent", "text-foreground")
  menuItem.classList.remove("hover:bg-accent/50", "text-muted-foreground")

  loadPage(page)
})

document.addEventListener("DOMContentLoaded", () => {
  console.log("[v0] DOMContentLoaded - Página carregada")

  // Agora loadUserData não vai mais estragar o avatar
  loadUserData()

  // Load initial page temperature after short delay
  setTimeout(() => {
    if (window.loadUserStats) {
      console.log("[v0] Carregando temperatura inicial...")
      window.loadUserStats()
    }
  }, 200)
})

// Declare initJogos function if needed
function initJogos() {
  console.log("[v0] initJogos chamado")
  // Implementation for initJogos goes here
}

// ============================================
// MOBILE SIDEBAR CONTROL
// ============================================
function initMobileSidebar() {
  const mobileSidebar = document.getElementById('mobile-sidebar')
  const mobileSidebarOverlay = document.getElementById('mobile-sidebar-overlay')
  const mobileSidebarClose = document.getElementById('mobile-sidebar-close')
  const mobileMenuBtn = document.getElementById('mobile-menu-btn')
  
  if (!mobileSidebar || !mobileSidebarOverlay) {
    console.log('[v0] Mobile sidebar elements not found')
    return
  }
  
  window.openMobileSidebar = function() {
    console.log('[v0] Opening mobile sidebar')
    mobileSidebar.classList.remove('-translate-x-full')
    mobileSidebarOverlay.classList.remove('hidden')
    document.body.style.overflow = 'hidden'
  }
  
  window.closeMobileSidebar = function() {
    console.log('[v0] Closing mobile sidebar')
    mobileSidebar.classList.add('-translate-x-full')
    mobileSidebarOverlay.classList.add('hidden')
    document.body.style.overflow = ''
  }
  
  // Fechar ao clicar no overlay
  if (mobileSidebarOverlay) {
    mobileSidebarOverlay.addEventListener('click', window.closeMobileSidebar)
  }
  
  // Fechar ao clicar no botão X
  if (mobileSidebarClose) {
    mobileSidebarClose.addEventListener('click', window.closeMobileSidebar)
  }
  
  // Abrir ao clicar no botão Menu
  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', function(e) {
      e.preventDefault()
      console.log('[v0] Menu button clicked')
      window.openMobileSidebar()
    })
  }
  
  // Fechar e navegar ao clicar em um item da sidebar
  document.addEventListener('click', function(e) {
    const sidebarItem = e.target.closest('.mobile-sidebar-item[data-page]')
    if (sidebarItem && !sidebarItem.classList.contains('cursor-not-allowed')) {
      e.preventDefault()
      const page = sidebarItem.dataset.page
      console.log('[v0] Sidebar item clicked:', page)
      window.closeMobileSidebar()
      loadPage(page)
    }
  })
  
  console.log('[v0] Mobile sidebar initialized')
}

// Inicializar sidebar quando DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMobileSidebar)
} else {
  initMobileSidebar()
}
