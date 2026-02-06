let isSpyMode = false
let spyUserId = null
let spyUsername = null
const originalMiningData = null

console.log("[v0] cenario.js loaded - version 3.7 Config Green Style")

// ====================================================================================
// FUNÇÕES DE LOADING - EXPOSTAS GLOBALMENTE LOGO NO INÍCIO
// ====================================================================================

function showLoadingOverlay() {
  const existing = document.querySelector(".cenario-loading")
  if (existing) return
  
  const container = document.getElementById("cenario-container")
  if (!container) return
  
  const loadingText = window.i18n ? window.i18n.t('contextMenu.loading') : 'CARREGANDO...'
  
  // Criar overlay APENAS no container do cenário (sem loops pesados)
  const overlay = document.createElement("div")
  overlay.className = "cenario-loading absolute inset-0 flex items-center justify-center bg-black/90 backdrop-blur-md z-[9999]"
  overlay.innerHTML = `<div class="flex flex-col items-center justify-center gap-2"><img src="images/raposa.gif" alt="Carregando..." class="w-16 h-auto object-contain"><p class="text-[9px] font-bold text-white/60 tracking-widest uppercase">${loadingText}</p></div>`
  container.appendChild(overlay)
}

function hideLoadingOverlay() {
  const overlay = document.querySelector(".cenario-loading")
  if (overlay) overlay.remove()
}

// Expor funções globalmente IMEDIATAMENTE
window.showLoadingOverlay = showLoadingOverlay
window.hideLoadingOverlay = hideLoadingOverlay
console.log("[v0] ✓ Funções de loading expostas globalmente")

// ====================================================================================
// 1. CONTEXT MENU & MODAIS (PADRONIZADOS COM O TEMA)
// ====================================================================================

