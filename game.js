
let level = 1;
let score = 0;
let lives = 3;
let timeLeft = 30;

let timerInterval;
let musicInterval;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let chuteAngle = 0;

let waterReleased = false;
let gameWon = false;
let gameOver = false;
let gameStarted = false;
let isPaused = false;

let waterX = 120;
let waterY = 470;

let waterVX = 0;
let waterVY = 0;

const gravity = 0.15;

let bumperHits = [false, false, false];

/* SOUND AND MUSIC SETTINGS */

let audioContext = null;
let soundEnabled = true;
let musicEnabled = true;

let musicNoteIndex = 0;

const musicNotes = [
    523, 659, 784, 659,
    587, 698, 880, 698,
    523, 659, 784, 1046,
    784, 659, 587, 523
];

/* WATER PARTICLES */

let waterParticles = [];
let particleCounter = 0;

/* CONFETTI PARTICLES */

let confettiParticles = [];
let confettiActive = false;


/* =========================
   CONFETTI CELEBRATION
========================= */

function launchConfetti() {

    const count = level === 3 ? 200 : level === 2 ? 140 : 100;

    confettiParticles = [];

    const colors = [
        "#ef4444",
        "#f97316",
        "#eab308",
        "#22c55e",
        "#3b82f6",
        "#a855f7",
        "#ec4899",
        "#06b6d4"
    ];

    for (let i = 0; i < count; i++) {

        confettiParticles.push({

            x: Math.random() * canvas.width,
            y: -Math.random() * canvas.height,

            width: Math.random() * 8 + 4,
            height: Math.random() * 12 + 5,

            speedX: (Math.random() - 0.5) * 5,
            speedY: Math.random() * 3 + 2,

            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.18,

            color: colors[Math.floor(Math.random() * colors.length)]

        });

    }

    confettiActive = true;

}


function drawConfetti() {

    if (!confettiActive) return;

    for (let i = confettiParticles.length - 1; i >= 0; i--) {

        const p = confettiParticles[i];

        ctx.save();

        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        ctx.fillStyle = p.color;

        ctx.fillRect(
            -p.width / 2,
            -p.height / 2,
            p.width,
            p.height
        );

        ctx.restore();

        p.x += p.speedX;
        p.y += p.speedY;

        p.rotation += p.rotationSpeed;
        p.speedY += 0.035;

        if (p.y > canvas.height + 30) {
            confettiParticles.splice(i, 1);
        }

    }

    if (confettiParticles.length === 0) {
        confettiActive = false;
    }

}


/* =========================
   AUDIO INITIALIZATION
========================= */

function initializeAudio() {

    const AudioClass =
        window.AudioContext || window.webkitAudioContext;

    if (!audioContext && AudioClass) {
        audioContext = new AudioClass();
    }

    if (audioContext && audioContext.state === "suspended") {
        audioContext.resume();
    }

}


/* =========================
   SOUND GENERATOR
========================= */

function playTone(
    frequency,
    duration,
    type = "sine",
    volume = 0.08,
    delay = 0
) {

    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const startTime = audioContext.currentTime + delay;

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
        frequency,
        startTime
    );

    gain.gain.setValueAtTime(volume, startTime);

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        startTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);

}


/* =========================
   SOUND EFFECTS
========================= */

function playSound(sound) {

    if (!soundEnabled || !audioContext) return;

    switch (sound) {

        case "click":
            playTone(600, 0.08);
            break;

        case "water":
            playTone(450, 0.2, "sine", 0.12);
            playTone(650, 0.25, "sine", 0.09, 0.12);
            playTone(850, 0.3, "sine", 0.07, 0.25);
            break;

        case "success":
            playTone(523, 0.25, "sine", 0.12);
            playTone(659, 0.25, "sine", 0.12, 0.2);
            playTone(784, 0.35, "sine", 0.12, 0.4);
            playTone(1046, 0.5, "sine", 0.12, 0.65);
            break;

        case "error":
            playTone(350, 0.3, "triangle", 0.12);
            playTone(250, 0.4, "triangle", 0.12, 0.25);
            break;

        case "pause":
            playTone(500, 0.12);
            break;

        case "resume":
            playTone(650, 0.12);
            playTone(850, 0.15, "sine", 0.1, 0.12);
            break;
    }

}


