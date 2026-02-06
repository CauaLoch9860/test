/**
 * Sistema de verificação de ban do lado do cliente
 * Este arquivo intercepta respostas de ban e redireciona o usuário para a tela de login
 */

(function() {
  console.log('[v0] Ban Handler carregado')

  /**
   * Mostra mensagem de ban ao usuário
   */
  function showBanMessage(banInfo) {
    const message = banInfo.message || 'Sua conta foi banida.'
    
    // Remove qualquer modal existente
    const existingModal = document.getElementById('ban-modal')
    if (existingModal) {
      existingModal.remove()
    }
    
    // Cria modal de ban
    const modal = document.createElement('div')
    modal.id = 'ban-modal'
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.9);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 99999;
      font-family: Arial, sans-serif;
    `
    
    const content = document.createElement('div')
    content.style.cssText = `
      background: #1a1a1a;
      border: 2px solid #ff4444;
      border-radius: 8px;
      padding: 32px;
      max-width: 500px;
      text-align: center;
      color: white;
    `
    
    const icon = document.createElement('div')
    icon.style.cssText = 'font-size: 48px; margin-bottom: 16px;'
    icon.textContent = '🚫'
    
    const title = document.createElement('h2')
    title.style.cssText = 'color: #ff4444; margin: 0 0 16px 0; font-size: 24px;'
    title.textContent = 'Conta Banida'
    
    const messageText = document.createElement('p')
    messageText.style.cssText = 'margin: 0 0 8px 0; line-height: 1.6; font-size: 16px;'
    messageText.textContent = message
    
    const detailsText = document.createElement('p')
    detailsText.style.cssText = 'margin: 16px 0; color: #999; font-size: 14px;'
    
    if (banInfo.isPermanent) {
      detailsText.textContent = 'Este banimento é permanente.'
    } else if (banInfo.bannedUntil) {
      const until = new Date(banInfo.bannedUntil).toLocaleString('pt-BR')
      detailsText.textContent = `Você poderá acessar novamente após: ${until}`
    }
    
    const button = document.createElement('button')
    button.style.cssText = `
      background: #ff4444;
      color: white;
      border: none;
      padding: 12px 32px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 16px;
      margin-top: 16px;
      transition: background 0.2s;
    `
    button.textContent = 'Entendi'
    button.onmouseover = () => button.style.background = '#ff6666'
    button.onmouseout = () => button.style.background = '#ff4444'
    button.onclick = () => {
      window.location.href = '/login'
    }
    
    content.appendChild(icon)
    content.appendChild(title)
    content.appendChild(messageText)
    content.appendChild(detailsText)
    content.appendChild(button)
    modal.appendChild(content)
    document.body.appendChild(modal)
  }

  /**
   * Verifica se a resposta indica ban
   */
  function checkBanResponse(data) {
    if (data && data.banned === true) {
      console.log('[v0] Ban detectado:', data.banInfo)
      
      // Mostra mensagem de ban
      showBanMessage(data.banInfo || {})
      
      // Redireciona após 5 segundos
      setTimeout(() => {
        window.location.href = '/login'
      }, 5000)
      
      return true
    }
    return false
  }

  /**
   * Intercepta fetch global para verificar bans
   */
  const originalFetch = window.fetch
  window.fetch = function(...args) {
    return originalFetch.apply(this, args)
      .then(async response => {
        // Se for erro 403, verifica se é ban
        if (response.status === 403) {
          const clone = response.clone()
          try {
            const data = await clone.json()
            if (checkBanResponse(data)) {
              throw new Error('Usuário banido')
            }
          } catch (e) {
            // Se não for JSON ou der erro, continua normalmente
          }
        }
        return response
      })
  }

  /**
   * Verifica ban ao carregar a página
   */
  function checkBanOnLoad() {
    console.log('[v0] Verificando status de ban...')
    
    fetch('/api/check-auth')
      .then(response => response.json())
      .then(data => {
        if (checkBanResponse(data)) {
          console.log('[v0] Usuário está banido')
        } else if (data.authenticated) {
          console.log('[v0] Usuário autenticado e não banido')
        }
      })
      .catch(error => {
        console.error('[v0] Erro ao verificar autenticação:', error)
      })
  }

  // Verifica ban quando a página carrega
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkBanOnLoad)
  } else {
    checkBanOnLoad()
  }

  // Verifica ban quando o foco volta para a janela (detecta atualizações)
  window.addEventListener('focus', () => {
    console.log('[v0] Janela ganhou foco, verificando ban...')
    checkBanOnLoad()
  })

  // Expõe funções globalmente para uso em outros scripts
  window.BanHandler = {
    checkBanResponse,
    showBanMessage
  }

})()
