// ==========================================
// CONFIGURAÇÕES DO JOGO
// ==========================================

// Configurações do alvo
const TARGET_CENTER_X = 600;      // Posição X do centro do alvo
const TARGET_CENTER_Y = 300;      // Posição Y do centro do alvo
const TARGET_RADIUS_BULLSEYE = 30;  // Raio do centro (vermelho) - 10 pontos
const TARGET_RADIUS_MIDDLE = 70;   // Raio da zona média (amarelo) - 5 pontos
const TARGET_RADIUS_OUTER = 120;  // Raio da borda (verde) - 2 pontos

// Configurações da bola
const BALL_RADIUS = 15;           // Raio da bola
const BALL_START_X = 100;         // Posição inicial X da bola
const BALL_START_Y = 500;         // Posição inicial Y da bola

// Configurações do jogo
const MAX_ATTEMPTS = 3;           // Número máximo de tentativas
const GRAVITY = 0.5;              // Força da gravidade
const AIR_RESISTANCE = 0.99;      // Resistência do ar

// ==========================================
// VARIÁVEIS DO ESTADO DO JOGO
// ==========================================

let canvas, ctx;                   // Elementos do Canvas
let ball = {                       // Objeto representando a bola
    x: BALL_START_X,
    y: BALL_START_Y,
    vx: 0,                         // Velocidade horizontal
    vy: 0,                         // Velocidade vertical
    isMoving: false,               // Estado de movimento
    trail: []                      // Rastro da bola para visualização
};

let gameState = {                  // Estado atual do jogo
    attempts: MAX_ATTEMPTS,        // Tentativas restantes
    score: 0,                      // Pontuação total
    lastScore: 0,                  // Última pontuação obtida
    isGameOver: false,             // Estado de fim de jogo
    ballsLanded: []                // Posição das bolas que já pousaram
};

let animationId = null;            // ID da animação em andamento

// ==========================================
// INICIALIZAÇÃO DO JOGO
// ==========================================

/**
 * Função principal de inicialização do jogo
 * Executada quando a página carrega completamente
 */
window.onload = function() {
    // Obter referências aos elementos do DOM
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');

    // Configurar controles
    const forceSlider = document.getElementById('forceSlider');
    const angleSlider = document.getElementById('angleSlider');
    const throwBtn = document.getElementById('throwBtn');
    const resetBtn = document.getElementById('resetBtn');

    // Adicionar eventos aos controles
    forceSlider.addEventListener('input', updateForceDisplay);
    angleSlider.addEventListener('input', updateAngleDisplay);
    throwBtn.addEventListener('click', throwBall);
    resetBtn.addEventListener('click', resetGame);

    // Desenhar o estado inicial do jogo
    drawGame();

    // Exibir mensagem inicial
    showMessage('Ajuste a força e o ângulo, depois clique em "Lançar Bola"!', 'info');
};

/**
 * Atualiza a exibição da força quando o slider é movido
 */
function updateForceDisplay() {
    const forceValue = document.getElementById('forceValue');
    forceSlider = document.getElementById('forceSlider');
    forceValue.textContent = forceSlider.value;
}

/**
 * Atualiza a exibição do ângulo quando o slider é movido
 */
function updateAngleDisplay() {
    const angleValue = document.getElementById('angleValue');
    angleSlider = document.getElementById('angleSlider');
    angleValue.textContent = angleSlider.value;
}

// ==========================================
// FUNÇÕES DE DESENHO DO CANVAS
// ==========================================

/**
 * Desenha o estado completo do jogo
 * Esta função é chamada repetidamente durante a animação
 */
function drawGame() {
    // Limpar o canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Desenhar o fundo do campo
    drawBackground();

    // Desenhar o alvo
    drawTarget();

    // Desenhar as bolas que já pousaram
    drawLandedBalls();

    // Desenhar a bola atual
    drawBall();

    // Desenhar o rastro da bola
    drawTrail();

    // Desenhar a área de lançamento
    drawLaunchArea();
}

