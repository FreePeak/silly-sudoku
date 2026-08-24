// Snark line banks. The required roast plus at least 8 more.
var Lines = {
  roasts: [
    'even toaster solved this row',
    'bold strategy: being wrong',
    'my goldfish found that cell faster',
    'that number is crying now',
    'I have seen yarn make better choices',
    'did you close your eyes for that one',
    'a pigeon could brute-force this',
    'somewhere, a sudoku weeps',
    'impressive. wrong, but impressive',
    'your logic has fleas',
    'nine numbers. you had one job. nine.',
    'I will pretend I did not see that'
  ],
  hintMocks: [
    'needing help? adorable',
    'hint used. dignity sold separately',
    'the great solver wants training wheels',
    'should I chew the numbers for you too'
  ],
  praises: [
    'acceptable',
    'barely competent',
    'fine, I guess',
    'do not let it go to your head',
    'a lucky guess, surely'
  ],
  winLines: [
    'fine. you may pet me. once.',
    'solved it before dinner. barely a compliment.',
    'I was not watching. I was napping. obviously.'
  ],
  loseLines: [
    'judgment complete. verdict: hopeless.',
    'my meter is full and so is my contempt',
    'even the lint in my paw solves faster'
  ],
  pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; }
};
