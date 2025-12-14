// ═══════════════════════════════════════════════════════════════════
// hmm. — interesting but useless
// ═══════════════════════════════════════════════════════════════════

// the vocabulary of meaninglessness
const variations = [
    'hmm', 'hmm?', 'hmm…', 'hmmmm', 'hm.', 'h m m', 'hm', 'hmm.', 'hmmm',
    'hmm…?', 'hm?', 'h m m…', 'mmh', 'mhm', 'hmmmmm', 'h', 'mm', 'm',
    '...', '?', 'hm—', 'hmm~', 'h-mm', 'hmm!', 'HMM', 'Hmm', 'hmM',
    'ʜмм', 'ₕₘₘ', 'ᴴᴹᴹ', 'h҉m҉m҉', '​', // zero-width space - nothing
];

// rare existential moments
const rareTexts = [
    'why are you here',
    'still looking?',
    'nothing to see',
    'just hmm',
    'you clicked',
    'interesting',
    'time passes',
    'still here?',
    'okay then',
    "that's all",
    '...',
    'hi',
    'bye?',
    'no',
    'yes?',
    'maybe',
    'hmm indeed',
    'fascinating',
    'continue',
    'go on',
];

// corner whispers
const cornerWhispers = [
    'the void stares back',
    'you have been here before',
    'nothing happens',
    'this is not a game',
    'there is no secret',
    'or is there',
    'time is passing',
    'you are breathing',
    'blink',
    'relax',
];

// elements
const hmm = document.getElementById('hmm');
const subtitle = document.getElementById('subtitle');
const cornerText = document.getElementById('corner-text');
const cursor = document.getElementById('cursor-trail');
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

// state
let lastInteraction = Date.now();
let clickCount = 0;
let rapidClickCount = 0;
let rapidClickTimer = null;
let totalInteractions = 0;
let sessionStart = Date.now();
let konamiIndex = 0;
let secretSequence = [];
let isWatching = false;
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let hasPulsedBg = false;
let particles = [];
let lastVariation = 'hmm';

// konami code: up up down down left right left right b a
const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];

// effect classes (mutually exclusive groups)
const sizeClasses = ['giant', 'tiny', 'uncertain', 'shy'];
const moveClasses = ['drift-left', 'drift-right', 'drift-up', 'drift-down', 'tilt-left', 'tilt-right'];
const animClasses = ['float', 'pulse', 'breathe', 'shake', 'spin', 'flip', 'bounce', 'glitch'];
const visualClasses = ['glow', 'blur', 'sharp', 'spaced', 'wide', 'whisper', 'ghost', 'inverted', 'scratched', 'upside-down', 'backwards', 'rainbow', 'typing'];
const transitionClasses = ['snap', 'slow'];

// ═══════════════════════════════════════════════════════════════════
// AUDIO
// ═══════════════════════════════════════════════════════════════════

let audioCtx = null;

function initAudio() {
    if (audioCtx) return;
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { }
}

function playSound(type = 'random') {
    if (!audioCtx || Math.random() > 0.4) return;

    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        const sounds = {
            click: () => {
                osc.frequency.value = 600 + Math.random() * 600;
                gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.08);
            },
            hum: () => {
                osc.frequency.value = 80 + Math.random() * 80;
                osc.type = 'sine';
                gain.gain.setValueAtTime(0.02, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.5);
            },
            blip: () => {
                osc.frequency.value = 1200 + Math.random() * 400;
                osc.type = 'sine';
                gain.gain.setValueAtTime(0.02, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.03);
            },
            whoosh: () => {
                osc.frequency.setValueAtTime(400, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3);
                osc.type = 'sine';
                gain.gain.setValueAtTime(0.015, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.3);
            },
            mystery: () => {
                osc.frequency.setValueAtTime(200, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.8);
                osc.type = 'triangle';
                gain.gain.setValueAtTime(0.01, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.8);
            }
        };

        if (type === 'random') {
            const types = Object.keys(sounds);
            type = types[Math.floor(Math.random() * types.length)];
        }

        if (sounds[type]) sounds[type]();
    } catch (e) { }
}

function maybeVibrate(pattern = 10) {
    if ('vibrate' in navigator && Math.random() > 0.5) {
        navigator.vibrate(pattern);
    }
}

// ═══════════════════════════════════════════════════════════════════
// PARTICLES
// ═══════════════════════════════════════════════════════════════════

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

