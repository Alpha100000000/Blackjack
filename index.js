let bank = 100;
let currentBet = 0;

let playerCards = [];
let dealerCards = [];

let roundActive = false;
let dealerHidden = true;

/* ===== REAL DECK ===== */
let deck = [];
let prevDealerHidden = true;

const bankEl = document.getElementById("bankEl");
const betEl = document.getElementById("betEl");
const betInput = document.getElementById("betInput");

const dealerCardsEl = document.getElementById("dealerCards");
const playerCardsEl = document.getElementById("playerCards");

const dealerTotalEl = document.getElementById("dealerTotal");
const playerTotalEl = document.getElementById("playerTotal");

const statusEl = document.getElementById("statusEl");
const dealerSub = document.getElementById("dealerSub");
const playerSub = document.getElementById("playerSub");

const startBtn = document.getElementById("startBtn");
const hitBtn = document.getElementById("hitBtn");
const standBtn = document.getElementById("standBtn");
const newRoundBtn = document.getElementById("newRoundBtn");
const resetBtn = document.getElementById("resetBtn");

/* CHIP UI */
const chipButtons = Array.from(document.querySelectorAll(".chip"));
const clearBetBtn = document.getElementById("clearBetBtn");
const allInBtn = document.getElementById("allInBtn");

/* START GAME OVERLAY */
const startOverlay = document.getElementById("startOverlay");
const startGameBtn = document.getElementById("startGameBtn");
const playerNameInput = document.getElementById("playerNameInput");
const playerNameLabel = document.getElementById("playerNameLabel");

let gameStarted = false;
let playerName = "PLAYER";

/* ===== SOUND EFFECTS ===== */
const sounds = {
  chip: new Audio("sounds/chip.mp3"),
  deal: new Audio("sounds/deal.mp3"),
  win: new Audio("sounds/win.mp3"),
  lose: new Audio("sounds/lose.mp3"),
  push: new Audio("sounds/push.mp3"),
};

Object.values(sounds).forEach(a => {
  a.preload = "auto";
  a.volume = 0.7;
});

function playSound(name) {
  const s = sounds[name];
  if (!s) return;
  s.currentTime = 0;
  s.play().catch(() => {});
}

/* ===== Helpers ===== */
function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function lockGameUI() {
  startBtn.disabled = true;
  hitBtn.disabled = true;
  standBtn.disabled = true;
  newRoundBtn.disabled = true;
  resetBtn.disabled = true;
  betInput.disabled = true;
  chipButtons.forEach(b => b.disabled = true);
  clearBetBtn.disabled = true;
  allInBtn.disabled = true;
}

function unlockGameUI() {
  startBtn.disabled = false;
  resetBtn.disabled = false;
  betInput.disabled = false;
  chipButtons.forEach(b => b.disabled = false);
  clearBetBtn.disabled = false;
  allInBtn.disabled = false;
}

function setStatus(text, kind = "neutral") {
  statusEl.textContent = text;
  statusEl.className = `status ${kind}`;
}

function updateBankUI() {
  bankEl.textContent = `$${bank}`;
  betEl.textContent = `$${currentBet}`;
}

/* Keep betInput always valid and within bank, MIN $10 */
function setBetInput(value) {
  const v = Number(value);
  if (!Number.isFinite(v)) return;

  const safe = clamp(Math.floor(v), 10, Math.max(10, bank));
  betInput.value = safe;
}

/* ===== DECK ===== */
function buildDeck() {
  const suits = ["♠", "♥", "♦", "♣"];
  const ranks = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
  const newDeck = [];

  for (const suit of suits) {
    for (const rank of ranks) {
      newDeck.push({
        rank,
        suit,
        value:
          rank === "A" ? 11 :
          (rank === "J" || rank === "Q" || rank === "K") ? 10 :
          Number(rank)
      });
    }
  }
  return newDeck;
}

