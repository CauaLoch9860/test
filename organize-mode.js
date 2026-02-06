// =============================================
// ORGANIZE MODE - Sistema de modo de organizaão
// =============================================

const OrganizeMode = {
  isActive: false,
  isTogglingNow: false, // Adicionar flag para evitar cliques duplicados

  init() {
    const btnOrganizar = document.getElementById("btn-organizar")
    if (btnOrganizar) {
      btnOrganizar.addEventListener("click", (e) => {
        e.stopPropagation() // Parar propagação do evento
        e.preventDefault()
        this.toggle()
      })
    }
    console.log("[v0] OrganizeMode inicializado")
  },

  toggle() {
    if (this.isTogglingNow) {
      console.log("[v0] TOGGLE já em progresso, ignorando")
      return
    }

    this.isTogglingNow = true

    this.isActive = !this.isActive
    const btnOrganizar = document.getElementById("btn-organizar")
    const container = document.getElementById("cenario-container")

    console.log("[v0] TOGGLE - isActive agora é:", this.isActive)
    console.log("[v0] window.OrganizeMode.isActive:", window.OrganizeMode.isActive)

    if (this.isActive) {
      this.activate(btnOrganizar, container)
    } else {
      this.deactivate(btnOrganizar, container)
    }

    setTimeout(() => {
      this.isTogglingNow = false
    }, 100)
  },

  activate(btn, container) {
    console.log("[v0] Modo ORGANIZAR ativado - isActive é:", this.isActive)
    console.log("[v0] window.OrganizeMode.isActive:", window.OrganizeMode.isActive)

    // Mudar visual do botão para indicar ativo
    btn.classList.remove("bg-purple-600", "hover:bg-purple-700")
    btn.classList.add(
      "bg-green-600",
      "hover:bg-green-700",
      "ring-2",
      "ring-green-400",
      "ring-offset-2",
      "ring-offset-background",
    )
    btn.querySelector("span").textContent = "ORGANIZANDO..."

    this.highlightItems(container)

    if (window.ShelfDrag && window.ShelfDrag.renderSlotPrateleira) {
      const itens = Array.from(container.querySelectorAll(".item-draggable")).map((el) => ({
        tipo: el.dataset.tipo,
        posicao_x: Number.parseFloat(el.style.left),
        posicao_y: Number.parseFloat(el.style.top),
      }))
      window.ShelfDrag.renderSlotPrateleira(container, itens)
      window.ShelfDrag.renderGpuSlots(container, itens)
    }

    if (window.ACDrag && window.ACDrag.renderACSlots) {
      window.ACDrag.renderACSlots(container)
    }

    const slots = container.querySelectorAll(".slot-prateleira, .slot-gpu, .slot-ac")
    slots.forEach((slot) => {
      slot.style.display = "block"
      slot.style.borderColor = "rgb(34 197 94)"
      slot.style.backgroundColor = "rgba(34, 197, 94, 0.2)"
    })

    // Habilitar drag nos itens
    this.enableDrag(container)
  },

  deactivate(btn, container) {
    console.log("[v0] Modo ORGANIZAR desativado")

    // Voltar visual do botão ao normal
    btn.classList.remove(
      "bg-green-600",
      "hover:bg-green-700",
      "ring-2",
      "ring-green-400",
      "ring-offset-2",
      "ring-offset-background",
    )
    btn.classList.add("bg-purple-600", "hover:bg-purple-700")
    btn.querySelector("span").textContent = "ORGANIZAR"

    this.removeHighlight(container)

    const slots = container.querySelectorAll(".slot-prateleira, .slot-gpu, .slot-ac")
    slots.forEach((slot) => {
      slot.style.display = "none"
    })

    // Desabilitar drag nos itens
    this.disableDrag(container)
  },

  highlightItems(container) {
    // Destacar ACs
    const acs = container.querySelectorAll(".ar_condicionado, .ar_esquerdo, .ar_direito")
    acs.forEach((ac) => {
      ac.style.outline = "2px solid rgba(34, 197, 94, 0.8)"
      ac.style.outlineOffset = "2px"
      ac.style.borderRadius = "4px"
      ac.style.boxShadow = "0 0 10px rgba(34, 197, 94, 0.4)"
    })

    // Destacar estantes/shelfs
    const shelves = container.querySelectorAll(".estante, .shelf")
    shelves.forEach((shelf) => {
      shelf.style.outline = "2px solid rgba(168, 85, 247, 0.8)"
      shelf.style.outlineOffset = "2px"
      shelf.style.borderRadius = "4px"
      shelf.style.boxShadow = "0 0 10px rgba(168, 85, 247, 0.4)"
    })
  },

  removeHighlight(container) {
    const allItems = container.querySelectorAll(".ar_condicionado, .ar_esquerdo, .ar_direito, .estante, .shelf")
    allItems.forEach((item) => {
      item.style.outline = ""
      item.style.outlineOffset = ""
      item.style.boxShadow = ""
    })
  },

  enableDrag(container) {
    // Habilitar cursor de arrastar nos itens
    const items = container.querySelectorAll(".item-draggable")
    console.log("[v0] EnableDrag: encontrados", items.length, "itens com .item-draggable")
    items.forEach((item) => {
      console.log("[v0] Item encontrado:", item.dataset.tipo, "- data-item-id:", item.dataset.itemId)
      item.style.cursor = "grab"
      item.dataset.dragEnabled = "true"
    })

    // Habilitar cursor nos ACs
    const acs = container.querySelectorAll(".ar_condicionado, .ar_esquerdo, .ar_direito")
    console.log("[v0] EnableDrag: encontrados", acs.length, "ACs")
    acs.forEach((ac) => {
      ac.style.cursor = "grab"
      ac.dataset.dragEnabled = "true"
    })
  },

  disableDrag(container) {
    // Desabilitar cursor de arrastar nos itens
    const items = container.querySelectorAll(".item-draggable")
    items.forEach((item) => {
      item.style.cursor = "default"
      item.dataset.dragEnabled = "false"
    })

    // Desabilitar cursor nos ACs
    const acs = container.querySelectorAll(".ar_condicionado, .ar_esquerdo, .ar_direito")
    acs.forEach((ac) => {
      ac.style.cursor = "default"
      ac.dataset.dragEnabled = "false"
    })
  },

  // Método para verificar se o modo está ativo (usado pelos outros scripts de drag)
  canDrag() {
    return this.isActive
  },
}

// Exportar globalmente
window.OrganizeMode = OrganizeMode
