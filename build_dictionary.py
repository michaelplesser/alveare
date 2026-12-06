#!/usr/bin/env python3
"""Rebuild words.js (and puzzles.js, only if it does not exist yet).

Usage: build_dictionary.py PAROLEITALIANE_DIR LIBREOFFICE_IT_DIR FREQUENCY_IT_FULL OUT_DIR
Needs the system hunspell library (libhunspell).
"""
import ctypes, ctypes.util, json, os, random, re, sys, unicodedata
from collections import defaultdict

PAROLE, HUN, FREQ, OUT = sys.argv[1:5]
MIN_COMMON = 60          # subtitle occurrences needed to count as a "main" word
LO, HI = 25, 70          # allowed number of main words per puzzle

lib = ctypes.CDLL(ctypes.util.find_library("hunspell") or "libhunspell-1.7.so.0")
lib.Hunspell_create.restype = ctypes.c_void_p
lib.Hunspell_create.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
lib.Hunspell_spell.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
H = lib.Hunspell_create(f"{HUN}/it_IT.aff".encode(), f"{HUN}/it_IT.dic".encode())
valid = lambda w: lib.Hunspell_spell(H, w.encode()) != 0

def norm(w):
    return "".join(c for c in unicodedata.normalize("NFD", w) if not unicodedata.combining(c))

OK = re.compile(r"^[a-zàèéìòù]{4,19}$")
def usable(w):
    if not OK.match(w):
        return False
    n = norm(w)
    return len(set(n)) <= 7 and not set(n) & set("jkwxy")

def read(path):
    with open(path, encoding="utf-8") as f:
        return [l.strip() for l in f if l.strip()]

freq = {}
for line in read(FREQ):
    p = line.split()
    if len(p) == 2:
        freq[p[0]] = int(p[1])

cands = set()
reliable = set()          # curated lists, used to vet pangrams
for name in ("60000_parole_italiane", "280000_parole_italiane"):
    reliable.update(norm(w) for w in read(f"{PAROLE}/paroleitaliane/{name}.txt"))
for name in ("280000_parole_italiane", "660000_parole_italiane"):
    cands.update(read(f"{PAROLE}/paroleitaliane/{name}.txt"))
cands.update(w for w, c in freq.items() if c >= 5)

# Slurs are removed from the game altogether. Ordinary swearing is allowed.
SLUR_STEMS = ("negr", "froci", "ricchion", "culatton", "finocchion", "mongoloid", "zingaracc", "handicappat")
SLUR_WORDS = set("terrone terroni terrona".split())
KEEP = ("negroni", "negromant")
# Swear words that always count as main words.
VULGAR = """cazzo cazzi cazzata cazzate cazzone cazzoni cazzuto incazzare incazzato incazzata incazzati
 stronzo stronza stronzi stronze stronzata stronzate merda merde merdoso merdata coglione coglioni
 coglionata fottere fottuto fottuta fottuti puttana puttane puttanata troia troie zoccola mignotta
 minchia minchiata figa fighe figata culo scopare scopata pompino sborra sborrare vaffanculo fanculo
 inculare inculata""".split()
# Bestemmie, written as one word. Accepted as bonus words, never required.
BESTEMMIE = """diocane diocan porcodio porcoddio dioporco diomaiale diobestia dioboia dioladro diomerda
 diocanaglia diocristo diobrutto diosomaro dioschifoso porcocristo cristodio madonnaladra madonnaboia madonnacane madonnamaiala""".split()
# Foreign words that are common in film subtitles: accepted, but never required.
FOREIGN = set("stonehenge bear touche beer show book cool baby boss club star team tour shop love hello okay".split())

def slur(n):
    if n.startswith(KEEP):
        return False
    return n in SLUR_WORDS or n.startswith(SLUR_STEMS)

forms = defaultdict(list)   # unaccented key -> [accented spellings]
for w in cands:
    if usable(w) and valid(w) and not slur(norm(w)):
        forms[norm(w)].append(w)

common, extra = [], []
for key, vs in forms.items():
    vs.sort(key=lambda v: (-freq.get(v, 0), v))
    total = sum(freq.get(v, 0) for v in vs)
    main = total >= MIN_COMMON and norm(vs[0])[-1] in "aeiou" and key not in FOREIGN
    (common if main else extra).append(vs[0])