/**
 * Desenha o fundo do campo de jogo
 * Cria uma representação visual de um campo de esportes
 */
function drawBackground() {
    // Céu
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Gramado
    ctx.fillStyle = '#90EE90';
    ctx.fillRect(0, 400, canvas.width, 200);

    // Linhas do campo
    ctx.strokeStyle = '#228B22';
    ctx.lineWidth = 2;

    // Linha do chão
    ctx.beginPath();
    ctx.moveTo(0, 400);
    ctx.lineTo(canvas.width, 400);
    ctx.stroke();

    // Linhas decorativas no campo
    ctx.beginPath();
    ctx.setLineDash([10, 10]);
    ctx.moveTo(canvas.width / 2, 400);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);
}

/**
 * Desenha o alvo com suas três zonas de pontuação
 * O alvo é composto por círculos concêntricos com cores diferentes
 */
function drawTarget() {
    // Zona externa (verde) - 2 pontos
    ctx.beginPath();
    ctx.arc(TARGET_CENTER_X, TARGET_CENTER_Y, TARGET_RADIUS_OUTER, 0, Math.PI * 2);
    ctx.fillStyle = '#44cc44';
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Zona média (amarelo) - 5 pontos
    ctx.beginPath();
    ctx.arc(TARGET_CENTER_X, TARGET_CENTER_Y, TARGET_RADIUS_MIDDLE, 0, Math.PI * 2);
    ctx.fillStyle = '#ffcc00';
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Centro (vermelho) - 10 pontos (bullseye)
    ctx.beginPath();
    ctx.arc(TARGET_CENTER_X, TARGET_CENTER_Y, TARGET_RADIUS_BULLSEYE, 0, Math.PI * 2);
    ctx.fillStyle = '#ff4444';
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Adicionar texto indicando pontos
    ctx.fillStyle = 'white';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('10', TARGET_CENTER_X, TARGET_CENTER_Y);
}

/**
 * Desenha a área de lançamento
 * Mostra de onde a bola será lançada
 */
function drawLaunchArea() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(BALL_START_X - 30, BALL_START_Y - 20, 60, 40);

    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.strokeRect(BALL_START_X - 30, BALL_START_Y - 20, 60, 40);

    // Texto "LANÇAMENTO"
    ctx.fillStyle = '#333';
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('LANÇAMENTO', BALL_START_X, BALL_START_Y - 35);
}

/**
 * Desenha a bola na sua posição atual
 */
function drawBall() {
    // Sombra da bola
    ctx.beginPath();
    ctx.ellipse(ball.x + 5, ball.y + 5, BALL_RADIUS, BALL_RADIUS * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fill();

    // Bola principal
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);

    // Gradiente para dar efeito 3D à bola
    const gradient = ctx.createRadialGradient(
        ball.x - BALL_RADIUS / 3, ball.y - BALL_RADIUS / 3, BALL_RADIUS / 4,
        ball.x, ball.y, BALL_RADIUS
    );
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.5, '#1e90ff');
    gradient.addColorStop(1, '#00008b');

    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.stroke();
}

/**
 * Desenha o rastro da bola durante o movimento
 * Ajuda a visualizar a trajetória
 */
