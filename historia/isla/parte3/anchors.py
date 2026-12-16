import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], silba=w(6, "vigila"), pozo=w(7, "pozo"), fogata=w(8, "fogata"), balde=w(9, "balde"), sube=w(9, "sube"), grita=w(10, "grita"), machete=w(11, "machete"), optA=w(13, "negocias"), optB=w(13, "o"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
