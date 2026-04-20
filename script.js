// ==========================================
// CONFIGURACIÓN Y ESTADO GLOBAL
// ==========================================

const DIFFICULTY_SETTINGS = {
    easy:   { id: 'easy',   slots: 4, teamSize: 5, rounds: 10, name: "Humano" },
    medium: { id: 'medium', slots: 4, teamSize: 7, rounds: 12, name: "Saiyan" },
    hard:   { id: 'hard',   slots: 5, teamSize: 8, rounds: 15, name: "Dios" }
};

let currentConfig = DIFFICULTY_SETTINGS.easy; // Por defecto

const allAvailableCharacters = [
    'goku', 'vegeta', 'gohan', 'piccolo', 'frieza', 
    'beerus','zeno','kaioshin','hit','satan','buu','cell','krillin'
    ,'bulma','roshi','ulom','tenshinhan','shenron','jaco','monaka','whis'
    ,'kaito' ,'radix','android16','android17','android18','blue','nappa'
    ,'gero','denda','yamcha','supergoten','trunks','supertrunks','supergotenks'
    ,'badbuu','dabra','pilaf','chichi','babidi'
];

// Estado del juego
let selectedTeam = []; 
let activeGameCharacters = []; 
let secretCode = [];
let currentRound = 1;
let isGameOver = false;
let turnHistory = []; 
let pendingWhisMove = null;

// Referencias DOM (Elementos de la interfaz)
const screens = {
    difficulty: document.getElementById('difficulty-screen'),
    setup: document.getElementById('setup-screen'),
    game: document.getElementById('game-screen')
};

const dom = {
    poolGrid: document.getElementById('pool-grid'),
    teamSlotsContainer: document.getElementById('team-slots'),
    startGameBtn: document.getElementById('start-game-btn'),
    imageChoices: document.getElementById('image-choices'),
    gameBoard: document.getElementById('game-board'),
    gameStatus: document.getElementById('game-status'),
    teamCounter: document.getElementById('team-counter'),
    teamMax: document.getElementById('team-max'),
    setupTitle: document.getElementById('setup-title'),
    gameDiffDisplay: document.getElementById('game-difficulty-display'),
    
    // Botones de control
    sendBtn: document.getElementById('send-button'),
    whisBtn: document.getElementById('whis-help-btn'),
    playAgainBtn: document.getElementById('play-again-btn'),
    quitBtn: document.getElementById('quit-game-btn'),
    
    // Elementos de Whis
    whisText: document.getElementById('whis-explanation-text'),
    whisModal: document.getElementById('whis-modal'),
    
    // Modal Fin de Juego
    endGameModal: document.getElementById('end-game-modal')
};

// ==========================================
// FASE 0: PANTALLA DE DIFICULTAD
// ==========================================

document.querySelectorAll('.diff-card').forEach(card => {
    card.addEventListener('click', () => {
        const level = card.dataset.level;
        currentConfig = DIFFICULTY_SETTINGS[level];
        initSetupScreen();
    });
});

document.getElementById('back-difficulty-btn').addEventListener('click', () => {
    switchScreen('difficulty');
});

function switchScreen(screenName) {
    Object.values(screens).forEach(s => s.style.display = 'none');
    screens[screenName].style.display = 'block';
    
    // Asegurar que las modales estén cerradas al cambiar de pantalla principal
    dom.endGameModal.style.display = 'none';
    dom.whisModal.style.display = 'none';
}

// ==========================================
// FASE 1: SETUP (SELECCIÓN DE EQUIPO)
// ==========================================

function initSetupScreen() {
    switchScreen('setup');
    
    // Configurar textos y límites según dificultad
    dom.teamMax.innerText = currentConfig.teamSize;
    dom.setupTitle.innerText = `Recluta ${currentConfig.teamSize} Guerreros (${currentConfig.name})`;
    
    // Resetear equipo (Array vacío del tamaño correcto)
    selectedTeam = new Array(currentConfig.teamSize).fill(null);
    updateTeamUI();

    // Renderizar Pool de personajes disponibles
    dom.poolGrid.innerHTML = '';
    allAvailableCharacters.forEach(char => {
        const img = createCharImage(char, 'pool');
        dom.poolGrid.appendChild(img);
    });
}

