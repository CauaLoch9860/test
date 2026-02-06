/**
 * calculadora.js
 * Versão Final: Ícone MRN Corrigido (images/coins/mine.png)
 */

// ============================================
// CONSTANTES DO BACKEND
// ============================================
const GHS_PARA_REAIS_POR_TICK = 0.00125
const INTERVAL_SECONDS = 600
const TICKS_POR_HORA = 6     
const TICKS_POR_DIA = 144    

// Taxas Iniciais (Fallback)
const FIAT_RATES = {
    'BRL': { rate: 1, symbol: 'R$', locale: 'pt-BR' },
    'USD': { rate: 0.17, symbol: '$', locale: 'en-US' }, 
    'EUR': { rate: 0.16, symbol: '€', locale: 'de-DE' }
};

let calculadoraModal = null
let moedas = []
let precos = {} 
let currentInput = "0"
let moedaSelecionada = null
let currentFiat = 'USD'; 

// Inicialização
async function initCalculadora() {
  const btnCalculadora = document.getElementById('btn-calculadora')
  const btnCalculadoraMobile = document.getElementById('btn-calculadora-mobile')
  
  if (!btnCalculadora && !btnCalculadoraMobile) {
    setTimeout(initCalculadora, 500)
    return
  }
  
  // Anexar listeners PRIMEIRO, antes dos awaits
  if (btnCalculadora) {
    btnCalculadora.addEventListener('click', abrirCalculadora)
  }
  if (btnCalculadoraMobile) {
    btnCalculadoraMobile.addEventListener('click', abrirCalculadora)
  }

  // Depois carrega dados em background
  try {
    await atualizarCotacaoFiat();
    await carregarMoedas();
  } catch (error) {
    console.error('[Calculadora] Erro ao carregar dados:', error)
  }
}

// Cotação Real-Time
async function atualizarCotacaoFiat() {
    try {
        const res = await fetch('https://economia.awesomeapi.com.br/last/USD-BRL,EUR-BRL');
        const data = await res.json();

        if (data.USDBRL && data.EURBRL) {
            const usdPrice = parseFloat(data.USDBRL.bid);
            const eurPrice = parseFloat(data.EURBRL.bid);

            FIAT_RATES['USD'].rate = 1 / usdPrice;
            FIAT_RATES['EUR'].rate = 1 / eurPrice;
            
            console.log(`[Calculadora] Cotação: 1 USD = R$ ${usdPrice.toFixed(2)}`);
        }
    } catch (error) {
        console.error('[Calculadora] Erro na cotação, usando fallback.', error);
    }
}

// Helper de Ícones (CORRIGIDO AQUI)
function getIconUrl(moeda) {
    // Se a API mandar icone, usa ele. Se não, usa o mapa.
    if (moeda.icone) return moeda.icone;
    
    const map = {
        'BTC': 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png',
        'ETH': 'https://assets.coingecko.com/coins/images/279/small/ethereum.png',
        'LTC': 'https://assets.coingecko.com/coins/images/2/small/litecoin.png',
        'DOGE': 'https://assets.coingecko.com/coins/images/5/small/dogecoin.png',
        'BNB': 'https://assets.coingecko.com/coins/images/825/small/binance-coin-logo.png',
        'USDT': 'https://assets.coingecko.com/coins/images/325/small/Tether.png',
        'TRX': 'https://assets.coingecko.com/coins/images/1094/small/tron-logo.png',
        'SOL': 'https://assets.coingecko.com/coins/images/4128/small/solana.png',
        // === CORREÇÃO: Caminho local para MRN ===
        'MRN': 'images/coins/mine.png' 
    };
    
    return map[moeda.simbolo.toUpperCase()] || 'https://cdn-icons-png.flaticon.com/512/5968/5968260.png';
}

async function carregarMoedas() {
  try {
    const response = await fetch('/api/moedas/para-calculadora')
    const data = await response.json()
    if (data.success) {
      const listaVindaDaApi = data.moedas || []
      moedas = listaVindaDaApi.filter(m => (m.simbolo || m).toUpperCase() !== 'BRL')
      precos = data.precos || {}
    } else { throw new Error('API Error') }
  } catch (error) {
    console.error('[Calculadora] Usando fallback')
    moedas = [
        { simbolo: 'BTC', nome: 'Bitcoin', taxa_mineracao: 82 }, 
        { simbolo: 'BNB', nome: 'Binance Coin', taxa_mineracao: 100 },
        { simbolo: 'MRN', nome: 'Mineroom', taxa_mineracao: 100 }
    ]
    precos = { BTC: { brl: 580000 }, BNB: { brl: 3500 }, MRN: { brl: 5.43 } }
  }
}

function fecharCalculadora() {
  if (calculadoraModal) {
    calculadoraModal.remove()
    calculadoraModal = null
  }
}

