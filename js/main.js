// Silly Sudoku: Judgment of the Cat
// Phaser 3, fully procedural, file:// friendly.

var W = 1280, H = 720;
var CELL = 50;
var BOARD_X = 44, BOARD_Y = 130;

// ---------- Feline Court session state ----------
var DIFFS = [{ key: 'EASY', givens: 46 }, { key: 'STANDARD', givens: 38 },
  { key: 'NIGHTMARE', givens: 30 }];
var diffIdx = (function () {
  try { var i = parseInt(localStorage.getItem('ssDiff'), 10); if (i >= 0 && i < 3) return i; } catch (e) {}
  return 1;
})();
function padCase(n) { return ('00' + n).slice(-3); }
var CaseStore = {
  get: function () { try { return parseInt(localStorage.getItem('ssCases'), 10) || 0; } catch (e) { return 0; } },
  bump: function () {
    var n = this.get() + 1;
    try { localStorage.setItem('ssCases', String(n)); } catch (e) {}
    return n;
  }
};
// Reduced-motion-aware screenshake.
function courtShake(scene, dur, i) {
  if (!FPS_Story.reducedMotion()) scene.cameras.main.shake(dur, i);
}
function gradeOf(pct) {
  return pct >= 0.92 ? 'A' : pct >= 0.78 ? 'B' : pct >= 0.6 ? 'C' : pct >= 0.4 ? 'D' : 'F';
}

// ---------- shared helpers ----------
function makeButton(scene, x, y, w, h, label, onClick, bgColor) {
  var g = scene.add.graphics();
  function draw(color) {
    g.clear();
    g.fillStyle(color, 1);
    g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    g.lineStyle(3, 0x241f30, 1);
    g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 8);
  }
  draw(bgColor || 0x7a6a9e);
  var t = scene.add.text(x, y, label, {
    fontFamily: 'Arial, sans-serif', fontSize: '22px', color: '#fff',
    fontStyle: 'bold'
  }).setOrigin(0.5);
  var zone = scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', function () { Sfx.unlock(); Sfx.place(); onClick(); });
  zone.on('pointerover', function () { draw(0x9c88cc); });
  zone.on('pointerout', function () { draw(bgColor || 0x7a6a9e); });
  return { g: g, t: t, zone: zone };
}

function floatText(scene, x, y, msg, color) {
  var t = scene.add.text(x, y, msg, {
    fontFamily: 'Arial, sans-serif', fontSize: '26px', color: color || '#ffd23f',
    fontStyle: 'bold'
  }).setOrigin(0.5).setDepth(50);
  scene.tweens.add({
    targets: t, y: y - 60, alpha: 0, duration: 900,
    onComplete: function () { t.destroy(); }
  });
}

