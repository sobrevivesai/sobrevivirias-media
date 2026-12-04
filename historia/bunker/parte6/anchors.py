import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], arranca=w(3, "arrancas"), aprieta=w(3, "aprietas"), empuja=w(4, "empujas"), traba=w(4, "trabarlo"),
         detiene=w(5, "detiene"), tiembla=w(6, "tiembla"), susurra=w(7, "susurra"), soy=w(8, "soy"), frio=w(8, "frío"), v1=P[8]["t1"],
         vacia=w(10, "vacía"), push=w(11, "empuja"), corre=w(11, "corre"), optA=w(12, "huyes"), optB=w(12, "aguantas"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
