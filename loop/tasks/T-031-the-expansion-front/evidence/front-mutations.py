"""T-031 mutation record. Run from the worktree root: python3 loop/tasks/T-031-the-expansion-front/evidence/front-mutations.py
Each mutation changes one rule in src/core/front.mjs, runs the six front test files, and restores the file."""
import subprocess, re, shutil, datetime, platform, socket
path = 'src/core/front.mjs'
orig = open(path).read()
muts = [
    ("heap order inverted", "const before = (a, b) => keys[a] < keys[b] ||", "const before = (a, b) => keys[a] > keys[b] ||"),
    ("budget ignored", "if (front.credit + EPSILON < cost) break;", "/* mutated */"),
    ("loss zeroed", "const attacker = Math.ceil((defence * hexCost(terrain) * FRONT_LOSS_SHARE) / ratio);", "const attacker = 0;"),
    ("neighbours not joined on capture", "    for (const near of neighbors(tile.q, tile.r)) offer(state, front, playerId, near);\n    if (tile.q", "    if (tile.q"),
]
print('date', datetime.date.today().isoformat(), 'host', socket.gethostname(), platform.platform())
try:
    for name, a, b in muts:
        assert a in orig, name
        open(path, 'w').write(orig.replace(a, b, 1))
        r = subprocess.run('node --test tests/unit/front-*.test.mjs 2>&1', shell=True, capture_output=True, text=True).stdout
        fails = [l for l in r.splitlines() if l.startswith('not ok')]
        passed = re.search(r'# pass (\d+)', r).group(1)
        failed = re.search(r'# fail (\d+)', r).group(1)
        print(name + ': pass ' + passed + ' fail ' + failed)
        for f in fails: print('   ', f)
finally:
    open(path, 'w').write(orig)
