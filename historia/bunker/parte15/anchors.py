import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], desatas=w(2, "desat"), ella=w(7, "ella"), golpe=w(8, "escotilla"), entra=w(8, "ella"), retro=w(9, "retrocedes"), salta=w(10, "salta"), arranca=w(10, "arranca"), cierran=w(11, "cierran"), gritando=w(11, "gritando"), giran=w(12, "giran"), abre=w(12, "abre"), optA=w(13, "la"), optB=w(13, "el"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