const ContextMenu = {
  menuElement: null,
  currentItem: null,
  modalElement: null,
  detalhesModalElement: null,
  moedas: [],

  initialized: false,
  
  init() {
    // Prevent duplicate initialization
    if (this.initialized) {
      console.log("[v0] ContextMenu já inicializado, pulando...")
      return
    }
    this.initialized = true
    
    this.createMenuElement()
    this.createConfigModal()
    this.createDetalhesModal()
    
    // Update all texts after i18n is ready
    setTimeout(() => {
      this.updateAllTexts()
    }, 500)

    // Listeners Globais para fechar o menu ao clicar fora
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".item-cenario") && !e.target.closest("#item-context-menu")) {
        this.close()
      }
    })

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.close(); this.closeModal(); this.closeDetalhesModal();
      }
    })

    this.observeContainer()
    console.log("[v0] ContextMenu Padronizado inicializado")
  },

  // --- UPDATE ALL TEXTS ---
  updateAllTexts() {
    if (!window.i18n || typeof window.i18n.t !== 'function' || !window.i18n.translations[window.i18n.currentLanguage]) {
      setTimeout(() => this.updateAllTexts(), 300)
      return
    }
    
    this.updateMenuTexts()
    this.updateConfigModalTexts()
    this.updateDetalhesModalTexts()
  },
  
  updateMenuTexts() {
    console.log("[v0] updateMenuTexts called, i18n ready?", !!window.i18n, "lang:", window.i18n?.currentLanguage)
    if (!window.i18n || typeof window.i18n.t !== 'function') return
    
    const configSpan = document.getElementById("menu-text-configurar")
    const guardarSpan = document.getElementById("menu-text-guardar")
    const detalhesSpan = document.getElementById("menu-text-detalhes")
    
    console.log("[v0] Spans found:", { config: !!configSpan, guardar: !!guardarSpan, detalhes: !!detalhesSpan })
    
    const configText = window.i18n.t('contextMenu.configure')
    const storeText = window.i18n.t('contextMenu.storeItem')
    const detailsText = window.i18n.t('contextMenu.viewDetails')
    
    console.log("[v0] Translated texts:", { configText, storeText, detailsText })
    
    if (configSpan) configSpan.textContent = configText
    if (guardarSpan) guardarSpan.textContent = storeText
    if (detalhesSpan) detalhesSpan.textContent = detailsText
  },
  
  updateConfigModalTexts() {
    const modal = document.getElementById("config-modal")
    if (!modal) return
    
    const title = modal.querySelector("h3")
    if (title) title.textContent = window.i18n.t('contextMenu.configureMining')
    
    const labels = modal.querySelectorAll("p.text-xs")
    if (labels[0]) labels[0].textContent = window.i18n.t('contextMenu.item')
    if (labels[1]) labels[1].textContent = window.i18n.t('contextMenu.currentCoin')
    
    const availableLabel = modal.querySelector("label.block")
    if (availableLabel) availableLabel.textContent = window.i18n.t('contextMenu.available')
    
    const cancelBtn = modal.querySelector("#config-cancel-btn")
    if (cancelBtn) cancelBtn.textContent = window.i18n.t('contextMenu.cancel')
    
    const saveBtn = modal.querySelector("#config-save-btn")
    if (saveBtn) saveBtn.textContent = window.i18n.t('contextMenu.saveConfig')
  },
  
  updateDetalhesModalTexts() {
    const modal = document.getElementById("detalhes-modal")
    if (!modal) return
    
    const title = modal.querySelector("#detalhes-titulo")
    if (title) title.textContent = window.i18n.t('contextMenu.details')
    
    const closeBtn = modal.querySelector("#detalhes-fechar-btn")
    if (closeBtn) closeBtn.textContent = window.i18n.t('contextMenu.close')
  },
  
  createMenuElement() {
    const menu = document.createElement("div")
    menu.id = "item-context-menu"
    menu.className = "fixed z-[9999] bg-popover/95 border border-border rounded-lg shadow-xl py-1 min-w-[180px] hidden backdrop-blur-md"
    
    const btnClass = "w-full px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-accent hover:text-accent-foreground flex items-center gap-3 transition-colors duration-200"

    const configText = window.i18n?.t('contextMenu.configure') || 'Configure'
    const storeText = window.i18n?.t('contextMenu.storeItem') || 'Store in Stock'
    const detailsText = window.i18n?.t('contextMenu.viewDetails') || 'View Details'

    menu.innerHTML = `
      <button data-action="configurar" class="${btnClass} hidden">
        <svg class="size-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
        <span id="menu-text-configurar">${configText}</span>
      </button>
      <button data-action="guardar" class="${btnClass}">
        <svg class="size-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"/></svg>
        <span id="menu-text-guardar">${storeText}</span>
      </button>
      <button data-action="detalhes" class="${btnClass}">
        <svg class="size-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        <span id="menu-text-detalhes">${detailsText}</span>
      </button>
    `

    menu.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation(); this.handleAction(btn.dataset.action);
      })
    })
    document.body.appendChild(menu)
    this.menuElement = menu
  },

  // --- MODAL CONFIG ---
  createConfigModal() {
    const modal = document.createElement("div")
    modal.id = "config-modal"
    modal.className = "fixed inset-0 z-[10000] hidden items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity"
    
    modal.innerHTML = `
      <div class="bg-card rounded-lg shadow-2xl w-full max-w-md mx-4 p-6 transform transition-all scale-100">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-lg font-bold text-foreground tracking-wide">CONFIGURAR MINERAÇÃO</h3>
          <button id="config-modal-close" class="text-muted-foreground hover:text-foreground transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        
        <div class="mb-6 bg-accent/30 p-4 rounded-lg">
          <p class="text-xs text-muted-foreground uppercase tracking-wider mb-2">Item</p>
          <div class="flex items-center gap-3 mb-3">
            <img id="config-item-img" src="" class="w-12 h-12 object-contain" />
            <p class="text-sm font-bold text-foreground" id="config-item-nome"></p>
          </div>
          <div class="h-px w-full bg-border/30 mb-3"></div>
          <p class="text-xs text-muted-foreground uppercase tracking-wider mb-2">Moeda Atual</p>
          <span id="config-moeda-atual-container" class="flex items-center gap-2">
            <img id="config-moeda-atual-img" src="/placeholder.svg" class="w-5 h-5 hidden object-contain" />
            <span id="config-moeda-atual" class="text-sm font-medium text-foreground">Nenhuma</span>
          </span>
        </div>

        <div class="mb-6">
          <label class="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Disponíveis</label>
          <div id="config-moedas-list" class="grid grid-cols-2 gap-2 max-h-[280px] overflow-y-auto custom-scrollbar p-1">
            <div class="text-center text-muted-foreground py-4 col-span-2">Carregando moedas...</div>
          </div>
          <input type="hidden" id="config-moeda-select" value="" />
        </div>

        <div class="flex gap-3">
          <button id="config-cancel-btn" class="flex-1 px-4 py-3 bg-muted hover:bg-muted/80 text-foreground text-xs font-bold uppercase rounded-md border border-border transition-colors">Cancelar</button>
          <button id="config-save-btn" class="flex-1 px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold uppercase rounded-md shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98]">Salvar Configuração</button>
        </div>
      </div>
    `
    modal.querySelector("#config-modal-close").addEventListener("click", () => this.closeModal())
    modal.querySelector("#config-cancel-btn").addEventListener("click", () => this.closeModal())
    modal.querySelector("#config-save-btn").addEventListener("click", () => this.saveConfig())
    modal.addEventListener("click", (e) => { if (e.target === modal) this.closeModal() })
    document.body.appendChild(modal)
    this.modalElement = modal
  },

  // --- MODAL DETALHES ---
  createDetalhesModal() {
    const modal = document.createElement("div")
    modal.id = "detalhes-modal"
    modal.className = "fixed inset-0 z-[10000] hidden items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity"
    
    modal.innerHTML = `
      <div class="bg-card border border-border rounded-lg shadow-2xl w-full max-w-md mx-4 overflow-hidden flex flex-col">
        <div class="bg-muted/30 border-b border-border p-4 flex items-center justify-between shrink-0">
          <h3 id="detalhes-titulo" class="text-sm font-bold text-foreground uppercase tracking-widest pl-3 border-l-2 border-primary">Detalhes</h3>
          <button id="detalhes-modal-close" class="text-muted-foreground hover:text-foreground transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div id="detalhes-content" class="p-5 overflow-y-auto custom-scrollbar bg-card">
          <div class="flex justify-center py-6"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
        </div>
        <div class="bg-muted/30 p-4 border-t border-border shrink-0">
          <button id="detalhes-fechar-btn" class="w-full py-2.5 bg-muted hover:bg-accent text-foreground text-xs font-bold uppercase tracking-widest rounded-md border border-border transition-all">Fechar</button>
        </div>
      </div>
    `
    modal.querySelector("#detalhes-modal-close").addEventListener("click", () => this.closeDetalhesModal())
    modal.querySelector("#detalhes-fechar-btn").addEventListener("click", () => this.closeDetalhesModal())
    modal.addEventListener("click", (e) => { if (e.target === modal) this.closeDetalhesModal() })
    document.body.appendChild(modal)
    this.detalhesModalElement = modal
  },

  isExcludedType(tipo) { return ["prateleira", "rack"].includes(tipo?.toLowerCase()) },
  isGpuType(itemElement) {
    const tipoItemId = itemElement.dataset.tipoItemId
    return tipoItemId === "3"
  },

  attachToItem(itemElement) {
    // Previne anexar listeners duplicados - verifica se já tem handler
    if (itemElement._contextMenuHandler) {
      return
    }

    const isSpyMode = window.isSpyMode || sessionStorage.getItem("spyMode")
    
    const openMenuHandler = (e) => {
      if (e.type === 'click' && itemElement.classList.contains('was-dragged')) {
        itemElement.classList.remove('was-dragged');
        return;
      }
      
      e.preventDefault();
      e.stopPropagation();
      
      if (isSpyMode) {
        // No spy mode, sempre mostrar detalhes (sem permitir edição)
        const itemId = itemElement.dataset.itemId;
        const tipo = itemElement.dataset.tipo;
        this.mostrarDetalhes(itemId, tipo, itemElement);
      } else {
        console.log("[v0] Context menu (cenario) ativado para:", itemElement.dataset.tipo)
        this.show(e, itemElement);
      }
    };

    itemElement.addEventListener("click", openMenuHandler);
    itemElement.addEventListener("contextmenu", openMenuHandler);
    itemElement._contextMenuHandler = openMenuHandler
  },

  observeContainer() {
    const container = document.getElementById("prateleiras-container")
    if (!container) { setTimeout(() => this.observeContainer(), 500); return; }
    this.attachToExistingItems(container)
    
    // Observador para novos itens dentro do container
    const itemObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === 1 && node.tagName === "IMG") this.attachToItem(node)
        })
      })
    })
    itemObserver.observe(container, { childList: true, subtree: true })
    
    // Observador do body para detectar quando o container é recriado (navegação SPA)
    const bodyObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === 1) {
            const newContainer = node.id === "prateleiras-container" 
              ? node 
              : node.querySelector?.("#prateleiras-container")
            if (newContainer) {
              console.log("[v0] ContextMenu (cenario): Container recriado após navegação, reanexando...")
              setTimeout(() => {
                this.attachToExistingItems(newContainer)
                itemObserver.observe(newContainer, { childList: true, subtree: true })
              }, 100)
            }
          }
        })
      })
    })
    bodyObserver.observe(document.body, { childList: true, subtree: true })
  },
  
  attachToExistingItems(container) { container.querySelectorAll("img[data-item-id]").forEach((item) => this.attachToItem(item)) },

  reattachListeners() {
    console.log("[v0] ContextMenu (cenario): Reanexando listeners aos itens")
    const container = document.getElementById("prateleiras-container")
    if (container) {
      this.attachToExistingItems(container)
    }
  },

  show(e, itemElement) {
    const menu = this.menuElement
    const tipo = itemElement.dataset.tipo?.toLowerCase() || ""
    
    this.currentItem = itemElement
    
    // Update menu texts with current language
    this.updateMenuTexts()
    
    const isFixedItem = tipo.startsWith("pc") || tipo.startsWith("personagem") || tipo === "mesa" || tipo === "cadeira"
    const isStorageItem = tipo === "rack" || tipo === "prateleira" || tipo === "estante"
    
    const guardarBtn = menu.querySelector('[data-action="guardar"]')
    if (guardarBtn) { 
      isFixedItem ? guardarBtn.classList.add("hidden") : guardarBtn.classList.remove("hidden")
    }
    
    const configBtn = menu.querySelector('[data-action="configurar"]')
    if (configBtn) {
      (!isFixedItem && !isStorageItem) ? configBtn.classList.remove("hidden") : configBtn.classList.add("hidden")
    }

    let x = e.clientX; let y = e.clientY;
    
    if (x + 180 > window.innerWidth) x = window.innerWidth - 180 - 10
    if (y + 140 > window.innerHeight) y = window.innerHeight - 140 - 10
    
    menu.style.left = `${x}px`; menu.style.top = `${y}px`
    menu.classList.remove("hidden")
  },

  close() { if (this.menuElement) this.menuElement.classList.add("hidden"); this.currentItem = null; },
  closeModal() { if (this.modalElement) { this.modalElement.classList.add("hidden"); this.modalElement.classList.remove("flex"); } },
  closeDetalhesModal() { if (this.detalhesModalElement) { this.detalhesModalElement.classList.add("hidden"); this.detalhesModalElement.classList.remove("flex"); } },

  async handleAction(action) {
    const item = this.currentItem; if (!item) return;
    const itemId = item.dataset.itemId; const tipo = item.dataset.tipo;
    
    this.close();

    if (action === "guardar") await this.guardarNoEstoque(itemId, tipo, item);
    else if (action === "detalhes") await this.mostrarDetalhes(itemId, tipo, item);
    else if (action === "configurar") await this.openConfigModal(itemId, tipo, item);
  },

  async guardarNoEstoque(itemId, tipo, itemElement) {
    const tipoItem = (tipo || "").toLowerCase();
    const isFixed = tipoItem.startsWith("pc") || tipoItem.startsWith("personagem") || tipoItem === "mesa" || tipoItem === "cadeira";
    if (isFixed) { 
      const fixedItemMsg = window.i18n ? window.i18n.t('contextMenu.fixedItem') : 'Este item faz parte do cenário fixo e não pode ser guardado.'
      alert(fixedItemMsg); 
      this.close(); 
      return; 
    }

    // Mostrar loading IMEDIATAMENTE quando o usuário inicia a ação
    window.showLoadingOverlay();

    try {
      const response = await fetch(`/api/itens-cenario/${itemId}/mover-para-estoque`, { method: "POST", headers: { "Content-Type": "application/json" } });
      const data = await response.json();
      if (data.success) {
        itemElement.remove();
        if (window.Estoque) window.Estoque.loadItems();
        if (window.Mining && typeof window.Mining.recarregarTaxas === "function") window.Mining.recarregarTaxas();
        await this.notificarMudancaCenario();
        window.hideLoadingOverlay();
      } else { 
        window.hideLoadingOverlay();
        const errorSavingMsg = window.i18n ? window.i18n.t('contextMenu.errorSaving') : 'Erro ao guardar'
        alert(data.error || errorSavingMsg); 
      }
    } catch (error) { 
      window.hideLoadingOverlay();
      console.error(error); 
      const errorSavingMsg = window.i18n ? window.i18n.t('contextMenu.errorSaving') : 'Erro ao guardar'
      alert(errorSavingMsg); 
    }
  },

  async notificarMudancaCenario() { try { await fetch("/api/mining/refresh", { method: "POST", headers: { "Content-Type": "application/json" } }); } catch (e) {} },

  // --- FUNÇÃO ALTERADA: openConfigModal ---
  async openConfigModal(itemId, tipo, itemElement) {
    const modal = this.modalElement
    modal.dataset.itemId = itemId
    
    // Header Info
    modal.querySelector("#config-moeda-atual").textContent = itemElement.dataset.moedaSimbolo || "Nenhuma"
    const imgEl = modal.querySelector("#config-moeda-atual-img")
    
    const moedasList = modal.querySelector("#config-moedas-list")
    const hiddenInput = modal.querySelector("#config-moeda-select")
    
    const moedaAtualId = itemElement.dataset.moedaId || ""
    hiddenInput.value = moedaAtualId
    
    // Loader
    const loadingWalletsText = window.i18n ? window.i18n.t('contextMenu.loadingWallets') : 'Carregando carteiras...'
    moedasList.innerHTML = `<div class="text-center text-muted-foreground py-4 col-span-2 flex flex-col items-center gap-2"><div class="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div><span class="text-xs">${loadingWalletsText}</span></div>`
    
    modal.classList.remove("hidden"); modal.classList.add("flex");
    
    try {
      // 1. Carrega imagem e nome do Item
      const detailsRes = await fetch(`/api/itens-cenario/${itemId}/detalhes`)
      const detailsData = await detailsRes.json()
      if (detailsData.success) {
        const { tipoItem } = detailsData
        modal.querySelector("#config-item-nome").textContent = tipoItem.nome
        const itemImg = modal.querySelector("#config-item-img")
        itemImg.src = `/${tipoItem.imagem}`
      }
      
      // 2. Carrega moedas
      const response = await fetch(`/api/tipos-itens/${itemElement.dataset.tipoItemId}/moedas`)
      const data = await response.json()
      if (data.success && data.moedas.length > 0) {
        this.moedas = data.moedas
        
        // Atualiza header
        if (moedaAtualId) {
            const currentCoin = data.moedas.find(m => m.id == moedaAtualId);
            if (currentCoin) {
                modal.querySelector("#config-moeda-atual").textContent = currentCoin.simbolo;
                imgEl.src = `/${currentCoin.icone}`;
                imgEl.classList.remove("hidden");
            } else {
                modal.querySelector("#config-moeda-atual").textContent = "Nenhuma";
                imgEl.classList.add("hidden");
            }
        } else {
            modal.querySelector("#config-moeda-atual").textContent = "Nenhuma";
            imgEl.classList.add("hidden");
        }

        // --- RENDERIZAÇÃO DOS CARDS (ESTILO VERDE SUTIL E MENOR) ---
        moedasList.innerHTML = data.moedas.map(m => {
          const isSelected = m.id == hiddenInput.value
          
          // Estilo condicional: Verde sutil quando selecionado, hover verde sutil quando não.
          // Padding reduzido para p-2.5
          const containerClass = isSelected 
              ? "border-green-500/50 bg-green-500/10 shadow-[inset_0_0_10px_rgba(34,197,94,0.1)] opacity-100" 
              : "border-border bg-card/50 hover:border-green-500/30 hover:bg-green-500/5 opacity-80 hover:opacity-100";
          
          // Texto verde quando selecionado
          const symbolClass = isSelected ? "text-green-500" : "text-foreground";

          return `
            <div class="moeda-option group relative flex items-center gap-3 p-2.5 rounded-xl border-2 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${containerClass}" data-moeda-id="${m.id}">
              
              <div class="relative w-9 h-9 shrink-0 flex items-center justify-center bg-black/20 rounded-lg p-1 border border-white/5">
                 <img src="/${m.icone}" alt="${m.nome}" class="w-full h-full object-contain filter drop-shadow-md" onerror="this.style.display='none'" />
              </div>
              
              <div class="flex flex-col min-w-0">
                <span class="text-[11px] font-black uppercase tracking-wider ${symbolClass} transition-colors">${m.simbolo}</span>
                <span class="text-[9px] text-muted-foreground truncate font-medium group-hover:text-foreground/80 transition-colors">${m.nome}</span>
              </div>
              
              </div>`
        }).join("")
        
        // --- INTERAÇÃO DE CLIQUE (ATUALIZADA PARA O NOVO ESTILO) ---
        moedasList.querySelectorAll(".moeda-option").forEach(opt => {
          opt.addEventListener("click", () => {
            // Remove estados ativos de todos (volta ao padrão hover verde sutil)
            moedasList.querySelectorAll(".moeda-option").forEach(o => {
               o.className = "moeda-option group relative flex items-center gap-3 p-2.5 rounded-xl border-2 border-border bg-card/50 hover:border-green-500/30 hover:bg-green-500/5 opacity-80 hover:opacity-100 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]";
               const s = o.querySelector("span.font-black");
               if(s) s.className = "text-[11px] font-black uppercase tracking-wider text-foreground transition-colors";
               // Remove bolinha se houver (para garantir limpeza)
               const b = o.querySelector(".absolute.top-2.right-2"); if(b) b.remove();
            });

            // Ativa o clicado (Estilo verde sutil fixo)
            opt.className = "moeda-option group relative flex items-center gap-3 p-2.5 rounded-xl border-2 border-green-500/50 bg-green-500/10 shadow-[inset_0_0_10px_rgba(34,197,94,0.1)] opacity-100 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]";
            const sActive = opt.querySelector("span.font-black");
            if(sActive) sActive.className = "text-[11px] font-black uppercase tracking-wider text-green-500 transition-colors";
            
            // Não adiciona mais o círculo azul

            hiddenInput.value = opt.dataset.moedaId;
          })
        })

      } else { moedasList.innerHTML = '<div class="text-center text-muted-foreground py-4 col-span-2 text-xs font-bold border-2 border-dashed border-border rounded-xl bg-muted/20">Sem moedas disponíveis</div>' }
    } catch (e) { console.error(e); moedasList.innerHTML = '<div class="text-center text-red-400 py-4 col-span-2 text-xs font-bold">Erro ao carregar</div>' }
  },

  async saveConfig() {
    const modal = this.modalElement; const itemId = modal.dataset.itemId; const moedaId = modal.querySelector("#config-moeda-select").value;
    if (!moedaId) { alert("Selecione uma moeda"); return; }
    try {
      const res = await fetch(`/api/itens-cenario/${itemId}/configurar-moeda`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ moeda_id: moedaId }) })
      const data = await res.json()
      if (data.success) {
        const itemEl = document.querySelector(`img[data-item-id="${itemId}"]`)
        const m = this.moedas.find(x => x.id == moedaId)
        if (itemEl && m) { 
            itemEl.dataset.moedaId = m.id; 
            itemEl.dataset.moedaSimbolo = m.simbolo; 
        }
        
        this.closeModal()
        if (window.Mining && window.Mining.recarregarTaxas) window.Mining.recarregarTaxas()
        await this.notificarMudancaCenario()
      } else alert(data.error || "Erro ao salvar")
    } catch (e) { alert("Erro ao salvar") }
  },

  async mostrarDetalhes(itemId, tipo, itemElement) {
    if (!this.detalhesModalElement) this.createDetalhesModal()
    const modal = this.detalhesModalElement;
    const content = modal.querySelector("#detalhes-content");
    const titulo = modal.querySelector("#detalhes-titulo");
    
    content.innerHTML = '<div class="flex justify-center py-8"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>'
    modal.classList.remove("hidden");
    modal.classList.add("flex");

    try {
      const res = await fetch(`/api/itens-cenario/${itemId}/detalhes`)
      const data = await res.json()
      if (!data.success) throw new Error(data.error || "Erro")

      const { item, tipoItem, moedaAtual, moedasSuportadas = [] } = data
      const isGPU = tipoItem.ghs > 0;
      const isAC = tipoItem.resfriamento > 0
      titulo.textContent = item.nome_personalizado || tipoItem.nome

      // --- CÁLCULOS DE SAÚDE ---
      let saudePercent = 0;
      let saudeColor = 'bg-green-500';
      let saudeText = 'text-green-400';
      
      if (isGPU) {
        const saudeAtual = Number(item.saude_atual) || 0
        const saudeMaxima = Number(tipoItem.saude_maxima) || 2000
        saudePercent = (saudeAtual / saudeMaxima) * 100
        
        if (saudePercent < 20) { saudeColor = 'bg-red-500'; saudeText = 'text-red-400'; } 
        else if (saudePercent < 50) { saudeColor = 'bg-yellow-500'; saudeText = 'text-yellow-400'; }
      }

      let html = ``

      // --- LAYOUT HÍBRIDO (MÉDIO) ---
      html += `
        <div class="flex items-center gap-4 mb-5 bg-muted/20 p-4 rounded-lg border border-border relative overflow-hidden">
          <div class="absolute inset-0 bg-gradient-to-r from-transparent via-accent/5 to-transparent opacity-30"></div>
          
          <div class="relative shrink-0 w-20 h-20 flex items-center justify-center bg-black/20 rounded-md">
             <img src="/${tipoItem.imagem}" alt="${tipoItem.nome}" class="max-w-full max-h-full object-contain" onerror="this.src='/placeholder.svg'" />
          </div>
          
          <div class="flex-1 min-w-0 flex flex-col justify-center">
             <div class="flex items-center justify-between mb-2">
               <span class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">${isGPU ? 'GPU Unit' : isAC ? 'Cooling' : 'Decor'}</span>
               ${isGPU && tipoItem.temperatura_ideal ? `<span class="text-[11px] font-mono text-muted-foreground tracking-tight"><i class="fas fa-thermometer-half mr-1"></i>${tipoItem.temperatura_ideal}°C</span>` : ''}
             </div>
             
             ${isGPU ? `
               <div class="w-full bg-black/50 h-2 rounded-full overflow-hidden mb-1.5 border border-border/30">
                  <div class="h-full ${saudeColor} transition-all duration-500 shadow-[0_0_10px_currentColor]" style="width: ${saudePercent}%"></div>
               </div>
               <div class="flex justify-between items-center text-[10px]">
                  <span class="text-muted-foreground font-medium">${window.i18n ? window.i18n.t('contextMenu.operationalIntegrity') : 'Integridade Operacional'}</span>
                  <span class="${saudeText} font-bold text-xs">${saudePercent.toFixed(0)}%</span>
               </div>
             ` : `<div class="text-xs text-muted-foreground leading-relaxed italic">${tipoItem.descricao || 'Item de cenário.'}</div>`}
          </div>
        </div>
      `

      // --- GRID DE MÉTRICAS ---
      if (isGPU) {
        html += `
          <div class="grid grid-cols-3 gap-3 mb-4">
            <div class="bg-muted/20 p-3 rounded-lg border border-border flex flex-col items-center justify-center gap-1">
               <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">Hashrate</span>
               <span class="text-sm font-bold text-foreground tracking-tight">${tipoItem.ghs} <span class="text-[10px] text-muted-foreground">GH/s</span></span>
            </div>
            
            <div class="bg-muted/20 p-3 rounded-lg border border-border flex flex-col items-center justify-center gap-1">
               <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">${window.i18n ? window.i18n.t('contextMenu.heat') : 'Calor'}</span>
               <span class="text-sm font-bold text-orange-400">+1 <span class="text-[10px] text-orange-400/60">°C</span></span>
            </div>

            <div class="bg-muted/20 p-3 rounded-lg border border-border flex flex-col items-center justify-center gap-1 relative overflow-hidden group">
               ${moedaAtual ? `
                 <div class="absolute inset-0 bg-green-500/5 group-hover:bg-green-500/10 transition-colors"></div>
                 <img src="/${moedaAtual.icone}" class="w-4 h-4 object-contain mb-0.5" />
                 <span class="text-[10px] font-bold text-green-400 truncate w-full text-center">${moedaAtual.simbolo}</span>
               ` : `
                 <span class="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">Status</span>
                 <span class="text-[10px] font-bold text-muted-foreground">Parado</span>
               `}
            </div>
          </div>
        `

        // --- LISTA DE MOEDAS ---
        if (moedasSuportadas.length > 0) {
          const compatibilityText = window.i18n ? window.i18n.t('contextMenu.compatibility') : 'Compatibilidade'
          html += `
            <div class="border-t border-border pt-3">
              <div class="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">${compatibilityText}</div>
              <div class="grid grid-cols-2 gap-2">
                ${moedasSuportadas.map(m => {
                  const isActive = moedaAtual && m.id === moedaAtual.id;
                  const activeClass = isActive 
                    ? "bg-accent/40 border-green-500/30 shadow-[inset_0_0_8px_rgba(34,197,94,0.05)]" 
                    : "bg-transparent border-transparent hover:bg-muted/50 hover:border-border/50";
                  
                  return `
                    <div class="flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all ${activeClass}" data-moeda-id="${m.id}">
                       <img src="/${m.icone}" class="w-4 h-4 object-contain ${isActive ? '' : 'grayscale opacity-40'}" />
                       <span class="text-[11px] font-medium ${isActive ? 'text-foreground' : 'text-muted-foreground'}">${m.nome}</span>
                       ${isActive ? '<div class="ml-auto w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_5px_rgba(34,197,94,1)]"></div>' : ''}
                    </div>
                  `
                }).join("")}
              </div>
            </div>
          `
        }

      } else if (isAC) {
        // Layout AC (Igual ao anterior)
        const gasAtual = parseFloat(item.gas_atual) || 0;
        const gasMax = parseFloat(tipoItem.gas_max) || 1000;
        const gasPercent = Math.min(100, (gasAtual / gasMax) * 100);
        const consumoGasHora = parseFloat(tipoItem.consumo_gas_hora) || 1;
        const boostLevel = parseFloat(item.boost_level) || 0;
        
        const boostMultiplier = 1 + (boostLevel / 100);
        const resfriamentoComBoost = (tipoItem.resfriamento * boostMultiplier).toFixed(1);
        const consumoComBoost = (consumoGasHora * boostMultiplier).toFixed(1);
        
        const autonomiaHoras = parseFloat(consumoComBoost) > 0 ? (gasAtual / parseFloat(consumoComBoost)) : 0;
        const autonomiaDias = Math.floor(autonomiaHoras / 24);
        const autonomiaHorasRestantes = Math.round(autonomiaHoras % 24);
        
        let autonomiaTexto = '';
        let autonomiaColor = 'text-cyan-400';
        
        if (autonomiaHoras <= 0) { autonomiaTexto = 'Sem gás'; autonomiaColor = 'text-red-400'; } 
        else if (autonomiaHoras < 24) { autonomiaTexto = `${autonomiaHorasRestantes}h`; autonomiaColor = autonomiaHoras < 6 ? 'text-red-400' : 'text-yellow-400'; } 
        else if (autonomiaDias < 7) { autonomiaTexto = `${autonomiaDias}d ${autonomiaHorasRestantes}h`; autonomiaColor = 'text-cyan-400'; } 
        else { autonomiaTexto = `${autonomiaDias} dias`; autonomiaColor = 'text-green-400'; }

        html += `
        <div class="space-y-3">
           <div class="bg-muted/20 rounded-lg p-3 border border-border">
              <div class="flex justify-between items-center mb-1.5">
                 <span class="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Gás Refrigerante</span>
                 <span class="text-xs font-mono text-cyan-500">${gasAtual.toFixed(0)}/${gasMax}</span>
              </div>
              <div class="w-full bg-black/50 rounded-full h-1.5 overflow-hidden">
                 <div class="h-full rounded-full transition-all ${gasPercent > 20 ? "bg-cyan-500" : "bg-red-500"}" style="width: ${gasPercent}%"></div>
              </div>
           </div>
           
           <div class="bg-gradient-to-br from-cyan-500/5 to-blue-500/5 rounded-lg p-3 border border-cyan-500/10">
              <div class="flex justify-between items-center mb-2">
                 <span class="text-[10px] font-bold text-cyan-600 uppercase tracking-wide">Modo</span>
                 <span id="boost-status-${itemId}" class="text-[10px] font-bold ${boostLevel >= 100 ? 'text-orange-400' : 'text-green-400'}">${boostLevel >= 100 ? 'TURBO' : 'NORMAL'}</span>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                 <button id="btn-normal-${itemId}" class="py-1.5 px-2 rounded-md font-semibold text-[10px] uppercase transition-all ${boostLevel === 0 ? 'bg-green-500 text-white shadow-md' : 'bg-muted text-muted-foreground hover:bg-muted/80'}" data-mode="0">Normal</button>
                 <button id="btn-turbo-${itemId}" class="py-1.5 px-2 rounded-md font-semibold text-[10px] uppercase transition-all ${boostLevel >= 100 ? 'bg-orange-500 text-white shadow-md' : 'bg-muted text-muted-foreground hover:bg-muted/80'}" data-mode="100">Turbo</button>
              </div>
           </div>
           
           <div class="grid grid-cols-3 gap-2">
              <div class="bg-muted/20 rounded-lg p-3 text-center border border-border">
                 <div class="text-[10px] text-muted-foreground uppercase tracking-wide mb-1">Potência</div>
                 <div id="potencia-display-${itemId}" class="text-sm font-bold text-cyan-400">-${resfriamentoComBoost}°</div>
              </div>
              <div class="bg-muted/20 rounded-lg p-3 text-center border border-border">
                 <div class="text-[10px] text-muted-foreground uppercase tracking-wide mb-1">Consumo</div>
                 <div id="consumo-display-${itemId}" class="text-sm font-bold text-foreground">${consumoComBoost}/h</div>
              </div>
              <div class="bg-muted/20 rounded-lg p-3 text-center border border-border">
                 <div class="text-[10px] text-muted-foreground uppercase tracking-wide mb-1">Autonomia</div>
                 <div id="autonomia-display-${itemId}" class="text-sm font-bold ${autonomiaColor}">${autonomiaTexto}</div>
              </div>
           </div>
        </div>
        `
      }

      content.innerHTML = html
      
      if (isAC) {
        const btnNormal = content.querySelector(`#btn-normal-${itemId}`)
        const btnTurbo = content.querySelector(`#btn-turbo-${itemId}`)
        
        const handleBoostChange = async (mode) => {
          // Lógica de boost mantida (igual ao código anterior)
          const newBoost = parseInt(mode)
          const boostMultiplier = 1 + (newBoost / 100)
          const resfriamentoBase = tipoItem.resfriamento
          const consumoBase = parseFloat(tipoItem.consumo_gas_hora) || 1
          
          document.getElementById(`boost-status-${itemId}`).textContent = newBoost >= 100 ? 'TURBO' : 'NORMAL'
          document.getElementById(`boost-status-${itemId}`).className = `text-[10px] font-bold ${newBoost >= 100 ? 'text-orange-400' : 'text-green-400'}`
          
          btnNormal.className = `py-1.5 px-2 rounded-md font-semibold text-[10px] uppercase transition-all ${newBoost === 0 ? 'bg-green-500 text-white shadow-md' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`
          btnTurbo.className = `py-1.5 px-2 rounded-md font-semibold text-[10px] uppercase transition-all ${newBoost >= 100 ? 'bg-orange-500 text-white shadow-md' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`
          
          document.getElementById(`potencia-display-${itemId}`).textContent = `-${(resfriamentoBase * boostMultiplier).toFixed(1)}°`
          document.getElementById(`consumo-display-${itemId}`).textContent = `${(consumoBase * boostMultiplier).toFixed(1)}/h`
          
          // ... lógica de autonomia ...
          const gasAtual = parseFloat(item.gas_atual) || 0
          const consumoComBoost = consumoBase * boostMultiplier
          const autonomiaHoras = consumoComBoost > 0 ? (gasAtual / consumoComBoost) : 0
          const autonomiaDias = Math.floor(autonomiaHoras / 24)
          const autonomiaHorasRestantes = Math.round(autonomiaHoras % 24)
          
          let autonomiaTexto = '';
          let autonomiaColor = 'text-cyan-400';
          
          if (autonomiaHoras <= 0) { autonomiaTexto = 'Sem gás'; autonomiaColor = 'text-red-400'; } 
          else if (autonomiaHoras < 24) { autonomiaTexto = `${autonomiaHorasRestantes}h`; autonomiaColor = autonomiaHoras < 6 ? 'text-red-400' : 'text-yellow-400'; } 
          else if (autonomiaDias < 7) { autonomiaTexto = `${autonomiaDias}d ${autonomiaHorasRestantes}h`; autonomiaColor = 'text-cyan-400'; } 
          else { autonomiaTexto = `${autonomiaDias} dias`; autonomiaColor = 'text-green-400'; }
          
          const autonomiaEl = document.getElementById(`autonomia-display-${itemId}`)
          autonomiaEl.textContent = autonomiaTexto
          autonomiaEl.className = `text-sm font-bold ${autonomiaColor}`
          
          try {
            const res = await fetch(`/api/itens-cenario/${itemId}/ajustar-boost`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ boost_level: newBoost })
            })
            const data = await res.json()
            if (data.success) {
              setTimeout(async () => {
                try {
                  const miningRes = await fetch('/api/mining/status')
                  const miningData = await miningRes.json()
                  if (miningData.success) {
                    if (window.updateUIFromServer) window.updateUIFromServer(miningData)
                  }
                } catch (e) {}
              }, 1000)
            } else { alert(data.error || 'Erro ao ajustar modo') }
          } catch (error) { alert('Erro ao ajustar modo') }
        }
        
        if (btnNormal) { btnNormal.addEventListener('click', () => handleBoostChange(0)) }
        if (btnTurbo) { btnTurbo.addEventListener('click', () => handleBoostChange(100)) }
      }

    } catch (e) {
      console.error(e)
      content.innerHTML = `<div class="text-center py-6 text-red-400 text-xs uppercase font-bold tracking-wider">Erro ao carregar dados</div>`
    }
  }
}
window.ContextMenu = ContextMenu


