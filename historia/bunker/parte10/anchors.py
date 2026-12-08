import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], corre=w(3, "corres"), grita=w(3, "grita"), salto=w(4, "saltas"), falla=w(5, "fallas"), atrapa=w(6, "atrapa"),
         tira=w(7, "tirón"), brillan=w(8, "brillan"), sonrie=w(9, "sonríe"), susurra=w(10, "susurra"), llave=w(11, "llave"), optA=w(12, "das"), optB=w(12, "huyes"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
