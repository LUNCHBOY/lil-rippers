// Each group of tasks can be done in any order. Only the current group is offered.
// A talk target is a moving neighbour. Fixed targets are [x, floor height, z].
const jobs = {
  n1: {
    ask: ['Two sweets for the kids!', 'One each for Sota and Mio.'],
    thanks: ['Both bags delivered?', 'You saved my afternoon!'],
    stages: [[
      { key: 'sota', talk: 'n7', hint: 'Sota', words: 'Give sweet', reply: ['From Fumi? Thanks!', 'I got the lemon one!'] },
      { key: 'mio', talk: 'n8', hint: 'Mio', words: 'Give sweet', reply: ['A plum sweet!', 'My favorite. Thanks!'] },
    ]],
    hint: tasks => 'Give sweets to ' + tasks.map(t => t.hint).join(' and '),
  },
  n2: {
    ask: ['Lost my wooden top.', 'Try the upstairs deck.'],
    thanks: ['Still spins like new!', 'I carved it when I was ten.'],
    stages: [[{ key: 'top', at: [9.5, 2.9, 4.5], words: 'Pick up top', hint: 'Find the top on the upper deck' }]],
  },
  n3: {
    ask: ['Who ordered fish cakes?', 'Check the board by the bowl.'],
    thanks: ['Ren got his lunch!', 'I can close up now.'],
    stages: [
      [{ key: 'order', at: [3.6, 0, -6.1], words: 'Read order', hint: 'Check the board by the bowl' }],
      [{ key: 'lunch', talk: 'n6', words: 'Give cakes', hint: 'Bring fish cakes to Ren', reply: ['My fish cakes!', 'Tell Goro they’re perfect.'] }],
    ],
  },
  n4: {
    ask: ['The wind blew my piles apart.', 'Sweep up three leaf piles?'],
    thanks: ['All tidy again!', 'Just in time for opening.'],
    stages: [[
      { key: 'leavesBath', at: [3.9, 0, -19], hint: 'bathhouse' },
      { key: 'leavesHall', at: [9.6, 0, -6.9], hint: 'hall' },
      { key: 'leavesTree', at: [9.4, 0, -1.5], hint: 'tree' },
    ].map(t => ({ ...t, words: 'Sweep leaves' }))],
    hint: tasks => 'Sweep ' + (3 - tasks.length) + '/3 · ' + tasks[0].hint,
  },
  n5: {
    ask: ['My ferns are thirsty.', 'Fill this can at the bathhouse.'],
    thanks: ['Look at those leaves!', 'They’ve perked right up.'],
    stages: [
      [{ key: 'fill', at: [5.2, 0, -19.4], words: 'Fill can', hint: 'Fill the can at the bathhouse' }],
      [
        { key: 'fernNorth', at: [5.05, 0, -9.75], words: 'Water fern', hint: 'Water the fern by the hall' },
        { key: 'fernSouth', at: [3.4, 0, 0.75], words: 'Water fern', hint: 'Water the fern near the shop' },
      ],
    ],
    hint: tasks => tasks.length === 2 ? 'Water both ferns' : tasks[0].hint,
  },
};

export function quest(city, who) {
  if (!Object.hasOwn(jobs, who)) return null;
  const job = jobs[who], log = city?.quests || [];
  const started = log.includes(who), done = log.includes(who + '-done');
  const tasks = started && !done ? job.stages.map(group => group.filter(t => !log.includes(t.key))).find(group => group.length) || [] : [];
  const ready = started && !done && !tasks.length;
  const hint = done ? 'Helped' : !started ? 'Ask how to help' : ready ? 'Report back' : job.hint?.(tasks) || tasks[0].hint;
  return { started, done, ready, hint, tasks };
}

export function help(city, action) {
  for (const [who, job] of Object.entries(jobs)) {
    const q = quest(city, who);
    if (q.done) continue;
    if (who === action) {
      if (q.started && !q.ready) return { lines: [q.hint], changed: false };
      (city.quests ||= []).push(q.ready ? who + '-done' : who);
      return { changed: true, lines: q.ready ? job.thanks : job.ask, finished: q.ready, who };
    }
    const task = q.tasks.find(t => (t.talk || t.key) === action);
    if (task) {
      city.quests.push(task.key);
      return { changed: true, lines: task.reply, who };
    }
  }
  return null;
}