// ====================================================================================
// 2. LÓGICA DE CARREGAMENTO (PADRÃO)
// ====================================================================================

async function loadItensCenario(targetUserId = null) {
  try {
    const container = document.getElementById("prateleiras-container")
    if (!container) {
      setTimeout(() => loadItensCenario(targetUserId), 200)
      return
    }

    window.showLoadingOverlay()

    container.innerHTML = ""
    const endpoint = targetUserId ? `/api/itens-cenario/spy/${targetUserId}` : "/api/itens-cenario"
    const response = await fetch(endpoint)
    
    if (response.ok) {
      const data = await response.json()
      if (data.success && data.itens && data.itens.length > 0) {
        if (!targetUserId) renderMoveisFixos(data.itens)
        renderItensCenario(data.itens, !!targetUserId)
      }
    }
    
    // Reanexar listeners do ContextMenu após carregar os itens
    setTimeout(() => {
      if (ContextMenu && typeof ContextMenu.reattachListeners === 'function') {
        ContextMenu.reattachListeners()
      }
    }, 100)
    
    window.hideLoadingOverlay()
  } catch (error) {
    console.error("[v0] Erro ao carregar itens:", error)
    window.hideLoadingOverlay()
  }
}

// Expor funções globalmente para uso no estoque.js
window.loadItensCenario = loadItensCenario