function updateTeamUI() {
    dom.teamSlotsContainer.innerHTML = '';
    
    selectedTeam.forEach((char, index) => {
        const slot = document.createElement('div');
        slot.classList.add('team-slot');
        slot.dataset.index = index;
        
        // Eventos Drag & Drop
        slot.addEventListener('dragover', (e) => e.preventDefault());
        slot.addEventListener('drop', handleSetupDrop);
        slot.addEventListener('click', () => removeTeamChar(index));

        if (char) {
            const img = document.createElement('img');
            img.src = `img/${char}.png`;
            slot.appendChild(img);
            slot.classList.add('filled');
        } else {
            slot.classList.remove('filled');
        }
        dom.teamSlotsContainer.appendChild(slot);
    });

    // Validar si el equipo está completo para activar el botón
    const filledCount = selectedTeam.filter(c => c !== null).length;
    dom.teamCounter.innerText = filledCount;
    dom.startGameBtn.disabled = filledCount !== currentConfig.teamSize;
}

function handleSetupDrop(e) {
    e.preventDefault();
    const charName = e.dataTransfer.getData('character');
    const slotIndex = parseInt(e.target.closest('.team-slot').dataset.index);

    if (selectedTeam.includes(charName)) {
        alert("¡Este personaje ya está en el equipo!");
        return;
    }

    selectedTeam[slotIndex] = charName;
    updateTeamUI();
}

function removeTeamChar(index) {
    selectedTeam[index] = null;
    updateTeamUI();
}

// Helper para crear imágenes arrastrables
function createCharImage(charName, source) {
    const img = document.createElement('img');
    img.src = `img/${charName}.png`;
    img.dataset.character = charName;
    img.draggable = true;
    img.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('character', charName);
        e.dataTransfer.setData('source', source);
    });
    return img;
}

// Botones del Setup
document.getElementById('random-team-btn').addEventListener('click', () => {
    let pool = [...allAvailableCharacters];
    for(let i=0; i<currentConfig.teamSize; i++) {
        const rnd = Math.floor(Math.random() * pool.length);
        selectedTeam[i] = pool[rnd];
        pool.splice(rnd, 1);
    }
    updateTeamUI();
});

document.getElementById('reset-setup-btn').addEventListener('click', () => {
    selectedTeam = new Array(currentConfig.teamSize).fill(null);
    updateTeamUI();
});

dom.startGameBtn.addEventListener('click', () => {
    activeGameCharacters = [...selectedTeam];
    initGame();
});

// ==========================================
// FASE 2: JUEGO (GAME LOOP)
// ==========================================

function initGame() {
    switchScreen('game');
    isGameOver = false;
    currentRound = 1;
    turnHistory = [];
    secretCode = [];
    
    // UI Reset
    dom.gameBoard.innerHTML = '';
    dom.imageChoices.innerHTML = '';
    dom.gameStatus.innerText = `Ronda 1 de ${currentConfig.rounds}`;
    dom.gameDiffDisplay.innerText = `Nivel: ${currentConfig.name}`;
    
    // Botones: Mostrar los de juego, ocultar el de "Jugar de nuevo"
    dom.sendBtn.style.display = 'inline-block';
    dom.whisBtn.style.display = 'inline-block';
    dom.playAgainBtn.style.display = 'none';
    
    // Renderizar paleta de juego (los personajes seleccionados)
    activeGameCharacters.forEach(char => {
        const img = createCharImage(char, 'game');
        dom.imageChoices.appendChild(img);
    });

    // Generar Código Secreto (basado en slots dinámicos)
    for(let i=0; i<currentConfig.slots; i++) {
        const rnd = Math.floor(Math.random() * activeGameCharacters.length);
        secretCode.push(activeGameCharacters[rnd]);
    }
    console.log("Secret Code (Cheat):", secretCode); 

    createRoundRow(currentRound);
}

