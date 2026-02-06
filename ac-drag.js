// AC Slots - Cada tipo de AC tem seu próprio slot específico
const AC_SLOTS = {
  ar_condicionado: { id: "ac-slot-topo", x: 42.77, y: 0, debugWidth: 10, debugHeight: 9 },
  ar_esquerdo: { id: "ac-slot-esquerdo", x: 1, y: 52.95, debugWidth: 8, debugHeight: 25 },
  ar_direito: { id: "ac-slot-direito", x: 88.82, y: 56.13, debugWidth: 10, debugHeight: 25 },
}

// Criar elemento visual do slot do AC
function createACSlotElement(slot, container) {
  const slotEl = document.createElement("div")
  slotEl.className = "slot-ac"
  slotEl.id = slot.id
  slotEl.style.position = "absolute"
  slotEl.style.left = `${slot.x}%`
  slotEl.style.top = `${slot.y}%`
  slotEl.style.width = `${slot.debugWidth}%`
  slotEl.style.height = `${slot.debugHeight}%`
  slotEl.style.border = "2px dashed rgba(0, 255, 0, 0.8)"
  slotEl.style.backgroundColor = "rgba(0, 255, 0, 0.2)"
  slotEl.style.borderRadius = "4px"
  slotEl.style.display = "none"
  slotEl.style.zIndex = "5"
  slotEl.style.pointerEvents = "none"
  container.appendChild(slotEl)
  return slotEl
}

// Renderizar slots do AC
function renderACSlots(container) {
  Object.values(AC_SLOTS).forEach((slot) => {
    createACSlotElement(slot, container)
  })
}

// Mostrar apenas o slot específico do tipo de AC
function showACSlot(acType) {
  // Esconder todos primeiro
  document.querySelectorAll(".slot-ac").forEach((slot) => {
    slot.style.display = "none"
  })

  // Mostrar apenas o slot do tipo específico
  const slotConfig = AC_SLOTS[acType]
  if (slotConfig) {
    const slotEl = document.getElementById(slotConfig.id)
    if (slotEl) {
      slotEl.style.display = "block"
    }
  }
}

// Esconder todos os slots do AC
function hideACSlots() {
  document.querySelectorAll(".slot-ac").forEach((slot) => {
    slot.style.display = "none"
  })
}

// Verificar se está perto do slot do seu tipo
function isNearSlot(xPercent, yPercent, acType) {
  const slot = AC_SLOTS[acType]
  if (!slot) return false

  const dist = Math.sqrt(Math.pow(xPercent - slot.x, 2) + Math.pow(yPercent - slot.y, 2))
  return dist < 15 // Dentro de 15% de distância
}

// Inicializar drag do AC com sistema de slots por tipo
function initACDrag(container) {
  const acs = container.querySelectorAll(".ar_condicionado, .ar_esquerdo, .ar_direito")

  if (acs.length === 0) return

  const cenarioContainer = document.getElementById("cenario-container")
  if (!cenarioContainer) {
    console.error("[v0] cenario-container não encontrado")
    return
  }

  // Renderizar slots no container de prateleiras
  renderACSlots(container)

  acs.forEach((ac) => {
    ac.style.cursor = "default"

    let acType = "ar_condicionado"
    if (ac.classList.contains("ar_esquerdo")) {
      acType = "ar_esquerdo"
    } else if (ac.classList.contains("ar_direito")) {
      acType = "ar_direito"
    }

    let isDraggingAC = false
    let offsetX = 0
    let offsetY = 0
    let currentX = 0
    let currentY = 0
    let originalX = 0
    let originalY = 0
    let containerRect = null

    const onMouseDown = (e) => {
      e.preventDefault()
      e.stopPropagation()

      if (window.OrganizeMode && !window.OrganizeMode.canDrag()) {
        return // Não permitir drag se não está em modo organizar
      }

      isDraggingAC = true
      containerRect = cenarioContainer.getBoundingClientRect()
      const acRect = ac.getBoundingClientRect()

      offsetX = e.clientX - acRect.left
      offsetY = e.clientY - acRect.top

      currentX = ((acRect.left - containerRect.left) / containerRect.width) * 100
      currentY = ((acRect.top - containerRect.top) / containerRect.height) * 100

      // Guardar posição original
      originalX = currentX
      originalY = currentY

      showACSlot(acType)
      if (window.DragCommon) {
        window.DragCommon.showRedFilter(cenarioContainer)
      }

      ac.style.cursor = "grabbing"
      ac.style.zIndex = "1000"

      document.addEventListener("mousemove", onMouseMove)
      document.addEventListener("mouseup", onMouseUp)
    }

    const onMouseMove = (e) => {
      if (!isDraggingAC) return

      const x = e.clientX - containerRect.left - offsetX
      const y = e.clientY - containerRect.top - offsetY

      currentX = (x / containerRect.width) * 100
      currentY = (y / containerRect.height) * 100

      ac.style.left = `${currentX}%`
      ac.style.top = `${currentY}%`

      const nearSlot = isNearSlot(currentX, currentY, acType)
      if (nearSlot && window.DragCommon) {
        window.DragCommon.hideRedFilter()
      } else if (window.DragCommon) {
        window.DragCommon.showRedFilter(cenarioContainer)
      }
    }

    const onMouseUp = async () => {
      if (!isDraggingAC) return
      isDraggingAC = false

      document.removeEventListener("mousemove", onMouseMove)
      document.removeEventListener("mouseup", onMouseUp)

      ac.style.cursor = window.OrganizeMode && window.OrganizeMode.canDrag() ? "grab" : "default"
      ac.style.zIndex = ""

      // Esconder slots e filtro
      hideACSlots()
      if (window.DragCommon) {
        window.DragCommon.hideRedFilter()
      }

      const itemId = ac.dataset.itemId

      const nearSlot = isNearSlot(currentX, currentY, acType)
      const slot = AC_SLOTS[acType]

      if (nearSlot && slot) {
        // Snap para o slot do seu tipo
        ac.style.left = `${slot.x}%`
        ac.style.top = `${slot.y}%`

        // Salvar posição
        if (itemId) {
          try {
            const response = await fetch(`/api/itens-cenario/${itemId}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                posicao_x: slot.x.toFixed(2),
                posicao_y: slot.y.toFixed(2),
              }),
            })

            if (response.ok) {
              console.log("[v0] AC posição salva com sucesso")
              await notificarMudancaCenario()
            }
          } catch (error) {
            console.error("[v0] Erro ao salvar posição do AC:", error)
          }
        }
      } else {
        // Voltar para posição anterior se não estiver no slot correto
        ac.style.left = `${originalX}%`
        ac.style.top = `${originalY}%`
      }
    }

    ac.addEventListener("mousedown", onMouseDown)
  })
}

async function notificarMudancaCenario() {
  try {
    await fetch("/api/mining/refresh", { method: "POST" })
  } catch (error) {
    console.error("[v0] Erro ao notificar mudança:", error)
  }
}

// Exportar funções
window.ACDrag = {
  initACDrag,
  renderACSlots,
  showACSlot,
  hideACSlots,
  AC_SLOTS,
}