function renderItensCenario(itens, isSpying = false) {
  const container = document.getElementById("prateleiras-container")
  if (!container) return
  window.isSpyMode = isSpying

  itens.forEach((item) => {
    if (item.tipo === "mesa" || item.tipo === "pc" || item.tipo_item_id === 21) return
    const img = document.createElement("img")
    img.src = item.imagem
    img.alt = item.nome_personalizado || `${item.tipo} ${item.id}`
    img.dataset.itemId = item.id; img.dataset.tipo = item.tipo; img.dataset.tipoItemId = item.tipo_item_id
    
    if(item.moeda_id) img.dataset.moedaId = item.moeda_id
    if(item.moeda_simbolo) img.dataset.moedaSimbolo = item.moeda_simbolo

    const dragClass = isSpying ? "" : "item-draggable cursor-grab active:cursor-grabbing"
    img.className = `${dragClass} absolute z-10`
    img.style.top = `${item.posicao_y}%`; img.style.left = `${item.posicao_x}%`

    if (item.tipo === "rack") { img.style.height = "25%"; img.style.width = "27%" }
    else if (item.tipo.startsWith("placa")) { img.style.height = "9%"; img.style.width = "8%" }
    else { img.style.height = "40%"; img.style.width = "auto" }

    container.appendChild(img)
  })

  if (!isSpying) initItemDrag()
}