// ---------- Menu ----------
var MenuScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function MenuScene() { Phaser.Scene.call(this, { key: 'Menu' }); },
  create: function () {
    this._starting = false;
    this.add.rectangle(W / 2, H / 2, W, H, 0x2b2138);
    this.add.text(W / 2, 110, 'SILLY SUDOKU', {
      fontFamily: 'Arial, sans-serif', fontSize: '72px', color: '#ffd23f', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.add.text(W / 2, 185, 'Judgment of the Cat', {
      fontFamily: 'Arial, sans-serif', fontSize: '34px', color: '#d9cfbf'
    }).setOrigin(0.5);

    // Decorative judge cat.
    this.cat = new Cat(this, W / 2, 360);
    this.cat.setMood('smug');

    // Difficulty select (persists).
    var self = this;
    this.diffBtns = [];
    DIFFS.forEach(function (d, i) {
      var b = makeButton(self, W / 2 - 240 + i * 240, 478, 210, 46, d.key, function () {
        diffIdx = i;
        try { localStorage.setItem('ssDiff', String(i)); } catch (e) {}
        self.refreshDiff();
        self.cat.bounce(1.08);
      }, 0x4a7fa8);
      self.diffBtns.push(b);
    });
    this.refreshDiff();

    makeButton(this, W / 2, 580, 280, 64, 'ENTER COURT', this.startGame.bind(this), 0x4caf7d);
    this.add.text(W / 2, 648, 'press ENTER or click. cases closed so far: ' + CaseStore.get() +
      '. the cat is waiting. the cat always waits.', {
        fontFamily: 'Arial, sans-serif', fontSize: '18px', color: '#9a8fb5'
      }).setOrigin(0.5);

    this.soundBtn = makeButton(this, W - 110, 44, 170, 44, '',
      function () { Sfx.toggle(); self.soundBtn.t.setText(Sfx.muted() ? 'SOUND: OFF' : 'SOUND: ON'); },
      0x7a6a9e);
    this.soundBtn.t.setText(Sfx.muted() ? 'SOUND: OFF' : 'SOUND: ON');

    this.input.keyboard.on('keydown-ENTER', this.startGame.bind(this));
    this.input.keyboard.on('keydown-SPACE', this.startGame.bind(this));
  },
  update: function (time, delta) { this.cat.update(delta); },
  refreshDiff: function () {
    var self = this;
    this.diffBtns.forEach(function (b, i) {
      b.t.setText(diffIdx === i ? '> ' + DIFFS[i].key : DIFFS[i].key);
      b.t.setColor(diffIdx === i ? '#ffd23f' : '#fff');
    });
  },
  startGame: function () {
    if (this._starting) return;
    this._starting = true;
    var self = this;
    var caseNo = CaseStore.get() + 1;
    FPS_Story.coldOpen([
      { title: 'CASE #' + padCase(caseNo) + ': THE MYSTERY OF THE MISSING TUNA',
        body: 'The Feline Court convenes. Nine numbers stand accused of disorder in the first degree.' },
      { title: 'YOU ARE COUNSEL FOR THE DEFENSE',
        body: 'Fill every row, column and box. His Honor judges everything. He has judged empires.' }
    ], function () { self.scene.start('Game'); });
  }
});

