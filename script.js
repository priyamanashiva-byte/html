/* ---------- Ambient motion (anime.js) ---------- */

function spawnStars(count = 90) {
  const field = document.querySelector('.stars');
  if (!field) return;

  for (let i = 0; i < count; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    const size = Math.random() * 2 + 1;
    star.style.top = `${Math.random() * 100}%`;
    star.style.left = `${Math.random() * 100}%`;
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    field.appendChild(star);
  }

  anime({
    targets: '.star',
    opacity: [
      { value: 0.15, duration: 0 },
      { value: 1, duration: () => anime.random(600, 1800) },
      { value: 0.15, duration: () => anime.random(600, 1800) },
    ],
    delay: () => anime.random(0, 4000),
    loop: true,
    easing: 'easeInOutSine',
  });
}

function playHeroIntro() {
  const timeline = anime.timeline({
    easing: 'easeOutExpo',
    duration: 900,
  });

  timeline
    .add({
      targets: '.hero-text .eyebrow',
      opacity: [0, 1],
      translateY: [16, 0],
    })
    .add(
      {
        targets: '.hero-text h1',
        opacity: [0, 1],
        translateY: [24, 0],
      },
      '-=700'
    )
    .add(
      {
        targets: '.hero-text > p',
        opacity: [0, 1],
        translateY: [18, 0],
      },
      '-=650'
    )
    .add(
      {
        targets: '.hero-actions .btn',
        opacity: [0, 1],
        translateY: [16, 0],
        delay: anime.stagger(90),
      },
      '-=600'
    )
    .add(
      {
        targets: '.stat-box',
        opacity: [0, 1],
        translateY: [16, 0],
        delay: anime.stagger(100),
      },
      '-=500'
    )
    .add(
      {
        targets: '.hero-card',
        opacity: [0, 1],
        translateX: [30, 0],
      },
      '-=900'
    );
}

function revealOnScroll() {
  const targets = document.querySelectorAll('.section-heading, .card, .battle-stage');
  targets.forEach((el) => (el.style.opacity = '0'));

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        anime({
          targets: entry.target,
          opacity: [0, 1],
          translateY: [30, 0],
          duration: 800,
          easing: 'easeOutQuad',
        });
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.2 }
  );

  targets.forEach((el) => observer.observe(el));
}

function punchPortrait(target) {
  anime({
    targets: target,
    scale: [1, 1.12, 1],
    duration: 350,
    easing: 'easeInOutQuad',
  });
}

spawnStars();
playHeroIntro();
revealOnScroll();

/* ---------- Battle logic ---------- */

const playerHealthBar = document.getElementById('playerHealthBar');
const enemyHealthBar = document.getElementById('enemyHealthBar');
const playerEnergyBar = document.getElementById('playerEnergyBar');
const enemyEnergyBar = document.getElementById('enemyEnergyBar');
const playerStatus = document.getElementById('playerStatus');
const enemyStatus = document.getElementById('enemyStatus');
const battleMessage = document.getElementById('battleMessage');
const comboBadge = document.getElementById('comboBadge');
const actionButtons = document.querySelectorAll('[data-move]');
const specialBtn = document.getElementById('specialBtn');
const restartBtn = document.getElementById('restartBtn');
const battleCenter = document.getElementById('battleCenter');
const playerCard = document.querySelector('.fighter-card.player');
const enemyCard = document.querySelector('.fighter-card.enemy');

const ENERGY_MAX = 100;