function renderMoveisFixos(itens) {
  const container = document.getElementById("prateleiras-container")
  if (!container) return
  itens.forEach((item) => {
    if (item.tipo === "mesa" || item.tipo === "pc" || item.tipo_item_id === 21) {
      const img = document.createElement("img")
      img.src = item.imagem
      img.dataset.itemId = item.id; img.dataset.tipo = item.tipo; img.dataset.tipoItemId = item.tipo_item_id
      img.className = "absolute z-10"
      img.style.top = `${item.posicao_y}%`; img.style.left = `${item.posicao_x}%`
      if (item.tipo === "pc" || item.tipo === "mesa") { img.style.height = "300px"; img.style.width = "300px" }
      container.appendChild(img)
    }
  })
}

async function saveItemPosition(itemId, posicaoX, posicaoY) {
  try {
    await fetch(`/api/itens-cenario/${itemId}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ posicao_x: posicaoX, posicao_y: posicaoY }),
    })
  } catch (error) { console.error("Erro posição:", error) }
}

function initItemDrag() {
  const itens = document.querySelectorAll(".item-draggable")
  const container = document.getElementById("cenario-container")
  if (!itens.length || !container) return

  itens.forEach((item) => {
    let isDragging = false; let startX, startY; let initialLeft, initialTop
    
    const startDrag = (e) => {
      // ADICIONADO: Marca como arrastado para prevenir click acidental no final
      item.classList.remove('was-dragged'); 
      
      isDragging = true; item.classList.add("cursor-grabbing"); item.classList.remove("cursor-grab")
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      const clientY = e.touches ? e.touches[0].clientY : e.clientY
      startX = clientX; startY = clientY
      const rect = item.getBoundingClientRect(); const containerRect = container.getBoundingClientRect()
      initialLeft = rect.left - containerRect.left; initialTop = rect.top - containerRect.top
      item.style.left = initialLeft + "px"; item.style.top = initialTop + "px"
      e.preventDefault()
    }

    const onDrag = (e) => {
      if (!isDragging) return
      
      // Se moveu, marca a flag
      item.classList.add('was-dragged');

      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      const clientY = e.touches ? e.touches[0].clientY : e.clientY
      const deltaX = clientX - startX; const deltaY = clientY - startY
      item.style.left = initialLeft + deltaX + "px"; item.style.top = initialTop + deltaY + "px"
    }

    const endDrag = () => {
      if (isDragging) {
        isDragging = false; item.classList.remove("cursor-grabbing"); item.classList.add("cursor-grab")
        const itemId = item.dataset.itemId
        if (itemId) {
          const containerRect = container.getBoundingClientRect()
          const posicaoX = (parseFloat(item.style.left) / containerRect.width) * 100
          const posicaoY = (parseFloat(item.style.top) / containerRect.height) * 100
          saveItemPosition(itemId, posicaoX.toFixed(2), posicaoY.toFixed(2))
        }
      }
    }

    item.addEventListener("mousedown", startDrag); document.addEventListener("mousemove", onDrag); document.addEventListener("mouseup", endDrag)
    item.addEventListener("touchstart", startDrag); document.addEventListener("touchmove", onDrag); document.addEventListener("touchend", endDrag)
  })
}

// ====================================================================================
// 3. SPY MODE
// ====================================================================================

async function spyCenario(userId, username) {
  if (!userId) return
  isSpyMode = true; window.isSpyMode = true; spyUserId = userId; window.spyUserId = userId; spyUsername = username
  
  const estoqueWrapper = document.getElementById("estoque-wrapper"); if (estoqueWrapper) estoqueWrapper.style.display = "none"
  const container = document.getElementById("prateleiras-container"); if (container) container.innerHTML = ""
  window.showLoadingOverlay()

  try {
    const miningRes = await fetch(`/api/mining/status/${userId}`, { credentials: "include" })
    if (miningRes.ok) {
      const mData = await miningRes.json()
      if (mData.success && window.updateUIFromServer) window.updateUIFromServer({ temperatura: mData.temperatura, eficiencia: mData.eficiencia, energia: mData.energia, energia_percent: mData.energia_percent, hashrateTotal: mData.hashrateTotal, hashrateEfetivo: mData.hashrateEfetivo, mineracaoPorMoeda: mData.mineracaoPorMoeda })
    }
  } catch (e) { console.error(e) }

  // Background e Itens
  try {
    const cRes = await fetch(`/api/cenarios/active/${userId}`); const cData = await cRes.json()
    const bgImg = document.getElementById("cenario-background")
    if (bgImg) {
      let imagePath = (cData.success && cData.cenario) ? (cData.cenario.imagem.startsWith("images/") ? cData.cenario.imagem : `images/${cData.cenario.imagem}`) : "images/cenario.png"
      
      // Usar imagem mobile se disponível
      const isMobile = window.innerWidth < 1024
      if (isMobile && imagePath.includes('cenario.png')) {
        imagePath = imagePath.replace('cenario.png', 'cenario-mobile.png')
      }
      
      bgImg.src = imagePath
    }
  } catch (e) {}

  // Banner Spy
  const cenarioContainer = document.getElementById("cenario-container")
  if (cenarioContainer) {
    let banner = document.getElementById("spy-banner")
    if (!banner) {
      const spyingText = window.i18n ? window.i18n.t('contextMenu.spying') : 'ESPIANDO:'
      const observerText = window.i18n ? window.i18n.t('contextMenu.observerMode') : 'Modo Observador'
      const exitText = window.i18n ? window.i18n.t('contextMenu.exit') : 'SAIR'
      
      banner = document.createElement("div"); banner.id = "spy-banner";
      banner.className = "absolute bottom-8 left-1/2 -translate-x-1/2 z-30 lg:z-50 bg-neutral-900/95 backdrop-blur px-2 py-2 lg:px-4 lg:py-2.5 rounded-xl shadow-2xl flex items-center gap-2 lg:gap-4 border border-white/10 shadow-black/40 max-w-[95%] lg:max-w-none"
      banner.innerHTML = `<div class="flex items-center gap-1.5 lg:gap-3"><div class="bg-white/5 p-1 lg:p-2 rounded-lg border border-white/10"><div class="relative w-5 h-5 lg:w-7 lg:h-7"><img src="images/spy.png" alt="Spy" class="absolute inset-0 w-full h-full object-contain" style="image-rendering: crisp-edges"><svg class="absolute inset-0 w-full h-full text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="display:none" id="spy-fallback"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg></div></div><div class="flex flex-col justify-center"><div class="flex items-center gap-1 lg:gap-1.5"><span class="text-neutral-400 text-[9px] lg:text-xs font-bold font-sans uppercase">${spyingText}</span><span class="text-white font-bold text-xs lg:text-base font-sans tracking-wide username-target">${username.toUpperCase()}</span></div><div class="flex items-center gap-1 lg:gap-1.5 mt-0.5"><span class="relative flex h-1.5 w-1.5"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span><span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500"></span></span><span class="text-neutral-400 text-[8px] lg:text-[10px] font-bold font-sans uppercase">${observerText}</span></div></div></div><div class="h-6 lg:h-8 w-px bg-white/10 mx-1"></div><button onclick="window.exitSpyMode()" class="whitespace-nowrap px-2 py-1 lg:px-3 lg:py-1.5 bg-red-600 hover:bg-red-700 text-white text-[10px] lg:text-xs font-bold rounded transition-all hover:scale-105 active:scale-95 shadow shadow-red-900/20 font-sans tracking-wide border border-red-500">${exitText}</button>`;
      setTimeout(() => {
        const imgElement = banner.querySelector('img');
        const fallback = banner.querySelector('#spy-fallback');
        if (imgElement) {
          imgElement.addEventListener('error', () => {
            if (fallback) fallback.style.display = '';
            imgElement.style.display = 'none';
          });
        }
      }, 0)
      cenarioContainer.appendChild(banner)
    } else { banner.querySelector(".username-target").textContent = username.toUpperCase() }

    let watermark = document.getElementById("spy-watermark-overlay")
    if (!watermark) {
      watermark = document.createElement("div"); watermark.id = "spy-watermark-overlay"; watermark.className = "absolute inset-0 pointer-events-none overflow-hidden z-20"
      watermark.innerHTML = `<div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] flex flex-wrap content-center justify-center gap-x-24 gap-y-16 transform -rotate-[15deg] opacity-[0.03] select-none">${`<div class="flex items-center gap-4"><img src="images/spy.png" class="size-10 grayscale"><span class="text-6xl font-black font-sans text-white tracking-widest">SPY MODE</span></div>`.repeat(50)}</div>`
      cenarioContainer.appendChild(watermark)
    }
  }

  await loadItensCenario(userId)
  if (window.TierSystem && window.TierSystem.carregarTierSpyMode) window.TierSystem.carregarTierSpyMode(userId)
}

