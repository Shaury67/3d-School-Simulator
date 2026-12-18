import { episode } from './bell';
import type { Mission } from './progression';
import { isShot, isRace } from './activities';

export function activity(m: Mission) {
  const story = episode(m.id);
  if (story) return story.game;
  if (isShot(m.id)) return 'flick';
  if (isRace(m.id)) return 'race';
  if (m.kind === 'reach') return 'sneak';
  if (m.kind === 'chase') return 'tag';
  if (m.kind === 'secret') return 'lock';
  if ([1, 11, 16, 26, 32, 36, 49, 52].includes(m.id)) return 'echo';
  if ([4, 28, 57, 59].includes(m.id)) return 'spell';
  if ([5, 9, 24, 35, 56].includes(m.id)) return 'mix';
  if ([10, 12, 29, 34, 37, 54, 60].includes(m.id)) return 'circuit';
  if ([3, 14, 17, 25, 33, 40, 43, 45, 51].includes(m.id)) return 'pairs';
  if ([7, 21, 22, 47].includes(m.id)) return 'order';
  return 'quiz';
}

const random = (count: number) => Math.floor(Math.random() * count);
function shuffle<T>(source: T[]) {
  const a = source.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// Each connection has a bit. Clockwise order N, E, S, W.
export const wires = ['', '╵', '╶', '└', '╷', '│', '┌', '├', '╴', '┘', '─', '┴', '┐', '┤', '┬', '┼'];
export const rotate = (mask: number) => ((mask << 1) & 15) | (mask >> 3);
export function powered(tiles: number[]) {
  const lit = new Set([0]);
  for (const i of lit) {
    for (const [d, step] of [-3, 1, 3, -1].entries()) {
      if ((d === 1 && i % 3 === 2) || (d === 3 && i % 3 === 0)) continue;
      const next = i + step;
      if (tiles[i]! & (1 << d) && (tiles[next] ?? 0) & (1 << ((d + 2) % 4))) lit.add(next);
    }
  }
  return lit;
}
export const circuits = [
  [2, 10, 12, 6, 10, 9, 3, 10, 8],
  [4, 6, 12, 5, 5, 5, 3, 9, 1],
  [6, 10, 12, 3, 12, 5, 2, 9, 1],
  [6, 12, 4, 5, 3, 9, 3, 10, 8],
];

type Card = [question: string, answer: string, other: string, other: string, hint: string];
export const questions: Record<number, Card[]> = {
  13: [
    [
      'The bell rings every 15 minutes from 9:00. When is the fourth ring, counting 9:00?',
      '9:45',
      '10:00',
      '9:30',
      'Four rings have three gaps.',
    ],
    [
      'The pass reads 2, 6, 12, 20, … Which number comes next?',
      '30',
      '28',
      '32',
      'The jumps grow by two each time.',
    ],
    [
      'A mirror clock shows 3:20. What time should you stamp?',
      '8:40',
      '9:40',
      '8:20',
      'Reflect the hands around 12 and 6.',
    ],
  ],
  20: [
    [
      'The gnome wears a hat every third day, starting Monday. Next hat day?',
      'Thursday',
      'Wednesday',
      'Friday',
      'Count three days after Monday.',
    ],
    ['What has a crown and rings but never wears a hat?', 'A tree', 'A shoe', 'A spoon', 'Look inside a trunk.'],
    [
      'Four gnomes high-five each other once per pair. How many high-fives?',
      '6',
      '8',
      '12',
      'Count each pair just once.',
    ],
  ],
  48: [
    [
      'Why did the maths book visit the counsellor?',
      'Too many problems',
      'It felt square',
      'It lost its ruler',
      'What do you solve in class?',
    ],
    [
      'Why did the music teacher need a ladder?',
      'To reach high notes',
      'To conduct traffic',
      'To beat the drum',
      'Think about pitch.',
    ],
    [
      'What does a cloud wear under its raincoat?',
      'Thunderwear',
      'A foghorn',
      'A sunbeam',
      'Think of the sound after lightning.',
    ],
    [
      'Why did the student eat their homework?',
      'It was a piece of cake',
      'To digest the lesson',
      'They ran out of paper',
      'The teacher said the work would be easy.',
    ],
  ],
  53: [
    [
      'You overtake the runner in second place. Where are you now?',
      'Second',
      'First',
      'Third',
      'You take their place.',
    ],
    [
      'Five printers make five posters in five minutes. How long for ten printers to make ten?',
      '5 minutes',
      '10 minutes',
      '1 minute',
      'Each printer works on its own poster.',
    ],
    [
      'A bat and ball cost ₹110 together. The bat costs ₹100 more. How much is the ball?',
      '₹5',
      '₹10',
      '₹55',
      'Subtract the difference and split the rest.',
    ],
    [
      'Which is heavier, a kilo of chalk or a kilo of feathers?',
      'Same weight',
      'Chalk',
      'Feathers',
      'Ignore the size of the bag.',
    ],
    [
      'A pond doubles its lily pads daily. It is full on day 20. When was it half full?',
      'Day 19',
      'Day 10',
      'Day 18',
      'Work back one doubling.',
    ],
  ],
  55: [
    [
      'Which planet takes longer to spin once than to orbit the Sun?',
      'Venus',
      'Earth',
      'Mars',
      'The second planet spins very slowly.',
    ],
    [
      'A scarf weighs 6 N on Earth. Roughly what would it weigh on the Moon?',
      '1 N',
      '6 N',
      '36 N',
      'Moon gravity is about one sixth of Earth’s.',
    ],
    [
      'What makes a meteor shower light up our sky?',
      'Dust entering the air',
      'Stars colliding',
      'Lunar lightning',
      'Think tiny pieces of a comet.',
    ],
    [
      'Which direction does a comet’s ion tail point?',
      'Away from the Sun',
      'Along its orbit',
      'Toward the Sun',
      'The solar wind pushes it outward.',
    ],
  ],
};

const words: Record<number, [string, string]> = {
  66: ['ENCORE', 'What the crowd shouts for another song'],
  4: ['PIZZA', 'Free slices for everyone!'],
  28: ['SNOW', 'Flakes in the forecast'],
  57: ['RECESS', 'The best part of school'],
  59: ['ROBOT', 'A dancer made of metal'],
};
const jobs: Record<number, [string, string, string, string]> = {
  62: ['Load reel', 'Thread film', 'Switch on', 'Press play'],
  7: ['Set ball', 'Step back', 'Run up', 'Kick'],
  21: ['Fold wings', 'Grab planes', 'Aim high', 'Release'],
  22: ['Big tray', 'Dinner plate', 'Saucer', 'Cup'],
  47: ['Tie flag', 'Pull rope', 'Secure rope', 'Salute'],
};
const decks: Record<number, string[]> = {
  63: ['🐰', '👻', '🎩', '🕶️'],
  3: ['📚', '📓', '📖', '✏️'],
  14: ['🥸', '👓', '🎩', '🤓'],
  17: ['🔖', '📘', '📕', '📗'],
  25: ['📋', '😂', '📝', '🤡'],
  33: ['🐯', '🦊', '🐼', '🐸'],
  40: ['⭐', '🌙', '☀️', '☁️'],
  43: ['🍎', '🥪', '🍙', '🍪'],
  45: ['🙂', '😎', '🤪', '😴'],
  51: ['🎨', '🖌️', '🖼️', '🦋'],
};
type Tone = (frequency: number, duration?: number, type?: OscillatorType, end?: number) => void;

// Each board owns its timers. Removing the modal cancels pending audio and input.
export function mountChallenge(root: HTMLElement, m: Mission, easy: boolean, tone: Tone, complete: () => void) {
  const mode = activity(m);
  root.className = 'puzzle ' + mode;
  root.innerHTML = '<div class="clue"></div><div class="pieces"></div><div class="feedback" role="status"></div>';
  const clue = root.querySelector<HTMLElement>('.clue')!;
  const pieces = root.querySelector<HTMLElement>('.pieces')!;
  const feedback = root.querySelector<HTMLElement>('.feedback')!;
  let busy = false,
    dead = false,
    job = 0;
  const delay = (fn: () => void, ms: number) => {
    window.clearTimeout(job);
    job = window.setTimeout(() => {
      if (!dead) fn();
    }, ms);
  };
  const say = (text: string, bad = false) => {
    feedback.textContent = text;
    feedback.classList.toggle('miss', bad);
    if (bad) tone(220, 0.16, 'triangle', 95);
  };
  const win = () => {
    busy = true;
    say(
      '✓  ' +
        ({ lock: 'Unlocked!', echo: 'Perfect rhythm!', circuit: 'Power on!', mix: 'Perfect mix!' }[
          mode as string
        ] ?? 'Nailed it!'),
    );
    tone(490, 0.23, 'triangle', 980);
    delay(complete, 440);
  };
  const grid = (cols: number, labels: string[]) => {
    pieces.style.setProperty('--cols', String(cols));
    pieces.innerHTML = labels.map((label, i) => '<button data-piece="' + i + '">' + label + '</button>').join('');
    return Array.from(pieces.querySelectorAll('button'));
  };
  let tap: (i: number) => void = () => {};
  pieces.onclick = (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!dead && !busy && button && !button.disabled) tap(Number(button.dataset.piece));
  };

  if (mode === 'deduce') {
    const times = ['8:05', '8:10', '8:15', '8:20', '8:25', '8:30'];
    const answer = 2;
    const earlier = 1 + random(2);
    clue.textContent =
      'Pike signed in at ' +
      times[answer - earlier] +
      '. The clock froze ' +
      earlier * 5 +
      ' minutes later. Which clock has the bell?';
    const buttons = grid(
      3,
      times.map((t) => '◷ ' + t),
    );
    say('Repair log · Each clock is five minutes apart');
    tap = (i) => {
      if (i === answer) {
        buttons[i]!.classList.add('lit');
        win();
      } else {
        buttons[i]!.disabled = true;
        say(i < answer ? 'Too early. Check the next clocks.' : 'Too late. Count back a few minutes.', true);
      }
    };
  } else if (mode === 'lock') {
    const icons = ['★', '●', '◆', '▲', '♥'];
    const count = m.id === 2 ? 3 : m.id === 50 ? 5 : 4;
    const linked = m.id !== 2;
    const target = Array.from({ length: count }, () => random(icons.length));
    const wheels = target.map((n) => (n + 1 + random(4)) % 5);
    clue.textContent = linked
      ? 'Linked picks · Solve left to right'
      : 'Star pick · Match each symbol above its dial';
    const buttons = grid(
      count,
      wheels.map((n, i) => '<small>' + icons[target[i]!] + '</small><b>' + icons[n] + '</b><span>↻</span>'),
    );
    say(linked ? 'Each pick also turns its neighbour on the right.' : 'Tap a dial to turn it one step.');
    tap = (i) => {
      for (let j = i; j <= Math.min(count - 1, i + Number(linked)); j++) {
        wheels[j] = (wheels[j]! + 1) % 5;
        const b = buttons[j]!;
        b.querySelector('b')!.textContent = icons[wheels[j]!]!;
        b.classList.toggle('lit', wheels[j] === target[j]);
      }
      tone(380 + i * 83, 0.075, 'square', 120);
      if (wheels.every((n, j) => n === target[j])) win();
    };
  } else if (mode === 'circuit') {
    const solution = circuits[random(circuits.length)]!;
    const tiles = solution.map((n) => {
      for (let i = random(4); i > 0; i--) n = rotate(n);
      return n;
    });
    if (powered(tiles).size === 9) tiles[0] = rotate(tiles[0]!);
    clue.textContent = 'Rotate the wires to light all nine tiles';
    const buttons = grid(
      3,
      tiles.map((n) => wires[n]!),
    );
    const paint = () => {
      const lit = powered(tiles);
      buttons.forEach((b, i) => {
        b.classList.toggle('lit', lit.has(i));
        b.textContent = wires[tiles[i]!]!;
      });
      say('Power starts at the top left  ·  ' + lit.size + ' / 9');
      if (lit.size === 9) win();
    };
    paint();
    tap = (i) => {
      tiles[i] = rotate(tiles[i]!);
      tone(350 + powered(tiles).size * 48, 0.12, 'triangle');
      paint();
    };
  } else if (mode === 'echo') {
    const labels = m.id === 1 ? ['✋', '🤜', '👏', '✌️'] : ['DO', 'MI', 'SOL', 'LA'];
    const buttons = grid(4, [...labels, '↻  Replay']);
    const sequence = Array.from({ length: Math.max(3, (m.id === 1 ? 3 : m.id < 30 ? 4 : 5) - Number(easy)) }, () =>
      random(4),
    );
    const key = (i: number) => {
      tone([330, 415, 494, 554][i]!, 0.32, 'triangle');
      buttons[i]!.animate([{ transform: 'scale(.9)', background: '#fff' }, { transform: 'scale(1)' }], {
        duration: 310,
      });
    };
    let progress = 0;
    function play(index = 0) {
      busy = true;
      progress = 0;
      clue.textContent = m.id === 1 ? 'Watch the secret handshake' : 'Listen to the riff';
      say('Watch  ·  ' + (index + 1) + ' / ' + sequence.length);
      key(sequence[index]!);
      delay(() => {
        if (index + 1 < sequence.length) play(index + 1);
        else {
          busy = false;
          clue.textContent = 'Your turn · Repeat the pattern';
          say('0 / ' + sequence.length);
        }
      }, 560);
    }
    busy = true;
    clue.textContent = 'Get ready…';
    delay(play, 460);
    tap = (i) => {
      if (i === 4) {
        play();
        return;
      }
      key(i);
      if (sequence[progress] !== i) {
        busy = true;
        say('Try again · Watch the same sequence', true);
        delay(play, 950);
        return;
      }
      progress++;
      say('★ '.repeat(progress) + ' · ' + progress + ' / ' + sequence.length);
      if (progress === sequence.length) win();
    };
  } else if (mode === 'pairs') {
    const deck = decks[m.id]!.slice(0, m.id < 20 || easy ? 3 : 4);
    const faces = shuffle([...deck, ...deck]);
    const buttons = grid(
      deck.length,
      faces.map(() => '?'),
    );
    let first = -1,
      left = deck.length;
    clue.textContent = 'Find the matching pairs';
    say(left + ' pairs left');
    tap = (i) => {
      const b = buttons[i]!;
      b.disabled = true;
      b.textContent = faces[i]!;
      tone(440, 0.08);
      if (first < 0) {
        first = i;
        return;
      }
      const other = buttons[first]!;
      if (faces[first] === faces[i]) {
        b.classList.add('lit');
        other.classList.add('lit');
        tone(880, 0.22, 'triangle');
        say(--left + ' pairs left');
        if (!left) win();
      } else {
        busy = true;
        delay(() => {
          other.disabled = b.disabled = false;
          other.textContent = b.textContent = '?';
          busy = false;
        }, 700);
      }
      first = -1;
    };
  } else if (mode === 'mix') {
    const unit = [2, 3, 5];
    const target = [7, 8, 11, 13, 14][[5, 9, 24, 35, 56].indexOf(m.id)]!;
    let amount = 0;
    clue.innerHTML = 'Fill to exactly ' + target + ' drops <div class="flask"><i></i></div>';
    grid(3, ['🫧 +2', '💧 +3', '✨ +5', '↺  Empty']);
    const update = () => {
      clue.querySelector('i')!.style.width = Math.min(100, (100 * amount) / target) + '%';
      const stuck = amount > target || amount === target - 1;
      say(amount + ' / ' + target + (stuck ? ' · Empty and remix!' : ' drops'), stuck);
      if (amount === target) win();
    };
    tap = (i) => {
      amount = i === 3 ? 0 : Math.min(target + 1, amount + unit[i]!);
      tone(190 + 20 * amount, 0.2, 'sine', 540 + amount * 30);
      update();
    };
    update();
  } else if (mode === 'spell' || mode === 'order') {
    const spell = mode === 'spell';
    const expected = spell ? [...words[m.id]![0]] : jobs[m.id]!;
    const labels = shuffle(expected);
    if (labels.join() === expected.join()) labels.push(labels.shift()!);
    const buttons = grid(spell ? Math.min(5, expected.length) : 2, labels);
    let progress = 0;
    clue.textContent = spell
      ? words[m.id]![1]
      : m.id === 22
        ? 'Build the stack from bottom to top'
        : 'Put the steps in order';
    const update = () => say(expected.map((v, i) => (i < progress ? v : '_')).join(spell ? ' ' : ' › '));
    update();
    tap = (i) => {
      if (labels[i] !== expected[progress]) {
        say('Try another ' + (spell ? 'letter' : 'step'), true);
        return;
      }
      tone(320 + progress * 90, 0.14, 'triangle');
      buttons[i]!.disabled = true;
      buttons[i]!.classList.add('lit');
      progress++;
      update();
      if (progress === expected.length) win();
    };
  } else {
    const cards = shuffle(questions[m.id]!);
    let round = 0;
    function ask() {
      const [q, a, b, c, hint] = cards[round]!;
      const options = shuffle([a, b, c]);
      clue.textContent = q;
      const buttons = grid(1, options);
      say('Question ' + (round + 1) + ' / 2');
      tap = (i) => {
        if (options[i] !== a) {
          buttons[i]!.disabled = true;
          say(hint, true);
          return;
        }
        buttons[i]!.classList.add('lit');
        if (++round === 2) {
          win();
          return;
        }
        tone(710, 0.18, 'triangle');
        busy = true;
        say('Correct!');
        delay(() => {
          busy = false;
          ask();
        }, 560);
      };
    }
    ask();
  }
  return () => {
    dead = true;
    window.clearTimeout(job);
    pieces.onclick = null;
  };
}