function shuffleDeck(d) {
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

function resetDeck() {
  deck = shuffleDeck(buildDeck());
}

function drawCard() {
  if (deck.length < 15) resetDeck();
  return deck.pop();
}

/* ===== TOTALS ===== */
function computeBestTotal(cards) {
  let total = cards.reduce((a, c) => a + c.value, 0);
  let aceCount = cards.filter(c => c.rank === "A").length;

  while (total > 21 && aceCount > 0) {
    total -= 10;
    aceCount--;
  }
  return total;
}

/* ===== CARD RENDER + ANIMATION ===== */
function renderCards(container, cards, opts = {}) {
  const hideSecondCard = !!opts.hideSecondCard;
  const flipSecondCard = !!opts.flipSecondCard;

  container.innerHTML = "";

  cards.forEach((card, i) => {
    const div = document.createElement("div");
    div.className = "card-face";

    div.classList.add("deal");
    div.style.animationDelay = `${i * 80}ms`;

    if (card.suit === "♥" || card.suit === "♦") div.classList.add("red");

    if (hideSecondCard && i === 1) {
      div.classList.add("back");
      div.innerHTML = `<div class="back-pattern"></div>`;
      container.appendChild(div);
      return;
    }

    if (flipSecondCard && i === 1) {
      div.classList.add("flip-in");
      div.style.animationDelay = `0ms`;
    }

    div.innerHTML = `
      <div class="corner tl">
        <div class="rank">${card.rank}</div>
        <div class="suit">${card.suit}</div>
      </div>

      <div class="pip">${card.suit}</div>

      <div class="corner br">
        <div class="rank">${card.rank}</div>
        <div class="suit">${card.suit}</div>
      </div>
    `;

    container.appendChild(div);
  });
}

/* ===== UI ===== */
function setButtons() {
  startBtn.disabled = roundActive;
  hitBtn.disabled = !roundActive;
  standBtn.disabled = !roundActive;
  newRoundBtn.disabled = roundActive;

  betInput.disabled = roundActive;
  chipButtons.forEach(b => b.disabled = roundActive);
  clearBetBtn.disabled = roundActive;
  allInBtn.disabled = roundActive;
}

function updateAllUI() {
  updateBankUI();

  const shouldFlipDealerSecond = (prevDealerHidden === true && dealerHidden === false);

  renderCards(dealerCardsEl, dealerCards, {
    hideSecondCard: dealerHidden,
    flipSecondCard: shouldFlipDealerSecond
  });

  if (dealerHidden && dealerCards.length >= 1) {
    dealerTotalEl.textContent = "Card + ?";
  } else {
    dealerTotalEl.textContent = String(computeBestTotal(dealerCards) || 0);
  }

  renderCards(playerCardsEl, playerCards, {});
  playerTotalEl.textContent = String(computeBestTotal(playerCards) || 0);

  playerNameLabel.textContent = playerName;
  prevDealerHidden = dealerHidden;
}

/* ===== GAMEPLAY ===== */
function startRound() {
  if (!gameStarted) return;
  if (roundActive) return;

  const bet = Number(betInput.value);

  if (!Number.isFinite(bet) || bet < 10) {
    return setStatus("Minimum bet is $10.", "bad");
  }
  if (bet > bank) return setStatus("Bet is higher than your bank.", "bad");

  currentBet = bet;
  bank -= bet;

  playerCards = [drawCard(), drawCard()];
  dealerCards = [drawCard(), drawCard()];

  playSound("deal");

  roundActive = true;

  prevDealerHidden = false;
  dealerHidden = true;

  dealerSub.textContent = "Dealer shows one card until you Stand.";
  playerSub.textContent = "Hit to draw or Stand to hold.";

  updateAllUI();

  const pTotal = computeBestTotal(playerCards);
  const dTotal = computeBestTotal(dealerCards);

  if (pTotal === 21 || dTotal === 21) {
    dealerHidden = false;
    updateAllUI();
    endRound();
  } else {
    setStatus(`Round started. Your move, ${playerName}.`, "neutral");
    setButtons();
  }
}

function hit() {
  if (!roundActive) return;

  playerCards.push(drawCard());
  playSound("deal");
  updateAllUI();

  const pTotal = computeBestTotal(playerCards);
  if (pTotal > 21) {
    dealerHidden = false;
    updateAllUI();
    endRound();
  }
}

function stand() {
  if (!roundActive) return;

  dealerHidden = false;
  dealerSub.textContent = "Dealer reveals and draws to 17+.";
  updateAllUI();

  let dTotal = computeBestTotal(dealerCards);
  while (dTotal < 17) {
    dealerCards.push(drawCard());
    dTotal = computeBestTotal(dealerCards);
  }

  updateAllUI();
  endRound();
}

function endRound() {
  roundActive = false;
  setButtons();

  const pTotal = computeBestTotal(playerCards);
  const dTotal = computeBestTotal(dealerCards);

  const playerBlackjack = (playerCards.length === 2 && pTotal === 21);
  const dealerBlackjack = (dealerCards.length === 2 && dTotal === 21);

  let message = "";
  let kind = "neutral";

  if (playerBlackjack && !dealerBlackjack) {
    const payout = Math.floor(currentBet * 2.5);
    bank += payout;
    message = `BLACKJACK, ${playerName}! You win 3:2. Payout: $${payout}`;
    kind = "ok";
  } else if (dealerBlackjack && !playerBlackjack) {
    message = `Dealer has Blackjack. ${playerName} loses.`;
    kind = "bad";
  } else if (pTotal > 21) {
    message = `Bust, ${playerName}! You lose.`;
    kind = "bad";
  } else if (dTotal > 21) {
    bank += currentBet * 2;
    message = `Dealer busts! ${playerName} wins. Payout: $${currentBet * 2}`;
    kind = "ok";
  } else if (pTotal > dTotal) {
    bank += currentBet * 2;
    message = `${playerName} wins! Payout: $${currentBet * 2}`;
    kind = "ok";
  } else if (pTotal < dTotal) {
    message = `Dealer wins. ${playerName} loses.`;
    kind = "bad";
  } else {
    bank += currentBet;
    message = `Push (tie). Bet returned to ${playerName}: $${currentBet}`;
    kind = "neutral";
  }

  currentBet = 0;
  dealerSub.textContent = "Round complete. Start a new round.";
  playerSub.textContent = "Round complete.";

  updateAllUI();

  if (kind === "ok") playSound("win");
  else if (kind === "bad") playSound("lose");
  else playSound("push");

  setStatus(message, kind);

  if (bank <= 0) {
    setStatus(`${playerName} is out of money. Click Reset Bank to play again.`, "bad");
    startBtn.disabled = true;
    newRoundBtn.disabled = true;
    hitBtn.disabled = true;
    standBtn.disabled = true;
  } else {
    newRoundBtn.disabled = false;
  }
}

function newRound() {
  if (roundActive) return;

  playerCards = [];
  dealerCards = [];

  prevDealerHidden = false;
  dealerHidden = true;

  dealerSub.textContent = "Dealer shows one card until you Stand.";
  playerSub.textContent = "Enter a bet and start a round.";

  updateAllUI();
  setStatus(`Ready for the next round, ${playerName}.`, "neutral");
  startBtn.disabled = false;
  newRoundBtn.disabled = true;
}

function resetBank() {
  bank = 100;
  currentBet = 0;
  roundActive = false;

  playerCards = [];
  dealerCards = [];

  prevDealerHidden = true;
  dealerHidden = true;

  betInput.value = 10;

  dealerSub.textContent = "Dealer shows one card until you Stand.";
  playerSub.textContent = "Enter a bet and start a round.";

  updateAllUI();
  setStatus("Bank reset to $100.", "neutral");
  startBtn.disabled = false;
  hitBtn.disabled = true;
  standBtn.disabled = true;
  newRoundBtn.disabled = true;
}

/* ===== CHIP EVENTS ===== */
chipButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    if (roundActive) return;
    playSound("chip");

    const amount = Number(btn.dataset.chip);
    const cur = Number(betInput.value) || 10;

    const next = clamp(cur + amount, 10, Math.max(10, bank));
    betInput.value = next;

    setStatus(`Bet set to $${next}.`, "neutral");
  });
});

