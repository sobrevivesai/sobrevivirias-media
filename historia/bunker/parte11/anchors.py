import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], suelta=w(2, "sueltas"), grita=w(3, "grita"), salta=w(4, "salta"), corre=w(5, "corres"), aterriza=w(6, "aterrizas"), espera=w(8, "espera"), palpa=w(9, "palpas"), alza=w(10, "alza"), baja=w(11, "baja"), sonrie=w(11, "sonríe"), optA=w(12, "arrebatas"), optB=w(12, "vuelves"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