const state = {
  playerHealth: 100,
  enemyHealth: 110,
  playerEnergy: 0,
  enemyEnergy: 0,
  playerGuarding: false,
  enemyGuarding: false,
  comboMove: null,
  comboCount: 0,
  gameOver: false,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function updateUI() {
  playerHealthBar.style.width = `${clamp(state.playerHealth, 0, 100)}%`;
  enemyHealthBar.style.width = `${clamp(state.enemyHealth, 0, 110)}%`;
  playerEnergyBar.style.width = `${clamp(state.playerEnergy, 0, ENERGY_MAX)}%`;
  enemyEnergyBar.style.width = `${clamp(state.enemyEnergy, 0, ENERGY_MAX)}%`;

  specialBtn.disabled = state.gameOver || state.playerEnergy < ENERGY_MAX;

  comboBadge.textContent = state.comboCount >= 2 ? `${state.comboCount}x combo!` : '';

  if (state.playerHealth <= 30) {
    playerStatus.textContent = 'Breathing is getting shaky';
  } else if (state.playerHealth <= 65) {
    playerStatus.textContent = 'Holding the line';
  } else {
    playerStatus.textContent = 'Ready for battle';
  }

  if (state.enemyHealth <= 35) {
    enemyStatus.textContent = 'The shadow is faltering';
  } else if (state.enemyHealth <= 75) {
    enemyStatus.textContent = 'The spirit is wounded';
  } else {
    enemyStatus.textContent = 'Watching the moon';
  }
}

function animateEffect(type) {
  battleCenter.classList.remove('attack-flash', 'defend-flash', 'heal-flash');
  void battleCenter.offsetWidth;
  battleCenter.classList.add(`${type}-flash`);
  setTimeout(() => battleCenter.classList.remove(`${type}-flash`), 350);
}

function animateHit(target) {
  target.classList.remove('hit-shake');
  void target.offsetWidth;
  target.classList.add('hit-shake');
  setTimeout(() => target.classList.remove('hit-shake'), 300);

  const portrait = target.querySelector('.character-portrait');
  if (portrait) punchPortrait(portrait);
}

function resetGame() {
  state.playerHealth = 100;
  state.enemyHealth = 110;
  state.playerEnergy = 0;
  state.enemyEnergy = 0;
  state.playerGuarding = false;
  state.enemyGuarding = false;
  state.comboMove = null;
  state.comboCount = 0;
  state.gameOver = false;
  battleMessage.textContent = 'A shadow spirit appears from the mist...';
  updateUI();
}

function enemyTurn() {
  if (state.gameOver) return;

  let action = 'attack';
  if (state.enemyEnergy >= ENERGY_MAX && Math.random() > 0.5) {
    action = 'special';
  } else if (state.enemyHealth < 45) {
    action = Math.random() > 0.4 ? 'heal' : 'attack';
  } else if (Math.random() > 0.6) {
    action = 'defend';
  }

  if (action === 'special') {
    let damage = randomBetween(30, 42);
    if (state.playerGuarding) {
      damage = Math.round(damage * 0.4);
      state.playerGuarding = false;
    }
    state.playerHealth = clamp(state.playerHealth - damage, 0, 100);
    state.enemyEnergy = 0;
    battleMessage.textContent = `The shadow spirit unleashes a Shadow Burst for ${damage} damage!`;
    animateEffect('special');
    punchPortrait(enemyCard.querySelector('.character-portrait'));
    animateHit(playerCard);
  } else if (action === 'heal') {
    state.enemyHealth = clamp(state.enemyHealth + randomBetween(14, 20), 0, 110);
    state.enemyEnergy = clamp(state.enemyEnergy + 5, 0, ENERGY_MAX);
    battleMessage.textContent = 'The shadow spirit draws in the darkness and heals itself.';
    animateEffect('heal');
  } else if (action === 'defend') {
    state.enemyGuarding = true;
    state.enemyEnergy = clamp(state.enemyEnergy + 8, 0, ENERGY_MAX);
    battleMessage.textContent = 'The shadow spirit shields itself from the next blow.';
    animateEffect('defend');
  } else {
    let damage = randomBetween(10, 18);
    if (state.playerGuarding) {
      damage = Math.round(damage * 0.4);
      state.playerGuarding = false;
    }
    state.playerHealth = clamp(state.playerHealth - damage, 0, 100);
    state.enemyEnergy = clamp(state.enemyEnergy + 18, 0, ENERGY_MAX);
    battleMessage.textContent = `The spirit lashes out for ${damage} damage.`;
    animateEffect('attack');
    punchPortrait(enemyCard.querySelector('.character-portrait'));
    animateHit(playerCard);
  }

  updateUI();

  if (state.playerHealth <= 0) {
    state.gameOver = true;
    battleMessage.textContent = 'The shadow spirit wins the night. Restart to try again.';
  }
}

function handleMove(move) {
  if (state.gameOver) return;
  if (move === 'special' && state.playerEnergy < ENERGY_MAX) return;

  if (move === 'attack') {
    if (state.comboMove === 'attack') {
      state.comboCount += 1;
    } else {
      state.comboMove = 'attack';
      state.comboCount = 1;
    }
    const comboBonus = Math.min(state.comboCount - 1, 3) * 3;
    let damage = randomBetween(12, 24) + comboBonus;
    if (state.enemyGuarding) {
      damage = Math.round(damage * 0.4);
      state.enemyGuarding = false;
    }
    state.enemyHealth = clamp(state.enemyHealth - damage, 0, 110);
    state.playerEnergy = clamp(state.playerEnergy + 18, 0, ENERGY_MAX);
    battleMessage.textContent = `You slash through the shadow for ${damage} damage.`;
    animateEffect('attack');
    punchPortrait(playerCard.querySelector('.character-portrait'));
    animateHit(enemyCard);
  } else if (move === 'defend') {
    state.comboMove = null;
    state.comboCount = 0;
    state.playerGuarding = true;
    state.playerEnergy = clamp(state.playerEnergy + 8, 0, ENERGY_MAX);
    battleMessage.textContent = 'You brace your blade and reduce the next hit.';
    animateEffect('defend');
  } else if (move === 'heal') {
    state.comboMove = null;
    state.comboCount = 0;
    const heal = randomBetween(16, 24);
    state.playerHealth = clamp(state.playerHealth + heal, 0, 100);
    state.playerEnergy = clamp(state.playerEnergy + 5, 0, ENERGY_MAX);
    battleMessage.textContent = `You breathe in the moonlight and recover ${heal} health.`;
    animateEffect('heal');
  } else if (move === 'special') {
    state.comboMove = null;
    state.comboCount = 0;
    let damage = randomBetween(38, 50);
    if (state.enemyGuarding) {
      damage = Math.round(damage * 0.4);
      state.enemyGuarding = false;
    }
    state.enemyHealth = clamp(state.enemyHealth - damage, 0, 110);
    state.playerEnergy = 0;
    battleMessage.textContent = `You unleash a Shadow Burst for ${damage} damage!`;
    animateEffect('special');
    punchPortrait(playerCard.querySelector('.character-portrait'));
    animateHit(enemyCard);
  }

  updateUI();

  if (state.enemyHealth <= 0) {
    state.gameOver = true;
    battleMessage.textContent = 'You defeated the shadow spirit. The moon shines on your victory!';
    return;
  }

  enemyTurn();
}

actionButtons.forEach((button) => {
  button.addEventListener('click', () => handleMove(button.dataset.move));
});

restartBtn.addEventListener('click', resetGame);

resetGame();
