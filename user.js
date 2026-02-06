// Funções relacionadas ao usuário
async function loadUserData() {
  try {
    const response = await fetch("/api/user")
    if (response.ok) {
      const data = await response.json()
      console.log("[v0] User data loaded:", data)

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
        }
        const nameElement = document.getElementById("user-display-name")
        const emailElement = document.getElementById("user-display-email")
        const avatarElement = document.getElementById("user-avatar")

        if (nameElement) {
            nameElement.textContent = data.user.username
            
            // APLICANDO ESTILO PIXEL NO NOME
            nameElement.style.fontFamily = "'VT323', monospace"
            nameElement.style.fontSize = "24px" // Bem grande para destacar
            nameElement.style.textTransform = "uppercase"
            nameElement.style.textShadow = "0 0 1px currentColor" // Efeito "bold" limpo
            nameElement.style.letterSpacing = "0.05em"
        }

        if (emailElement) {
            emailElement.textContent = data.user.email
            
            // APLICANDO ESTILO PIXEL NO EMAIL
            emailElement.style.fontFamily = "'VT323', monospace"
            emailElement.style.fontSize = "16px" // Tamanho bom para leitura
            emailElement.style.opacity = "0.7"
        }

        // Update avatar based on tier
        if (avatarElement && data.user.tier) {
          const tier = Number.parseInt(data.user.tier)
          
          const tierMap = {
            1: "bronze.png",
            2: "prata.png",
            3: "ouro.png",
            4: "platina.png",
            5: "diamante.png",
            6: "mestre.png",
          }
          const avatarFile = tierMap[tier] || "bronze.png"

          avatarElement.src = `images/${avatarFile}`
          avatarElement.alt = `Tier ${tier} avatar`
        }
      }
    } else {
      window.location.href = "/login"
    }
  } catch (error) {
    console.error("[v0] Erro ao carregar usuário:", error)
  }
}
