# Ghost keyboard

A text box that shows a faded guess of what you are about to type. Press **Tab** to keep it.

![The typed words "Thank you for yo" followed by the faded guess "ur message."](example.png)

Run it from the repository root, then open http://localhost:8000

    python3 -m http.server 8000 --directory ghost-keyboard

Guesses come from the text on the page, a small starting cache (`seed.js`) and what you have
kept before. Each kept guess has a whole-number counter, saved in the browser. There is no
cloud or AI model behind it.

Tests: `node --test ghost-keyboard/ghost.test.js`
