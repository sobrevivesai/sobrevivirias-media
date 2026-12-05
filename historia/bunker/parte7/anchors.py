import json, sys
d = json.load(open("work/phrases.json")); P = d["phrases"]
def w(i, word):
    for x in P[i]["words"]:
        if x[0].lower().strip(".,:;?!¿¡").startswith(word): return x[1]
    raise SystemExit(f"no {word} in {i}")
S = [0] + [round(P[i]["t0"] - 0.14, 3) for i in range(1, len(P))] + [99]
A = dict(S=S, dur=d["dur"], frames=d["frames"], rasga=w(3, "rasga"), garras=w(3, "garras"), corres=w(4, "corres"), arranca=w(4, "arrancas"),
         giras=w(5, "giras"), cede=w(6, "cede"), frio=w(6, "frío"), cara=w(7, "cara"), sonrie=w(8, "sonríe"), mano=w(8, "mano"),
         v0=P[9]["t0"], v1=P[9]["t1"], cae=w(10, "cae"), sale=w(10, "sale"), ojos=w(11, "ojos"), suben=w(11, "suben"), optA=w(12, "tomas"), optB=w(12, "empujas"))
json.dump(A, open("work/anchors.json", "w"), indent=1)
open(sys.argv[1], "w").write("window.TIM=" + json.dumps(A) + ";")
print(A)
