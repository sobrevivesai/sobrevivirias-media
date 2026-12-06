import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], golpe=w(3, "apartas"), salta=w(11, "salta"), sale=w(7, "sale"), arrod=w(7, "arrodilla"),
         acar=w(8, "acaricia"), alza=w(9, "alza"), susurra=w(10, "susurra"), optA=w(12, "corres"), optB=w(12, "escondes"), cielo=w(4, "cielo"), corres=w(5, "corres"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