// ---------- Game ----------
var GameScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function GameScene() { Phaser.Scene.call(this, { key: 'Game' }); },

  create: function () {
    var self = this;
    this.score = 0;
    this.dignity = 100;
    this.judgment = 0;
    this.mistakes = 0;
    this.hintsUsed = 0;
    this.correctPlacements = 0;
    this.locked = false;

    var puz = Puzzle.generate(81 - DIFFS[diffIdx].givens);
    this.grid = puz.board;
    this.solution = puz.solution;
    this.given = [];
    for (var r = 0; r < 9; r++) {
      var row = [];
      for (var c = 0; c < 9; c++) row.push(puz.board[r][c] !== 0);
      this.given.push(row);
    }
    this.cursor = { r: 4, c: 4 };

    // Background.
    this.add.rectangle(W / 2, H / 2, W, H, 0x2b2138);
    this.add.text(W / 2, 52, 'SILLY SUDOKU: JUDGMENT OF THE CAT', {
      fontFamily: 'Arial, sans-serif', fontSize: '34px', color: '#ffd23f', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.scoreText = this.add.text(BOARD_X, 96, 'Score: 0', {
      fontFamily: 'Arial, sans-serif', fontSize: '22px', color: '#d9cfbf'
    });
    this.caseText = this.add.text(W / 2, 96,
      'CASE #' + padCase(CaseStore.get() + 1) + '  [' + DIFFS[diffIdx].key + ']', {
        fontFamily: 'Arial, sans-serif', fontSize: '22px', color: '#e0c97f', fontStyle: 'bold'
      }).setOrigin(0.5, 0);
    this.startTime = this.time.now;

    // Board graphics + number texts.
    this.boardG = this.add.graphics();
    this.cellTexts = [];
    for (var i = 0; i < 81; i++) {
      this.cellTexts.push(null);
    }
    this.drawBoard();

    // Click / touch cell selection. Phaser reports pointer in game coords.
    this.input.on('pointerdown', function (pointer) {
      Sfx.unlock();
      if (self.locked) return;
      var px = pointer.x - BOARD_X;
      var py = pointer.y - BOARD_Y;
      if (px >= 0 && py >= 0 && px < CELL * 9 && py < CELL * 9) {
        self.cursor.r = Math.floor(py / CELL);
        self.cursor.c = Math.floor(px / CELL);
        Sfx.place();
        self.drawBoard();
      }
    });

    this.setupKeyboard();
    this.buildSidePanel();
    this.showHowTo();
    window.__sudokuScene = this; // debug/test hook
  },

  drawBoard: function () {
    var g = this.boardG;
    g.clear();
    var size = CELL * 9;

    // Cell backgrounds: givens tinted, cursor highlighted.
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        var v = this.grid[r][c];
        var col = this.given[r][c] ? 0x3a3050 : 0x2f2742;
        if (!this.given[r][c] && v !== 0) {
          col = (v === this.solution[r][c]) ? 0x35513f : 0x5a3040;
        }
        if (r === this.cursor.r && c === this.cursor.c) col = 0x6b5a8e;
        g.fillStyle(col, 1);
        g.fillRect(BOARD_X + c * CELL, BOARD_Y + r * CELL, CELL - 1, CELL - 1);
      }
    }

    // Grid lines.
    g.lineStyle(1, 0x55486e, 1);
    for (var i = 0; i <= 9; i++) {
      var thin = (i % 3 === 0);
      g.lineStyle(thin ? 3 : 1, thin ? 0x8d7fb0 : 0x55486e, 1);
      g.beginPath();
      g.moveTo(BOARD_X, BOARD_Y + i * CELL); g.lineTo(BOARD_X + size, BOARD_Y + i * CELL);
      g.strokePath();
      g.beginPath();
      g.moveTo(BOARD_X + i * CELL, BOARD_Y); g.lineTo(BOARD_X + i * CELL, BOARD_Y + size);
      g.strokePath();
    }
    g.lineStyle(4, 0xd9cfbf, 1);
    g.strokeRect(BOARD_X - 2, BOARD_Y - 2, size + 4, size + 4);

    // Numbers.
    for (var rr = 0; rr < 9; rr++) {
      for (var cc = 0; cc < 9; cc++) {
        var idx = rr * 9 + cc;
        if (this.cellTexts[idx]) { this.cellTexts[idx].destroy(); this.cellTexts[idx] = null; }
        var val = this.grid[rr][cc];
        if (val === 0) continue;
        var isGiven = this.given[rr][cc];
        var correct = !isGiven && val === this.solution[rr][cc];
        var wrong = !isGiven && val !== this.solution[rr][cc];
        var color = isGiven ? '#ece5da' : (wrong ? '#ff6b6b' : '#7ee08a');
        var t = this.add.text(
          BOARD_X + cc * CELL + CELL / 2,
          BOARD_Y + rr * CELL + CELL / 2,
          String(val),
          { fontFamily: 'Arial, sans-serif', fontSize: '26px',
            color: color, fontStyle: isGiven ? 'bold' : 'normal' }
        ).setOrigin(0.5);
        this.cellTexts[idx] = t;
      }
    }
  },

  setupKeyboard: function () {
    var self = this;
    var kb = this.input.keyboard;
    var move = { Left: [-1, 0], Right: [1, 0], Up: [0, -1], Down: [0, 1],
      A: [-1, 0], D: [1, 0], W: [0, -1], S: [0, 1] };
    Object.keys(move).forEach(function (key) {
      kb.on('keydown-' + key, function () {
        if (self.locked) return;
        self.cursor.r = Phaser.Math.Wrap(self.cursor.r + move[key][1], 0, 9);
        self.cursor.c = Phaser.Math.Wrap(self.cursor.c + move[key][0], 0, 9);
        self.drawBoard();
      });
    });
    // Number keys via event keycode mapping.
    kb.on('keydown', function (ev) {
      if (self.locked) return;
      if (ev.code.indexOf('Numpad') === 0 || ev.code.indexOf('Digit') === 0) {
        var d = parseInt(ev.key, 10);
        if (!isNaN(d) && d >= 0 && d <= 9) {
          if (d === 0) self.clearCell();
          else self.placeNumber(d);
        }
      } else if (ev.code === 'Backspace' || ev.code === 'Delete') {
        self.clearCell();
      } else if (ev.code === 'KeyH') {
        self.useHint();
      }
    });
  },

  buildSidePanel: function () {
    var self = this;
    var px = 540;

    // Cat judge.
    this.cat = new Cat(this, px + 190, 250);

    // Speech bubble.
    this.bubbleG = this.add.graphics();
    this.bubbleText = this.add.text(px + 190, 420, 'Court is in session. Do not embarrass yourself.', {
      fontFamily: 'Arial, sans-serif', fontSize: '20px', color: '#241f30',
      align: 'center', wordWrap: { width: 400 }
    }).setOrigin(0.5);
    this.drawBubble();

    // Dignity meter.
    this.add.text(px + 30, 480, 'DIGNITY', {
      fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#d9cfbf', fontStyle: 'bold'
    });
    this.dignityBar = this.add.graphics();
    // Judgment meter.
    this.add.text(px + 30, 530, 'JUDGMENT', {
      fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#d9cfbf', fontStyle: 'bold'
    });
    this.judgmentBar = this.add.graphics();
    this.drawMeters();

    // Number pad under the board (mouse/touch).
    var padX = 113, padY = 636;
    for (var n = 1; n <= 9; n++) {
      makeButton(this, padX + ((n - 1) % 5) * 78, padY + Math.floor((n - 1) / 5) * 52,
        66, 44, String(n),
        function (num) { return function () { self.tryPlace(num); }; }(n),
        0x7a6a9e);
    }
    makeButton(this, padX + 4 * 78, padY + 52, 66, 44, 'DEL',
      function () { self.clearCell(); }, 0x8e5572);

    // Hint and quit in the side panel.
    makeButton(this, 700, 600, 170, 48, 'HINT (-10)',
      function () { self.useHint(); }, 0x4a7fa8);
    makeButton(this, W - 130, 600, 140, 48, 'QUIT', function () {
      self.locked = true;
      Sfx.meow();
      self.cat.setMood('angry');
      self.scene.start('End', { win: false, fled: true,
        stats: self.collectStats() });
    }, 0x8e5572);
  },

  drawBubble: function () {
    var g = this.bubbleG;
    g.clear();
    g.fillStyle(0xf2ead8, 0.95);
    g.fillRoundedRect(570, 372, 420, 96, 12);
    g.lineStyle(3, 0x241f30, 1);
    g.strokeRoundedRect(570, 372, 420, 96, 12);
    g.fillTriangle(720, 370, 800, 370, 750, 340);
    g.lineStyle(3, 0x241f30, 1);
    g.beginPath(); g.moveTo(720, 371); g.lineTo(750, 339); g.lineTo(800, 371); g.strokePath();
  },

  say: function (msg) {
    this.bubbleText.setText(msg).setPosition(780, 420);
  },

  drawMeters: function () {
    this.dignityBar.clear();
    this.dignityBar.fillStyle(0x241f30, 1);
    this.dignityBar.fillRect(570, 500, 420, 22);
    this.dignityBar.fillStyle(0x4caf7d, 1);
    this.dignityBar.fillRect(572, 502, 416 * (this.dignity / 100), 18);
    this.judgmentBar.clear();
    this.judgmentBar.fillStyle(0x241f30, 1);
    this.judgmentBar.fillRect(570, 550, 420, 22);
    this.judgmentBar.fillStyle(this.judgment > 70 ? 0xff6b6b : 0xe0a13f, 1);
    this.judgmentBar.fillRect(572, 552, 416 * (this.judgment / 100), 18);
    // Paw icons: non-color judgment signal. One paw fills per 20 judgment.
    for (var p = 0; p < 5; p++) {
      this.drawPaw(584 + p * 98, 590, 10, this.judgment >= (p + 1) * 20);
    }
  },

  drawPaw: function (cx, cy, s, filled) {
    var g = this.judgmentBar;
    g.fillStyle(filled ? 0xd9cfbf : 0x241f30, 1).lineStyle(2, 0x8d7fb0, 1);
    g.fillCircle(cx, cy + s * 0.55, s).strokeCircle(cx, cy + s * 0.55, s);
    [-1, 0, 1].forEach(function (k) {
      var tx = cx + k * s * 0.85, ty = cy - s * 0.65, ts = s * 0.45;
      g.fillCircle(tx, ty, ts).strokeCircle(tx, ty, ts);
    });
  },

  tryPlace: function (n) {
    if (this.locked) return;
    var r = this.cursor.r, c = this.cursor.c;
    if (this.given[r][c]) {
      this.say('that one is carved in stone, genius');
      return;
    }
    this.placeNumber(n);
  },

  placeNumber: function (n) {
    var r = this.cursor.r, c = this.cursor.c;
    if (this.given[r][c]) return;

    if (this.grid[r][c] === n) { this.clearCell(); return; } // toggle same number off

    this.grid[r][c] = n;
    this.drawBoard();

    if (n === this.solution[r][c]) {
      // Correct placement.
      Sfx.place();
      this.correctPlacements++;
      this.score += 10;
      floatText(this, BOARD_X + c * CELL + CELL / 2, BOARD_Y + r * CELL,
        '+10', '#7ee08a');
      this.burst(BOARD_X + c * CELL + CELL / 2, BOARD_Y + r * CELL + CELL / 2, 0x7ee08a);
      this.scoreText.setText('Score: ' + this.score);
      if (Math.random() < 0.35) {
        this.cat.setMood('smug');
        this.cat.bounce(1.08);
        this.say(Lines.pick(Lines.praises));
      }
      this.checkWin();
    } else {
      // Wrong entry: roast, shake, judgment rises.
      Sfx.wrong();
      this.mistakes++;
      this.judgment = Math.min(100, this.judgment + 15);
      this.drawMeters();
      courtShake(this, 250, 0.012);
      this.cat.setMood('angry');
      this.cat.bounce(1.2);
      this.say(Lines.pick(Lines.roasts));
      floatText(this, 780, 460, 'JUDGED', '#ff6b6b');
      if (this.judgment >= 100) {
        this.endGame(false);
      }
    }
  },

  clearCell: function () {
    if (this.locked) return;
    var r = this.cursor.r, c = this.cursor.c;
    if (this.given[r][c]) return;
    if (this.grid[r][c] === 0) return;
    this.grid[r][c] = 0;
    Sfx.place();
    this.drawBoard();
  },

  useHint: function () {
    if (this.locked) return;
    var r = this.cursor.r, c = this.cursor.c;
    if (this.given[r][c] || this.grid[r][c] === this.solution[r][c]) {
      this.say('pick a cell I can actually rescue');
      return;
    }
    this.hintsUsed++;
    this.dignity = Math.max(0, this.dignity - 10);
    this.score = Math.max(0, this.score - 5);
    this.grid[r][c] = this.solution[r][c];
    this.drawBoard();
    this.drawMeters();
    this.scoreText.setText('Score: ' + this.score);
    Sfx.hint();
    this.cat.setMood('disappointed');
    this.cat.bounce(1.1);
    this.say(Lines.pick(Lines.hintMocks));
    floatText(this, BOARD_X + c * CELL + CELL / 2, BOARD_Y + r * CELL,
      '-10 dignity', '#e0a13f');
    this.checkWin();
  },

  burst: function (x, y, color) {
    if (!this.textures.exists('px')) {
      var cv = this.textures.createCanvas('px', 6, 6);
      var ctx = cv.getContext();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 6, 6);
      cv.refresh();
    }
    var p = this.add.particles(x, y, 'px', {
      speed: { min: 60, max: 170 },
      lifespan: 450,
      scale: { start: 1, end: 0 },
      tint: color,
      emitting: false
    });
    p.explode(14);
    this.time.delayedCall(600, function () { p.destroy(); });
  },

  checkWin: function () {
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        if (this.grid[r][c] !== this.solution[r][c]) return;
      }
    }
    this.endGame(true);
  },

  collectStats: function () {
    var cellsLeft = 0;
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        if (this.grid[r][c] !== this.solution[r][c]) cellsLeft++;
      }
    }
    return {
      score: this.score, dignity: this.dignity,
      mistakes: this.mistakes, hints: this.hintsUsed,
      correct: this.correctPlacements, cellsLeft: cellsLeft,
      seconds: Math.round((this.time.now - this.startTime) / 1000),
      diffKey: DIFFS[diffIdx].key
    };
  },

  endGame: function (win) {
    if (this.locked) return;
    this.locked = true;
    if (win) {
      Sfx.win();
      this.cat.setMood('happy');
      this.cat.bounce(1.3);
      courtShake(this, 150, 0.006);
    } else {
      Sfx.lose();
      this.cat.setMood('angry');
      courtShake(this, 400, 0.02);
    }
    var stats = this.collectStats();
    if (win) CaseStore.bump();
    var self = this;
    this.time.delayedCall(win ? 900 : 1100, function () {
      self.scene.start('End', { win: win, stats: stats });
    });
  },

  showHowTo: function () {
    var self = this;
    this.locked = true;
    var dim = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.72).setDepth(90);
    var box = this.add.graphics().setDepth(91);
    box.fillStyle(0xf2ead8, 1);
    box.fillRoundedRect(W / 2 - 340, 130, 680, 460, 16);
    box.lineStyle(5, 0x241f30, 1);
    box.strokeRoundedRect(W / 2 - 340, 130, 680, 460, 16);

    var body = [
      'HOW TO PLAY (the cat insists)',
      '',
      'Fill the 9x9 grid so every row, column and',
      '3x3 box holds digits 1 through 9.',
      '',
      'ARROWS or WASD: move cursor   DIGITS 1-9: place',
      'BACKSPACE, DEL or 0: erase   H: hint',
      'Or just click cells and use the on-screen pad.',
      '',
      'Wrong answers get roasted. Judgment fills up.',
      'Hints work but cost 10 DIGNITY each.',
      'At Judgment 100 the cat rules against you.',
      '',
      '"I have judged empires. You will be quick."',
      '',
      '(click or press any key to begin)'
    ].join('\n');
    var txtObj = this.add.text(W / 2, 360, body, {
      fontFamily: 'Arial, sans-serif', fontSize: '22px', color: '#241f30',
      align: 'center'
    }).setOrigin(0.5).setDepth(92);

    var dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      dim.destroy();
      box.destroy();
      txtObj.destroy();
      self.locked = false;
      Sfx.meow();
      self.cat.setMood('smug');
      self.say('begin. I am watching. I am always watching.');
    }
    this.time.delayedCall(6000, function () {
      if (self.locked) dismiss();
    });
    // Any key dismisses; also a click.
    this.input.keyboard.once('keydown', dismiss);
    this.input.once('pointerdown', dismiss);
  },

  update: function (time, delta) {
    if (this.cat) this.cat.update(delta);
  }
});

