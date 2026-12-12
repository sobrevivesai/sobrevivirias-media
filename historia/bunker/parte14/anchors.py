import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], tiras=w(3, "tiras"), giras=w(3, "giras"), grita=w(4, "grita"), golpes=w(7, "golpes"), pared=w(8, "pared"), empujas=w(9, "empujas"), encaja=w(10, "encaja"), abre=w(10, "abre"), alguien=w(11, "alguien"), susurra=w(12, "susurra"), optA=w(13, "lo"), optB=w(13, "cierras"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
