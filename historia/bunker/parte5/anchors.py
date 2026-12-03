import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], smile=w(4, "sonreír"), climb=w(6, "baja"), quiet=w(7, "silencio"), stop=w(8, "detiene"), scrape=w(10, "raspa"), afuera=w(10, "afuera"), ojos=w(11, "ojos"),
         optA=w(12, "tapas"), optB=w(12, "abres"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
