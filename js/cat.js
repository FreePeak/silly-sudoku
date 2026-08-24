// Procedurally drawn snarky cat judge. No images: pure Phaser Graphics.
// Moods redraw eyes/mouth; body is drawn once per mood via draw().
var Cat = (function () {
  function Cat(scene, x, y) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.mood = 'idle'; // idle | angry | disappointed | happy | smug
    this.g = scene.add.graphics();
    this.tailPhase = 0;
    this.draw();
  }

  Cat.prototype.setMood = function (mood) {
    this.mood = mood;
    this.draw();
  };

  // Squash-stretch bounce.
  Cat.prototype.bounce = function (scale) {
    var s = scale || 1.15;
    var self = this;
    this.scene.tweens.killTweensOf(self.g);
    self.g.setScale(1);
    self.scene.tweens.add({
      targets: self.g,
      scaleX: s,
      scaleY: 1 / s,
      duration: 90,
      yoyo: true,
      ease: 'Sine.InOut'
    });
  };

  Cat.prototype.update = function (delta) {
    this.tailPhase += delta * 0.004;
  };

  Cat.prototype.draw = function () {
    var g = this.g;
    var x = this.x, y = this.y;
    g.clear();

    // Tail (wiggles with time).
    g.lineStyle(10, 0x3d3450, 1);
    g.beginPath();
    g.moveTo(x + 52, y + 40);
    var wag = Math.sin(this.tailPhase) * 18;
    g.lineTo(x + 78, y + 20 + wag);
    g.lineTo(x + 92, y - 8 + wag);
    g.strokePath();

    // Body.
    g.fillStyle(0x4c4162, 1);
    g.fillEllipse(x, y + 34, 110, 84);
    // Belly patch.
    g.fillStyle(0xd9cfbf, 1);
    g.fillEllipse(x, y + 46, 58, 44);

    // Ears (before head so head overlaps base).
    g.fillStyle(0x5a4e73, 1);
    g.fillTriangle(x - 38, y - 26, x - 22, y - 62, x - 6, y - 28);
    g.fillTriangle(x + 6, y - 28, x + 22, y - 62, x + 38, y - 26);
    g.fillStyle(0xc98a9b, 1);
    g.fillTriangle(x - 32, y - 30, x - 22, y - 54, x - 12, y - 31);
    g.fillTriangle(x + 12, y - 31, x + 22, y - 54, x + 32, y - 30);

    // Head.
    g.fillStyle(0x5a4e73, 1);
    g.fillCircle(x, y, 42);

    // Judge wig (absurd powdered judge wig).
    g.fillStyle(0xece5da, 1);
    for (var i = -2; i <= 2; i++) {
      g.fillCircle(x + i * 17, y - 36, 11);
    }

    // Eyes by mood.
    g.lineStyle(3, 0x241f30, 1);
    if (this.mood === 'angry') {
      g.fillStyle(0xffd23f, 1);
      g.fillCircle(x - 15, y - 6, 9);
      g.fillCircle(x + 15, y - 6, 9);
      g.fillStyle(0x241f30, 1);
      g.fillCircle(x - 15, y - 6, 3.5);
      g.fillCircle(x + 15, y - 6, 3.5);
      // Angry brows.
      g.lineStyle(4, 0x241f30, 1);
      g.beginPath(); g.moveTo(x - 25, y - 20); g.lineTo(x - 7, y - 13); g.strokePath();
      g.beginPath(); g.moveTo(x + 25, y - 20); g.lineTo(x + 7, y - 13); g.strokePath();
    } else if (this.mood === 'happy') {
      g.lineStyle(4, 0x241f30, 1);
      g.beginPath(); g.arc(x - 15, y - 4, 8, Math.PI, 0, false); g.strokePath();
      g.beginPath(); g.arc(x + 15, y - 4, 8, Math.PI, 0, false); g.strokePath();
    } else if (this.mood === 'disappointed') {
      g.fillStyle(0xffffff, 1);
      g.fillCircle(x - 15, y - 6, 8);
      g.fillCircle(x + 15, y - 6, 8);
      g.fillStyle(0x241f30, 1);
      g.fillCircle(x - 15, y - 2, 3); // looking down
      g.fillCircle(x + 15, y - 2, 3);
      g.lineStyle(3, 0x241f30, 1);
      g.beginPath(); g.moveTo(x - 23, y - 18); g.lineTo(x - 7, y - 16); g.strokePath();
      g.beginPath(); g.moveTo(x + 23, y - 18); g.lineTo(x + 7, y - 16); g.strokePath();
    } else if (this.mood === 'smug') {
      g.fillStyle(0xffd23f, 1);
      g.fillEllipse(x - 15, y - 6, 14, 8);
      g.fillEllipse(x + 15, y - 6, 14, 8);
      g.fillStyle(0x241f30, 1);
      g.fillCircle(x - 13, y - 6, 3);
      g.fillCircle(x + 13, y - 6, 3);
    } else { // idle
      g.fillStyle(0xffd23f, 1);
      g.fillCircle(x - 15, y - 6, 8.5);
      g.fillCircle(x + 15, y - 6, 8.5);
      g.fillStyle(0x241f30, 1);
      g.fillCircle(x - 15, y - 6, 3.5);
      g.fillCircle(x + 15, y - 6, 3.5);
    }

    // Nose and mouth by mood.
    g.fillStyle(0xc98a9b, 1);
    g.fillTriangle(x - 5, y + 8, x + 5, y + 8, x, y + 14);
    g.lineStyle(3, 0x241f30, 1);
    if (this.mood === 'angry') {
      g.beginPath(); g.arc(x - 8, y + 26, 7, Math.PI * 1.15, Math.PI * 1.95, false); g.strokePath();
      g.beginPath(); g.arc(x + 8, y + 26, 7, Math.PI * 1.05, Math.PI * 1.85, false); g.strokePath();
    } else if (this.mood === 'happy') {
      g.beginPath(); g.arc(x, y + 16, 9, 0.15 * Math.PI, 0.85 * Math.PI, false); g.strokePath();
    } else {
      g.beginPath(); g.moveTo(x - 8, y + 19); g.lineTo(x, y + 16); g.lineTo(x + 8, y + 19); g.strokePath();
    }

    // Whiskers.
    g.lineStyle(2, 0xd9cfbf, 1);
    [[-1, 12], [-1, 20], [1, 12], [1, 20]].forEach(function (w) {
      g.beginPath();
      g.moveTo(x + w[0] * 26, y + w[1]);
      g.lineTo(x + w[0] * 56, y + w[1] - 6);
      g.strokePath();
    });
  };

  return Cat;
})();