function drawTrail() {
    if (ball.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(ball.trail[0].x, ball.trail[0].y);

        for (let i = 1; i < ball.trail.length; i++) {
            ctx.lineTo(ball.trail[i].x, ball.trail[i].y);
        }

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

/**
 * Desenha as bolas que já pousaram no alvo
 */
function drawLandedBalls() {
    gameState.ballsLanded.forEach((pos, index) => {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, BALL_RADIUS * 0.7, 0, Math.PI * 2);

        // Usar cores diferentes para cada bola
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dfe6e9'];
        const color = colors[index % colors.length];

        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.stroke();
    });
}

// ==========================================
// LÓGICA DO JOGO
// ==========================================

/**
 * Lança a bola com a força e ângulo selecionados
 * Esta função inicia a animação da bola
 */
function throwBall() {
    // Verificar se o jogo está ativo
    if (gameState.isGameOver) {
        showMessage('O jogo terminou! Clique em "Reiniciar Jogo" para jogar novamente.', 'error');
        return;
    }

    if (ball.isMoving) {
        showMessage('A bola já está em movimento!', 'error');
        return;
    }

    if (gameState.attempts <= 0) {
        showMessage('Não há mais tentativas disponíveis!', 'error');
        return;
    }

    // Obter valores dos controles
    const forceSlider = document.getElementById('forceSlider');
    const angleSlider = document.getElementById('angleSlider');

    const force = parseInt(forceSlider.value);
    const angle = parseInt(angleSlider.value);

    // Converter ângulo de graus para radianos
    // Em JavaScript, as funções trigonométricas usam radianos
    const angleInRadians = angle * (Math.PI / 180);

    // Calcular velocidades iniciais
    // A força determina a magnitude, o ângulo determina a direção
    const velocityMagnitude = force / 5;  // Ajustar escala da força

    ball.vx = velocityMagnitude * Math.cos(angleInRadians);
    ball.vy = -velocityMagnitude * Math.sin(angleInRadians);  // Negativo porque Y cresce para baixo

    // Atualizar estado da bola
    ball.isMoving = true;
    ball.trail = [{ x: ball.x, y: ball.y }];

    // Desabilitar botão de lançamento durante o movimento
    document.getElementById('throwBtn').disabled = true;

    // Iniciar animação
    showMessage('Bola lançada! Aguarde...', 'info');
    animate();
}

/**
 * Animação principal da bola
 * Atualiza a posição da bola frame por frame
 */
function animate() {
    if (!ball.isMoving) return;

    // Atualizar posição da bola
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Aplicar gravidade (aceleração vertical)
    ball.vy += GRAVITY;

    // Aplicar resistência do ar (redução da velocidade)
    ball.vx *= AIR_RESISTANCE;
    ball.vy *= AIR_RESISTANCE;

    // Adicionar posição ao rastro
    ball.trail.push({ x: ball.x, y: ball.y });

    // Limitar tamanho do rastro
    if (ball.trail.length > 50) {
        ball.trail.shift();
    }

    // Verificar colisões e finalização do movimento
    if (checkCollision()) {
        ball.isMoving = false;
        calculateScore();
        endTurn();
        return;
    }

    // Verificar se a bola saiu da tela
    if (ball.x > canvas.width + 50 || ball.y > canvas.height + 50 || ball.x < -50) {
        ball.isMoving = false;
        showMessage('A bola saiu do campo! Tente novamente.', 'error');
        resetBallPosition();
        document.getElementById('throwBtn').disabled = false;
        return;
    }

    // Continuar animação
    drawGame();
    animationId = requestAnimationFrame(animate);
}

/**
 * Verifica se a bola colidiu com o alvo ou o chão
 * Retorna true se houver colisão
 */
function checkCollision() {
    // Verificar colisão com o chão
    if (ball.y >= 400 - BALL_RADIUS) {
        ball.y = 400 - BALL_RADIUS;  // Posicionar no chão

        // Verificar se está dentro da área do alvo
        const distanceFromTarget = Math.sqrt(
            Math.pow(ball.x - TARGET_CENTER_X, 2) +
            Math.pow(ball.y - TARGET_CENTER_Y, 2)
        );

        // Se estiver dentro do raio externo do alvo, considerar como acerto
        return distanceFromTarget <= TARGET_RADIUS_OUTER + BALL_RADIUS;
    }

    // Verificar colisão direta com o alvo no ar
    const distanceFromTargetCenter = Math.sqrt(
        Math.pow(ball.x - TARGET_CENTER_X, 2) +
        Math.pow(ball.y - TARGET_CENTER_Y, 2)
    );

    // Se a bola tocar o alvo (considerando o raio da bola)
    if (distanceFromTargetCenter <= TARGET_RADIUS_OUTER + BALL_RADIUS) {
        return true;
    }

    return false;
}

/**
 * Calcula a pontuação baseada na distância do centro do alvo
 * A pontuação é determinada pela zona onde a bola pousou
 */
function calculateScore() {
    // Calcular distância do centro do alvo
    const distanceFromCenter = Math.sqrt(
        Math.pow(ball.x - TARGET_CENTER_X, 2) +
        Math.pow(ball.y - TARGET_CENTER_Y, 2)
    );

    let points = 0;
    let message = '';

    // Determinar a pontuação baseada na distância
    if (distanceFromCenter <= TARGET_RADIUS_BULLSEYE) {
        // Centro (bullseye) - 10 pontos
        points = 10;
        message = '🎯 BULLSEYE! 10 pontos! Perfeito!';
    } else if (distanceFromCenter <= TARGET_RADIUS_MIDDLE) {
        // Zona média - 5 pontos
        points = 5;
        message = '👍 Ótimo! 5 pontos na zona média!';
    } else if (distanceFromCenter <= TARGET_RADIUS_OUTER) {
        // Borda - 2 pontos
        points = 2;
        message = '👌 Bom! 2 pontos na borda!';
    } else {
        // Errou o alvo
        points = 0;
        message = '😢 Errou o alvo! 0 pontos.';
    }

    // Atualizar estado do jogo
    gameState.score += points;
    gameState.lastScore = points;

    // Adicionar posição da bola à lista de bolas que pousaram
    gameState.ballsLanded.push({ x: ball.x, y: ball.y });

    // Atualizar interface
    updateUI();
    showMessage(message, points > 0 ? 'success' : 'error');
}

/**
 * Finaliza a rodada atual
 * Reduz o número de tentativas e verifica fim de jogo
 */
function endTurn() {
    gameState.attempts--;

    if (gameState.attempts <= 0) {
        gameState.isGameOver = true;
        showMessage(`🏆 Fim de jogo! Pontuação final: ${gameState.score} pontos!`, 'success');
    } else {
        setTimeout(() => {
            resetBallPosition();
            document.getElementById('throwBtn').disabled = false;
        }, 1000);
    }

    updateUI();
}

/**
 * Reinicia a posição da bola para o ponto de lançamento
 */
function resetBallPosition() {
    ball.x = BALL_START_X;
    ball.y = BALL_START_Y;
    ball.vx = 0;
    ball.vy = 0;
    ball.isMoving = false;
    ball.trail = [];

    drawGame();
}

/**
 * Reinicia completamente o jogo
 * Reseta todas as variáveis e pontuações
 */
function resetGame() {
    // Resetar estado da bola
    ball.x = BALL_START_X;
    ball.y = BALL_START_Y;
    ball.vx = 0;
    ball.vy = 0;
    ball.isMoving = false;
    ball.trail = [];

    // Resetar estado do jogo
    gameState = {
        attempts: MAX_ATTEMPTS,
        score: 0,
        lastScore: 0,
        isGameOver: false,
        ballsLanded: []
    };

    // Resetar controles
    document.getElementById('forceSlider').value = 50;
    document.getElementById('angleSlider').value = 45;
    document.getElementById('forceValue').textContent = '50';
    document.getElementById('angleValue').textContent = '45';
    document.getElementById('throwBtn').disabled = false;

    // Cancelar animação se estiver em andamento
    if (animationId) {
        cancelAnimationFrame(animationId);
    }

    // Atualizar interface
    updateUI();
    drawGame();
    showMessage('Jogo reiniciado! Ajuste a força e o ângulo, depois clique em "Lançar Bola"!', 'info');
}

/**
 * Atualiza a interface do usuário com os dados atuais do jogo
 */
function updateUI() {
    document.getElementById('attempts').textContent = gameState.attempts;
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('last-score').textContent = gameState.lastScore;
}

/**
 * Exibe uma mensagem na área de mensagens do jogo
 * @param {string} text - Texto da mensagem
 * @param {string} type - Tipo da mensagem ('success', 'error', 'info')
 */
function showMessage(text, type) {
    const messageEl = document.getElementById('message');
    messageEl.textContent = text;
    messageEl.className = type;
}
