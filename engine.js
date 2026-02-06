const emojis = [
  { id: 1, img: "/images/figurinhas/1.png", alt: "carta 1" },
  { id: 1, img: "/images/figurinhas/1.png", alt: "carta 1" },
  { id: 2, img: "/images/figurinhas/2.png", alt: "carta 2" },
  { id: 2, img: "/images/figurinhas/2.png", alt: "carta 2" },
  { id: 7, img: "/images/figurinhas/7.png", alt: "carta 7" },
  { id: 7, img: "/images/figurinhas/7.png", alt: "carta 7" },
  { id: 4, img: "/images/figurinhas/4.png", alt: "carta 4" },
  { id: 4, img: "/images/figurinhas/4.png", alt: "carta 4" },
  { id: 8, img: "/images/figurinhas/8.png", alt: "carta 8" },
  { id: 8, img: "/images/figurinhas/8.png", alt: "carta 8" },
  { id: 6, img: "/images/figurinhas/6.png", alt: "carta 6" },
  { id: 6, img: "/images/figurinhas/6.png", alt: "carta 6" },
];

let openCards = [];
let tentativas = 0;
let timerInterval = null;
let tempoRestante = 120; // 2 minutos em segundos
let jogoAtivo = false;

// Efeitos sonoros
let flipSound = null;
let flipbackSound = null;

function carregarSons() {
  try {
    flipSound = new Audio('/sounds/flip.mp3');
    flipbackSound = new Audio('/sounds/flipback.mp3');
    
    flipSound.volume = 0.5;
    flipbackSound.volume = 0.5;
    
    // Tratamento de erros básico para sons
    flipSound.addEventListener('error', (e) => {
        console.warn("[v0] Erro flip.mp3 (ignorado):", e);
        flipSound = null; 
    });
    flipbackSound.addEventListener('error', (e) => {
        console.warn("[v0] Erro flipback.mp3 (ignorado):", e);
        flipbackSound = null;
    });

  } catch (error) {
    console.error("[v0] Erro ao criar objetos de áudio:", error);
  }
}

function inicializarCartas() {
  console.log("[v0] Inicializando cartas do jogo");
  
  if (!flipSound && !flipbackSound) {
    carregarSons();
  }
  
  const game = document.querySelector(".game");
  if (!game) {
    console.error("[v0] Elemento .game não encontrado");
    return;
  }
  
  game.innerHTML = "";
  openCards = [];
  tentativas = 0;
  tempoRestante = 120;
  jogoAtivo = true;
  
  const movesEl = document.getElementById('moves-count');
  if (movesEl) movesEl.textContent = '0';
  
  // Algoritmo de Shuffle melhorado (Fisher-Yates) para evitar padrões repetidos
  let shuffleEmojis = [...emojis]; // Cria uma cópia para não estragar a original
  for (let i = shuffleEmojis.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffleEmojis[i], shuffleEmojis[j]] = [shuffleEmojis[j], shuffleEmojis[i]];
  }

  for (let i = 0; i < shuffleEmojis.length; i++) {
    let box = document.createElement("div");
    box.className = "item";
    
    // Cria a imagem
    let img = document.createElement("img");
    img.src = shuffleEmojis[i].img;
    img.alt = shuffleEmojis[i].alt;
    
    // Guarda o ID da carta no dataset para comparação segura
    box.dataset.cardId = shuffleEmojis[i].id;
    
    box.appendChild(img);
    box.onclick = handleClick;
    game.appendChild(box);
  }
  
  iniciarTimer();
  console.log("[v0] Cartas criadas:", emojis.length);
}

function iniciarTimer() {
  if (timerInterval) clearInterval(timerInterval);
  
  atualizarDisplayTimer();
  
  timerInterval = setInterval(() => {
    if (!jogoAtivo) {
      clearInterval(timerInterval);
      return;
    }
    
    tempoRestante--;
    atualizarDisplayTimer();
    
    if (tempoRestante <= 0) {
      clearInterval(timerInterval);
      tempoEsgotado();
    }
  }, 1000);
}

