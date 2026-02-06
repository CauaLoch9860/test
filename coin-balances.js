const CoinBalances = {
  saldosLocais: {},
  moedas: [],

  init: function () {
    this.injectStyles() 
    this.loadCoinBalances()

    setInterval(() => {
      this.atualizarDoServidor()
    }, 60000)
  },

  injectStyles: function() {
    if (document.getElementById('coin-marquee-style')) return;
    const style = document.createElement('style');
    style.id = 'coin-marquee-style';
    style.innerHTML = `
      @keyframes scroll-left {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
      }
      .coin-marquee-track {
        display: flex;
        align-items: center;
        gap: 1rem;
        width: max-content;
        animation: scroll-left 60s linear infinite;
      }
      .coin-marquee-track:hover {
        animation-play-state: paused;
      }

      /* CLASSE RESPONSIVA PARA O TEXTO DOS NÚMEROS */
      .coin-balance-text {
        font-family: 'Rajdhani', sans-serif;
        font-weight: 700;
        line-height: 1;
        
        /* Mobile (Slim) */
        font-size: 11.5px;
        letter-spacing: 0.3px;
      }

      /* Desktop (PC) - Um pouco maior */
      @media (min-width: 1024px) {
        .coin-balance-text {
          font-size: 13.5px; 
          letter-spacing: 0.5px;
        }
      }
    `;
    document.head.appendChild(style);
  },

  loadCoinBalances: async function () {
    const container = document.getElementById("coin-balances-container")
    if (!container) return

    try {
      const [moedasRes, saldosRes] = await Promise.all([fetch("/api/moedas"), fetch("/api/user/saldos")])

      if (!moedasRes.ok) throw new Error("Erro moedas")

      const moedasData = await moedasRes.json()
      
      this.moedas = (moedasData.moedas || []).filter(m => m.simbolo.toLowerCase() !== 'brl');

      this.moedas.sort((a, b) => {
        const simboloA = a.simbolo.toLowerCase()
        const simboloB = b.simbolo.toLowerCase()
        if (simboloA === "mrn") return -1
        if (simboloB === "mrn") return 1
        return simboloA.localeCompare(simboloB)
      })

      if (saldosRes.ok) {
        const saldosBanco = await saldosRes.json()
        for (const moeda of this.moedas) {
          const simbolo = moeda.simbolo.toLowerCase()
          const saldoKey = "saldo_" + simbolo
          this.saldosLocais[simbolo] = Number(saldosBanco[saldoKey]) || 0
        }
      } else {
        for (const moeda of this.moedas) {
          const simbolo = moeda.simbolo.toLowerCase()
          this.saldosLocais[simbolo] = this.saldosLocais[simbolo] || 0
        }
      }

      this.renderBalances()
      window.saldosAtuais = this.saldosLocais
    } catch (error) {
      if (container) container.innerHTML = '<span class="text-red-500 text-[10px]">Erro ao carregar</span>'
    }
  },

  renderBalances: function () {
    const container = document.getElementById("coin-balances-container")
    if (!container || this.moedas.length === 0) return

    const createCoinCard = (moeda) => {
        const simbolo = moeda.simbolo.toLowerCase()
        const saldo = this.saldosLocais[simbolo] || 0
        const icone = moeda.icone || "/images/coins/" + simbolo + ".png"
        const saldoFormatado = this.formatarSaldo(saldo)

        // VISUAL HÍBRIDO (Mobile Slim / PC Normal)
        // lg:py-1 (Mais altura no PC)
        // lg:size-4 (Ícone maior no PC)
        // lg:text-[9px] (Symbol maior no PC)
        return `
          <div class="flex items-center gap-1.5 lg:gap-2 px-2 lg:px-3 py-0.5 lg:py-1 bg-white/5 hover:bg-white/10 transition-all min-w-max group select-none backdrop-blur-[2px]" 
               data-coin="${simbolo}">
            
            <img src="${icone}" 
                 alt="${moeda.simbolo}" 
                 class="size-3 lg:size-4 object-contain opacity-90 group-hover:opacity-100 transition-opacity" 
                 onerror="this.src='/images/coins/default.png'">
            
            <div class="flex flex-col leading-none justify-center">
                <span class="text-[8px] lg:text-[9px] font-bold text-muted-foreground uppercase mb-[1px] group-hover:text-white/70 transition-colors leading-none">${moeda.simbolo}</span>
                
                <span class="text-zinc-200 group-hover:text-white transition-colors whitespace-nowrap coin-balance-text" 
                      id="saldo-${simbolo}" 
                      data-raw="${saldo}">
                  ${saldoFormatado}
                </span>
            </div>
          </div>
        `
    }

    const coinsHTML = this.moedas.map(createCoinCard).join("")

    // MUDANÇA: Altura h-8 (Mobile) -> h-10 (PC)
    container.className = "w-full overflow-hidden h-8 lg:h-10 flex items-center relative"
    
    container.innerHTML = `
      <div class="coin-marquee-track px-2">
         ${coinsHTML}
         ${coinsHTML}
      </div>
    `
  },

  atualizarDoServidor: async function () {
    try {
      const response = await fetch("/api/user/saldos")
      if (response.ok) {
        const saldosBanco = await response.json()
        for (const moeda of this.moedas) {
          const simbolo = moeda.simbolo.toLowerCase()
          const saldoKey = "saldo_" + simbolo
          const novoSaldo = Number(saldosBanco[saldoKey]) || 0

          this.saldosLocais[simbolo] = novoSaldo

          const elements = document.querySelectorAll(`[id="saldo-${simbolo}"]`)
          elements.forEach(el => {
             const valorFormatado = this.formatarSaldo(novoSaldo)
             if (el.textContent !== valorFormatado) {
                 el.textContent = valorFormatado
                 el.classList.add("text-green-400")
                 setTimeout(() => el.classList.remove("text-green-400"), 1000)
             }
             el.dataset.raw = novoSaldo
          })
        }
        window.saldosAtuais = this.saldosLocais
      }
    } catch (e) {}
  },

  carregarDoBanco: function (saldosBanco) {
    if (!saldosBanco) return
    for (const moeda of this.moedas) {
      const simbolo = moeda.simbolo.toLowerCase()
      const novoSaldo = Number(saldosBanco["saldo_" + simbolo]) || 0
      this.saldosLocais[simbolo] = novoSaldo
      
      const elements = document.querySelectorAll(`[id="saldo-${simbolo}"]`)
      elements.forEach(el => el.textContent = this.formatarSaldo(novoSaldo))
    }
  },

  formatarSaldo: (valor) => {
    const num = Number(valor) || 0
    if (num === 0) return "0.00000000"
    if (num < 1) return num.toFixed(8)
    if (num % 1 !== 0) return num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 })
    return num.toLocaleString("en-US")
  },
}

window.CoinBalances = CoinBalances
window.loadCoinBalances = () => { CoinBalances.init() }
window.carregarSaldosDoBanco = (saldos) => { CoinBalances.carregarDoBanco(saldos) }