bestemmie = [w for w in BESTEMMIE if usable(w)]
swears = [w for w in VULGAR if usable(w)]
common = sorted((set(common) - set(bestemmie)) | set(swears), key=norm)
extra = sorted((set(extra) - set(common)) | set(bestemmie), key=norm)

def mask(w):
    m = 0
    for c in set(norm(w)):
        m |= 1 << (ord(c) - 97)
    return m

by_mask = defaultdict(list)
for w in common:
    by_mask[mask(w)].append(w)

QBIT, UBIT = 1 << 16, 1 << 20
options = []
for full, pans in by_mask.items():
    if bin(full).count("1") != 7 or (full & QBIT and not full & UBIT):
        continue
    best = sum(freq.get(p, 0) for p in pans if norm(p) in reliable)
    if best < 150:          # at least one reasonably familiar pangram
        continue
    subs, s = [], full
    while s:
        if s in by_mask:
            subs.append(s)
        s = (s - 1) & full
    centers = []
    for i in range(26):
        b = 1 << i
        if full & b:
            n = sum(len(by_mask[s]) for s in subs if s & b)
            if LO <= n <= HI:
                centers.append((chr(97 + i), n))
    if centers:
        options.append((full, centers))

rng = random.Random(2026)
rng.shuffle(options)
puzzles, use = [], defaultdict(int)
for full, centers in options:
    # favour the least-used centre letter, so the daily letter varies
    c = min(centers, key=lambda x: (use[x[0]], rng.random()))[0]
    use[c] += 1
    outer = [chr(97 + i) for i in range(26) if full >> i & 1 and chr(97 + i) != c]
    puzzles.append(c + "".join(outer))

# spread equal centre letters apart
pools = defaultdict(list)
for p in puzzles:
    pools[p[0]].append(p)
ordered, last = [], []
while any(pools.values()) and len(ordered) < 1100:
    keys = [k for k in pools if pools[k] and k not in last[-3:]] or [k for k in pools if pools[k]]
    k = rng.choices(keys, weights=[len(pools[k]) for k in keys])[0]
    p = pools[k].pop()
    # avoid sets that share 6+ letters with a recent puzzle
    if any(len(set(p) & set(q)) >= 6 for q in ordered[-10:]):
        continue
    ordered.append(p); last.append(k)

# Special puzzles: one per set of seven letters spelled by a bestemmia, so that it is a panagram.
specials, seen = [], set()
for b in bestemmie:
    full = mask(b)
    if bin(full).count("1") != 7 or full in seen:
        continue
    seen.add(full)
    letters = sorted(set(b))
    count = {c: sum(1 for m, ws in by_mask.items() if not m & ~full and m & (1 << (ord(c) - 97)) for _ in ws)
             for c in letters}
    c = min(letters, key=lambda x: (abs(count[x] - 45), x))      # aim for about 45 words
    specials.append(c + "".join(x for x in letters if x != c))
    print("special", len(specials), specials[-1], b, count[c])

header = "/* Generated by tools/build_dictionary.py - see crediti.txt for sources and licences. */\n"
with open(f"{OUT}/words.js", "w", encoding="utf-8") as f:
    f.write(header)
    f.write("window.PAROLE_COMUNI=" + json.dumps(" ".join(common), ensure_ascii=False) + ";\n")
    f.write("window.PAROLE_EXTRA=" + json.dumps(" ".join(extra), ensure_ascii=False) + ";\n")
    f.write("window.PAROLE_BESTEMMIE=" + json.dumps(" ".join(bestemmie)) + ";\n")
    f.write("window.SPECIALI=" + json.dumps(specials) + ";\n")
# Keep an existing schedule, so that rebuilding the words never changes past or current puzzles.
if not os.path.exists(f"{OUT}/puzzles.js"):
    with open(f"{OUT}/puzzles.js", "w") as f:
        f.write(header + "window.PUZZLES=" + json.dumps(ordered) + ";\n")
print("common", len(common), "extra", len(extra), "options", len(options), "puzzles", len(ordered))
print({k: v for k, v in sorted(use.items())})
