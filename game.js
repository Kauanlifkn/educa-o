// game.js

// Configuração Básica do Canvas
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Elementos da Interface (UI)
const scoreEl = document.getElementById('score');
const attemptsEl = document.getElementById('attempts');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const finalScoreEl = document.getElementById('final-score');
const floatingText = document.getElementById('floating-text');

// Função para redimensionar o canvas e mantê-lo fullscreen
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initBaskets(); // Reposiciona as cestas se a janela mudar de tamanho
    if (!ball.isActive) {
        player.y = canvas.height - 200; // Reposiciona o player
    }
}
window.addEventListener('resize', resizeCanvas);

// --- ESTADO GLOBAL DO JOGO ---
let gameState = 'START'; // START, PLAYING, GAMEOVER
let score = 0;
let attempts = 5;
const MAX_ATTEMPTS = 5;

// Constantes de Física do Jogo
const GRAVITY = 0.5;   // Puxa a bola para baixo (Gravidade)
const FRICTION = 0.99; // Atrito do ar (desacelera levemente)
const BOUNCE = 0.65;   // Força do quique (bounce)
const POWER_MULT = 1.2; // Multiplicador de força visual

// --- ENTIDADES ---

// O Jogador (Ponto de arremesso)
const player = {
    x: 100,
    y: 0, // Definido no resizeCanvas()
    radius: 30,
    power: 0,
    maxPower: 35, // Força máxima do arremesso
    isCharging: false,
    aimingAngle: 0
};

// A Bola de Basquete
const ball = {
    x: player.x,
    y: player.y,
    radius: 16,
    vx: 0, // Velocidade X
    vy: 0, // Velocidade Y
    isActive: false, // Indica se foi arremessada
    hasScored: false, // Indica se já pontuou neste lançamento
    color: '#ea580c'
};

// Classe Cesta (Basket)
class Basket {
    constructor(x, y, type, points) {
        this.x = x;
        this.y = y;
        this.type = type; // 'low', 'mid', 'high'
        this.points = points;
        
        // Dimensões do Aro e Tabela
        this.width = 100; // Largura do aro
        this.height = 10;
        this.rimColor = '#ef4444';
        this.boardWidth = 10;
        this.boardHeight = 140;
        this.boardColor = 'rgba(255, 255, 255, 0.9)';
        
        // Sensor de Pontuação (Área logo abaixo do aro onde a bola precisa cruzar caindo)
        // Isso corrige o bug de pontuar batendo por baixo.
        this.sensor = {
            x: this.x - this.width/2 + 15,
            y: this.y,
            width: this.width - 30, // Ligeiramente menor que o aro para exigir precisão
            height: 10
        };
        
        // Colisores Físicos (Aros esquerdo e direito) para simular o quique
        this.leftRim = { x: this.x - this.width/2, y: this.y, radius: 5 };
        this.rightRim = { x: this.x + this.width/2, y: this.y, radius: 5 };
    }

    draw(ctx) {
        // Renderizar Tabela (Backboard)
        ctx.fillStyle = this.boardColor;
        ctx.fillRect(this.x + this.width/2, this.y - this.boardHeight/2, this.boardWidth, this.boardHeight);
        
        // Renderizar Quadrado Vermelho na Tabela (Alvo)
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.strokeRect(this.x + this.width/2 - 25, this.y - 45, 25, 35);

        // Renderizar Rede Básica (Triângulo invertido transparente)
        ctx.beginPath();
        ctx.moveTo(this.x - this.width/2, this.y);
        ctx.lineTo(this.x + this.width/2, this.y);
        ctx.lineTo(this.x + this.width/4, this.y + 80);
        ctx.lineTo(this.x - this.width/4, this.y + 80);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Linhas de detalhe na rede
        for(let i=0; i<=4; i++) {
            ctx.beginPath();
            ctx.moveTo(this.x - this.width/2 + (i*(this.width/4)), this.y);
            ctx.lineTo(this.x - this.width/4 + (i*(this.width/8)), this.y + 80);
            ctx.stroke();
        }

        // Renderizar Aro Frontal
        ctx.beginPath();
        ctx.moveTo(this.x - this.width/2, this.y);
        ctx.lineTo(this.x + this.width/2, this.y);
        ctx.strokeStyle = this.rimColor;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.stroke();
        
        // Renderizar Valor da Cesta
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 18px Montserrat';
        ctx.textAlign = 'center';
        // Cores baseadas nos pontos:
        let pColor = this.points === 10 ? '#facc15' : (this.points === 5 ? '#38bdf8' : '#cbd5e1');
        ctx.fillStyle = pColor;
        ctx.fillText(this.points + ' PTS', this.x + this.width/2 + 50, this.y - this.boardHeight/2);
    }
}

