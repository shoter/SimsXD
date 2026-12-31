// Everything Modry can do. An action is a list of steps performed in order.
//   at    object to walk to (omitted: right where he stands)
//   seat  which of the object's seats to take while doing it
//   anim  body animation, min = length in game minutes
//   gain  change of needs over the whole step, spread evenly
//   until stop early once this need is full
//   pay   money earned per minute

export const GROCERY_PRICE = 60;
export const GROCERY_PORTIONS = 8;

export const ACTIONS = {
  // Kitchen
  cook: {
    label: 'Cook a proper dinner', doing: 'Cooking dinner', on: ['stove', 'fridge'], food: 2,
    steps: [
      { at: 'fridge', anim: 'use', min: 4 },
      { at: 'stove', anim: 'cook', min: 28, gain: { fun: 5 } },
      { at: 'chair', seat: 'sit', anim: 'eat', min: 22, gain: { hunger: 80, fun: 6 } },
    ],
  },
  snack: {
    label: 'Make a sandwich', doing: 'Having a sandwich', on: 'fridge', food: 1,
    steps: [
      { at: 'fridge', anim: 'use', min: 6 },
      { at: 'chair', seat: 'sit', anim: 'eat', min: 12, gain: { hunger: 38 } },
    ],
  },
  raid: {
    label: 'Eat straight from the fridge', doing: 'Raiding the fridge', on: 'fridge', food: 1,
    steps: [{ at: 'fridge', anim: 'eat', min: 7, gain: { hunger: 26, fun: 4, hygiene: -4 } }],
  },
  coffee: {
    label: 'Make coffee', doing: 'Having coffee', on: 'coffee',
    steps: [
      { at: 'coffee', anim: 'use', min: 5 },
      { at: 'coffee', anim: 'drink', min: 8, gain: { energy: 16, bladder: -16, fun: 5 } },
    ],
  },
  water: {
    label: 'Drink a glass of water', doing: 'Drinking water', on: 'ksink',
    steps: [{ at: 'ksink', anim: 'drink', min: 4, gain: { hunger: 3, energy: 2, bladder: -6 } }],
  },

  // Bathroom
  toilet: {
    label: 'Use the toilet', doing: 'On the toilet', on: 'toilet',
    steps: [
      { at: 'toilet', seat: 'sit', anim: 'toilet', min: 9, gain: { bladder: 110 }, until: 'bladder' },
      { at: 'bsink', anim: 'use', min: 2, gain: { hygiene: 4 } },
    ],
  },
  shower: {
    label: 'Take a shower', doing: 'Showering', on: 'tub',
    steps: [{ at: 'tub', seat: 'shower', anim: 'shower', min: 18, gain: { hygiene: 100, energy: 3 }, until: 'hygiene' }],
  },
  bath: {
    label: 'Have a bubble bath', doing: 'In the bath', on: 'tub',
    steps: [{ at: 'tub', seat: 'bath', anim: 'bath', min: 45, gain: { hygiene: 105, fun: 22, energy: 5 } }],
  },
  teeth: {
    label: 'Brush teeth', doing: 'Brushing teeth', on: 'bsink',
    steps: [{ at: 'bsink', anim: 'teeth', min: 4, gain: { hygiene: 14 } }],
  },
  laundry: {
    label: 'Do the laundry', doing: 'Doing laundry', on: 'washer',
    steps: [{ at: 'washer', anim: 'use', min: 12, gain: { hygiene: 16, fun: -5 } }],
  },

  // Living room
  tv: {
    label: 'Watch TV', doing: 'Watching TV', on: ['tv', 'sofa'],
    steps: [{ at: 'sofa', seat: 'sit', anim: 'tv', min: 90, gain: { fun: 60, energy: 3 }, until: 'fun' }],
  },
  nap: {
    label: 'Take a nap', doing: 'Napping', on: 'sofa',
    steps: [{ at: 'sofa', seat: 'nap', anim: 'nap', min: 90, gain: { energy: 24 }, until: 'energy' }],
  },
  work: {
    label: 'Work remotely', doing: 'Working', on: ['desk', 'deskchair'], minEnergy: 15,
    steps: [{ at: 'deskchair', seat: 'sit', anim: 'type', min: 240, pay: 0.5, gain: { fun: -18, energy: -8 } }],
  },
  game: {
    label: 'Play a game', doing: 'Gaming', on: ['desk', 'deskchair'],
    steps: [{ at: 'deskchair', seat: 'sit', anim: 'game', min: 80, gain: { fun: 70, energy: -4 }, until: 'fun' }],
  },
  chat: {
    label: 'Chat online', doing: 'Chatting online', on: ['desk', 'deskchair'],
    steps: [{ at: 'deskchair', seat: 'sit', anim: 'type', min: 50, gain: { social: 45, fun: 10 }, until: 'social' }],
  },
  read: {
    label: 'Read a book', doing: 'Reading', on: 'shelf',
    steps: [
      { at: 'shelf', anim: 'use', min: 3 },
      { at: 'sofa', seat: 'sit', anim: 'read', min: 70, gain: { fun: 42 }, until: 'fun' },
    ],
  },
  plant: {
    label: 'Water and talk to it', doing: 'Talking to the monstera', on: 'plant',
    steps: [{ at: 'plant', anim: 'use', min: 10, gain: { fun: 8, social: 6 } }],
  },

  // Bedroom
  sleep: {
    label: 'Go to sleep', doing: 'Sleeping', on: 'bed',
    steps: [{ at: 'bed', seat: 'sleep', anim: 'sleep', min: 600, gain: { energy: 125 }, until: 'energy' }],
  },
  outfit: {
    label: 'Change into another blue shirt', doing: 'Changing', on: 'wardrobe', effect: 'outfit',
    steps: [{ at: 'wardrobe', anim: 'use', min: 5, gain: { hygiene: 4, fun: 3 } }],
  },
  pushups: {
    label: 'Do push-ups', doing: 'Doing push-ups', on: 'mat', minEnergy: 15,
    steps: [{ at: 'mat', seat: 'pushup', anim: 'pushup', min: 25, gain: { fun: 20, energy: -12, hygiene: -18, hunger: -6 } }],
  },

  // Corridor
  leave: {
    label: 'Go outside', doing: 'Trying the door', on: 'door', effect: 'locked',
    steps: [{ at: 'door', anim: 'use', min: 4 }],
  },
  unpack: {
    label: 'Bring the groceries in', doing: 'Unpacking groceries', on: 'door', effect: 'unpack', needs: 'bag',
    steps: [{ at: 'door', anim: 'use', min: 2 }, { at: 'fridge', anim: 'use', min: 6, carry: 'bag' }],
  },

  // On his own
  order: {
    label: `Order groceries (${GROCERY_PRICE} zł)`, doing: 'Ordering groceries', on: ['self', 'fridge'], effect: 'order', price: GROCERY_PRICE,
    steps: [{ anim: 'phone', min: 5 }],
  },
  call: {
    label: 'Call a friend', doing: 'On the phone', on: 'self',
    steps: [{ anim: 'phone', min: 40, gain: { social: 60, fun: 8 }, until: 'social' }],
  },
  dance: {
    label: 'Dance like nobody is watching', doing: 'Dancing', on: 'self', minEnergy: 10,
    steps: [{ anim: 'dance', min: 25, gain: { fun: 32, energy: -6, hygiene: -6 } }],
  },

  // Not in any menu except the puddle's
  mop: {
    label: 'Mop it up', doing: 'Mopping', on: 'puddle', effect: 'mop', needs: 'puddle',
    steps: [{ at: 'puddle', anim: 'mop', min: 10, gain: { fun: -4 } }],
  },
  passout: { label: 'Pass out', doing: 'Passed out', steps: [{ anim: 'floor', min: 150, gain: { energy: 35 } }] },
  goto: { label: 'Go here', doing: 'Walking', steps: [] },
};
for (const [id, a] of Object.entries(ACTIONS)) a.id = id;

export const actionsFor = (objectId) =>
  Object.values(ACTIONS).filter((a) => [a.on].flat().includes(objectId));