/* =========================
   BACKGROUND MUSIC
========================= */

function startMusic() {

    if (!musicEnabled || musicInterval || !audioContext) {
        return;
    }

    musicNoteIndex = 0;

    musicInterval = setInterval(function () {

        if (!musicEnabled || isPaused || gameOver || gameWon) {
            stopMusic();
            return;
        }

        const note = musicNotes[musicNoteIndex];

        playTone(note, 0.35, "sine", 0.025);

        musicNoteIndex =
            (musicNoteIndex + 1) % musicNotes.length;

    }, 450);

}


function stopMusic() {

    clearInterval(musicInterval);
    musicInterval = null;

}


function toggleMusic() {

    initializeAudio();

    musicEnabled = !musicEnabled;

    const button = document.getElementById("musicButton");

    if (musicEnabled) {

        button.textContent = "🎵 Music ON";

        if (gameStarted && !isPaused && !gameOver && !gameWon) {
            startMusic();
        }

    } else {

        button.textContent = "🔇 Music OFF";
        stopMusic();

    }

}


/* =========================
   SOUND ON / OFF
========================= */

function toggleSound() {

    initializeAudio();

    soundEnabled = !soundEnabled;

    const button = document.getElementById("soundButton");

    if (soundEnabled) {

        button.textContent = "🔊 Sound ON";
        playSound("click");

    } else {

        button.textContent = "🔇 Sound OFF";

    }

}


/* =========================
   HIGH SCORE
========================= */

function getHighScore() {

    try {
        return Number(localStorage.getItem("granaryHighScore")) || 0;
    } catch (error) {
        return 0;
    }

}


function updateHighScore() {

    const currentHighScore = getHighScore();

    if (score > currentHighScore) {

        try {
            localStorage.setItem("granaryHighScore", score);
        } catch (error) {
            // Game continues even if browser storage is unavailable.
        }

    }

    document.getElementById("highScore").textContent =
        getHighScore();

}


/* =========================
   START GAME
========================= */

function startGame() {

    if (gameStarted) return;

    initializeAudio();

    playSound("click");

    gameStarted = true;

    document.getElementById("startScreen").style.display = "none";
    document.getElementById("gameContent").style.display = "block";

    document.getElementById("highScore").textContent =
        getHighScore();

    resetGame();

}


/* =========================
   HOME SCREEN
========================= */

function goHome() {

    playSound("click");

    clearInterval(timerInterval);
    stopMusic();

    gameStarted = false;
    isPaused = false;

    document.getElementById("gameContent").style.display = "none";
    document.getElementById("startScreen").style.display = "flex";

    level = 1;
    score = 0;
    lives = 3;
    timeLeft = 30;

    waterReleased = false;
    gameWon = false;
    gameOver = false;

    waterX = 120;
    waterY = 470;

    waterVX = 0;
    waterVY = 0;

    chuteAngle = 0;

    bumperHits = [false, false, false];
    waterParticles = [];

    confettiParticles = [];
    confettiActive = false;

    document.getElementById("level").textContent = level;
    document.getElementById("score").textContent = score;
    document.getElementById("lives").textContent = lives;
    document.getElementById("timer").classList.toggle(     "timer-warning",     timeLeft <= 10 );
    document.getElementById("highScore").textContent = getHighScore();

    document.getElementById("pauseButton").textContent = "⏸ Pause";
    document.getElementById("levelComplete").style.display = "none";

}


/* =========================
   BACKGROUND
========================= */

function drawBackground() {

    ctx.fillStyle = "#dbeafe";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#92400e";
    ctx.fillRect(0, 500, canvas.width, 50);

    ctx.fillStyle = "#d97706";
    ctx.fillRect(40, 100, 180, 400);

    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 3;

    for (let y = 130; y < 480; y += 35) {

        ctx.beginPath();
        ctx.moveTo(50, y);
        ctx.lineTo(210, y);
        ctx.stroke();

    }

    ctx.fillStyle = "#2563eb";
    ctx.fillRect(690, 80, 150, 80);

    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.fillText("CISTERN", 725, 125);

    ctx.fillStyle = "#78350f";
    ctx.font = "22px Arial";
    ctx.fillText("GRANARY", 70, 75);

}