function abrirCalculadora() {
  if (calculadoraModal) calculadoraModal.remove()
  currentInput = "0"
  
  // Se não tem moedas, usa fallback imediatamente
  if (moedas.length === 0) {
    moedas = [
      { simbolo: 'BTC', nome: 'Bitcoin', taxa_mineracao: 82 }, 
      { simbolo: 'BNB', nome: 'Binance Coin', taxa_mineracao: 100 },
      { simbolo: 'MRN', nome: 'Mineroom', taxa_mineracao: 100 }
    ]
    precos = { BTC: { brl: 580000 }, BNB: { brl: 3500 }, MRN: { brl: 5.43 } }
  }
  
  if (moedas.length > 0 && !moedaSelecionada) moedaSelecionada = moedas[0];
  
  calculadoraModal = criarModalCalculadora()
  document.body.appendChild(calculadoraModal)
  
  // Adicionar evento para fechar ao clicar no overlay
  calculadoraModal.addEventListener('click', (e) => {
    if (e.target === calculadoraModal) {
      fecharCalculadora()
    }
  })
}

function centralizarModal(content) {
    const x = (window.innerWidth - 300) / 2; 
    const y = (window.innerHeight - 500) / 3; 
    content.style.left = `${Math.max(0, x)}px`;
    content.style.top = `${Math.max(0, y)}px`;
}

