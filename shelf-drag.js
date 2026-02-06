const SHELF_SLOTS = [
  { id: 1, snapTop: 12.68, snapLeft: 66.26, debugTop: 10, debugLeft: 67.8 },
  { id: 2, snapTop: 12.15, snapLeft: 20.3, debugTop: 10, debugLeft: 22 },
  { id: 3, snapTop: 12.68, snapLeft: 83.37, debugTop: 10, debugLeft: 85 },
  { id: 4, snapTop: 12.19, snapLeft: 2.28, debugTop: 10, debugLeft: 3.8 },
  // Novas 5 prateleiras (bottom row)
  { id: 5, snapTop: 55, snapLeft: 66.26, debugTop: 53, debugLeft: 67.8 },
  { id: 6, snapTop: 55, snapLeft: 20.3, debugTop: 53, debugLeft: 22 },
  { id: 7, snapTop: 55, snapLeft: 83.37, debugTop: 53, debugLeft: 85 },
  { id: 8, snapTop: 55, snapLeft: 2.28, debugTop: 53, debugLeft: 3.8 },
  { id: 9, snapTop: 55, snapLeft: 44, debugTop: 53, debugLeft: 45.5 },
]

const GPU_SLOTS_ESTANTE_1 = [
  // Linha 1
  { id: 1, offsetTop: 6, offsetLeft: 9 }, // Coluna direita, linha 1
  { id: 2, offsetTop: 6, offsetLeft: 2 }, // Coluna esquerda, linha 1
  // Linha 2
  { id: 3, offsetTop: 14, offsetLeft: 9 }, // Coluna direita, linha 2
  { id: 4, offsetTop: 14, offsetLeft: 2 }, // Coluna esquerda, linha 2
  // Linha 3
  { id: 5, offsetTop: 22.5, offsetLeft: 9 }, // Coluna direita, linha 3
  { id: 6, offsetTop: 22.5, offsetLeft: 2 }, // Coluna esquerda, linha 3
  // Linha 4
  { id: 7, offsetTop: 30.5, offsetLeft: 9 }, // Coluna direita, linha 4
  { id: 8, offsetTop: 30.5, offsetLeft: 2 }, // Coluna esquerda, linha 4
]