/* =========================
   BUMPERS
========================= */

function drawBumper() {

    ctx.fillStyle = "#64748b";

    if (level === 1) {

        ctx.beginPath();
        ctx.moveTo(450, 350);
        ctx.lineTo(600, 250);
        ctx.lineTo(615, 270);
        ctx.lineTo(465, 370);
        ctx.closePath();
        ctx.fill();

    }

    else if (level === 2) {

        ctx.beginPath();
        ctx.moveTo(430, 350);
        ctx.lineTo(540, 270);
        ctx.lineTo(555, 290);
        ctx.lineTo(445, 370);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(570, 300);
        ctx.lineTo(680, 220);
        ctx.lineTo(695, 240);
        ctx.lineTo(585, 320);
        ctx.closePath();
        ctx.fill();

    }

    else if (level === 3) {

        ctx.beginPath();
        ctx.moveTo(400, 360);
        ctx.lineTo(500, 280);
        ctx.lineTo(515, 300);
        ctx.lineTo(415, 380);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(520, 300);
        ctx.lineTo(620, 220);
        ctx.lineTo(635, 240);
        ctx.lineTo(535, 320);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(640, 240);
        ctx.lineTo(720, 180);
        ctx.lineTo(735, 200);
        ctx.lineTo(655, 260);
        ctx.closePath();
        ctx.fill();

    }

}


/* =========================
   HOPPER
========================= */

function drawHopper() {

    ctx.fillStyle = "#b91c1c";

    ctx.beginPath();
    ctx.moveTo(550, 430);
    ctx.lineTo(650, 430);
    ctx.lineTo(625, 490);
    ctx.lineTo(575, 490);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "white";
    ctx.font = "16px Arial";
    ctx.fillText("CLOGGED", 565, 465);

}


/* =========================
   GUIDE LINE
========================= */

function drawGuideLine() {

    const startX = 300;
    const startY = 420;
    const length = 180;

    const endX = startX + Math.cos(chuteAngle) * length;
    const endY = startY + Math.sin(chuteAngle) * length;

    ctx.save();

    ctx.beginPath();
    ctx.setLineDash([6, 8]);

    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;

    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();

}


/* =========================
   CHUTE
========================= */

function drawChute() {

    ctx.save();

    ctx.translate(300, 420);
    ctx.rotate(chuteAngle);

    ctx.fillStyle = "#78350f";
    ctx.fillRect(-100, -18, 200, 36);

    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(-90, -9, 180, 18);

    ctx.restore();

    drawGuideLine();

}


/* =========================
   WATER PARTICLE CREATION
========================= */

function createWaterParticles() {

    if (!waterReleased || isPaused || gameWon || gameOver) {
        return;
    }

    particleCounter++;

    if (particleCounter % 3 !== 0) {
        return;
    }

    waterParticles.push({

        x: waterX,
        y: waterY,

        radius: Math.random() * 3 + 2,

        alpha: 0.8,

        speedX: (Math.random() - 0.5) * 1.5,
        speedY: Math.random() * 1.5

    });

}


/* =========================
   DRAW WATER PARTICLES
========================= */