// ---------- End (win / lose / quit) ----------
var EndScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function EndScene() { Phaser.Scene.call(this, { key: 'End' }); },
  create: function (data) {
    data = data || {};
    var stats = data.stats || { score: 0, dignity: 100, mistakes: 0, hints: 0,
      correct: 0, cellsLeft: 81, seconds: 0, diffKey: DIFFS[1].key };
    var win = !!data.win;
    var fled = !!data.fled;
    if (!fled && window.FPS_Meta) {
      FPS_Meta.round('silly-sudoku',
        { won: win, score: stats.score || null, durationMs: (stats.seconds || 0) * 1000 });
    }
    var self = this;

    this.add.rectangle(W / 2, H / 2, W, H, win ? 0x274033 : 0x40272b);

    var title = win ? 'CASE DISMISSED. YOU WIN.' :
      (fled ? 'YOU FLED THE COURTROOM' : 'CONTEMPT OF SUDOKU');
    this.add.text(W / 2, 110, title, {
      fontFamily: 'Arial, sans-serif', fontSize: '52px', color: '#ffd23f', fontStyle: 'bold'
    }).setOrigin(0.5);

    var cat = new Cat(this, W / 2, 300);
    cat.setMood(win ? 'happy' : 'angry');

    var line = fled ? 'quitting? the judgment meter follows you home.'
      : Lines.pick(win ? Lines.winLines : Lines.loseLines);
    this.add.text(W / 2, 420, '"' + line + '"', {
      fontFamily: 'Arial, sans-serif', fontSize: '26px', color: '#f2ead8',
      align: 'center', wordWrap: { width: 700 }, fontStyle: 'italic'
    }).setOrigin(0.5);

    // Near-miss line: lost while only a few cells from closing the case.
    if (!win && !fled && stats.cellsLeft <= 5) {
      this.add.text(W / 2, 480, 'Near miss: only ' + stats.cellsLeft +
        ' cell' + (stats.cellsLeft === 1 ? '' : 's') + ' from closing the case.', {
          fontFamily: 'Arial, sans-serif', fontSize: '22px', color: '#ffd23f', fontStyle: 'bold'
        }).setOrigin(0.5);
    }

    makeButton(this, W / 2 - 130, 610, 220, 56, 'RETRY', function () {
      self.scene.start('Game');
    }, 0x4caf7d);
    makeButton(this, W / 2 + 130, 610, 200, 56, 'MENU', function () {
      self.scene.start('Menu');
    }, 0x7a6a9e);

    this.input.keyboard.on('keydown-ENTER', function () { self.scene.start('Game'); });

    // Win ceremony: CASE CLOSED stamp punches in before the verdict card.
    if (win) this.time.delayedCall(350, function () { self.showStamp(); });

    this.time.delayedCall(win ? 1500 : 600, function () { self.showVerdict(stats, win, fled); });
  },

  showStamp: function () {
    var g = this.add.graphics().lineStyle(10, 0xff6b6b, 1);
    g.strokeRoundedRect(-190, -55, 380, 110, 14);
    var t = this.add.text(0, 0, 'CASE CLOSED', {
      fontFamily: 'Arial, sans-serif', fontSize: '58px', color: '#ff6b6b', fontStyle: 'bold'
    }).setOrigin(0.5);
    var c = this.add.container(W / 2, H / 2 - 40, [g, t]).setAngle(-12).setScale(3).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 320, ease: 'Back.easeOut' });
  },

  showVerdict: function (stats, win, fled) {
    var attempts = stats.correct + stats.mistakes;
    var logicPct = attempts > 0 ? stats.correct / attempts : 0;
    var secs = stats.seconds || 0;
    var speedPct = secs <= 240 ? 1 : secs <= 420 ? 0.85 : secs <= 700 ? 0.65 : secs <= 1100 ? 0.45 : 0.25;
    var overall = (logicPct + speedPct + stats.dignity / 100) / 3;
    var mins = Math.floor(secs / 60), rem = ('0' + (secs % 60)).slice(-2);
    var bands = overall >= 0.78 ? [
      'the court begrudges you a nod. do not frame it.',
      'competent counsel. the tuna remains unimpressed.'
    ] : overall >= 0.5 ? [
      'justice was served. medium rare.',
      'the court has seen worse. it keeps receipts though.'
    ] : [
      'the court rules against you and files the paperwork slowly, out of spite.',
      'counsel, the cat has seen yarn argue better.'
    ];
    FPS_Story.reportCard({
      title: win ? 'THE FELINE COURT RULES: CASE CLOSED' :
        (fled ? 'COUNSEL FLED. JUDGMENT RESERVED.' : 'THE FELINE COURT RULES: GUILTY'),
      summary: FPS_Story.pickVaried('ssVerdict', bands),
      buttonLabel: 'RETURN TO COURT',
      stats: [
        { label: 'Logic (accuracy)', value: Math.round(logicPct * 100) + '%', grade: gradeOf(logicPct) },
        { label: 'Speed', value: mins + ':' + rem, grade: gradeOf(speedPct) },
        { label: 'Dignity', value: stats.dignity + '/100', grade: gradeOf(stats.dignity / 100) }
      ]
    });
  }
});

// ---------- Boot ----------
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-root',
  width: W,
  height: H,
  backgroundColor: '#1a1423',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [MenuScene, GameScene, EndScene]
});