function atualizarDisplayTimer() {
  const timerEl = document.getElementById('game-timer');
  if (timerEl) {
    const minutos = Math.floor(tempoRestante / 60);
    const segundos = tempoRestante % 60;
    timerEl.textContent = `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
    
    if (tempoRestante <= 30) {
      timerEl.classList.add('text-red-500');
    } else {
      timerEl.classList.remove('text-red-500');
    }
  }
}

async function tempoEsgotado() {
  console.log("[v0] Tempo esgotado");
  jogoAtivo = false;
  
  const items = document.querySelectorAll('.item');
  items.forEach(item => {
    item.onclick = null;
    item.style.cursor = 'not-allowed';
  });
  
  // Tenta registrar derrota, mas não trava se falhar
  try {
    await fetch('/api/jogos/derrota', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jogo: 'jogo-memoria' })
    });
  } catch (error) { console.error(error); }
  
  mostrarDerrota();
}

function mostrarDerrota() {
  const modal = document.getElementById('recompensaModal');
  const titulo = document.getElementById('modalTitulo');
  const mensagem = document.getElementById('modalMensagem');
  const recompensaDiv = document.getElementById('modalRecompensa');

  titulo.textContent = 'Tempo Esgotado!';
  titulo.style.color = '#ef4444'; 
  mensagem.textContent = 'Voce nao conseguiu completar o jogo a tempo.';
  recompensaDiv.innerHTML = '<p class="text-zinc-400 mt-4">Tente novamente!</p>';
  modal.style.display = 'flex';
}

function handleClick() {
  if (!jogoAtivo) return;
  
  // --- CORREÇÃO PRINCIPAL ---
  // Impede clicar se já tem 2 cartas abertas
  // Impede clicar na mesma carta duas vezes (boxOpen)
  // Impede clicar em cartas já resolvidas (boxMatch)
  if (openCards.length >= 2 || this.classList.contains("boxOpen") || this.classList.contains("boxMatch")) {
    return;
  }

  this.classList.add("boxOpen");
  openCards.push(this);
  
  if (flipSound) {
    flipSound.currentTime = 0;
    flipSound.play().catch(() => {});
  }

  if (openCards.length == 2) {
    setTimeout(checkMatch, 800);
  }
}

function checkMatch() {
  if (!jogoAtivo) return;
  
  // Comparação segura usando o ID que definimos no dataset
  const card1 = openCards[0];
  const card2 = openCards[1];
  
  // Verifica se o ID é o mesmo (ex: 1 === 1)
  if (card1.dataset.cardId === card2.dataset.cardId) {
    card1.classList.add("boxMatch");
    card2.classList.add("boxMatch");
    
    // Remove boxOpen para limpar o estado visual secundário se necessário,
    // mas mantém boxMatch para a lógica de vitória
    // (Opcional, dependendo do seu CSS, mas manter boxOpen + boxMatch costuma ser seguro)
  } else {
    card1.classList.remove("boxOpen");
    card2.classList.remove("boxOpen");
    
    if (flipbackSound) {
      flipbackSound.currentTime = 0;
      flipbackSound.play().catch(() => {});
    }
  }

  tentativas++;
  const movesEl = document.getElementById('moves-count');
  if (movesEl) movesEl.textContent = tentativas;
  
  openCards = [];

  // Verifica vitória contando os pares
  if (document.querySelectorAll(".boxMatch").length === emojis.length) {
    finalizarJogo();
  }
}

async function finalizarJogo() {
  console.log("[v0] Jogo finalizado com vitoria!");
  jogoAtivo = false;
  if (timerInterval) clearInterval(timerInterval);
  
  const pontos = Math.max(10, 120 - (tentativas * 2));
  
  try {
    const response = await fetch('/api/jogos/recompensa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jogo: 'jogo-memoria',
        nivel: 1,
        pontos: pontos
      })
    });

    const data = await response.json();
    if (data.success) {
      mostrarRecompensa(data, pontos);
    } else {
      mostrarRecompensa(null, pontos);
    }
  } catch (error) {
    console.error('[v0] Erro recompensa:', error);
    mostrarRecompensa(null, pontos);
  }
}

function mostrarRecompensa(data, pontos) {
  const modal = document.getElementById('recompensaModal');
  const titulo = document.getElementById('modalTitulo');
  const mensagem = document.getElementById('modalMensagem');
  const recompensaDiv = document.getElementById('modalRecompensa');

  titulo.textContent = 'Parabens!';
  titulo.style.color = '#10b981';
  mensagem.textContent = `Completou em ${tentativas} tentativas!`;

  let html = `<p class="text-white font-bold text-lg mb-4">Pontos: ${pontos}</p>`;

  if (data && data.success) {
    if (data.tipo === 'moeda') {
      html += `
        <div class="bg-emerald-900/30 border border-emerald-500/30 rounded-lg p-4 mb-4">
          <p class="text-emerald-400 text-sm mb-2">Ganhou:</p>
          <p class="text-white font-bold text-2xl">${data.quantidade} ${data.simbolo?.toUpperCase() || 'MRN'}</p>
        </div>`;
    } else if (data.tipo === 'item') {
      html += `
        <div class="bg-blue-900/30 border border-blue-500/30 rounded-lg p-4 mb-4">
          <p class="text-blue-400 text-sm mb-2">Novo Item:</p>
          <p class="text-white font-bold text-xl">${data.itemNome || 'Item'}</p>
          ${data.itemImagem ? `<img src="${data.itemImagem}" class="w-16 h-16 mx-auto mt-2 object-contain">` : ''}
        </div>`;
    }
  } else {
    html += '<p class="text-zinc-400 mt-4">Continue jogando!</p>';
  }

  recompensaDiv.innerHTML = html;
  modal.style.display = 'flex';
}

function reiniciarJogo() {
  document.getElementById('recompensaModal').style.display = 'none';
  if (timerInterval) clearInterval(timerInterval);
  voltarAosJogos();
}

function voltarAosJogos() {
  if (typeof window.loadPage === 'function') {
    window.loadPage('jogos');
  }
}

window.initMemoryGame = function() {
  setTimeout(() => {
    if (document.querySelector(".game")) {
      inicializarCartas();
    }
  }, 100);
};

window.reiniciarJogo = reiniciarJogo;
window.voltarAosJogos = voltarAosJogos;