class Particle {
    constructor(x, y) {
        this.x = x ?? Math.random() * canvas.width;
        this.y = y ?? Math.random() * canvas.height;
        this.size = Math.random() * 2 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.3;
        this.speedY = (Math.random() - 0.5) * 0.3;
        this.life = 1;
        this.decay = Math.random() * 0.002 + 0.001;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life -= this.decay;

        // drift toward center slowly
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        this.speedX += (centerX - this.x) * 0.00001;
        this.speedY += (centerY - this.y) * 0.00001;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(232, 228, 223, ${this.life * 0.15})`;
        ctx.fill();
    }
}

function spawnParticles(count = 1, x, y) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y));
    }
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles = particles.filter(p => p.life > 0);

    particles.forEach(p => {
        p.update();
        p.draw();
    });

    // occasionally spawn ambient particles
    if (Math.random() < 0.02 && particles.length < 50) {
        spawnParticles(1);
    }

    requestAnimationFrame(animateParticles);
}

// ═══════════════════════════════════════════════════════════════════
// CURSOR
// ═══════════════════════════════════════════════════════════════════

function updateCursor(e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.style.left = mouseX - 4 + 'px';
    cursor.style.top = mouseY - 4 + 'px';

    // spawn particle trail occasionally
    if (Math.random() < 0.1) {
        spawnParticles(1, mouseX, mouseY);
    }
}

function expandCursor() {
    cursor.classList.add('expand');
    setTimeout(() => cursor.classList.remove('expand'), 150);
}

// ═══════════════════════════════════════════════════════════════════
// TEXT WATCHING CURSOR
// ═══════════════════════════════════════════════════════════════════

function startWatching() {
    if (isWatching) return;
    isWatching = true;
    hmm.classList.add('watching');
}

function stopWatching() {
    isWatching = false;
    hmm.classList.remove('watching');
    hmm.style.transform = '';
}

function updateWatching() {
    if (!isWatching) return;

    const rect = hmm.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const deltaX = (mouseX - centerX) / window.innerWidth * 15;
    const deltaY = (mouseY - centerY) / window.innerHeight * 8;

    hmm.style.transform = `translate(${deltaX}px, ${deltaY}px)`;

    requestAnimationFrame(updateWatching);
}

// ═══════════════════════════════════════════════════════════════════
// TEXT CHANGES
// ═══════════════════════════════════════════════════════════════════

function clearClasses(classList) {
    classList.forEach(c => hmm.classList.remove(c));
}

function clearAllEffects() {
    clearClasses(sizeClasses);
    clearClasses(moveClasses);
    clearClasses(animClasses);
    clearClasses(visualClasses);
    clearClasses(transitionClasses);
    hmm.style.transform = '';
}

function applyRandomEffect() {
    const roll = Math.random();

    // 30% chance of size change
    if (roll < 0.1) {
        const size = sizeClasses[Math.floor(Math.random() * sizeClasses.length)];
        hmm.classList.add(size);
    }

    // 25% chance of movement
    if (Math.random() < 0.25) {
        const move = moveClasses[Math.floor(Math.random() * moveClasses.length)];
        hmm.classList.add(move);
    }

    // 20% chance of animation
    if (Math.random() < 0.2) {
        const anim = animClasses[Math.floor(Math.random() * animClasses.length)];
        hmm.classList.add(anim);
    }

    // 15% chance of visual effect
    if (Math.random() < 0.15) {
        const visual = visualClasses[Math.floor(Math.random() * visualClasses.length)];
        hmm.classList.add(visual);
    }
}

function applyTransitionMode() {
    clearClasses(transitionClasses);
    const roll = Math.random();
    if (roll < 0.1) hmm.classList.add('snap');
    else if (roll < 0.25) hmm.classList.add('slow');
}

function getNewVariation() {
    let newText;
    let attempts = 0;
    do {
        newText = variations[Math.floor(Math.random() * variations.length)];
        attempts++;
    } while (newText === lastVariation && attempts < 10);
    lastVariation = newText;
    return newText;
}

function changeText(forcedText = null, withEffects = true) {
    stopWatching();

    if (withEffects) {
        // maybe clear some effects first
        if (Math.random() < 0.4) {
            clearAllEffects();
        } else {
            // just clear animations
            clearClasses(animClasses);
        }

        applyTransitionMode();
        applyRandomEffect();
    }

    const newText = forcedText ?? getNewVariation();

    // sometimes do a dramatic transition
    if (Math.random() < 0.08 && !forcedText) {
        hmm.classList.add('melt');
        setTimeout(() => {
            hmm.textContent = newText;
            hmm.classList.remove('melt');
            hmm.classList.add('reform');
            setTimeout(() => hmm.classList.remove('reform'), 1000);
        }, 800);
    } else if (Math.random() < 0.1 && !forcedText) {
        hmm.classList.add('flip');
        setTimeout(() => {
            hmm.textContent = newText;
        }, 250);
        setTimeout(() => hmm.classList.remove('flip'), 500);
    } else {
        hmm.textContent = newText;
    }

    // very rare: show subtitle
    if (Math.random() < 0.03 && totalInteractions > 10) {
        showSubtitle();
    }

    // sometimes the cursor expands
    if (Math.random() < 0.3) {
        expandCursor();
    }
}

function showSubtitle() {
    const text = rareTexts[Math.floor(Math.random() * rareTexts.length)];
    subtitle.textContent = text;
    subtitle.classList.add('visible');
    setTimeout(() => {
        subtitle.classList.remove('visible');
    }, 3000);
}

function showCornerWhisper() {
    const text = cornerWhispers[Math.floor(Math.random() * cornerWhispers.length)];
    cornerText.textContent = text;
    cornerText.classList.add('visible');
    setTimeout(() => {
        cornerText.classList.remove('visible');
    }, 8000);
}

// ═══════════════════════════════════════════════════════════════════
// SPECIAL EVENTS
// ═══════════════════════════════════════════════════════════════════

function triggerRainbow() {
    clearAllEffects();
    hmm.classList.add('rainbow', 'glow');
    playSound('mystery');

    setTimeout(() => {
        hmm.classList.remove('rainbow', 'glow');
        changeText('hmm?');
    }, 5000);
}

function triggerMeltdown() {
    clearAllEffects();
    hmm.classList.add('shake');
    playSound('whoosh');

    setTimeout(() => {
        hmm.classList.remove('shake');
        hmm.textContent = '...';
        hmm.classList.add('ghost');

        setTimeout(() => {
            hmm.classList.remove('ghost');
            hmm.textContent = 'hmm';
        }, 2000);
    }, 500);
}

function triggerZen() {
    clearAllEffects();
    hmm.classList.add('slow', 'breathe', 'glow');
    hmm.textContent = '~';
    playSound('hum');

    // spawn lots of gentle particles
    for (let i = 0; i < 20; i++) {
        setTimeout(() => spawnParticles(3), i * 100);
    }

    setTimeout(() => {
        clearAllEffects();
        changeText('hmm');
    }, 8000);
}

function triggerGlitchStorm() {
    let count = 0;
    const storm = setInterval(() => {
        hmm.classList.add('glitch');
        hmm.textContent = variations[Math.floor(Math.random() * variations.length)];
        playSound('blip');

        setTimeout(() => hmm.classList.remove('glitch'), 100);

        count++;
        if (count > 15) {
            clearInterval(storm);
            changeText('hmm');
        }
    }, 100);
}

// ═══════════════════════════════════════════════════════════════════
// INTERACTION HANDLERS
// ═══════════════════════════════════════════════════════════════════

function handleInteraction(e) {
    initAudio();
    lastInteraction = Date.now();
    totalInteractions++;
    clickCount++;

    // track rapid clicks
    rapidClickCount++;
    clearTimeout(rapidClickTimer);
    rapidClickTimer = setTimeout(() => rapidClickCount = 0, 1500);

    // spawn particles at interaction point
    if (e.clientX && e.clientY) {
        spawnParticles(3, e.clientX, e.clientY);
    }

    // restore from idle states
    hmm.classList.remove('uncertain', 'shy', 'ghost');

    // check for special triggers
    if (rapidClickCount === 20) {
        changeText('still here?', false);
        playSound('mystery');
        maybeVibrate([50, 50, 50]);
        setTimeout(() => changeText('hmm'), 1500);
        rapidClickCount = 0;
        return;
    }

    if (rapidClickCount === 50) {
        triggerGlitchStorm();
        rapidClickCount = 0;
        return;
    }

    if (rapidClickCount === 100) {
        triggerRainbow();
        rapidClickCount = 0;
        return;
    }

    // milestone interactions
    if (totalInteractions === 100) {
        showSubtitle();
        subtitle.textContent = '100';
    } else if (totalInteractions === 500) {
        triggerZen();
    } else if (totalInteractions === 1000) {
        changeText('…', false);
        hmm.classList.add('glow');
        setTimeout(() => {
            hmm.classList.remove('glow');
            showSubtitle();
            subtitle.textContent = 'one thousand hmms';
        }, 1000);
    }

    // normal interaction
    changeText();
    playSound();
    maybeVibrate();

    resetIdleTimers();
}

function handleKeydown(e) {
    // check konami code
    if (e.code === konamiCode[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiCode.length) {
            konamiIndex = 0;
            triggerRainbow();
            return;
        }
    } else {
        konamiIndex = 0;
    }

    // secret word detection
    secretSequence.push(e.key.toLowerCase());
    if (secretSequence.length > 10) secretSequence.shift();

    const typed = secretSequence.join('');
    if (typed.includes('secret')) {
        secretSequence = [];
        showCornerWhisper();
    } else if (typed.includes('zen')) {
        secretSequence = [];
        triggerZen();
    } else if (typed.includes('glitch')) {
        secretSequence = [];
        triggerGlitchStorm();
    } else if (typed.includes('melt')) {
        secretSequence = [];
        triggerMeltdown();
    }

    handleInteraction(e);
}

// ═══════════════════════════════════════════════════════════════════
// IDLE BEHAVIOR
// ═══════════════════════════════════════════════════════════════════

let idleTimers = [];

function resetIdleTimers() {
    idleTimers.forEach(t => clearTimeout(t));
    idleTimers = [];

    // 10s: change on its own
    idleTimers.push(setTimeout(() => {
        changeText();
        playSound('hum');
    }, 10000));

    // 25s: start watching cursor
    idleTimers.push(setTimeout(() => {
        startWatching();
        updateWatching();
    }, 25000));

    // 40s: become uncertain
    idleTimers.push(setTimeout(() => {
        hmm.classList.add('slow', 'uncertain');
    }, 40000));

    // 60s: background pulse
    idleTimers.push(setTimeout(() => {
        if (!hasPulsedBg) {
            hasPulsedBg = true;
            document.body.style.transition = 'background 2s ease';
            document.body.style.background = '#0c0c0c';
            setTimeout(() => {
                document.body.style.background = '#080808';
            }, 2000);

            // spawn burst of particles
            spawnParticles(30, canvas.width / 2, canvas.height / 2);
        }
        hmm.classList.add('shy');
    }, 60000));

    // 90s: whisper in corner
    idleTimers.push(setTimeout(() => {
        showCornerWhisper();
    }, 90000));

    // 120s: become a ghost
    idleTimers.push(setTimeout(() => {
        hmm.classList.add('ghost');
        hmm.textContent = '​'; // zero-width space
    }, 120000));

    // 180s: come back
    idleTimers.push(setTimeout(() => {
        hmm.classList.remove('ghost', 'shy', 'uncertain');
        changeText('...', false);
        setTimeout(() => changeText('hmm'), 2000);
    }, 180000));
}

// ═══════════════════════════════════════════════════════════════════
// TIME-BASED WEIRDNESS
// ═══════════════════════════════════════════════════════════════════

function checkTimeBasedEvents() {
    const hour = new Date().getHours();

    // midnight to 4am special feel
    if (hour >= 0 && hour < 4) {
        if (Math.random() < 0.01 && totalInteractions > 5) {
            showCornerWhisper();
            cornerText.textContent = 'it is late';
        }
    }

    // sometimes change randomly
    if (Math.random() < 0.005) {
        changeText();
    }
}

// ═══════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════════

function init() {
    // setup canvas
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    animateParticles();

    // random starting state
    hmm.textContent = getNewVariation();

    // maybe start with an effect
    if (Math.random() < 0.3) {
        setTimeout(() => applyRandomEffect(), 2500);
    }

    // event listeners
    document.addEventListener('click', handleInteraction);
    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('wheel', handleInteraction, { passive: true });
    document.addEventListener('touchstart', handleInteraction, { passive: true });
    document.addEventListener('mousemove', updateCursor);

    // no context menu
    document.addEventListener('contextmenu', e => e.preventDefault());

    // about link
    const aboutLink = document.getElementById('about-link');
    const aboutText = document.getElementById('about-text');
    aboutLink.addEventListener('click', (e) => {
        e.stopPropagation();
        aboutText.classList.toggle('visible');
        playSound('blip');
    });

    // hide cursor when leaving window
    document.addEventListener('mouseleave', () => cursor.classList.add('hidden'));
    document.addEventListener('mouseenter', () => cursor.classList.remove('hidden'));

    // start idle timers
    resetIdleTimers();

    // periodic time checks
    setInterval(checkTimeBasedEvents, 30000);

    // spawn initial particles
    spawnParticles(15);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