function exitSpyMode() {
  isSpyMode = false; window.isSpyMode = false; spyUserId = null; window.spyUserId = null
  const estoqueWrapper = document.getElementById("estoque-wrapper"); if (estoqueWrapper) estoqueWrapper.style.display = "block"
  const banner = document.getElementById("spy-banner"); if (banner) banner.remove()
  const watermark = document.getElementById("spy-watermark-overlay"); if (watermark) watermark.remove()
  if (window.loadUserStats) window.loadUserStats()
  if (window.TierSystem) window.TierSystem.carregarTier()
  if (window.Cenarios && window.Cenarios.loadActiveCenario) window.Cenarios.loadActiveCenario()
  else loadItensCenario()
}

function checkSpyModeOnLoad() {
  try {
    const spyData = sessionStorage.getItem("spyMode")
    if (spyData) {
      const { userId, username } = JSON.parse(spyData); sessionStorage.removeItem("spyMode")
      setTimeout(() => spyCenario(userId, username), 800)
    }
  } catch (e) {}
}

// Listener para atualização em tempo real do cenário
function setupWebSocketListener() {
  if (typeof window.socket !== 'undefined' && window.socket) {
    // Escuta o mesmo evento que o gas-recharge usa
    window.socket.on('mining_refresh', (estado) => {
      console.log('[v0] Recebeu mining_refresh no cenário:', estado);
      
      // Atualiza temperatura
      const tempElement = document.getElementById('temperatura-valor');
      if (tempElement && estado.temperatura !== undefined) {
        tempElement.textContent = `${estado.temperatura.toFixed(1)}°C`;
      }
      
      // Atualiza eficiência
      const eficElement = document.getElementById('eficiencia-valor');
      if (eficElement && estado.eficiencia !== undefined) {
        eficElement.textContent = `${estado.eficiencia.toFixed(1)}%`;
      }
      
      // Atualiza energia
      const energiaElement = document.getElementById('energia-valor');
      if (energiaElement && estado.energia !== undefined) {
        energiaElement.textContent = `${estado.energia.toFixed(0)}%`;
      }
      
      // Força atualização completa do cenário se necessário
      if (typeof window.carregarCenario === 'function') {
        window.carregarCenario();
      }
      
      // Esconder loading após atualização completa
      if (window.hideLoadingOverlay) {
        window.hideLoadingOverlay();
      }
    });
  }
}

// Inicialização
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    checkSpyModeOnLoad();
    ContextMenu.init();
    setupWebSocketListener();
    document.addEventListener("contextmenu", (e) => {
      e.preventDefault();
    });
  })
} else {
  checkSpyModeOnLoad();
  ContextMenu.init();
  setupWebSocketListener();
  document.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  });
}
