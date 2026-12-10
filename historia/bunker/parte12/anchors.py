import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], lanza=w(5, "lanza"), atrapa=w(6, "atrapa"), brilla=w(7, "brilla"), grita=w(8, "grita"), baja=w(10, "baja"), lanza2=w(11, "lanza"), ruge=w(12, "ruge"), optA=w(13, "corres"), optB=w(13, "tiras"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