function criarModalCalculadora() {
  const modal = document.createElement('div')
  modal.className = 'calc-modal-overlay'
  modal.id = 'calculadora-modal'

  const optionsHtml = moedas.map(m => {
      const iconUrl = getIconUrl(m);
      const isSelected = moedaSelecionada && moedaSelecionada.simbolo === m.simbolo ? 'selected' : '';
      return `
        <div class="calc-option ${isSelected}" 
             data-value="${m.simbolo}" 
             data-taxa="${m.taxa_mineracao || 100}" 
             data-icon="${iconUrl}">
            <img src="${iconUrl}" class="calc-coin-icon" alt="${m.simbolo}">
            <span>${m.simbolo}</span> 
        </div>
      `;
  }).join('');

  const currentIcon = moedaSelecionada ? getIconUrl(moedaSelecionada) : '';
  const currentText = moedaSelecionada ? `${moedaSelecionada.simbolo}` : (window.i18n?.t('calculator.selectCoin') || 'Selecione');
  
  const titleText = window.i18n?.t('calculator.title') || 'Simulador';
  const miningPowerText = window.i18n?.t('calculator.miningPower') || 'Poder de Mineração';
  const unitText = window.i18n?.t('calculator.unit') || 'GH/s';
  const dailyText = window.i18n?.t('calculator.daily') || 'Diário';
  const monthlyText = window.i18n?.t('calculator.monthly') || 'Mensal';
  const fiatUSDText = window.i18n?.t('calculator.fiatUSD') || 'Dólar (USD)';
  const fiatBRLText = window.i18n?.t('calculator.fiatBRL') || 'Real (BRL)';
  const fiatEURText = window.i18n?.t('calculator.fiatEUR') || 'Euro (EUR)';

  modal.innerHTML = `
    <div class="calc-modal-content">
      <div class="calc-header" id="calc-drag-handle">
        <div class="calc-header-left">
            <img src="images/fav.ico" class="calc-icon-main" alt="Ícone">
            <span class="calc-title">${titleText}</span>
        </div>
        <button class="calc-close-btn" onclick="event.stopPropagation(); if(window.Calculadora && window.Calculadora.close) window.Calculadora.close();">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z"/>
          </svg>
        </button>
        
        <div class="calc-header-right">
            <button class="calc-settings-btn" id="btn-settings" title="Alterar Moeda">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
            </button>
            <button class="calc-close">×</button>
        </div>
      </div>

      <div class="calc-settings-menu" id="settings-menu">
        <div class="calc-setting-option ${currentFiat === 'USD' ? 'active' : ''}" data-fiat="USD">
            <span>${fiatUSDText}</span>
            ${currentFiat === 'USD' ? '<span>✓</span>' : ''}
        </div>
        <div class="calc-setting-option ${currentFiat === 'BRL' ? 'active' : ''}" data-fiat="BRL">
            <span>${fiatBRLText}</span>
            ${currentFiat === 'BRL' ? '<span>✓</span>' : ''}
        </div>
        <div class="calc-setting-option ${currentFiat === 'EUR' ? 'active' : ''}" data-fiat="EUR">
            <span>${fiatEURText}</span>
            ${currentFiat === 'EUR' ? '<span>✓</span>' : ''}
        </div>
      </div>

      <div class="calc-display-section">
        <span class="calc-display-label">
            ${miningPowerText}
        </span>
        <div class="calc-display-value" id="calc-display">0</div>
        <span class="calc-display-unit">${unitText}</span>
      </div>

      <div class="calc-custom-select-wrapper">
        <div class="calc-custom-select">
            <div class="calc-select-trigger">
                <div style="display:flex; align-items:center;">
                    <img src="${currentIcon}" class="calc-coin-icon" id="trigger-icon">
                    <span id="trigger-text">${currentText}</span>
                </div>
                <span style="font-size: 0.7rem; color:#888;">▼</span>
            </div>
            <div class="calc-options">
                ${optionsHtml}
            </div>
        </div>
      </div>

      <div class="calc-keypad">
        <button class="calc-key" data-key="7">7</button>
        <button class="calc-key" data-key="8">8</button>
        <button class="calc-key" data-key="9">9</button>
        <button class="calc-key action" data-key="DEL">⌫</button>

        <button class="calc-key" data-key="4">4</button>
        <button class="calc-key" data-key="5">5</button>
        <button class="calc-key" data-key="6">6</button>
        <button class="calc-key action" data-key="C">C</button>

        <button class="calc-key" data-key="1">1</button>
        <button class="calc-key" data-key="2">2</button>
        <button class="calc-key" data-key="3">3</button>
        <button class="calc-key action" style="background:transparent; border:none;"></button>

        <button class="calc-key zero" data-key="0">0</button>
        <button class="calc-key" data-key=".">.</button>
      </div>

      <div class="calc-results">
        <div class="calc-result-row">
          <div style="display:flex; align-items:center; gap:6px;">
            <span class="calc-label-res">${dailyText}</span>
            <span class="calc-fiat-badge">${currentFiat}</span>
          </div>
          <div class="calc-result-values">
             <span class="calc-value-res" id="res-dia">--</span>
             <span class="calc-value-crypto" id="crypto-dia">0.00000000</span>
          </div>
        </div>

        <div class="calc-result-row highlight">
          <div style="display:flex; align-items:center; gap:6px;">
            <span class="calc-label-res">${monthlyText}</span>
            <span class="calc-fiat-badge">${currentFiat}</span>
          </div>
           <div class="calc-result-values">
              <span class="calc-value-res calc-highlight-text" id="res-mes">--</span>
              <span class="calc-value-crypto" id="crypto-mes">0.00000000</span>
           </div>
        </div>
      </div>
    </div>
  `

  // Logic bindings
  const content = modal.querySelector('.calc-modal-content');
  const header = modal.querySelector('#calc-drag-handle');
  makeElementDraggable(content, header);

  const btnSettings = modal.querySelector('#btn-settings');
  const menuSettings = modal.querySelector('#settings-menu');
  btnSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      menuSettings.classList.toggle('open');
  });

  const fiatOptions = modal.querySelectorAll('.calc-setting-option');
  fiatOptions.forEach(opt => {
      opt.addEventListener('click', () => {
          const selectedFiat = opt.getAttribute('data-fiat');
          currentFiat = selectedFiat;
          fiatOptions.forEach(o => o.classList.remove('active'));
          opt.classList.add('active');
          
          const badges = modal.querySelectorAll('.calc-fiat-badge');
          badges.forEach(b => b.textContent = currentFiat);
          
          menuSettings.classList.remove('open');
          calcularResultados(modal);
          setTimeout(() => {
              const checkmarks = modal.querySelectorAll('.calc-setting-option span:nth-child(2)');
              checkmarks.forEach(c => c.remove());
              const newActive = modal.querySelector(`.calc-setting-option[data-fiat="${currentFiat}"]`);
              if(newActive) newActive.innerHTML += '<span>✓</span>';
          }, 100);
      });
  });

  const selectWrapper = modal.querySelector('.calc-custom-select');
  const trigger = modal.querySelector('.calc-select-trigger');
  const options = modal.querySelectorAll('.calc-option');
  const triggerIcon = modal.querySelector('#trigger-icon');
  const triggerText = modal.querySelector('#trigger-text');

  trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      selectWrapper.classList.toggle('open');
  });

  options.forEach(option => {
      option.addEventListener('click', () => {
          const symbol = option.getAttribute('data-value');
          const taxa = parseFloat(option.getAttribute('data-taxa'));
          const icon = option.getAttribute('data-icon');

          moedaSelecionada = { simbolo: symbol, taxa_mineracao: taxa };

          triggerIcon.src = icon;
          triggerText.textContent = `${symbol}`; 
          
          selectWrapper.classList.remove('open');
          options.forEach(opt => opt.classList.remove('selected'));
          option.classList.add('selected');

          calcularResultados(modal);
      });
  });

  const keys = modal.querySelectorAll('.calc-key')
  keys.forEach(key => {
    key.addEventListener('click', (e) => {
      const val = e.target.getAttribute('data-key')
      if (val) handleInput(val, modal)
    })
  })

  const closeBtn = modal.querySelector('.calc-close')
  const fechar = () => {
    if (calculadoraModal) {
      calculadoraModal.remove()
      calculadoraModal = null
    }
  }
  closeBtn.addEventListener('click', fechar)

  return modal
}