function createRoundRow(roundNum) {
    const row = document.createElement('div');
    row.classList.add('round-row', 'active');
    
    // Clase CSS extra si hay muchos slots (Hard Mode) para que quepan mejor
    if(currentConfig.slots > 4) row.classList.add('compact-row');

    const label = document.createElement('div');
    label.classList.add('round-number');
    label.innerText = `#${roundNum}`;
    row.appendChild(label);

    const slotsContainer = document.createElement('div');
    slotsContainer.classList.add('slots-container');

    for (let i = 0; i < currentConfig.slots; i++) {
        const slot = document.createElement('div');
        slot.classList.add('slot');
        slot.dataset.index = i;
        slot.addEventListener('dragover', (e) => e.preventDefault());
        slot.addEventListener('drop', handleGameDrop);
        // Permitir click para borrar
        slot.addEventListener('click', () => {
             if(!isGameOver && row.classList.contains('active')) slot.innerHTML = '';
        });
        slotsContainer.appendChild(slot);
    }
    row.appendChild(slotsContainer);

    const feedback = document.createElement('div');
    feedback.classList.add('feedback-area');
    row.appendChild(feedback);

    dom.gameBoard.appendChild(row);
    
    // Auto scroll suave hacia la nueva fila
    setTimeout(() => row.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
}

function handleGameDrop(e) {
    e.preventDefault();
    if (isGameOver) return;

    const targetSlot = e.target.closest('.slot');
    const row = targetSlot.closest('.round-row');
    // Solo permitir drop en la fila activa
    if (!row || !row.classList.contains('active')) return;

    const charName = e.dataTransfer.getData('character');
    
    // Reemplazar contenido del slot
    targetSlot.innerHTML = '';
    const img = document.createElement('img');
    img.src = `img/${charName}.png`;
    img.dataset.character = charName;
    img.draggable = true; 
    // Permitir mover fichas entre slots de la misma fila
    img.addEventListener('dragstart', (ev) => {
         ev.dataTransfer.setData('character', charName);
         ev.dataTransfer.setData('source', 'slot-move');
    });
    targetSlot.appendChild(img);
}

// Botón "Lanzar Ataque" (Enviar intento)
dom.sendBtn.addEventListener('click', () => {
    const activeRow = document.querySelector('.round-row.active');
    const slots = activeRow.querySelectorAll('.slot');
    
    // Leer intento del DOM
    let guess = [];
    let isFull = true;
    slots.forEach(slot => {
        const img = slot.querySelector('img');
        if(img) guess.push(img.dataset.character);
        else isFull = false;
    });

    if(!isFull) {
        alert(`¡Faltan guerreros! Debes rellenar los ${currentConfig.slots} huecos.`);
        return;
    }

    // Calcular indices
    const guessIdx = guess.map(c => activeGameCharacters.indexOf(c));
    const secretIdx = secretCode.map(c => activeGameCharacters.indexOf(c));
    
    // Calcular Feedback (Bolas y Radares)
    const result = calculateFeedback(guessIdx, secretIdx);
    
    // Guardar historial para Whis
    turnHistory.push({ guess: guessIdx, feedback: result });

    // Renderizar feedback visual
    renderFeedback(activeRow.querySelector('.feedback-area'), result);

    // Comprobar Victoria / Derrota
    if(result.black === currentConfig.slots) {
        endGame(true);
    } else if(currentRound >= currentConfig.rounds) {
        endGame(false);
    } else {
        // Pasar a siguiente ronda
        activeRow.classList.remove('active');
        currentRound++;
        dom.gameStatus.innerText = `Ronda ${currentRound} de ${currentConfig.rounds}`;
        createRoundRow(currentRound);
    }
});

function calculateFeedback(guess, secret) {
    let black = 0, white = 0;
    let sCopy = [...secret];
    let gCopy = [...guess];

    // 1. Black hits (Posición exacta)
    for(let i=0; i<currentConfig.slots; i++) {
        if(gCopy[i] === sCopy[i]) {
            black++;
            gCopy[i] = -1; // Marcado como usado
            sCopy[i] = -2; // Marcado como usado
        }
    }
    // 2. White hits (Color correcto, mala posición)
    for(let i=0; i<currentConfig.slots; i++) {
        if(gCopy[i] !== -1) {
            const idx = sCopy.indexOf(gCopy[i]);
            if(idx !== -1) {
                white++;
                sCopy[idx] = -2; // Marcado como usado
            }
        }
    }
    return { black, white };
}

function renderFeedback(container, res) {
    let html = '<div class="feedback-grid">';
    // Calcular fallos totales para dibujar cruces/radares rotos
    const errors = currentConfig.slots - (res.black + res.white);
    
    for(let i=0; i<res.black; i++) html += '<img src="img/ball.png" class="feedback-icon">';
    for(let i=0; i<res.white; i++) html += '<img src="img/radar.png" class="feedback-icon">';
    for(let i=0; i<errors; i++)    html += '<img src="img/radarko.png" class="feedback-icon">';
    
    html += '</div>';
    container.innerHTML = html;
}

// ==========================================
// FASE 3: FIN DE JUEGO Y NAVEGACIÓN
// ==========================================

function endGame(win) {
    isGameOver = true;
    
    // Ocultar controles de juego, mostrar botón de reinicio en el tablero
    dom.sendBtn.style.display = 'none';
    dom.whisBtn.style.display = 'none';
    dom.playAgainBtn.style.display = 'inline-block'; 

    // Configurar Modal
    const mTitle = document.getElementById('modal-title');
    const mImg = document.getElementById('modal-image');
    const mMsg = document.getElementById('modal-message');

    if (win) {
        mTitle.innerText = "¡MISIÓN CUMPLIDA!";
        mTitle.style.color = "#2e7d32";
        mImg.src = "img/shenronwin.png";
        mMsg.innerText = "¡Has reunido las Bolas de Dragón!";
    } else {
        mTitle.innerText = "GAME OVER";
        mTitle.style.color = "#d32f2f";
        mImg.src = "img/friezadestroys.png";
        mMsg.innerHTML = `Código secreto:<br>`;
        
        // Mostrar la solución visualmente
        const solDiv = document.createElement('div');
        solDiv.style.cssText = 'display:flex; justify-content:center; gap:5px; margin-top:10px;';
        secretCode.forEach(c => {
            const img = document.createElement('img');
            img.src = `img/${c}.png`;
            img.style.width = '40px';
            solDiv.appendChild(img);
        });
        mMsg.appendChild(solDiv);
    }
    dom.endGameModal.style.display = 'flex';
}

// Botones de la Modal Final
document.getElementById('modal-ok-btn').addEventListener('click', () => {
    dom.endGameModal.style.display = 'none';
    initSetupScreen(); // Volver a elegir equipo
});

document.getElementById('modal-view-board-btn').addEventListener('click', () => {
    // Solo cierra la modal para permitir ver el tablero
    dom.endGameModal.style.display = 'none';
    // Hacemos scroll al final para que vean dónde fallaron
    window.scrollTo(0, document.body.scrollHeight);
});

// Botón "Nueva Misión" (situado en el tablero, visible tras cerrar modal o ganar)
dom.playAgainBtn.addEventListener('click', () => {
    initSetupScreen();
});

// Botón "Rendirse"
dom.quitBtn.addEventListener('click', () => {
    if(confirm("¿Seguro que quieres retirarte?")) switchScreen('difficulty');
});

// ==========================================
// FASE 4: INTELIGENCIA ARTIFICIAL (WHIS MEJORADO)
// ==========================================

dom.whisBtn.addEventListener('click', () => {
    dom.whisBtn.innerText = "Consultando...";
    dom.whisBtn.disabled = true;

    // setTimeout para no bloquear la UI mientras calcula
    setTimeout(() => {
        const result = calculateWhisMove();
        pendingWhisMove = result.move;

        let text = "";
        if (currentRound === 1) {
            text = "<strong>Inicio Estándar</strong><br>Para comenzar, la mejor estadística se obtiene probando pares (AABB) o una combinación variada. Te sugiero esta apertura.";
        } else {
            text = `<strong>Análisis Multiversal</strong><br>`;
            
            // LÓGICA DE MENSAJES (CORREGIDA)
            
            // 1. Certeza absoluta
            if (result.candidates === 1) {
                 text += `¡Lo encontré! Solo queda <strong>1</strong> línea temporal posible.<br><br>`;
                 text += `He visto el futuro y esta combinación es la <strong>solución definitiva</strong>. ¡Hazlo y gana!`;
            } 
            // 2. Estrategia Minimax (Certeza estadística)
            else if (result.isMinimax) {
                text += `He reducido las líneas temporales posibles a <strong>${result.candidates}</strong> opciones.<br><br>`;
                text += `He calculado todos los futuros posibles. Si juegas esto, en el peor de los casos te quedarán solo <strong>${result.worstCase}</strong> opciones posibles.`;
            } 
            // 3. Estrategia Simple (Probabilidad)
            else {
                text += `He reducido las líneas temporales posibles a <strong>${result.candidates}</strong> opciones.<br><br>`;
                text += `Aún hay demasiadas posibilidades para ver el futuro exacto, pero esta combinación es consistente con todo lo que sabemos hasta ahora.`;
            }
        }
        
        dom.whisText.innerHTML = text;
        dom.whisModal.style.display = 'flex';
        dom.whisBtn.innerText = "Ayuda de Whis 😇";
        dom.whisBtn.disabled = false;
    }, 100);
});

document.getElementById('whis-accept-btn').addEventListener('click', () => {
    if(pendingWhisMove) {
        // Rellenar visualmente la fila activa
        const row = document.querySelector('.round-row.active');
        const slots = row.querySelectorAll('.slot');
        pendingWhisMove.forEach((charIdx, i) => {
            const charName = activeGameCharacters[charIdx];
            slots[i].innerHTML = '';
            const img = document.createElement('img');
            img.src = `img/${charName}.png`;
            img.dataset.character = charName;
            slots[i].appendChild(img);
        });
        dom.whisModal.style.display = 'none';
    }
});

document.getElementById('whis-cancel-btn').addEventListener('click', () => {
    dom.whisModal.style.display = 'none';
});

// Lógica Matemática de Whis
function calculateWhisMove() {
    const N = currentConfig.teamSize;
    const S = currentConfig.slots;
    
    // 1. Generar TODOS los candidatos posibles (Filtrado)
    let possible = [];
    const totalCombs = Math.pow(N, S);
    
    for(let i=0; i<totalCombs; i++) {
        // Convertir índice i a base N
        let code = [];
        let num = i;
        for(let k=0; k<S; k++) {
            code.unshift(num % N);
            num = Math.floor(num / N);
        }
        
        // Verificar consistencia con turnos anteriores
        let consistent = true;
        for(let turn of turnHistory) {
            const fb = calculateFeedback(turn.guess, code);
            if(fb.black !== turn.feedback.black || fb.white !== turn.feedback.white) {
                consistent = false;
                break;
            }
        }
        
        if(consistent) {
            possible.push(code);
        }
    }

    const candidatesCount = possible.length;
    let bestMove = possible[0]; 
    let isMinimaxUsed = false;
    let worstCaseRemaining = candidatesCount; 

    // 2. Selección de jugada
    
    // Si es primera jugada, apertura clásica precalculada
    if(turnHistory.length === 0) {
         if(S === 4) bestMove = [0,0,1,1];
         else bestMove = [0,0,1,1,2];
         return { move: bestMove, candidates: totalCombs, isMinimax: false };
    }

    // DECISIÓN DINÁMICA DE ESTRATEGIA
    const MAX_CANDIDATES_FOR_MINIMAX = 1500;

    if (possible.length > 1 && possible.length <= MAX_CANDIDATES_FOR_MINIMAX) {
        // --- ESTRATEGIA MINIMAX ---
        isMinimaxUsed = true;
        let minMax = Infinity;
        let bestCandidate = possible[0];
        
        for (let guess of possible) {
            const scoreMap = {};
            
            for (let secretSim of possible) {
                const fb = calculateFeedback(guess, secretSim);
                const key = `${fb.black}-${fb.white}`;
                scoreMap[key] = (scoreMap[key] || 0) + 1;
            }
            
            let maxInGroup = 0;
            for(let k in scoreMap) {
                if(scoreMap[k] > maxInGroup) maxInGroup = scoreMap[k];
            }
            
            if(maxInGroup < minMax) {
                minMax = maxInGroup;
                bestCandidate = guess;
            }
        }
        
        bestMove = bestCandidate;
        worstCaseRemaining = minMax;

    } else {
        // --- ESTRATEGIA SIMPLE ---
        if(possible.length > 0) {
            bestMove = possible[Math.floor(Math.random() * possible.length)];
        } else {
            bestMove = new Array(S).fill(0); 
        }
    }

    return { 
        move: bestMove, 
        candidates: candidatesCount, 
        isMinimax: isMinimaxUsed,
        worstCase: worstCaseRemaining
    };
}