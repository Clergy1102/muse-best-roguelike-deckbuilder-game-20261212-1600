// Seeded random + branching sea map generation for THE LAST BEACON.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Columns left→right: start, five sea columns, final boss.
// Every node links to 1–2 nodes in the next column; the boss is
// reachable from every column, so a run can always be finished.
export function generateMap(rng) {
  const columns = [[{ type: "start" }]];
  const plan = [
    ["battle", "battle", "event"],
    ["battle", "rest", "battle"],
    ["elite", "battle", "treasure"],
    ["battle", "event", "rest"],
    ["elite", "battle", "battle"],
  ];
  for (const col of plan) columns.push(shuffle(col, rng).map((type) => ({ type })));
  columns.push([{ type: "boss" }]);

  const nodes = [];
  columns.forEach((col, x) => {
    col.forEach((node, y) => {
      node.id = nodes.length;
      node.col = x;
      node.row = y;
      node.rows = col.length;
      node.next = [];
      node.done = x === 0;
      nodes.push(node);
    });
  });
  const byCol = (x) => nodes.filter((n) => n.col === x);
  for (let x = 0; x < columns.length - 1; x++) {
    for (const node of byCol(x)) {
      const targets = byCol(x + 1);
      const near = targets.filter(
        (t) => Math.abs(t.row / Math.max(1, t.rows - 1) - node.row / Math.max(1, node.rows - 1)) < 0.75,
      );
      const pool = near.length ? near : targets;
      node.next.push(pool[Math.floor(rng() * pool.length)].id);
      if (rng() < 0.55 && pool.length > 1) {
        const extra = pool[Math.floor(rng() * pool.length)].id;
        if (!node.next.includes(extra)) node.next.push(extra);
      }
    }
    // Guarantee every node in the next column has an incoming route.
    for (const target of byCol(x + 1)) {
      if (!byCol(x).some((n) => n.next.includes(target.id))) {
        const from = byCol(x)[Math.floor(rng() * byCol(x).length)];
        from.next.push(target.id);
      }
    }
  }
  return nodes;
}

export function validatePath(nodes) {
  const boss = nodes.find((n) => n.type === "boss");
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) {
    const node = nodes[queue.shift()];
    for (const id of node.next) {
      if (!seen.has(id)) { seen.add(id); queue.push(id); }
    }
  }
  return seen.has(boss.id);
}
