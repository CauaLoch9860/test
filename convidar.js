const Convidar = {
  currentTab: 'como-indicar',
  referralCode: '',
  referralLink: '',
  statsData: null, // Cache para re-renderização ao mudar idioma
  listData: null,  // Cache para re-renderização ao mudar idioma
  
  init() {
    console.log('[Mineroom] Sistema de convite iniciado')
    this.setupTabs()
    this.loadReferralCode()
    this.loadReferralStats()
    
    // Iniciar escuta de eventos de idioma
    this.subscribeToEvents()
    
    // Garantir que a interface estática esteja traduzida ao iniciar
    if (window.i18n && typeof window.i18n.updateInterface === 'function') {
      window.i18n.updateInterface()
    }
  },

  // Nova função para escutar mudança de idioma
  subscribeToEvents() {
    window.addEventListener('languageChanged', () => {
      console.log('[Mineroom] Idioma alterado na página Convidar')
      
      // 1. Atualizar textos estáticos (HTML)
      if (window.i18n) window.i18n.updateInterface()
      
      // 2. Re-renderizar dados dinâmicos se existirem
      if (this.statsData && this.statsData.bonusByCoins) {
        this.renderBonusBreakdown(this.statsData.bonusByCoins)
        // Atualiza o texto do botão do accordion dependendo do estado atual
        const btn = document.getElementById('btn-toggle-bonus')
        const breakdown = document.getElementById('bonus-breakdown')
        if (btn && breakdown) {
            const isHidden = breakdown.classList.contains('hidden')
            const span = btn.querySelector('span')
            if (span) {
                span.textContent = isHidden 
                    ? (window.i18n ? window.i18n.t('invite.seeAllCoins') : 'Ver todas as moedas')
                    : (window.i18n ? window.i18n.t('invite.hideCoins') : 'Ocultar moedas')
            }
        }
      }
      
      // 3. Re-renderizar lista
      if (this.listData) {
        this.renderReferralsList(this.listData)
      }
    })
  },
  
  setupTabs() {
    const tabs = document.querySelectorAll('.tab-btn')
    console.log('[Mineroom] Botões de aba encontrados:', tabs.length)
    
    tabs.forEach(tab => {
      const newTab = tab.cloneNode(true)
      tab.parentNode.replaceChild(newTab, tab)
      
      newTab.addEventListener('click', (e) => {
        const targetId = e.currentTarget.id
        const tabId = targetId.replace('tab-', '')
        
        console.log('[Mineroom] Clicou na aba:', tabId)
        this.switchTab(tabId)
      })
    })
  },
  
  switchTab(tabName) {
    console.log('[Mineroom] Trocando para:', tabName)
    this.currentTab = tabName
    
    const buttons = document.querySelectorAll('.tab-btn')
    buttons.forEach(btn => {
      const btnTab = btn.id.replace('tab-', '')
      if (btnTab === tabName) {
        btn.classList.remove('text-gray-400')
        btn.classList.add('text-white')
        btn.classList.remove('border-transparent')
        btn.classList.add('border-primary')
      } else {
        btn.classList.remove('text-white')
        btn.classList.add('text-gray-400')
        btn.classList.remove('border-primary')
        btn.classList.add('border-transparent')
      }
    })
    
    const contents = document.querySelectorAll('.tab-content')
    contents.forEach(content => {
      const contentTab = content.id.replace('content-', '')
      if (contentTab === tabName) {
        content.classList.remove('hidden')
      } else {
        content.classList.add('hidden')
      }
    })
    
    if (tabName === 'minhas-indicacoes') {
      this.loadReferralStats()
      this.loadReferralsList()
    }
  },
  
  async loadReferralCode() {
    try {
      const response = await fetch('/api/referral/code', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      const data = await response.json()
      if (data.success && data.referralCode) {
        this.referralCode = data.referralCode
        this.referralLink = `${window.location.origin}/ref/${data.referralCode}`
        const linkInput = document.getElementById('referral-link')
        if (linkInput) linkInput.value = this.referralLink
        this.setupShareButtons()
      }
    } catch (error) {
      console.error('[Mineroom] Erro ao carregar código:', error)
    }
  },
  
  setupShareButtons() {
    const btnCopy = document.getElementById('btn-copy-link')
    if (btnCopy) {
      const newBtn = btnCopy.cloneNode(true)
      btnCopy.parentNode.replaceChild(newBtn, btnCopy)
      
      newBtn.addEventListener('click', () => {
        const linkInput = document.getElementById('referral-link')
        if (linkInput) {
          linkInput.select()
          document.execCommand('copy')
          const originalHTML = newBtn.innerHTML
          
          // Tradução dinâmica
          const copiedText = window.i18n ? window.i18n.t('invite.copied') : 'Copiado!'
          
          newBtn.innerHTML = `<span class="text-green-400 font-bold">${copiedText}</span>`
          setTimeout(() => newBtn.innerHTML = originalHTML, 2000)
        }
      })
    }

    // Helper para pegar texto de compartilhamento traduzido
    const getShareText = () => window.i18n ? window.i18n.t('invite.shareMsg') : 'Vem minerar comigo no Mineroom! Use meu link exclusivo:'

    const btnWhatsapp = document.getElementById('btn-share-whatsapp')
    if (btnWhatsapp) {
      const newBtn = btnWhatsapp.cloneNode(true)
      btnWhatsapp.parentNode.replaceChild(newBtn, btnWhatsapp)
      newBtn.addEventListener('click', () => {
        const text = `${getShareText()} ${this.referralLink}`
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
      })
    }

    const btnTelegram = document.getElementById('btn-share-telegram')
    if (btnTelegram) {
      const newBtn = btnTelegram.cloneNode(true)
      btnTelegram.parentNode.replaceChild(newBtn, btnTelegram)
      newBtn.addEventListener('click', () => {
        const text = `${getShareText()} ${this.referralLink}`
        window.open(`https://t.me/share/url?url=${encodeURIComponent(this.referralLink)}&text=${encodeURIComponent(text)}`, '_blank')
      })
    }

    const btnTwitter = document.getElementById('btn-share-twitter')
    if (btnTwitter) {
      const newBtn = btnTwitter.cloneNode(true)
      btnTwitter.parentNode.replaceChild(newBtn, btnTwitter)
      newBtn.addEventListener('click', () => {
        const text = `${getShareText()} 🚀 ${this.referralLink}`
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank')
      })
    }
  },

  async loadReferralStats() {
    try {
      const response = await fetch('/api/referral/stats', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      const data = await response.json()
      if (data.success) {
        this.statsData = data.stats // Cachear dados

        const setVal = (id, val) => { 
            const el = document.getElementById(id)
            if(el) el.textContent = val 
        }
        setVal('total-referrals', data.stats.total || 0)
        setVal('active-referrals', data.stats.active || 0)
        
        // Atualizar bônus por moeda (todas as moedas do banco)
        const bonusByCoins = data.stats.bonusByCoins || {}
        
        // Atualizar MRN principal
        const mrnAmount = bonusByCoins.MRN?.amount || 0
        setVal('bonus-mrn-main', mrnAmount.toFixed(8))
        
        // Renderizar breakdown completo
        this.renderBonusBreakdown(bonusByCoins)
        
        // Setup accordion toggle
        this.setupBonusAccordion()
      }
    } catch (e) { console.error('[Mineroom] Erro ao carregar stats:', e) }
  },
  
  renderBonusBreakdown(bonusByCoins) {
    const container = document.getElementById('bonus-breakdown')
    if (!container) return
    
    // Exibir TODAS as moedas cadastradas no banco
    const coinsToShow = Object.entries(bonusByCoins)
      .sort(([a], [b]) => {
        // Ordem: MRN primeiro, depois as principais, depois alfabética
        const order = { MRN: 0, BRL: 1, USDT: 2, BTC: 3 }
        const aOrder = order[a] !== undefined ? order[a] : 999
        const bOrder = order[b] !== undefined ? order[b] : 999
        if (aOrder !== bOrder) return aOrder - bOrder
        return a.localeCompare(b)
      })
    
    if (coinsToShow.length === 0) {
      // Tradução dinâmica
      const msg = window.i18n ? window.i18n.t('invite.noBonus') : 'Nenhum bônus ainda'
      container.innerHTML = `<p class="text-xs text-gray-500 text-center py-2">${msg}</p>`
      return
    }
    
    container.innerHTML = coinsToShow.map(([symbol, data]) => {
      const decimals = symbol === 'BRL' ? 2 : 8
      const amount = data.amount.toFixed(decimals)
      const hasBonus = data.amount > 0
      
      return `
        <div class="flex items-center justify-between py-1 ${hasBonus ? '' : 'opacity-50'}">
          <span class="text-gray-400 text-xs font-medium">${symbol}:</span>
          <span class="text-sm font-bold ${hasBonus ? 'text-white' : 'text-gray-500'}">${amount}</span>
        </div>
      `
    }).join('')
  },
  
  setupBonusAccordion() {
    const btn = document.getElementById('btn-toggle-bonus')
    const breakdown = document.getElementById('bonus-breakdown')
    const arrow = document.getElementById('arrow-icon')
    
    if (!btn || !breakdown || !arrow) return
    
    // Remove old listener
    const newBtn = btn.cloneNode(true)
    btn.parentNode.replaceChild(newBtn, btn)
    
    newBtn.addEventListener('click', () => {
      const isHidden = breakdown.classList.contains('hidden')
      const span = newBtn.querySelector('span')
      
      if (isHidden) {
        breakdown.classList.remove('hidden')
        arrow.style.transform = 'rotate(180deg)'
        if(span) span.textContent = window.i18n ? window.i18n.t('invite.hideCoins') : 'Ocultar moedas'
      } else {
        breakdown.classList.add('hidden')
        arrow.style.transform = 'rotate(0deg)'
        if(span) span.textContent = window.i18n ? window.i18n.t('invite.seeAllCoins') : 'Ver todas as moedas'
      }
    })
  },

  async loadReferralsList() {
    try {
      const response = await fetch('/api/referral/list', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      const data = await response.json()
      if (data.success) {
        this.listData = data.referrals || [] // Cachear dados
        this.renderReferralsList(this.listData)
      }
    } catch (e) { console.error('[Mineroom] Erro ao carregar lista:', e) }
  },

  renderReferralsList(referrals) {
    const tbody = document.getElementById('referrals-table-body')
    if (!tbody) return
    
    // Se a lista estiver vazia, renderiza o "Empty State" traduzido
    if (!referrals || referrals.length === 0) {
        const noRefText = window.i18n ? window.i18n.t('invite.noReferrals') : 'Você ainda não tem indicações'
        const shareText = window.i18n ? window.i18n.t('invite.shareToStart') : 'Compartilhe seu link para começar'

        tbody.innerHTML = `
            <tr>
              <td colspan="4" class="px-4 py-8 text-center text-gray-400">
                <div class="flex flex-col items-center gap-2">
                  <svg class="size-12 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>
                  </svg>
                  <p class="text-sm">${noRefText}</p>
                  <p class="text-xs text-gray-500">${shareText}</p>
                </div>
              </td>
            </tr>
        `
        return
    }

    // Traduções de status
    const activeText = window.i18n ? window.i18n.t('invite.statusActive') : 'Ativo'
    const inactiveText = window.i18n ? window.i18n.t('invite.statusInactive') : 'Inativo'
    
    // Mapeamento de idioma para data
    let dateLocale = 'pt-BR'
    if (window.i18n) {
        if (window.i18n.currentLanguage === 'en') dateLocale = 'en-US'
        if (window.i18n.currentLanguage === 'es') dateLocale = 'es-ES'
    }

    tbody.innerHTML = referrals.map(ref => {
      // Processar bonusBreakdown (formato: "MRN:0.5|BRL:10.00|BTC:0.0001")
      let bonusText = '0.00000000'
      if (ref.bonusBreakdown) {
        const bonuses = ref.bonusBreakdown.split('|').map(b => {
          const [coin, amount] = b.split(':')
          return `${parseFloat(amount).toFixed(coin === 'BRL' ? 2 : 8)} ${coin}`
        })
        bonusText = bonuses.join('<br>')
      }
      
      const statusLabel = ref.isActive ? activeText : inactiveText
      
      return `
        <tr class="border-b border-white/5 hover:bg-white/5">
          <td class="px-4 py-3 text-sm text-white">${ref.username || 'User'}</td>
          <td class="px-4 py-3 text-sm text-gray-400">${new Date(ref.createdAt).toLocaleDateString(dateLocale)}</td>
          <td class="px-4 py-3"><span class="${ref.isActive ? 'text-green-400' : 'text-gray-500'} font-bold text-xs">${statusLabel}</span></td>
          <td class="px-4 py-3 text-sm font-bold text-warning">${bonusText}</td>
        </tr>
      `
    }).join('')
  }
}

// Auto-init when included in scripts.js
if (typeof window !== 'undefined') {
  window.Convidar = Convidar
}