function makeElementDraggable(element, handle) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    handle.onmousedown = dragMouseDown;
    function dragMouseDown(e) {
        e = e || window.event;
        e.preventDefault();
        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }
    function elementDrag(e) {
        e = e || window.event;
        e.preventDefault();
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        element.style.top = (element.offsetTop - pos2) + "px";
        element.style.left = (element.offsetLeft - pos1) + "px";
    }
    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
    }
}

function handleInput(key, modal) {
  if (navigator.vibrate) navigator.vibrate(15);
  if (key === 'C') { currentInput = "0" } 
  else if (key === 'DEL') {
    if (currentInput.length > 1) { currentInput = currentInput.slice(0, -1) } else { currentInput = "0" }
  } else if (key === '.') {
    if (!currentInput.includes('.')) { currentInput += "." }
  } else {
    if (currentInput === "0") { currentInput = key } else if (currentInput.length < 9) { currentInput += key }
  }
  atualizarDisplay(modal)
}

function atualizarDisplay(modal) {
  const display = modal.querySelector('#calc-display')
  display.textContent = currentInput
  calcularResultados(modal)
}

function calcularResultados(modal) {
  const ghs = parseFloat(currentInput) || 0
  if (!moedaSelecionada) return;

  const taxaPercent = parseFloat(moedaSelecionada.taxa_mineracao) || 100
  const fatorTaxa = taxaPercent / 100

  // 1. Cálculo Base (BRL)
  const ganhoBrutoTickBRL = ghs * GHS_PARA_REAIS_POR_TICK
  const ganhoLiquidoTickBRL = ganhoBrutoTickBRL * fatorTaxa
  const ganhoDiaBRL = ganhoLiquidoTickBRL * TICKS_POR_DIA
  const ganhoMesBRL = ganhoDiaBRL * 30

  // 2. Conversão Fiat
  const fiatConfig = FIAT_RATES[currentFiat];
  const rate = fiatConfig.rate;
  const ganhoDiaFiat = ganhoDiaBRL * rate;
  const ganhoMesFiat = ganhoMesBRL * rate;

  modal.querySelector('#res-dia').textContent = formatarFiat(ganhoDiaFiat, fiatConfig)
  modal.querySelector('#res-mes').textContent = formatarFiat(ganhoMesFiat, fiatConfig)

  // 3. Crypto
  const symbolUpper = moedaSelecionada.simbolo.toUpperCase()
  const elCryptoDia = modal.querySelector('#crypto-dia')
  const elCryptoMes = modal.querySelector('#crypto-mes')
  
  if (precos[symbolUpper]) {
    const precoBrl = precos[symbolUpper].brl || 0
    if (precoBrl > 0) {
        const amountDia = ganhoDiaBRL / precoBrl
        const amountMes = ganhoMesBRL / precoBrl
        
        elCryptoDia.textContent = `${formatarCripto(amountDia)} ${symbolUpper}`
        elCryptoMes.textContent = `${formatarCripto(amountMes)} ${symbolUpper}`
        elCryptoDia.style.display = 'block'
        elCryptoMes.style.display = 'block'
    } else {
        elCryptoDia.style.display = 'none'
        elCryptoMes.style.display = 'none'
    }
  } else {
    elCryptoDia.style.display = 'none'
    elCryptoMes.style.display = 'none'
  }
}

function formatarFiat(val, config) {
  return new Intl.NumberFormat(config.locale, { style: 'currency', currency: currentFiat }).format(val)
}

function formatarCripto(val) {
  return val.toFixed(8).replace(/\.?0+$/, '')
}

// Export initCalculadora to window for external calls
window.initCalculadora = initCalculadora

// Export Calculadora object with toggle method
window.Calculadora = {
  toggle: abrirCalculadora,
  open: abrirCalculadora,
  close: fecharCalculadora,
  init: initCalculadora
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCalculadora)
} else {
  initCalculadora()
}

window.addEventListener('click', function(e) {
    const select = document.querySelector('.calc-custom-select');
    if (select && !select.contains(e.target)) {
        select.classList.remove('open');
    }
    const settingsMenu = document.querySelector('.calc-settings-menu');
    const settingsBtn = document.querySelector('.calc-settings-btn');
    if (settingsMenu && !settingsMenu.contains(e.target) && !settingsBtn.contains(e.target)) {
        settingsMenu.classList.remove('open');
    }
});