// Inicializando o Array de Cestas
let baskets = [];
function initBaskets() {
    baskets = [];
    const rightSide = window.innerWidth * 0.85; // Baskets ficam à direita
    const centerY = window.innerHeight / 2;
    
    // Alturas e Posições (Criando 3 cestas diferentes com pontuações distintas)
    // 1. Cesta Baixa e mais próxima (2 Pontos)
    baskets.push(new Basket(rightSide - 250, centerY + 180, 'low', 2));
    
    // 2. Cesta Média (5 Pontos)
    baskets.push(new Basket(rightSide - 100, centerY, 'mid', 5));
    
    // 3. Cesta Alta e mais distante (10 Pontos)
    baskets.push(new Basket(rightSide, centerY - 250, 'high', 10));
}

// Resetar Bola após tentativa
function resetBall() {
    ball.x = player.x;
    ball.y = player.y + 10;
    ball.vx = 0;
    ball.vy = 0;
    ball.isActive = false;
    ball.hasScored = false;
    player.power = 0;
}

// --- EFEITOS VISUAIS ---
let particles = [];
function createParticles(x, y, color) {
    for (let i = 0; i < 40; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 12,
            vy: (Math.random() - 0.5) * 12 - 2, // Leve tendência para cima
            radius: Math.random() * 5 + 2,
            color: color,
            alpha: 1
        });
    }
}

function showFloatingText(points) {
    floatingText.innerText = '+' + points + '!';
    floatingText.className = 'animate-float';
    
    if(points === 10) {
        floatingText.classList.add('super-score'); // Efeito extra!
    } else {
        floatingText.classList.remove('super-score');
    }
    
    // Forçar reflow do DOM para resetar e tocar animação CSS perfeitamente
    void floatingText.offsetWidth; 
    
    setTimeout(() => {
        floatingText.className = 'hidden';
    }, 1500);
}

// --- CONTROLES / INTERAÇÃO MOUSE ---
let mouseX = 0;
let mouseY = 0;

canvas.addEventListener('mousemove', (e) => {
    if (gameState !== 'PLAYING') return;
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
    
    if (!ball.isActive) {
        // Calcular onde arrastar: Aqui estamos usando um sistema de mira direto.
        // O jogador aponta o mouse PARA ONDE ele quer atirar a bola.
        let dx = mouseX - player.x;
        let dy = mouseY - player.y;
        player.aimingAngle = Math.atan2(dy, dx);
    }
});

canvas.addEventListener('mousedown', (e) => {
    if (gameState !== 'PLAYING') return;
    if (!ball.isActive && attempts > 0) {
        player.isCharging = true;
    }
});

canvas.addEventListener('mouseup', () => {
    if (gameState !== 'PLAYING') return;
    if (player.isCharging && !ball.isActive) {
        // ATIRAR A BOLA
        player.isCharging = false;
        ball.isActive = true;
        
        let dx = mouseX - player.x;
        let dy = mouseY - player.y;
        let angle = Math.atan2(dy, dx);
        
        // Multiplicador visual da força
        let finalVelocity = player.power * POWER_MULT;
        
        ball.vx = Math.cos(angle) * finalVelocity;
        ball.vy = Math.sin(angle) * finalVelocity;
        
        attempts--;
        attemptsEl.innerText = attempts;
        player.power = 0; // zera energia
    }
});

// --- MOTOR DE FÍSICA E LÓGICA ---

// Função auxiliar de Colisão Circular (Aro vs Bola)
function circleCollision(circle1, circle2) {
    let dx = circle1.x - circle2.x;
    let dy = circle1.y - circle2.y;
    let distance = Math.sqrt(dx * dx + dy * dy);
    return distance < circle1.radius + circle2.radius;
}

// Resolver impacto com aros para criar quique realista
function resolveRimCollision(ball, rim) {
    if (circleCollision(ball, rim)) {
        let dx = ball.x - rim.x;
        let dy = ball.y - rim.y;
        let dist = Math.sqrt(dx*dx + dy*dy);
        if(dist === 0) return;
        
        // Normal do impacto
        let nx = dx / dist; 
        let ny = dy / dist; 
        
        // Separar objetos (evitar grudar)
        let overlap = (ball.radius + rim.radius) - dist;
        ball.x += nx * overlap;
        ball.y += ny * overlap;
        
        // Reflexão de Velocidade
        let vDotN = ball.vx * nx + ball.vy * ny;
        if(vDotN > 0) return; // Só reflete se estiver indo contra o aro
        
        ball.vx = ball.vx - (1 + BOUNCE) * vDotN * nx;
        ball.vy = ball.vy - (1 + BOUNCE) * vDotN * ny;
        
        ball.vx *= FRICTION;
        ball.vy *= FRICTION;
    }
}

