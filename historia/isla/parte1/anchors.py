import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], botella=w(2, "botella"), cocos=w(5, "cocos"), huellas=w(8, "huellas"), silba=w(9, "silba"), tres=w(9, "tres"), barco=w(10, "barco"), bengala=w(11, "bengala"), optA=w(12, "la"), optB=w(12, "o"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
