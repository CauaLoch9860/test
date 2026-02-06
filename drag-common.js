// =============================================
// DRAG COMMON - Funções compartilhadas para drag
// =============================================

const SLOT_SNAP_DISTANCE = 80

// =============================================
// Funções de Red Filter
// =============================================

function showRedFilter(container) {
  let overlay = document.getElementById("red-filter-overlay")
  if (!overlay) {
    overlay = document.createElement("div")
    overlay.id = "red-filter-overlay"
    overlay.style.position = "absolute"
    overlay.style.top = "0"
    overlay.style.left = "0"
    overlay.style.width = "100%"
    overlay.style.height = "100%"
    overlay.style.backgroundColor = "rgba(255, 0, 0, 0.15)"
    overlay.style.pointerEvents = "none"
    overlay.style.zIndex = "9999"
    overlay.style.borderRadius = "inherit"
    container.appendChild(overlay)
  }
  overlay.style.display = "block"
}

function hideRedFilter() {
  const overlay = document.getElementById("red-filter-overlay")
  if (overlay) {
    overlay.style.display = "none"
  }
}

async function notificarMudancaCenario() {
  try {
    await fetch("/api/mining/refresh", { method: "POST" })
  } catch (error) {
    console.error("[v0] Erro ao notificar mudança:", error)
  }
}

// =============================================
// Drag Principal de Itens
// =============================================

function initItemDrag() {
  const itens = document.querySelectorAll(".item-draggable")
  const container = document.getElementById("cenario-container")

  console.log("[v0] initItemDrag chamado - encontrados", itens.length, "itens")

  if (!itens.length || !container) return

  itens.forEach((item) => {
    let isDragging = false
    let startX, startY
    let initialLeft, initialTop
    let xPercent, yPercent

    item.style.cursor = "default"

    item.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return

      const canDrag = window.OrganizeMode && window.OrganizeMode.canDrag()
      console.log(
        "[v0] Mousedown em:",
        item.dataset.tipo,
        "- canDrag?",
        canDrag,
        "- isActive?",
        window.OrganizeMode?.isActive,
      )

      if (!canDrag) {
        console.log("[v0] Drag bloqueado - modo organizar inativo")
        // Não bloqueia o evento - permite que outros listeners (como context menu) funcionem
        return
      }

      console.log("[v0] Iniciando drag em:", item.dataset.tipo)
      isDragging = true
      item.style.cursor = "grabbing"

      startX = e.clientX
      startY = e.clientY

      const rect = item.getBoundingClientRect()
      const containerRect = container.getBoundingClientRect()
      initialLeft = rect.left - containerRect.left
      initialTop = rect.top - containerRect.top

      item.style.left = initialLeft + "px"
      item.style.top = initialTop + "px"

      if (item.dataset.tipo === "estante") {
        window.ShelfDrag.handleEstanteMouseDown(container, item, initialLeft, initialTop)
      }

      if (item.dataset.tipo === "rack") {
        window.RackDrag.handleRackMouseDown(container, item, initialLeft, initialTop)
      }

      if (item.dataset.tipo === "minerador") {
        window.ShelfDrag.handleGpuMouseDown(e, item, container, container.getBoundingClientRect())
      }

      e.preventDefault()
    })

    document.addEventListener("mousemove", (e) => {
      if (!isDragging) return

      const containerRect = container.getBoundingClientRect()
      const deltaX = e.clientX - startX
      const deltaY = e.clientY - startY

      const newLeft = initialLeft + deltaX
      const newTop = initialTop + deltaY

      item.style.left = newLeft + "px"
      item.style.top = newTop + "px"

      if (item.dataset.tipo === "estante") {
        window.ShelfDrag.handleEstanteMouseMove(container, containerRect, newLeft, newTop, initialLeft, initialTop)
      }

      if (item.dataset.tipo === "rack") {
        window.RackDrag.handleRackMouseMove(container, containerRect, newLeft, newTop, initialLeft, initialTop)
      }

      if (item.dataset.tipo === "minerador") {
        window.ShelfDrag.handleGpuMouseMove(container, containerRect, newLeft, newTop)
      }
    })

    document.addEventListener("mouseup", async () => {
      if (!isDragging) return
      isDragging = false

      if (window.OrganizeMode && window.OrganizeMode.canDrag()) {
        item.style.cursor = "grab"
      } else {
        item.style.cursor = "default"
      }

      const containerRect = container.getBoundingClientRect()
      xPercent = (Number.parseFloat(item.style.left) / containerRect.width) * 100
      yPercent = (Number.parseFloat(item.style.top) / containerRect.height) * 100

      if (item.dataset.tipo === "estante") {
        const result = window.ShelfDrag.handleEstanteMouseUp(item, container, containerRect, xPercent, yPercent)
        xPercent = result.xPercent
        yPercent = result.yPercent
      }

      if (item.dataset.tipo === "rack") {
        const result = window.RackDrag.handleRackMouseUp(item, container, containerRect, xPercent, yPercent)
        xPercent = result.xPercent
        yPercent = result.yPercent
      }

      if (item.dataset.tipo === "minerador") {
        const result = window.ShelfDrag.handleGpuMouseUp(
          item,
          container,
          container.getBoundingClientRect(),
          xPercent,
          yPercent,
        )
        xPercent = result.xPercent
        yPercent = result.yPercent
      }

      item.style.left = xPercent + "%"
      item.style.top = yPercent + "%"

      const itemId = item.dataset.itemId
      if (itemId) {
        await fetch(`/api/itens-cenario/${itemId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ posicao_x: xPercent, posicao_y: yPercent }),
        })

        await notificarMudancaCenario()
      }
    })
  })
}

// Exporta funções compartilhadas
window.DragCommon = {
  SLOT_SNAP_DISTANCE,
  showRedFilter,
  hideRedFilter,
  initItemDrag,
  notificarMudancaCenario,
}
