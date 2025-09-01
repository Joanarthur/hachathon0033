let generatedQA = []

async function fetchCards() {
  try {
    const res = await fetch("/api/cards")
    const data = await res.json()
    renderCards(data.cards)
    updateEmptyState(data.cards.length === 0)
  } catch (error) {
    console.error("Error fetching cards:", error)
    setStatus("Error loading cards", "error")
  }
}

function renderCards(cards) {
  const container = document.getElementById("cards")
  container.innerHTML = ""

  cards.forEach((card, index) => {
    const wrapper = document.createElement("div")
    wrapper.className = "flip-card slide-in-up"
    wrapper.style.animationDelay = `${index * 0.1}s`

    wrapper.innerHTML = `
      <div class="flip-inner">
        <div class="flip-front">
          <div class="text-slate-100 font-medium leading-relaxed">${escapeHtml(card.question)}</div>
        </div>
        <div class="flip-back">
          <div class="text-slate-100 leading-relaxed">${escapeHtml(card.answer)}</div>
        </div>
      </div>
    `

    wrapper.addEventListener("click", () => {
      wrapper.classList.toggle("flipped")
      if (navigator.vibrate) {
        navigator.vibrate(50)
      }
    })

    container.appendChild(wrapper)
  })

  updateEmptyState(cards.length === 0)
}

function updateEmptyState(isEmpty) {
  const emptyState = document.getElementById("empty-state")
  if (emptyState) {
    emptyState.style.display = isEmpty ? "block" : "none"
  }
}

function setStatus(message, type = "info") {
  const statusEl = document.getElementById("status")
  statusEl.textContent = message
  statusEl.style.opacity = "1"

  statusEl.className = "mt-4 p-3 rounded-lg text-sm transition-all duration-300"

  switch (type) {
    case "success":
      statusEl.className += " bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
      break
    case "error":
      statusEl.className += " bg-red-500/20 text-red-300 border border-red-500/30"
      break
    case "loading":
      statusEl.className += " bg-primary-500/20 text-primary-300 border border-primary-500/30 loading"
      break
    default:
      statusEl.className += " bg-slate-800/50 text-slate-400"
  }

  if (type !== "error" && type !== "loading") {
    setTimeout(() => {
      statusEl.style.opacity = "0"
    }, 5000)
  }
}

function escapeHtml(text) {
  const div = document.createElement("div")
  div.textContent = text
  return div.innerHTML
}

document.getElementById("generate").addEventListener("click", async () => {
  const notes = document.getElementById("notes").value.trim()
  const generateBtn = document.getElementById("generate")

  if (!notes) {
    setStatus("Please enter some study notes first.", "error")
    return
  }

  generateBtn.disabled = true
  generateBtn.innerHTML = `
    <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    Generating...
  `

  setStatus("AI is analyzing your notes and generating flashcards...", "loading")

  try {
    const res = await fetch("/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    })

    const data = await res.json()

    if (data.error) {
      setStatus(data.error, "error")
      return
    }

    renderCards(data.qa)
    setStatus(`Successfully generated ${data.qa.length} flashcards!`, "success")
    generatedQA = data.qa

    const saveBtn = document.getElementById("save")
    saveBtn.disabled = false
    saveBtn.classList.add("success-flash")
  } catch (error) {
    console.error("Generation error:", error)
    setStatus("Failed to generate flashcards. Please try again.", "error")
  } finally {
    generateBtn.disabled = false
    generateBtn.innerHTML = `
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
      </svg>
      Generate
    `
  }
})

document.getElementById("save").addEventListener("click", async () => {
  if (!generatedQA || !generatedQA.length) {
    setStatus("No generated cards to save. Generate some flashcards first!", "error")
    return
  }

  const saveBtn = document.getElementById("save")
  saveBtn.disabled = true
  saveBtn.innerHTML = `
    <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    Saving...
  `

  setStatus("Saving flashcards to your collection...", "loading")

  try {
    const res = await fetch("/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qa: generatedQA }),
    })

    const data = await res.json()

    if (data.error) {
      setStatus(data.error, "error")
      return
    }

    setStatus(`Successfully saved ${data.saved.length} flashcards to your collection!`, "success")
    generatedQA = []

    await fetchCards()
  } catch (error) {
    console.error("Save error:", error)
    setStatus("Failed to save flashcards. Please try again.", "error")
  } finally {
    saveBtn.disabled = false
    saveBtn.innerHTML = `
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"></path>
      </svg>
      Save
    `
  }
})

document.getElementById("clear").addEventListener("click", () => {
  const notes = document.getElementById("notes").value.trim()

  if (notes && !confirm("Are you sure you want to clear your notes?")) {
    return
  }

  document.getElementById("notes").value = ""
  document.getElementById("status").style.opacity = "0"
  document.getElementById("cards").innerHTML = ""
  generatedQA = []
  updateEmptyState(true)

  setStatus("Notes cleared", "success")
})

document.addEventListener("DOMContentLoaded", () => {
  fetchCards()

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case "Enter":
          e.preventDefault()
          document.getElementById("generate").click()
          break
        case "s":
          e.preventDefault()
          document.getElementById("save").click()
          break
      }
    }
  })
})
