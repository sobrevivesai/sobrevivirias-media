import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], corre=w(3, "corres"), llega=w(4, "llegas"), trepa=w(5, "trepas"), sube=w(5, "empieza"), borde=w(7, "borde"), llama=w(8, "llamas"),
         quieta=w(9, "quieta"), ojos=w(10, "brillan"), voltea=w(10, "vuelta"), dice=w(11, "dice"), optA=w(12, "saltas"), optB=w(12, "quedas"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
