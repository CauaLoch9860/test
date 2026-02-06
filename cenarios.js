const Cenarios = {
  currentCenario: null,
  defaultCenarioPath: "images/cenario.png",
  defaultCenarioMobilePath: "images/cenario-mobile.png",
  isLoading: false,
  
  getResponsiveImagePath(imagePath, mobileImagePath = null) {
    // Detectar se é mobile
    const isMobile = window.innerWidth < 1024
    
    console.log("[v0] getResponsiveImagePath called - imagePath:", imagePath, "mobileImagePath:", mobileImagePath, "isMobile:", isMobile)
    
    if (!isMobile) {
      console.log("[v0] Returning desktop image:", imagePath)
      return imagePath
    }
    
    // Se temos uma imagem mobile específica do banco de dados, usar ela
    if (mobileImagePath) {
      console.log("[v0] Using database mobile image:", mobileImagePath)
      return mobileImagePath
    }
    
    // Fallback: Se for mobile e for o cenário padrão
    if (imagePath.includes('cenario.png')) {
      const fallback = imagePath.replace('cenario.png', 'cenario-mobile.png')
      console.log("[v0] Using default fallback:", fallback)
      return fallback
    }
    
    // Para outras imagens, tentar inserir -mobile antes da extensão
    const fallback = imagePath.replace(/\.([^.]+)$/, '-mobile.$1')
    console.log("[v0] Using generated mobile path:", fallback)
    return fallback
  },

  init() {
    console.log("[Cenarios] Initializing module")
    this.loadActiveCenario()
    this.setupEventListeners()
  },

  showLoading() {
    const loadingOverlay = document.getElementById("cenario-loading")
    const imgEl = document.getElementById("cenario-background")
    const itemsContainer = document.getElementById("prateleiras-container")

    if (loadingOverlay) {
      loadingOverlay.style.display = "flex"
      loadingOverlay.classList.add("active")
      console.log("[v0] Loading overlay shown")
    }

    if (imgEl) {
      imgEl.style.opacity = "0"
    }

    if (itemsContainer) {
      itemsContainer.style.opacity = "0"
      itemsContainer.style.transition = "none"
    }
  },

  hideLoading() {
    const loadingOverlay = document.getElementById("cenario-loading")
    const itemsContainer = document.getElementById("prateleiras-container")

    console.log("[v0] hideLoading called, overlay element:", loadingOverlay)

    if (loadingOverlay) {
      loadingOverlay.style.display = "none"
      loadingOverlay.classList.remove("active")
      console.log("[v0] Loading overlay hidden - display set to none")
    } else {
      console.error("[v0] Loading overlay element not found!")
    }

    if (itemsContainer) {
      setTimeout(() => {
        itemsContainer.style.transition = "opacity 0.3s ease-in-out"
        itemsContainer.style.opacity = "1"
        console.log("[v0] Items container shown with fade-in")
      }, 100)
    }
  },

  async preloadImage(imagePath) {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = "anonymous"

      img.onload = () => {
        console.log("[v0] Image preloaded successfully:", imagePath)
        resolve(imagePath)
      }

      img.onerror = (e) => {
        console.error("[v0] Failed to preload image:", imagePath, "Error:", e)
        // Instead of rejecting, resolve anyway - the image may still work in the DOM
        console.warn("[v0] Continuing despite preload error...")
        resolve(imagePath)
      }

      img.src = imagePath
    })
  },

  async applyBackgroundAndWait(imagePath, mobileImagePath = null) {
    const imgEl = document.getElementById("cenario-background")

    if (!imgEl) {
      throw new Error("cenario-background element not found")
    }

    console.log("[v0] applyBackgroundAndWait called with - imagePath:", imagePath, "mobileImagePath:", mobileImagePath)
    
    // Usar imagem responsiva
    const responsiveImagePath = this.getResponsiveImagePath(imagePath, mobileImagePath)
    
    console.log("[v0] Final responsive path to apply:", responsiveImagePath)

    return new Promise((resolve, reject) => {
      imgEl.onload = () => {
        console.log("[v0] Image loaded in DOM:", responsiveImagePath)
        imgEl.style.transition = "opacity 0.3s ease-in-out"
        imgEl.style.opacity = "1"
        resolve()
      }

      imgEl.onerror = () => {
        console.warn("[v0] Mobile image not found, falling back to desktop:", responsiveImagePath)
        // Fallback para imagem desktop se mobile não existir
        if (responsiveImagePath !== imagePath) {
          imgEl.src = imagePath
        } else {
          reject(new Error("Failed to load image in DOM"))
        }
      }

      imgEl.src = responsiveImagePath
    })
  },

  async loadActiveCenario() {
    try {
      console.log("[v0] loadActiveCenario started")

      this.showLoading()

      const response = await fetch("/api/cenarios/active")
      const data = await response.json()

      console.log("[v0] API response received:", data)

      let imagePath, mobileImagePath
      if (data.success && data.cenario) {
        this.currentCenario = data.cenario
        
        // Priorizar imagem_url customizada do cenário, depois fallback para imagem padrão do tipo
        const baseImage = data.cenario.imagem_url || data.cenario.imagem_padrao || data.cenario.imagem
        imagePath = baseImage.startsWith("images/") ? baseImage : `images/${baseImage}`
        
        // Buscar imagem mobile se existir
        if (data.cenario.imagem_url_mobile) {
          mobileImagePath = data.cenario.imagem_url_mobile.startsWith("images/") 
            ? data.cenario.imagem_url_mobile 
            : `images/${data.cenario.imagem_url_mobile}`
        }
        
        console.log("[Cenarios] Active scenario loaded:", data.cenario.nome_personalizado)
      } else {
        imagePath = this.defaultCenarioPath
        mobileImagePath = this.defaultCenarioMobilePath
        console.log("[Cenarios] Using default scenario background")
      }

      // Preload a imagem correta baseada no tamanho da tela
      const imageToPreload = window.innerWidth < 1024 && mobileImagePath ? mobileImagePath : imagePath
      console.log("[v0] Preloading image:", imageToPreload)
      await this.preloadImage(imageToPreload)

      console.log("[v0] Applying background and waiting for load")
      console.log("[v0] About to call applyBackgroundAndWait with imagePath:", imagePath, "mobileImagePath:", mobileImagePath)
      await this.applyBackgroundAndWait(imagePath, mobileImagePath)

      console.log("[v0] Loading cenario items")
      if (window.loadItensCenario) {
        await window.loadItensCenario()
      }

      await new Promise((resolve) => setTimeout(resolve, 100))

      this.hideLoading()

      document.dispatchEvent(new CustomEvent("cenario:ready"))
      console.log("[v0] Event 'cenario:ready' dispatched - Everything ready")
    } catch (error) {
      console.error("[Cenarios] Error loading active scenario:", error)
      console.error("[v0] ERROR STACK:", error.stack)
      console.error("[v0] Falling back to default scenario images")

      try {
        const imageToPreload = window.innerWidth < 1024 ? this.defaultCenarioMobilePath : this.defaultCenarioPath
        await this.preloadImage(imageToPreload)
        await this.applyBackgroundAndWait(this.defaultCenarioPath, this.defaultCenarioMobilePath)

        if (window.loadItensCenario) {
          await window.loadItensCenario()
        }
      } catch (fallbackError) {
        console.error("[Cenarios] Failed to load default scenario:", fallbackError)
      }

      this.hideLoading()
      document.dispatchEvent(new CustomEvent("cenario:ready"))
    }
  },

  async setCenarioBackground(imagePath, retries = 5) {
    return new Promise((resolve) => {
      const cenarioImg = document.getElementById("cenario-background")

      if (cenarioImg) {
        cenarioImg.src = imagePath || this.defaultCenarioPath

        setTimeout(() => {
          cenarioImg.style.transition = "opacity 0.5s ease-in-out"
          cenarioImg.style.opacity = "1"
          console.log("[v0] Image applied with fade-in:", imagePath)
        }, 50)

        resolve()
      } else if (retries > 0) {
        console.log("[v0] Element not found, retrying...", retries)
        setTimeout(() => this.setCenarioBackground(imagePath, retries - 1).then(resolve), 200)
      } else {
        console.error("[Cenarios] Element not found after retries")
        resolve()
      }
    })
  },

  setupEventListeners() {
    if (window.WebSocketClient) {
      window.WebSocketClient.on("cenario_changed", () => {
        console.log("[Cenarios] Cenario changed via WebSocket (cenario_changed)")
        this.loadActiveCenario()
      })
    }

    // Listener para mudança de tamanho de tela (mobile <-> desktop)
    let resizeTimer
    let lastWidth = window.innerWidth
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        const currentWidth = window.innerWidth
        const wasMobile = lastWidth < 1024
        const isMobile = currentWidth < 1024
        
        // Só recarrega se mudou entre mobile e desktop
        if (wasMobile !== isMobile) {
          console.log("[Cenarios] Screen size changed from", wasMobile ? "mobile" : "desktop", "to", isMobile ? "mobile" : "desktop")
          this.loadActiveCenario()
          lastWidth = currentWidth
        }
      }, 250) // Debounce de 250ms
    })
  },

  async equiparCenario(estoqueId, nome) {
    try {
      console.log("[Cenarios] Equipping scenario:", estoqueId, nome)

      const response = await fetch(`/api/cenarios/equipar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estoque_id: estoqueId }),
      })

      const data = await response.json()

      if (data.success) {
        await this.loadActiveCenario()
        alert(`Cenário "${nome}" equipado com sucesso!`)
        console.log("[Cenarios] Scenario equipped successfully:", nome)
        return true
      } else {
        alert("Erro ao equipar cenário: " + (data.error || "Erro desconhecido"))
        return false
      }
    } catch (error) {
      console.error("[Cenarios] Error equipping scenario:", error)
      alert("Erro ao equipar cenário: " + error.message)
      return false
    }
  },

  async desmontarCenario() {
    try {
      const response = await fetch("/api/cenarios/desmontar", {
        method: "POST",
      })

      const data = await response.json()

      if (data.success) {
        await this.loadActiveCenario()
        alert("Cenário desmontado. Usando cenário padrão.")
        console.log("[Cenarios] Scenario unmounted, using default")
        return true
      } else {
        alert("Erro ao desmontar cenário: " + (data.error || "Erro desconhecido"))
        return false
      }
    } catch (error) {
      console.error("[Cenarios] Error unequipping scenario:", error)
      alert("Erro ao desmontar cenário: " + error.message)
      return false
    }
  },
}

// Expose globally
window.Cenarios = Cenarios