const GPU_SLOTS_ALL_SHELVES = {
  1: { baseTop: 12.68, baseLeft: 66.26, slots: GPU_SLOTS_ESTANTE_1 },
  2: {
    baseTop: 12.15,
    baseLeft: 20.3,
    slots: GPU_SLOTS_ESTANTE_1.map((s, i) => ({ id: i + 9, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
  3: {
    baseTop: 12.68,
    baseLeft: 83.37,
    slots: GPU_SLOTS_ESTANTE_1.map((s, i) => ({ id: i + 17, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
  4: {
    baseTop: 12.19,
    baseLeft: 2.28,
    slots: GPU_SLOTS_ESTANTE_1.map((s, i) => ({ id: i + 25, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
  5: {
    baseTop: 55,
    baseLeft: 66.26,
    slots: GPU_SLOTS_ESTANTE_1.map((s, i) => ({ id: i + 33, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
  6: {
    baseTop: 55,
    baseLeft: 20.3,
    slots: GPU_SLOTS_ESTANTE_1.map((s, i) => ({ id: i + 41, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
  7: {
    baseTop: 55,
    baseLeft: 83.37,
    slots: GPU_SLOTS_ESTANTE_1.map((s, i) => ({ id: i + 49, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
  8: {
    baseTop: 55,
    baseLeft: 2.28,
    slots: GPU_SLOTS_ESTANTE_1.map((s, i) => ({ id: i + 57, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
  9: {
    baseTop: 55,
    baseLeft: 44,
    slots: GPU_SLOTS_ESTANTE_1.map((s, i) => ({ id: i + 65, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
}

const DEBUG_SIZE = { width: "14%", height: "42%" }
const GPU_DEBUG_SIZE = { width: "6%", height: "6%" }

// =============================================
// Funções de Slot de Prateleira
// =============================================

function renderSlotPrateleira(container, itens) {
  document.querySelectorAll(".slot-prateleira").forEach((s) => s.remove())

  SHELF_SLOTS.forEach((slot) => {
    const estanteNoSlot = itens.find(
      (item) =>
        item.tipo === "estante" &&
        Math.abs(item.posicao_x - slot.snapLeft) < 5 &&
        Math.abs(item.posicao_y - slot.snapTop) < 5,
    )

    const slotDiv = document.createElement("div")
    slotDiv.className = "slot-prateleira absolute border-2 border-dashed border-gray-500/50 rounded bg-gray-500/20"
    slotDiv.dataset.slotId = slot.id
    slotDiv.dataset.tipo = "estante"
    slotDiv.dataset.snapTop = slot.snapTop
    slotDiv.dataset.snapLeft = slot.snapLeft
    slotDiv.dataset.occupied = estanteNoSlot ? "true" : "false"
    slotDiv.style.left = slot.debugLeft + "%"
    slotDiv.style.top = slot.debugTop + "%"
    slotDiv.style.width = DEBUG_SIZE.width
    slotDiv.style.height = DEBUG_SIZE.height
    slotDiv.style.zIndex = "5"
    slotDiv.style.pointerEvents = "none"
    slotDiv.style.display = "none"
    slotDiv.innerHTML = `<span class="absolute inset-0 flex items-center justify-center text-gray-300 text-sm font-bold">ESTANTE ${slot.id}</span>`

    container.appendChild(slotDiv)
  })
}

// =============================================
// Funções de Slot de GPU para Estantes
// =============================================

function renderGpuSlots(container, itens) {
  document.querySelectorAll(".slot-gpu:not(.slot-gpu-rack)").forEach((s) => s.remove())

  Object.entries(GPU_SLOTS_ALL_SHELVES).forEach(([shelfNum, shelfData]) => {
    const estante = itens.find(
      (item) =>
        item.tipo === "estante" &&
        Math.abs(item.posicao_x - shelfData.baseLeft) < 5 &&
        Math.abs(item.posicao_y - shelfData.baseTop) < 5,
    )

    if (!estante) return

    const estantePos = { top: Number.parseFloat(estante.posicao_y), left: Number.parseFloat(estante.posicao_x) }

    shelfData.slots.forEach((slot) => {
      const absTop = estantePos.top + slot.offsetTop
      const absLeft = estantePos.left + slot.offsetLeft

      const gpuNoSlot = itens.find(
        (item) =>
          item.tipo === "placa1" && Math.abs(item.posicao_x - absLeft) < 3 && Math.abs(item.posicao_y - absTop) < 3,
      )

      const slotDiv = document.createElement("div")
      slotDiv.className = "slot-gpu absolute border-2 border-dashed border-gray-500/50 rounded bg-gray-500/20"
      slotDiv.dataset.slotId = slot.id
      slotDiv.dataset.shelfNum = shelfNum
      slotDiv.dataset.parentType = "estante"
      slotDiv.dataset.tipo = "placa1"
      slotDiv.dataset.offsetTop = slot.offsetTop
      slotDiv.dataset.offsetLeft = slot.offsetLeft
      slotDiv.dataset.occupied = gpuNoSlot ? "true" : "false"
      slotDiv.style.left = absLeft + "%"
      slotDiv.style.top = absTop + "%"
      slotDiv.style.width = GPU_DEBUG_SIZE.width
      slotDiv.style.height = GPU_DEBUG_SIZE.height
      slotDiv.style.zIndex = "25"
      slotDiv.style.pointerEvents = "none"
      slotDiv.style.display = "none"

      container.appendChild(slotDiv)
    })
  })
}

// =============================================
// Handlers de Estante
// =============================================

function handleEstanteMouseDown(container, item, initialLeft, initialTop) {
  if (window.OrganizeMode && !window.OrganizeMode.canDrag()) {
    return false
  }

  window.DragCommon.showRedFilter(container)

  const containerRect = container.getBoundingClientRect()
  const itemXPercent = (initialLeft / containerRect.width) * 100
  const itemYPercent = (initialTop / containerRect.height) * 100

  const currentSlot = SHELF_SLOTS.find(
    (slot) => Math.abs(itemXPercent - slot.snapLeft) < 10 && Math.abs(itemYPercent - slot.snapTop) < 10,
  )

  if (currentSlot) {
    let currentSlotDebug = document.querySelector(`.slot-prateleira[data-slot-id="${currentSlot.id}"]`)
    if (!currentSlotDebug) {
      currentSlotDebug = document.createElement("div")
      currentSlotDebug.className = "slot-prateleira absolute border-2 border-dashed rounded"
      currentSlotDebug.dataset.slotId = currentSlot.id
      currentSlotDebug.dataset.tipo = "estante"
      currentSlotDebug.dataset.snapTop = currentSlot.snapTop
      currentSlotDebug.dataset.snapLeft = currentSlot.snapLeft
      currentSlotDebug.style.left = currentSlot.debugLeft + "%"
      currentSlotDebug.style.top = currentSlot.debugTop + "%"
      currentSlotDebug.style.width = DEBUG_SIZE.width
      currentSlotDebug.style.height = DEBUG_SIZE.height
      currentSlotDebug.style.zIndex = "5"
      currentSlotDebug.style.pointerEvents = "none"
      currentSlotDebug.innerHTML = `<span class="absolute inset-0 flex items-center justify-center text-white text-sm font-bold pointer-events-none">ESTANTE ${currentSlot.id}</span>`
      container.appendChild(currentSlotDebug)
    }
  }

  const slots = document.querySelectorAll(".slot-prateleira")
  slots.forEach((slot) => {
    slot.style.display = "block"
    slot.style.borderColor = "rgb(34 197 94)"
    slot.style.backgroundColor = "rgba(34, 197, 94, 0.2)"
  })
}

function handleEstanteMouseMove(container, containerRect, newLeft, newTop, initialLeft, initialTop) {
  const xPercent = (newLeft / containerRect.width) * 100
  const yPercent = (newTop / containerRect.height) * 100

  const initialLeftPercent = (initialLeft / containerRect.width) * 100
  const initialTopPercent = (initialTop / containerRect.height) * 100

  const deltaXPercent = xPercent - initialLeftPercent
  const deltaYPercent = yPercent - initialTopPercent

  let shelfNum = null
  for (const [num, data] of Object.entries(GPU_SLOTS_ALL_SHELVES)) {
    if (Math.abs(initialLeftPercent - data.baseLeft) < 5 && Math.abs(initialTopPercent - data.baseTop) < 5) {
      shelfNum = Number(num)
      break
    }
  }

  if (shelfNum) {
    const shelfData = GPU_SLOTS_ALL_SHELVES[shelfNum]

    document.querySelectorAll(`.slot-gpu[data-shelf-num="${shelfNum}"]`).forEach((slotEl) => {
      const offsetTop = Number.parseFloat(slotEl.dataset.offsetTop)
      const offsetLeft = Number.parseFloat(slotEl.dataset.offsetLeft)
      slotEl.style.left = xPercent + offsetLeft + "%"
      slotEl.style.top = yPercent + offsetTop + "%"
    })

    document.querySelectorAll('.item-draggable[data-tipo="placa1"]').forEach((gpu) => {
      if (!gpu.dataset.dragStartLeft) {
        const gpuStyleLeft = gpu.style.left
        const gpuStyleTop = gpu.style.top

        let gpuLeftPercent, gpuTopPercent

        if (gpuStyleLeft.includes("px")) {
          gpuLeftPercent = (Number.parseFloat(gpuStyleLeft) / containerRect.width) * 100
          gpuTopPercent = (Number.parseFloat(gpuStyleTop) / containerRect.height) * 100
        } else {
          gpuLeftPercent = Number.parseFloat(gpuStyleLeft)
          gpuTopPercent = Number.parseFloat(gpuStyleTop)
        }

        gpu.dataset.dragStartLeft = gpuLeftPercent
        gpu.dataset.dragStartTop = gpuTopPercent

        let foundSlot = null
        for (const slot of shelfData.slots) {
          const slotAbsLeft = initialLeftPercent + slot.offsetLeft
          const slotAbsTop = initialTopPercent + slot.offsetTop
          if (Math.abs(gpuLeftPercent - slotAbsLeft) < 5 && Math.abs(gpuTopPercent - slotAbsTop) < 5) {
            foundSlot = slot
            break
          }
        }

        if (foundSlot) {
          gpu.dataset.belongsToMovingShelf = "true"
          gpu.dataset.initialOffsetTop = foundSlot.offsetTop
          gpu.dataset.initialOffsetLeft = foundSlot.offsetLeft
        } else {
          gpu.dataset.belongsToMovingShelf = "false"
        }
      }

      if (gpu.dataset.belongsToMovingShelf === "true") {
        const gpuStartLeft = Number.parseFloat(gpu.dataset.dragStartLeft)
        const gpuStartTop = Number.parseFloat(gpu.dataset.dragStartTop)
        gpu.style.left = gpuStartLeft + deltaXPercent + "%"
        gpu.style.top = gpuStartTop + deltaYPercent + "%"
      }
    })
  }

  const slots = document.querySelectorAll(".slot-prateleira")
  let nearSlot = false

  slots.forEach((slot) => {
    const snapTop = Number.parseFloat(slot.dataset.snapTop)
    const snapLeft = Number.parseFloat(slot.dataset.snapLeft)

    if (Math.abs(xPercent - snapLeft) < 10 && Math.abs(yPercent - snapTop) < 10) {
      nearSlot = true
    }
  })

  if (nearSlot) {
    window.DragCommon.hideRedFilter()
  } else {
    window.DragCommon.showRedFilter(container)
  }
}

function handleEstanteMouseUp(item, container, containerRect, xPercent, yPercent) {
  const outrasEstantes = Array.from(document.querySelectorAll('.item-draggable[data-tipo="estante"]')).filter(
    (el) => el !== item,
  )

  let nearestSlot = null
  let nearestDistance = Number.POSITIVE_INFINITY

  SHELF_SLOTS.forEach((slot) => {
    const slotOcupado = outrasEstantes.some((el) => {
      const elX = Number.parseFloat(el.style.left)
      const elY = Number.parseFloat(el.style.top)
      return Math.abs(elX - slot.snapLeft) < 5 && Math.abs(elY - slot.snapTop) < 5
    })

    if (slotOcupado) return

    const distance = Math.sqrt(Math.pow(xPercent - slot.snapLeft, 2) + Math.pow(yPercent - slot.snapTop, 2))

    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestSlot = slot
    }
  })

  if (nearestSlot) {
    xPercent = nearestSlot.snapLeft
    yPercent = nearestSlot.snapTop

    const gpus = document.querySelectorAll('.item-draggable[data-tipo="placa1"]')
    gpus.forEach((gpu) => {
      if (gpu.dataset.initialOffsetTop) {
        const offsetTop = Number.parseFloat(gpu.dataset.initialOffsetTop)
        const offsetLeft = Number.parseFloat(gpu.dataset.initialOffsetLeft)
        const newGpuTop = yPercent + offsetTop
        const newGpuLeft = xPercent + offsetLeft
        gpu.style.top = newGpuTop + "%"
        gpu.style.left = newGpuLeft + "%"

        const gpuId = gpu.dataset.itemId
        if (gpuId) {
          fetch(`/api/itens-cenario/${gpuId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ posicao_x: newGpuLeft, posicao_y: newGpuTop }),
          })
        }

        delete gpu.dataset.initialOffsetTop
        delete gpu.dataset.initialOffsetLeft
      }
    })
  }

  const slotsElements = document.querySelectorAll(".slot-prateleira")
  slotsElements.forEach((slot) => (slot.style.display = "none"))

  document.querySelectorAll(".slot-gpu").forEach((slot) => {
    const offsetTop = Number.parseFloat(slot.dataset.offsetTop)
    const offsetLeft = Number.parseFloat(slot.dataset.offsetLeft)
    slot.style.top = yPercent + offsetTop + "%"
    slot.style.left = xPercent + offsetLeft + "%"
  })

  // Limpar dados temporários das GPUs
  document.querySelectorAll('.item-draggable[data-tipo="placa1"]').forEach((gpu) => {
    delete gpu.dataset.dragStartLeft
    delete gpu.dataset.dragStartTop
    delete gpu.dataset.belongsToMovingShelf
  })

  return { xPercent, yPercent }
}

// =============================================
// Handlers de GPU
// =============================================

function handleGpuMouseDown(e, item, container, containerRect) {
  if (window.OrganizeMode && !window.OrganizeMode.canDrag()) {
    return false
  }

  window.DragCommon.showRedFilter(container)

  // Mostrar slots das estantes
  const todasEstantes = Array.from(document.querySelectorAll('.item-draggable[data-tipo="estante"]'))
  document.querySelectorAll(".slot-gpu:not(.slot-gpu-rack)").forEach((slot) => slot.remove())

  todasEstantes.forEach((estante, estanteIndex) => {
    const estanteRect = estante.getBoundingClientRect()
    const estanteTop =
      ((estanteRect.top - container.getBoundingClientRect().top) / container.getBoundingClientRect().height) * 100
    const estanteLeft =
      ((estanteRect.left - container.getBoundingClientRect().left) / container.getBoundingClientRect().width) * 100

    GPU_SLOTS_ESTANTE_1.forEach((slot, slotIndex) => {
      const slotDiv = document.createElement("div")
      slotDiv.className = "slot-gpu absolute border-2 border-dashed rounded"
      slotDiv.dataset.estanteIndex = estanteIndex
      slotDiv.dataset.slotIndex = slotIndex
      slotDiv.dataset.parentType = "estante"
      slotDiv.style.left = estanteLeft + slot.offsetLeft + "%"
      slotDiv.style.top = estanteTop + slot.offsetTop + "%"
      slotDiv.style.width = GPU_DEBUG_SIZE.width
      slotDiv.style.height = GPU_DEBUG_SIZE.height
      slotDiv.style.zIndex = "25"
      slotDiv.style.pointerEvents = "none"
      slotDiv.style.borderColor = "rgb(34 197 94)"
      slotDiv.style.backgroundColor = "rgba(34, 197, 94, 0.2)"
      slotDiv.style.display = "block"
      container.appendChild(slotDiv)
    })
  })

  // Mostrar slots dos racks via RackDrag
  if (window.RackDrag && window.RackDrag.createGpuSlotsForRacks) {
    window.RackDrag.createGpuSlotsForRacks(container)
  }
}

function handleGpuMouseMove(container, containerRect, newLeft, newTop) {
  const xPercent = (newLeft / containerRect.width) * 100
  const yPercent = (newTop / containerRect.height) * 100

  const allGpuSlots = document.querySelectorAll(".slot-gpu, .slot-gpu-rack")
  let nearSlot = false
  let validSlot = false

  allGpuSlots.forEach((slotDiv) => {
    const slotLeft = Number.parseFloat(slotDiv.style.left)
    const slotTop = Number.parseFloat(slotDiv.style.top)

    if (Math.abs(xPercent - slotLeft) < 8 && Math.abs(yPercent - slotTop) < 8) {
      nearSlot = true

      // Check if this slot is occupied by another GPU
      const outrasGpus = Array.from(document.querySelectorAll('.item-draggable[data-tipo="placa1"]'))
      const isOccupied = outrasGpus.some((gpu) => {
        const gpuPos = window.DragCommon.getPercentPos(gpu, containerRect)
        return Math.abs(gpuPos.x - slotLeft) < 3 && Math.abs(gpuPos.y - slotTop) < 3
      })

      if (!isOccupied) {
        validSlot = true
        slotDiv.style.backgroundColor = "rgba(34, 197, 94, 0.4)"
        slotDiv.style.borderColor = "rgb(34 197 94)"
      } else {
        slotDiv.style.backgroundColor = "rgba(239, 68, 68, 0.4)"
        slotDiv.style.borderColor = "rgb(239 68 68)"
      }
    } else {
      slotDiv.style.backgroundColor = "rgba(34, 197, 94, 0.2)"
      slotDiv.style.borderColor = "rgb(34 197 94)"
    }
  })

  if (validSlot) {
    window.DragCommon.hideRedFilter()
  } else if (nearSlot) {
    window.DragCommon.showRedFilter(container)
  } else {
    window.DragCommon.showRedFilter(container)
  }
}

function handleGpuMouseUp(item, container, containerRect, xPercent, yPercent) {
  window.DragCommon.hideRedFilter()

  const allGpuSlots = document.querySelectorAll(".slot-gpu, .slot-gpu-rack")

  const isSlotOccupied = (slotLeft, slotTop) => {
    const outrasGpus = Array.from(document.querySelectorAll('.item-draggable[data-tipo="placa1"]')).filter(
      (gpu) => gpu !== item,
    )

    return outrasGpus.some((gpu) => {
      const gpuPos = window.DragCommon.getPercentPos(gpu, containerRect)
      return Math.abs(gpuPos.x - slotLeft) < 3 && Math.abs(gpuPos.y - slotTop) < 3
    })
  }

  const hasShelfForSlot = (slotEl) => {
    const parentType = slotEl.dataset.parentType

    if (parentType === "rack") {
      return true // Slots de rack sempre têm rack
    }

    if (parentType === "estante") {
      const estanteIndex = Number(slotEl.dataset.estanteIndex)
      const todasEstantes = Array.from(document.querySelectorAll('.item-draggable[data-tipo="estante"]'))

      // Verifica se a estante existe
      if (estanteIndex < todasEstantes.length) {
        const estante = todasEstantes[estanteIndex]
        // Se a estante existe, o slot é válido
        return true
      }
    }

    return false
  }

  let nearestSlot = null
  let nearestDist = Number.POSITIVE_INFINITY

  allGpuSlots.forEach((slot) => {
    const slotLeft = Number.parseFloat(slot.style.left)
    const slotTop = Number.parseFloat(slot.style.top)

    const dist = Math.sqrt(Math.pow(xPercent - slotLeft, 2) + Math.pow(yPercent - slotTop, 2))
    if (dist < nearestDist) {
      nearestDist = dist
      nearestSlot = slot
    }
  })

  const SNAP_RADIUS = 8 // em "%". Ajuste fino aqui.

  let finalX = null
  let finalY = null

  if (nearestSlot && nearestDist <= SNAP_RADIUS) {
    const slotLeft = Number.parseFloat(nearestSlot.style.left)
    const slotTop = Number.parseFloat(nearestSlot.style.top)

    const hasShelf = hasShelfForSlot(nearestSlot)
    const occupied = isSlotOccupied(slotLeft, slotTop)

    if (hasShelf && !occupied) {
      // Slot válido e tem estante -> snap
      finalX = slotLeft
      finalY = slotTop
    }
  }

  if (finalX === null || finalY === null) {
    // Procura por uma estante que tenha um slot disponível
    const todasEstantes = Array.from(document.querySelectorAll('.item-draggable[data-tipo="estante"]'))
    let foundAvailableSlot = false

    for (let estanteIndex = 0; estanteIndex < todasEstantes.length; estanteIndex++) {
      const estante = todasEstantes[estanteIndex]
      const estanteRect = estante.getBoundingClientRect()
      const estanteTop =
        ((estanteRect.top - container.getBoundingClientRect().top) / container.getBoundingClientRect().height) * 100
      const estanteLeft =
        ((estanteRect.left - container.getBoundingClientRect().left) / container.getBoundingClientRect().width) * 100

      // Procura slot disponível nesta estante
      for (const slot of GPU_SLOTS_ESTANTE_1) {
        const slotLeft = estanteLeft + slot.offsetLeft
        const slotTop = estanteTop + slot.offsetTop
        const occupied = isSlotOccupied(slotLeft, slotTop)

        if (!occupied) {
          finalX = slotLeft
          finalY = slotTop
          foundAvailableSlot = true
          break
        }
      }

      if (foundAvailableSlot) break
    }

    if (!foundAvailableSlot) {
      const startX = Number.parseFloat(item.dataset.startXPercent)
      const startY = Number.parseFloat(item.dataset.startYPercent)

      finalX = Number.isFinite(startX) ? startX : xPercent
      finalY = Number.isFinite(startY) ? startY : yPercent

      // Mostra alerta de nenhuma estante disponível
      alert("❌ Nenhuma estante disponível com slot vazio para a placa!")
    }
  }

  allGpuSlots.forEach((slot) => {
    slot.style.display = "none"
    slot.style.backgroundColor = "rgba(34, 197, 94, 0.2)"
    slot.style.borderColor = "rgb(34 197 94)"
  })

  return { xPercent: finalX, yPercent: finalY }
}

async function notificarMudancaCenario() {
  try {
    await fetch("/api/mining/refresh", { method: "POST" })
  } catch (error) {
    console.error("[v0] Erro ao notificar mudança:", error)
  }
}

// Exporta funções de Shelf
window.ShelfDrag = {
  SHELF_SLOTS,
  GPU_SLOTS_ESTANTE_1,
  GPU_SLOTS_ALL_SHELVES,
  renderSlotPrateleira,
  renderGpuSlots,
  handleEstanteMouseDown,
  handleEstanteMouseMove,
  handleEstanteMouseUp,
  handleGpuMouseDown,
  handleGpuMouseMove,
  handleGpuMouseUp,
  notificarMudancaCenario,
}
