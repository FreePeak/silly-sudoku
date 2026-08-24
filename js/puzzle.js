// Procedural sudoku generator: fill diagonal boxes, solve via backtracking,
// store solution, then remove cells. Player entries are checked vs solution.
var Puzzle = (function () {
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function ok(board, r, c, v) {
    for (var i = 0; i < 9; i++) {
      if (board[r][i] === v || board[i][c] === v) return false;
      if (board[3 * Math.floor(r / 3) + Math.floor(i / 3)][3 * Math.floor(c / 3) + (i % 3)] === v) return false;
    }
    return true;
  }

  // Backtracking solver used both to complete the grid and to guarantee solvability.
  function solve(board) {
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        if (board[r][c] === 0) {
          var vals = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
          for (var k = 0; k < 9; k++) {
            if (ok(board, r, c, vals[k])) {
              board[r][c] = vals[k];
              if (solve(board)) return true;
              board[r][c] = 0;
            }
          }
          return false;
        }
      }
    }
    return true;
  }

  function generate(holes) {
    var b = [];
    for (var r = 0; r < 9; r++) { b.push([0, 0, 0, 0, 0, 0, 0, 0, 0]); }

    // Fill the three diagonal boxes with random valid permutations.
    [0, 3, 6].forEach(function (br) {
      var vals = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      var k = 0;
      for (var r = br; r < br + 3; r++) {
        for (var c = br; c < br + 3; c++) {
          b[r][c] = vals[k++];
        }
      }
    });

    solve(b); // full solution

    var solution = b.map(function (row) { return row.slice(); });

    // Remove cells; solution is stored so every puzzle is guaranteed solvable.
    var cells = shuffle([]);
    for (var i = 0; i < 81; i++) cells.push(i);
    shuffle(cells);
    var removed = 0;
    for (var j = 0; j < 81 && removed < holes; j++) {
      var idx = cells[j];
      var rr = Math.floor(idx / 9), cc = idx % 9;
      b[rr][cc] = 0;
      removed++;
    }

    return { board: b, solution: solution };
  }

  return { generate: generate };
})();