clearBetBtn.addEventListener("click", () => {
  if (roundActive) return;
  playSound("chip");
  betInput.value = 10;
  setStatus("Bet reset to $10.", "neutral");
});

allInBtn.addEventListener("click", () => {
  if (roundActive) return;
  playSound("chip");
  betInput.value = Math.max(10, bank);
  setStatus(`All in! Bet set to $${betInput.value}.`, "neutral");
});

betInput.addEventListener("input", () => {
  if (roundActive) return;
  setBetInput(betInput.value);
});

/* ===== BUTTON EVENTS ===== */
startBtn.addEventListener("click", startRound);
hitBtn.addEventListener("click", hit);
standBtn.addEventListener("click", stand);
newRoundBtn.addEventListener("click", newRound);
resetBtn.addEventListener("click", resetBank);

/* Start Game */
startGameBtn.addEventListener("click", () => {
  const typed = playerNameInput.value.trim();
  playerName = typed ? typed : "PLAYER";

  // unlock audio in browsers
  playSound("chip");

  gameStarted = true;
  startOverlay.classList.add("hidden");
  unlockGameUI();
  updateAllUI();
  setStatus(`Game started, ${playerName}. Enter a bet and press Start Round.`, "neutral");
});

/* Keyboard controls */
document.addEventListener("keydown", (e) => {
  if (!gameStarted) return;
  if (e.key.toLowerCase() === "h") hit();
  if (e.key.toLowerCase() === "s") stand();
  if (e.key.toLowerCase() === "n") newRound();
});

/* INIT */
resetDeck();
resetBank();
lockGameUI();