function updatePhysics() {
    if (gameState !== 'PLAYING') return;

    // Carregar a Força
    if (player.isCharging) {
        player.power += 0.8; // Velocidade da barra de força
        if (player.power > player.maxPower) {
            player.power = player.maxPower; // Limite
        }
    }

    // Comportamento da Bola de Basquete
    if (ball.isActive) {
        let prevY = ball.y; // Salvar Y antes do frame (para colisão Cesta)
        
        // Aplicar Gravidade e Inercia
        ball.vy += GRAVITY;
        ball.x += ball.vx;
        ball.y += ball.vy;

        // Atrito do Vento
        ball.vx *= 0.999;
        ball.vy *= 0.999;

        // Limite: Chão
        const groundY = canvas.height - 50;
        if (ball.y + ball.radius > groundY) {
            ball.y = groundY - ball.radius;
            ball.vy *= -BOUNCE;
            ball.vx *= FRICTION;
            
            // Fricção de rolagem alta no chão
            if (Math.abs(ball.vy) < 1) {
                ball.vy = 0;
                ball.vx *= 0.95; // Para de rolar rapidamente
            }
        }
        
        // Limite: Parede Direita
        if (ball.x + ball.radius > canvas.width) {
            ball.x = canvas.width - ball.radius;
            ball.vx *= -BOUNCE;
        }

        // Limite: Parede Esquerda (Trás do Plater)
        if(ball.x - ball.radius < 0) {
           ball.x = ball.radius;
           ball.vx *= -BOUNCE;
        }

        // Interação com as Cestas
        baskets.forEach(basket => {
            
            // 1. Quique Físico nos aros Esquerdo e Direito 
            resolveRimCollision(ball, basket.leftRim);
            resolveRimCollision(ball, basket.rightRim);
            
            // 2. Quique na Tabela (Backboard)
            let boardX = basket.x + basket.width/2;
            let boardY = basket.y - basket.boardHeight/2;
            
            if(ball.x + ball.radius > boardX && 
               ball.x - ball.radius < boardX + basket.boardWidth &&
               ball.y + ball.radius > boardY &&
               ball.y - ball.radius < boardY + basket.boardHeight) {
                
                // Reposiciona bola para fora à esquerda pra não atravessar
                ball.x = boardX - ball.radius;
                ball.vx *= -BOUNCE; // Quique reverso na tabela
            }

            // 3. DETECÇÃO DE PONTOS (SCORING)
            // Lógica rigorosa: só pontua se estava no topo e foi para baixo da altura do aro
            // Isto resolve o bug de dar erro com encostar de baixo pra cima
            if (!ball.hasScored && ball.vy > 0) { 
                // Estava acima antes? Está abaixo agora?
                if (prevY <= basket.sensor.y && ball.y > basket.sensor.y) {
                    // Está dentro da 'boca' do aro horizontal?
                    if (ball.x > basket.sensor.x && ball.x < basket.sensor.x + basket.sensor.width) {
                        // ACERTOU! (SWISH!)
                        ball.hasScored = true;
                        
                        // Sistema de Pontuação Dinâmica:
                        score += basket.points;
                        scoreEl.innerText = score;
                        
                        // Explosão de Cores Visuais dependendo da cesta
                        let fxColor = basket.points === 10 ? '#facc15' : (basket.points === 5 ? '#38bdf8' : '#22c55e');
                        createParticles(ball.x, ball.y, fxColor);
                        showFloatingText(basket.points);
                        
                        // Dar uma leve freada na bola como a rede faz
                        ball.vx *= 0.5;
                        ball.vy *= 0.5;
                    }
                }
            }
        });

        // Loop Final (Checar se bola parou para liberar próximo arremesso)
        if (Math.abs(ball.vx) < 0.2 && Math.abs(ball.vy) < 0.2 && ball.y > groundY - ball.radius - 2) {
            // Tempo de "Cooldown" antes de puxar de volta pra mão
            setTimeout(() => {
                if (attempts <= 0) {
                    endGame();
                } else {
                    resetBall();
                }
            }, 800); 
            
            // Tira bola de jogo imediatamente para não interagir mais
            ball.x = -1000;
            ball.vx = 0;
            ball.vy = 0;
            ball.isActive = false;
        }
    }

    // Atualizar Física de Partículas
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += GRAVITY * 0.5; // partical gravity effect
        p.alpha -= 0.02; // Fading suave
        if (p.alpha <= 0) {
            particles.splice(i, 1);
        }
    }
}

// --- RENDERIZAÇÃO NA TELA ---

