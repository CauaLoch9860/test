// Sistema de Internacionalizacao (i18n) - Mineroom
// Suporta: Portugues (pt-br), English (en), Espanol (es)

class I18n {
  constructor() {
    this.currentLanguage = 'pt-br'
    this.translations = {}
    this.fallbackLanguage = 'en'
  }

  // Carregar dicionario de idioma
  async loadLanguage(lang) {
    try {
      const response = await fetch(`/translations/${lang}.js`)
      if (!response.ok) {
        console.warn(`[v0] Idioma ${lang} nao encontrado, usando fallback`)
        return false
      }
      
      const content = await response.text()
      // Executar o conteudo do arquivo para obter o objeto translations
      const translations = eval(`(${content})`)
      this.translations[lang] = translations
      console.log(`[v0] Idioma ${lang} carregado com sucesso. Chaves: ${Object.keys(translations).length}`)
      return true
    } catch (error) {
      console.error(`[v0] Erro ao carregar idioma ${lang}:`, error)
      return false
    }
  }

  // Definir idioma atual
  async setLanguage(lang, saveToDb = true) {
    console.log(`[v0] Mudando idioma para: ${lang}`)
    
    // Carregar traducoes se ainda nao estiverem em memoria
    if (!this.translations[lang]) {
      const loaded = await this.loadLanguage(lang)
      if (!loaded && lang !== this.fallbackLanguage) {
        await this.loadLanguage(this.fallbackLanguage)
        lang = this.fallbackLanguage
      }
    }

    this.currentLanguage = lang

    // Salvar no banco de dados
    if (saveToDb) {
      try {
        await fetch('/api/user/language', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language: lang })
        })
      } catch (error) {
        console.error('[v0] Erro ao salvar idioma no banco:', error)
      }
    }

    // Atualizar toda a interface
    this.updateInterface()
    this.notifyLanguageChange()
    
    // Disparar evento customizado para outros componentes reagirem
    window.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: lang } }))
  }

  // Obter traducao por chave (suporta nested keys: "menu.inicio")
  t(key, params = {}) {
    const keys = key.split('.')
    let value = this.translations[this.currentLanguage]

    // Navegar pelo objeto de traducoes
    for (const k of keys) {
      if (value && value[k]) {
        value = value[k]
      } else {
        console.warn(`[v0] Traducao nao encontrada: ${key} (${this.currentLanguage})`)
        return key
      }
    }

    // Interpolar parametros {variavel}
    if (typeof value === 'string' && Object.keys(params).length > 0) {
      return value.replace(/\{(\w+)\}/g, (match, param) => {
        return params[param] !== undefined ? params[param] : match
      })
    }

    return value
  }

  // Atualizar todos os elementos com data-i18n
  updateInterface() {
    // Elementos com data-i18n="key"
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.getAttribute('data-i18n')
      const translation = this.t(key)
      
      // Verificar se tem atributo data-i18n-attr para traduzir atributos
      const attr = element.getAttribute('data-i18n-attr')
      if (attr) {
        element.setAttribute(attr, translation)
      } else {
        element.textContent = translation
      }
    })

    // Elementos com data-i18n-placeholder para placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
      const key = element.getAttribute('data-i18n-placeholder')
      element.placeholder = this.t(key)
    })

    // Elementos com data-i18n-html para conteudo HTML
    document.querySelectorAll('[data-i18n-html]').forEach(element => {
      const key = element.getAttribute('data-i18n-html')
      element.innerHTML = this.t(key)
    })
  }

  // Detectar idioma do navegador
  detectBrowserLanguage() {
    const browserLang = navigator.language || navigator.userLanguage
    console.log(`[v0] Idioma do navegador detectado: ${browserLang}`)

    // Mapear idiomas do navegador para nossos idiomas suportados
    if (browserLang.startsWith('pt')) return 'pt-br'
    if (browserLang.startsWith('es')) return 'es'
    if (browserLang.startsWith('en')) return 'en'
    
    return 'en' // Fallback para ingles
  }

  // Inicializar sistema i18n
  async initialize(userLanguage = null) {
    console.log('[v0] Inicializando sistema i18n...')

    // Prioridade: 1) Idioma do usuario no banco, 2) Idioma do navegador, 3) Fallback
    let targetLanguage = userLanguage || this.detectBrowserLanguage()

    // Carregar traducoes
    await this.loadLanguage(targetLanguage)
    
    // Se falhou, carregar fallback
    if (!this.translations[targetLanguage]) {
      await this.loadLanguage(this.fallbackLanguage)
      targetLanguage = this.fallbackLanguage
    }

    this.currentLanguage = targetLanguage
    this.updateInterface()
    this.notifyLanguageChange()

    console.log(`[v0] Sistema i18n inicializado com idioma: ${targetLanguage}`)
  }

  // Obter idioma atual
  getCurrentLanguage() {
    return this.currentLanguage
  }

  // Obter idiomas disponiveis
  getAvailableLanguages() {
    return [
      { code: 'pt-br', name: 'Portugues', flag: '🇧🇷' },
      { code: 'en', name: 'English', flag: '🇺🇸' },
      { code: 'es', name: 'Espanol', flag: '🇪🇸' }
    ]
  }

  // Alias para compatibilidade
  updatePageTranslations() {
    this.updateInterface()
  }

  // Notificar componentes sobre mudanca de idioma
  notifyLanguageChange() {
    console.log('[v0] notifyLanguageChange - dispatching languageChanged event with lang:', this.currentLanguage)
    
    // Disparar evento customizado para outros componentes reagirem
    window.dispatchEvent(new CustomEvent('languageChanged', { 
      detail: { language: this.currentLanguage } 
    }))
    
    // Re-renderizar componentes dinamicos
    if (window.Ranking && typeof window.Ranking.render === 'function') {
      window.Ranking.render()
    }
    if (window.Market && typeof window.Market.renderItems === 'function') {
      window.Market.renderItems()
    }
    if (window.Loja && typeof window.Loja.renderProducts === 'function') {
      window.Loja.renderProducts()
    }
    if (window.Notifications && typeof window.Notifications.render === 'function') {
      window.Notifications.render()
    }
    if (window.ContextMenu && typeof window.ContextMenu.updateAllTexts === 'function') {
      window.ContextMenu.updateAllTexts()
    }
  }
}

// Criar instancia global
window.i18n = new I18n()