function drawWaterParticles() {

    for (let i = waterParticles.length - 1; i >= 0; i--) {

        const particle = waterParticles[i];

        ctx.beginPath();

        ctx.arc(
            particle.x,
            particle.y,
            particle.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            "rgba(37, 99, 235, " + particle.alpha + ")";

        ctx.fill();

        particle.x += particle.speedX;
        particle.y += particle.speedY;

        particle.alpha -= 0.025;
        particle.radius *= 0.98;

        if (particle.alpha <= 0) {
            waterParticles.splice(i, 1);
        }

    }

}


/* =========================
   DRAW WATER
========================= */

function drawWater() {

    drawWaterParticles();

    if (waterReleased) {

        ctx.beginPath();

        ctx.arc(
            waterX,
            waterY,
            17,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "rgba(37, 99, 235, 0.15)";
        ctx.fill();

    }

    ctx.beginPath();

    ctx.arc(
        waterX,
        waterY,
        12,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#2563eb";
    ctx.fill();

    ctx.beginPath();

    ctx.arc(
        waterX - 4,
        waterY - 4,
        3,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#bfdbfe";
    ctx.fill();

}


/* =========================
   ROTATE LEFT
========================= */

function rotateLeft() {

    if (!gameStarted || isPaused || waterReleased || gameWon || gameOver) {
        return;
    }

    playSound("click");
    chuteAngle -= 0.1;

}


/* =========================
   ROTATE RIGHT
========================= */

function rotateRight() {

    if (!gameStarted || isPaused || waterReleased || gameWon || gameOver) {
        return;
    }

    playSound("click");
    chuteAngle += 0.1;

}


/* =========================
   RELEASE WATER
========================= */

function releaseWater() {

    if (!gameStarted || isPaused || waterReleased || gameWon || gameOver) {
        return;
    }

    initializeAudio();
    playSound("water");

    waterReleased = true;

    score += 10;

    document.getElementById("score").textContent = score;

    updateHighScore();

    waterX = 300 + Math.cos(chuteAngle) * 100;
    waterY = 420 + Math.sin(chuteAngle) * 100;

    waterVX = Math.cos(chuteAngle) * 6;
    waterVY = Math.sin(chuteAngle) * 6;

    document.getElementById("message").textContent =
        "💧 Water released! Guide it to the cistern!";

}


/* =========================
   PAUSE / RESUME
========================= */

function togglePause() {

    if (!gameStarted || gameWon || gameOver) {
        return;
    }

    isPaused = !isPaused;

    const button = document.getElementById("pauseButton");

    if (isPaused) {

        clearInterval(timerInterval);
        stopMusic();

        playSound("pause");

        button.textContent = "▶ Resume";

        document.getElementById("message").textContent =
            "⏸ Game Paused!";

    }

    else {

        playSound("resume");

        button.textContent = "⏸ Pause";

        document.getElementById("message").textContent =
            "▶ Game Resumed!";

        startTimer(false);
        startMusic();

    }

}


/* =========================
   LEVEL COMPLETION
========================= */

function showCompletion() {

    if (gameWon) return;

    gameWon = true;

    clearInterval(timerInterval);
    stopMusic();

    score += 50;

    document.getElementById("score").textContent = score;

    updateHighScore();

    playSound("success");

    /* CONFETTI POP ON EVERY LEVEL */

    launchConfetti();

    const box = document.getElementById("levelComplete");
    const title = document.getElementById("completionTitle");
    const description = document.getElementById("completionMessage");
    const button = document.getElementById("nextLevelButton");

    if (level === 3) {

        title.textContent = "🏆 CONGRATULATIONS!";

        description.textContent =
            "You successfully completed all 3 levels!";

        button.textContent = "GAME COMPLETED!";
        button.disabled = true;

        document.getElementById("message").textContent =
            "🏆 AMAZING! YOU COMPLETED GRANARY ARCHIMEDES!";

    }

    else {

        title.textContent = "🎉 LEVEL " + level + " COMPLETE!";

        description.textContent =
            "Great job! You guided the water into the cistern. +50 points!";

        button.textContent = "NEXT LEVEL ➜";
        button.disabled = false;

        document.getElementById("message").textContent =
            "🎉 LEVEL " + level + " COMPLETE!";

    }

    box.style.display = "block";

}


/* =========================
   WATER MOVEMENT
========================= */

function moveWater() {

    if (!waterReleased || gameWon || gameOver || isPaused) {
        return;
    }

    waterVY += gravity;

    waterX += waterVX;
    waterY += waterVY;

    createWaterParticles();


    /* LEVEL 1 BUMPER */

    if (level === 1 && !bumperHits[0]) {

        if (
            waterX >= 440 &&
            waterX <= 610 &&
            waterY >= 200 &&
            waterY <= 400
        ) {

            bumperHits[0] = true;

            waterVX = 4;
            waterVY = -8;

        }

    }


    /* LEVEL 2 BUMPERS */

    else if (level === 2) {

        if (
            !bumperHits[0] &&
            waterX >= 420 &&
            waterX <= 555 &&
            waterY >= 200 &&
            waterY <= 410
        ) {

            bumperHits[0] = true;

            waterVX = 4;
            waterVY = -5.5;

        }

        if (
            !bumperHits[1] &&
            waterX >= 560 &&
            waterX <= 700 &&
            waterY >= 60 &&
            waterY <= 360
        ) {

            bumperHits[1] = true;

            waterVX = 4;
            waterVY = -7.5;

        }

    }


    /* LEVEL 3 BUMPERS */

    else if (level === 3) {

        if (
            !bumperHits[0] &&
            waterX >= 390 &&
            waterX <= 515 &&
            waterY >= 200 &&
            waterY <= 410
        ) {

            bumperHits[0] = true;

            waterVX = 4;
            waterVY = -5.5;

        }

        if (
            !bumperHits[1] &&
            waterX >= 510 &&
            waterX <= 635 &&
            waterY >= 100 &&
            waterY <= 360
        ) {

            bumperHits[1] = true;

            waterVX = 4;
            waterVY = -5.5;

        }

        if (
            !bumperHits[2] &&
            waterX >= 630 &&
            waterX <= 750 &&
            waterY >= 40 &&
            waterY <= 300
        ) {

            bumperHits[2] = true;

            waterVX = 4;
            waterVY = -6;

        }

    }


    /* CLOGGED HOPPER */

    if (
        waterX > 550 &&
        waterX < 650 &&
        waterY > 420
    ) {

        gameOver = true;

        clearInterval(timerInterval);
        stopMusic();

        lives--;

        document.getElementById("lives").textContent = lives;

        playSound("error");

        document.getElementById("message").textContent =
            "❌ Water entered the clogged hopper! Press Reset and try again.";

        return;

    }


    /* CISTERN */

    if (
        waterX >= 680 &&
        waterX <= 850 &&
        waterY >= 55 &&
        waterY <= 190
    ) {

        showCompletion();

        return;

    }


    /* WATER FALLS OUT */

    if (
        waterY > canvas.height ||
        waterX > canvas.width ||
        waterX < 0
    ) {

        gameOver = true;

        clearInterval(timerInterval);
        stopMusic();

        playSound("error");

        document.getElementById("message").textContent =
            "❌ Water missed the route! Press Reset and try again!";

    }

}


/* =========================
   RESET GAME
========================= */

function resetGame() {

    if (!gameStarted) return;

    clearInterval(timerInterval);
    stopMusic();

    isPaused = false;

    document.getElementById("pauseButton").textContent = "⏸ Pause";

    playSound("click");

    chuteAngle = level === 1 ? 0 : -0.5;

    waterReleased = false;
    gameWon = false;
    gameOver = false;

    waterX = 120;
    waterY = 470;

    waterVX = 0;
    waterVY = 0;

    bumperHits = [false, false, false];

    waterParticles = [];
    particleCounter = 0;

    confettiParticles = [];
    confettiActive = false;

    document.getElementById("levelComplete").style.display = "none";

    const button = document.getElementById("nextLevelButton");

    button.textContent = "NEXT LEVEL ➜";
    button.disabled = false;

    document.getElementById("message").textContent =
        "Arrange the chute and release the water!";

    startTimer();
    startMusic();

}


/* =========================
   GAME LOOP
========================= */

function gameLoop() {

    drawBackground();
    drawBumper();
    drawHopper();
    drawChute();
    drawWater();

    /* Draw confetti above the game */

    drawConfetti();

    if (gameStarted && !isPaused) {
        moveWater();
    }

    requestAnimationFrame(gameLoop);

}


/* =========================
   TIMER
========================= */

function startTimer(reset = true) {

    clearInterval(timerInterval);

    if (reset) {
        timeLeft = 30;
    }

    document.getElementById("timer").classList.toggle(     "timer-warning",     timeLeft <= 10 );

    timerInterval = setInterval(function () {

        if (!gameStarted || gameWon || gameOver || isPaused) {
            clearInterval(timerInterval);
            return;
        }

        timeLeft--;

        document.getElementById("timer").classList.toggle(     "timer-warning",     timeLeft <= 10 );

        if (timeLeft <= 0) {

            clearInterval(timerInterval);

            gameOver = true;
            waterReleased = false;

            stopMusic();
            playSound("error");

            document.getElementById("message").textContent =
                "⏰ Time's up! Press Reset and try again!";

        }

    }, 1000);

}


/* =========================
   NEXT LEVEL
========================= */

function nextLevel() {

    if (!gameWon || level >= 3) {
        return;
    }

    clearInterval(timerInterval);
    stopMusic();

    isPaused = false;

    document.getElementById("pauseButton").textContent = "⏸ Pause";

    playSound("click");

    level++;

    document.getElementById("level").textContent = level;

    document.getElementById("levelComplete").style.display = "none";

    waterReleased = false;
    gameWon = false;
    gameOver = false;

    waterX = 120;
    waterY = 470;

    waterVX = 0;
    waterVY = 0;

    waterParticles = [];

    /* Clear previous level's confetti */

    confettiParticles = [];
    confettiActive = false;

    bumperHits = [false, false, false];

    if (level === 2) {

        chuteAngle = -0.5;

        document.getElementById("message").textContent =
            "💧 LEVEL 2: Guide the water through TWO bumpers!";

    }

    else if (level === 3) {

        chuteAngle = -0.5;

        document.getElementById("message").textContent =
            "💧 LEVEL 3: Guide the water through THREE bumpers!";

    }

    startTimer();
    startMusic();

}


/* =========================
   INITIAL SETUP
========================= */

document.getElementById("highScore").textContent = getHighScore();

gameLoop();


/* COMMIT 4 - KEYBOARD CONTROLS */

document.addEventListener("keydown", function(event) {

    if (event.target.tagName === "INPUT") return;

    const key = event.key.toLowerCase();

    if (["arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
    }

    if (!gameStarted) return;

    if (key === "arrowleft") {
        rotateLeft();
    }

    else if (key === "arrowright") {
        rotateRight();
    }

    else if (key === " ") {
        releaseWater();
    }

    else if (key === "p") {
        togglePause();
    }

    else if (key === "r") {
        resetGame();
    }

});


/* COMMIT 7 - AUTOMATIC TAB PAUSE */

document.addEventListener("visibilitychange", function() {

    if (
        document.hidden &&
        gameStarted &&
        !isPaused &&
        !gameWon &&
        !gameOver
    ) {
        togglePause();
    }

});

/* COMMIT 12 - SAVE SOUND PREFERENCES */

try {

    const savedSound = localStorage.getItem("granarySound");
    const savedMusic = localStorage.getItem("granaryMusic");

    if (savedSound !== null) {
        soundEnabled = savedSound === "true";
    }

    if (savedMusic !== null) {
        musicEnabled = savedMusic === "true";
    }

    document.getElementById("soundButton").textContent =
        soundEnabled ? "🔊 Sound ON" : "🔇 Sound OFF";

    document.getElementById("musicButton").textContent =
        musicEnabled ? "🎵 Music ON" : "🔇 Music OFF";

} catch (error) {
    console.log("Sound preferences unavailable.");
}

document.getElementById("soundButton").addEventListener("click", function() {
    try {
        localStorage.setItem("granarySound", soundEnabled);
    } catch (error) {}
});

document.getElementById("musicButton").addEventListener("click", function() {
    try {
        localStorage.setItem("granaryMusic", musicEnabled);
    } catch (error) {}
});

/* COMMIT 19 - GAME CLEANUP */

window.addEventListener("pagehide", function() {

    clearInterval(timerInterval);
    clearInterval(musicInterval);

    timerInterval = null;
    musicInterval = null;

    confettiParticles = [];
    waterParticles = [];

});