function drawBackground() {
    // Fundo - Adicionando um leve gradiente do Ceu noturno e quadra
    let bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGrad.addColorStop(0, '#020617'); // Preto azulado profundo
    bgGrad.addColorStop(0.5, '#0f172a');
    bgGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Chão de Madeira Escura Estilizada
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, canvas.height - 50, canvas.width, 50);
    // Linha da Quadra
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height - 50);
    ctx.lineTo(canvas.width, canvas.height - 50);
    ctx.stroke();
}

function drawPlayer() {
    // Corpo do Jogador (simples pra dar foco ao arremesso)
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(player.x - 12, player.y, 24, 60); // torso
    ctx.beginPath();
    ctx.arc(player.x, player.y - 15, 12, 0, Math.PI * 2); // cabeça
    ctx.fill();
    
    // Braço (Indicativo visual)
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y + 10);
    
    // Se a bola tá na mão, desenha braço carregando. Senão, fica caído
    if (!ball.isActive && player.isCharging) {
        // Braço pra trás simulando carregar energia
        ctx.lineTo(player.x - 20, player.y + 30);
    } else {
        // Braço normal estendido
        let bx = ball.isActive ? player.x + 20 : ball.x;
        let by = ball.isActive ? player.y + 30 : ball.y;
        ctx.lineTo(bx, by);
    }
    ctx.stroke();
    
    // UI Visual de Mira (Linha Pontilhada)
    if (!ball.isActive && gameState === 'PLAYING') {
        ctx.beginPath();
        ctx.moveTo(player.x, player.y);
        ctx.lineTo(mouseX, mouseY);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)'; // Azul clarinho
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 12]);
        ctx.stroke();
        ctx.setLineDash([]); // Limpa pontilhamento para n afetar outros
    }
    
    // Barra Sensorial de Força ('Power Bar')
    if (player.isCharging) {
        let barWidth = 80;
        let barHeight = 8;
        let pX = player.x - barWidth/2;
        let pY = player.y - 45;
        
        ctx.fillStyle = 'rgba(0,0,0,0.8)'; // Fundo da barra
        ctx.beginPath();
        ctx.roundRect(pX, pY, barWidth, barHeight, 4);
        ctx.fill();
        
        let powerRatio = player.power / player.maxPower;
        
        // Verde (fraco) -> Amarelo (Medio) -> Laranja/Vermelho (Forte)
        let fillGradient = ctx.createLinearGradient(pX, 0, pX + barWidth, 0);
        fillGradient.addColorStop(0, '#22c55e');
        fillGradient.addColorStop(0.6, '#eab308');
        fillGradient.addColorStop(1, '#ef4444');
        
        ctx.fillStyle = fillGradient;
        ctx.beginPath();
        ctx.roundRect(pX, pY, barWidth * powerRatio, barHeight, 4);
        ctx.fill();
    }
}

function drawBall() {
    let bx = ball.isActive ? ball.x : player.x;
    let by = ball.isActive ? ball.y : player.y + 10;
    
    // Sombra leve da bola
    ctx.beginPath();
    ctx.arc(bx, canvas.height - 50, ball.radius * (1 - (canvas.height - 50 - by) / 800), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fill();

    // Bola principal
    ctx.beginPath();
    ctx.arc(bx, by, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ball.color;
    ctx.fill();
    
    // Detalhes da Bola (Basquete)
    ctx.strokeStyle = '#9a3412'; // Marrom de basquete
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bx - ball.radius, by);
    ctx.lineTo(bx + ball.radius, by);
    ctx.stroke();
    
    ctx.beginPath();
    // Gira linhas da bola levemente baseado no VX para dar sensação de rotação
    let ballRot = (bx * 0.1) % (Math.PI*2);
    ctx.ellipse(bx, by, ball.radius, ball.radius/2, ballRot, 0, Math.PI*2);
    ctx.stroke();
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1; // Limpar alfa global
}

// MAIN GAME LOOP (Executado a cada frame - ~60 fps)
function gameLoop() {
    updatePhysics();
    
    // Limpeza / Background
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    
    // Objetos em Jogo
    baskets.forEach(b => b.draw(ctx));
    drawPlayer();
    drawBall();
    drawParticles();
    
    requestAnimationFrame(gameLoop);
}

// --- GERENCIADOR DE ESTADO (FLOW) ---

function startGame() {
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    gameState = 'PLAYING';
    score = 0;
    attempts = MAX_ATTEMPTS;
    scoreEl.innerText = score;
    attemptsEl.innerText = attempts;
    
    // Configura Tela inicial
    resizeCanvas(); // Garante o sync
    initBaskets();
    resetBall();
}

function endGame() {
    gameState = 'GAMEOVER';
    finalScoreEl.innerText = score;
    gameOverScreen.classList.remove('hidden');
}

// Ligar cliques de inicio e restart
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Disparar o Resize Inicial e Iniciar Loop do Canvas visual
resizeCanvas();
gameLoop();

