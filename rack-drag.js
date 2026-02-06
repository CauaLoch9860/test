// =============================================
// RACK DRAG - Sistema de arrastar racks e GPUs dos racks
// =============================================

// Constantes de Slots de Racks
const RACK_DEBUG_SIZE = { width: "20%", height: "16%" }
const RACK_GPU_DEBUG_SIZE = { width: "10%", height: "8%" }

const GPU_SLOTS_RACK = [
  { id: 1, offsetTop: 8, offsetLeft: 10 },
  { id: 2, offsetTop: 15, offsetLeft: 10 },
]

const GPU_SLOTS_ALL_RACKS = {
  1: {
    baseTop: 54.94,
    baseLeft: 72.24,
    slots: GPU_SLOTS_RACK.map((s, i) => ({ id: i + 100, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
  2: {
    baseTop: 55.1,
    baseLeft: 0.05,
    slots: GPU_SLOTS_RACK.map((s, i) => ({ id: i + 102, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
  3: {
    baseTop: 34.2,
    baseLeft: 38.32,
    slots: GPU_SLOTS_RACK.map((s, i) => ({ id: i + 104, offsetTop: s.offsetTop, offsetLeft: s.offsetLeft })),
  },
}

const RACK_SLOTS = [
  { id: 1, snapTop: 54.94, snapLeft: 72.24, debugTop: 54, debugLeft: 76 },
  { id: 2, snapTop: 55.1, snapLeft: 0.05, debugTop: 54, debugLeft: 4 },
  { id: 3, snapTop: 34.2, snapLeft: 38.32, debugTop: 33, debugLeft: 42 },
]

// =============================================
// Funções de Slot de Rack
// =============================================

function renderSlotRack(container, itens) {
  document.querySelectorAll(".slot-rack").forEach((s) => s.remove())

  RACK_SLOTS.forEach((slot) => {
    const rackNoSlot = itens.find(
      (item) =>
        item.tipo === "rack" &&
        Math.abs(item.posicao_x - slot.snapLeft) < 5 &&
        Math.abs(item.posicao_y - slot.snapTop) < 5,
    )

    const slotDiv = document.createElement("div")
    slotDiv.className = "slot-rack absolute border-2 border-dashed border-gray-500/50 rounded bg-gray-500/20"
    slotDiv.dataset.slotId = slot.id
    slotDiv.dataset.tipo = "rack"
    slotDiv.dataset.snapTop = slot.snapTop
    slotDiv.dataset.snapLeft = slot.snapLeft
    slotDiv.dataset.occupied = rackNoSlot ? "true" : "false"
    slotDiv.style.left = slot.debugLeft + "%"
    slotDiv.style.top = slot.debugTop + "%"
    slotDiv.style.width = RACK_DEBUG_SIZE.width
    slotDiv.style.height = RACK_DEBUG_SIZE.height
    slotDiv.style.zIndex = "5"
    slotDiv.style.pointerEvents = "none"
    slotDiv.style.display = "none"
    slotDiv.innerHTML = `<span class="absolute inset-0 flex items-center justify-center text-gray-300 text-sm font-bold">RACK ${slot.id}</span>`

    container.appendChild(slotDiv)
  })
}

// =============================================
// Funções de Slot de GPU para Racks
// =============================================

function renderGpuSlotsForRacks(container, itens) {
  document.querySelectorAll(".slot-gpu-rack").forEach((s) => s.remove())

  Object.entries(GPU_SLOTS_ALL_RACKS).forEach(([rackNum, rackData]) => {
    const rack = itens.find(
      (item) =>
        item.tipo === "rack" &&
        Math.abs(item.posicao_x - rackData.baseLeft) < 5 &&
        Math.abs(item.posicao_y - rackData.baseTop) < 5,
    )

    if (!rack) return

    const rackPos = { top: Number.parseFloat(rack.posicao_y), left: Number.parseFloat(rack.posicao_x) }

    rackData.slots.forEach((slot) => {
      const absTop = rackPos.top + slot.offsetTop
      const absLeft = rackPos.left + slot.offsetLeft

      const gpuNoSlot = itens.find(
        (item) =>
          item.tipo === "placa1" && Math.abs(item.posicao_x - absLeft) < 3 && Math.abs(item.posicao_y - absTop) < 3,
      )

      const slotDiv = document.createElement("div")
      slotDiv.className =
        "slot-gpu slot-gpu-rack absolute border-2 border-dashed border-gray-500/50 rounded bg-gray-500/20"
      slotDiv.dataset.slotId = slot.id
      slotDiv.dataset.rackNum = rackNum
      slotDiv.dataset.parentType = "rack"
      slotDiv.dataset.tipo = "placa1"
      slotDiv.dataset.offsetTop = slot.offsetTop
      slotDiv.dataset.offsetLeft = slot.offsetLeft
      slotDiv.dataset.occupied = gpuNoSlot ? "true" : "false"
      slotDiv.style.left = absLeft + "%"
      slotDiv.style.top = absTop + "%"
      slotDiv.style.width = RACK_GPU_DEBUG_SIZE.width
      slotDiv.style.height = RACK_GPU_DEBUG_SIZE.height
      slotDiv.style.zIndex = "25"
      slotDiv.style.pointerEvents = "none"
      slotDiv.style.display = "none"

      container.appendChild(slotDiv)
    })
  })
}

// Cria slots de GPU dinamicamente para racks quando arrastar uma GPU
function createGpuSlotsForRacks(container) {
  const todosRacks = Array.from(document.querySelectorAll('.item-draggable[data-tipo="rack"]'))
  document.querySelectorAll(".slot-gpu-rack").forEach((slot) => slot.remove())

  todosRacks.forEach((rack, rackIndex) => {
    const rackRect = rack.getBoundingClientRect()
    const rackTop =
      ((rackRect.top - container.getBoundingClientRect().top) / container.getBoundingClientRect().height) * 100
    const rackLeft =
      ((rackRect.left - container.getBoundingClientRect().left) / container.getBoundingClientRect().width) * 100

    GPU_SLOTS_RACK.forEach((slot, slotIndex) => {
      const slotDiv = document.createElement("div")
      slotDiv.className = "slot-gpu slot-gpu-rack absolute border-2 border-dashed rounded"
      slotDiv.dataset.rackIndex = rackIndex
      slotDiv.dataset.slotIndex = slotIndex
      slotDiv.dataset.parentType = "rack"
      slotDiv.style.left = rackLeft + slot.offsetLeft + "%"
      slotDiv.style.top = rackTop + slot.offsetTop + "%"
      slotDiv.style.width = RACK_GPU_DEBUG_SIZE.width
      slotDiv.style.height = RACK_GPU_DEBUG_SIZE.height
      slotDiv.style.zIndex = "25"
      slotDiv.style.pointerEvents = "none"
      slotDiv.style.borderColor = "rgb(34 197 94)"
      slotDiv.style.backgroundColor = "rgba(34, 197, 94, 0.2)"
      slotDiv.style.display = "block"
      container.appendChild(slotDiv)
    })
  })
}

// =============================================
// Handlers de Rack
// =============================================

function handleRackMouseDown(container, item, initialLeft, initialTop) {
  if (window.OrganizeMode && !window.OrganizeMode.canDrag()) {
    return false
  }

  window.DragCommon.showRedFilter(container)

  const slots = document.querySelectorAll(".slot-rack")
  slots.forEach((slot) => {
    slot.style.display = "block"
    slot.style.borderColor = "rgba(34, 197, 94, 0.7)"
    slot.style.backgroundColor = "rgba(34, 197, 94, 0.2)"
    slot.innerHTML = `<span class="absolute inset-0 flex items-center justify-center text-green-400 text-sm font-bold">RACK ${slot.dataset.slotId}</span>`
  })

  const containerRect = container.getBoundingClientRect()
  const itemXPercent = (initialLeft / containerRect.width) * 100
  const itemYPercent = (initialTop / containerRect.height) * 100

  const currentSlot = RACK_SLOTS.find(
    (slot) => Math.abs(itemXPercent - slot.snapLeft) < 10 && Math.abs(itemYPercent - slot.snapTop) < 10,
  )

  if (currentSlot) {
    let currentSlotDebug = document.querySelector(`.slot-rack[data-slot-id="${currentSlot.id}"]`)
    if (!currentSlotDebug) {
      currentSlotDebug = document.createElement("div")
      currentSlotDebug.className = "slot-rack absolute border-2 border-dashed rounded"
      currentSlotDebug.dataset.slotId = currentSlot.id
      currentSlotDebug.dataset.tipo = "rack"
      currentSlotDebug.dataset.snapTop = currentSlot.snapTop
      currentSlotDebug.dataset.snapLeft = currentSlot.snapLeft
      currentSlotDebug.style.left = currentSlot.debugLeft + "%"
      currentSlotDebug.style.top = currentSlot.debugTop + "%"
      currentSlotDebug.style.width = RACK_DEBUG_SIZE.width
      currentSlotDebug.style.height = RACK_DEBUG_SIZE.height
      currentSlotDebug.style.zIndex = "5"
      currentSlotDebug.style.pointerEvents = "none"
      currentSlotDebug.innerHTML = `<span class="absolute inset-0 flex items-center justify-center text-green-400 text-sm font-bold">RACK ${currentSlot.id}</span>`
      container.appendChild(currentSlotDebug)
    }
    currentSlotDebug.style.display = "block"
    currentSlotDebug.style.borderColor = "rgba(34, 197, 94, 0.7)"
    currentSlotDebug.style.backgroundColor = "rgba(34, 197, 94, 0.2)"
    currentSlotDebug.innerHTML = `<span class="absolute inset-0 flex items-center justify-center text-green-400 text-sm font-bold">RACK ${currentSlot.id}</span>`
  }
}

function handleRackMouseMove(container, containerRect, newLeft, newTop, initialLeft, initialTop) {
  const xPercent = (newLeft / containerRect.width) * 100
  const yPercent = (newTop / containerRect.height) * 100

  const initialLeftPercent = (initialLeft / containerRect.width) * 100
  const initialTopPercent = (initialTop / containerRect.height) * 100

  const deltaXPercent = xPercent - initialLeftPercent
  const deltaYPercent = yPercent - initialTopPercent

  let rackNum = null
  for (const [num, data] of Object.entries(GPU_SLOTS_ALL_RACKS)) {
    if (Math.abs(initialLeftPercent - data.baseLeft) < 10 && Math.abs(initialTopPercent - data.baseTop) < 10) {
      rackNum = Number(num)
      break
    }
  }

  if (rackNum) {
    const rackData = GPU_SLOTS_ALL_RACKS[rackNum]

    document.querySelectorAll(`.slot-gpu-rack[data-rack-num="${rackNum}"]`).forEach((slotEl) => {
      const offsetTop = Number.parseFloat(slotEl.dataset.offsetTop)
      const offsetLeft = Number.parseFloat(slotEl.dataset.offsetLeft)
      slotEl.style.left = xPercent + offsetLeft + "%"
      slotEl.style.top = yPercent + offsetTop + "%"
    })

    document.querySelectorAll('.item-draggable[data-tipo="placa1"]').forEach((gpu) => {
      if (!gpu.dataset.rackDragStartLeft) {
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

        gpu.dataset.rackDragStartLeft = gpuLeftPercent
        gpu.dataset.rackDragStartTop = gpuTopPercent

        let foundSlot = null
        for (const slot of rackData.slots) {
          const slotAbsLeft = initialLeftPercent + slot.offsetLeft
          const slotAbsTop = initialTopPercent + slot.offsetTop
          if (Math.abs(gpuLeftPercent - slotAbsLeft) < 8 && Math.abs(gpuTopPercent - slotAbsTop) < 8) {
            foundSlot = slot
            break
          }
        }

        if (foundSlot) {
          gpu.dataset.belongsToMovingRack = "true"
          gpu.dataset.rackOffsetTop = foundSlot.offsetTop
          gpu.dataset.rackOffsetLeft = foundSlot.offsetLeft
        } else {
          gpu.dataset.belongsToMovingRack = "false"
        }
      }

      if (gpu.dataset.belongsToMovingRack === "true") {
        const gpuStartLeft = Number.parseFloat(gpu.dataset.rackDragStartLeft)
        const gpuStartTop = Number.parseFloat(gpu.dataset.rackDragStartTop)
        gpu.style.left = gpuStartLeft + deltaXPercent + "%"
        gpu.style.top = gpuStartTop + deltaYPercent + "%"
      }
    })
  }

  const isNearSlot = RACK_SLOTS.some((slot) => {
    const distance = Math.sqrt(Math.pow(xPercent - slot.snapLeft, 2) + Math.pow(yPercent - slot.snapTop, 2))
    return distance < 15
  })

  if (isNearSlot) {
    window.DragCommon.hideRedFilter()
  } else {
    window.DragCommon.showRedFilter(container)
  }
}

function handleRackMouseUp(item, container, containerRect, xPercent, yPercent) {
  window.DragCommon.hideRedFilter()

  const outrosRacks = document.querySelectorAll('.item-draggable[data-tipo="rack"]')
  let nearestSlot = null
  let nearestDistance = Number.POSITIVE_INFINITY

  RACK_SLOTS.forEach((slot) => {
    const slotOcupado = Array.from(outrosRacks).some((el) => {
      if (el === item) return false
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

  const slotsElements = document.querySelectorAll(".slot-rack")
  slotsElements.forEach((slot) => (slot.style.display = "none"))

  if (nearestSlot) {
    xPercent = nearestSlot.snapLeft
    yPercent = nearestSlot.snapTop

    const gpus = document.querySelectorAll('.item-draggable[data-tipo="placa1"]')
    gpus.forEach((gpu) => {
      if (gpu.dataset.belongsToMovingRack === "true" && gpu.dataset.rackOffsetTop) {
        const offsetTop = Number.parseFloat(gpu.dataset.rackOffsetTop)
        const offsetLeft = Number.parseFloat(gpu.dataset.rackOffsetLeft)
        const newGpuTop = yPercent + offsetTop - 1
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
      }
    })
  }

  document.querySelectorAll('.item-draggable[data-tipo="placa1"]').forEach((gpu) => {
    delete gpu.dataset.rackDragStartLeft
    delete gpu.dataset.rackDragStartTop
    delete gpu.dataset.belongsToMovingRack
    delete gpu.dataset.rackOffsetTop
    delete gpu.dataset.rackOffsetLeft
  })

  document.querySelectorAll(".slot-gpu-rack").forEach((slot) => {
    if (nearestSlot) {
      const offsetTop = Number.parseFloat(slot.dataset.offsetTop)
      const offsetLeft = Number.parseFloat(slot.dataset.offsetLeft)
      slot.style.top = yPercent + offsetTop + "%"
      slot.style.left = xPercent + offsetLeft + "%"
    }
  })

  return { xPercent, yPercent }
}

// Exporta funções de Rack
window.RackDrag = {
  RACK_SLOTS,
  GPU_SLOTS_RACK,
  GPU_SLOTS_ALL_RACKS,
  renderSlotRack,
  renderGpuSlotsForRacks,
  createGpuSlotsForRacks,
  handleRackMouseDown,
  handleRackMouseMove,
  handleRackMouseUp,
}
