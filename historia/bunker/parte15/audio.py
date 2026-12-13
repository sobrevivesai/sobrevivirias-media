import numpy as np, soundfile as sf, json
A=json.load(open("work/anchors.json")); S=A["S"]
SR=48000; v,_=sf.read("voice.wav"); N=len(v); t=np.arange(N)/SR; rng=np.random.default_rng(150)
def noise(d): return rng.standard_normal(int(d*SR))
def lp(x,k): return np.convolve(x,np.ones(k)/k,"same")
def thud(d=0.3,f=60):
    tt=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*f*tt)*np.exp(-tt*14)+0.4*lp(noise(d),25)*np.exp(-tt*25)
def clang(d=0.7):
    tt=np.arange(int(d*SR))/SR; return (np.sin(2*np.pi*180*tt)+0.6*np.sin(2*np.pi*317*tt)+0.4*np.sin(2*np.pi*512*tt))*np.exp(-tt*7)+0.3*lp(noise(d),8)*np.exp(-tt*40)
def wind(d=3.0):
    tt=np.arange(int(d*SR))/SR; x=lp(noise(d),40); return x/np.abs(x).max()*0.5*np.sin(np.pi*tt/d)*(0.7+0.3*np.sin(2*np.pi*0.7*tt))
def scrape(d=1.4):
    tt=np.arange(int(d*SR))/SR; return (noise(d)-lp(noise(d),4))*0.5*(0.5+0.5*np.sign(np.sin(2*np.pi*6*tt)))*np.sin(np.pi*tt/d)
def step(): return thud(0.25,70)+0.5*scrape(0.25)
drone=(0.2*np.sin(2*np.pi*43*t)+0.1*np.sin(2*np.pi*64.5*t+np.sin(2*np.pi*0.1*t)))*(0.6+0.4*np.clip((t-S[1])/8,0,1))
heart=0.4*np.sin(2*np.pi*50*t)*(np.exp(-((t*1.4)%1)*9)+0.7*np.exp(-(((t*1.4)-0.25)%1)*9))*(t>S[5])
pad=sum(np.sin(2*np.pi*f*t) for f in [146.8,185.0,220.0])*0.05*(t>A["abre"]-0.2)
hook=(0.3*np.sin(2*np.pi*41*t)+0.15*np.sin(2*np.pi*55*t))*(t<S[1])
mus=drone*(t<A["abre"])+heart*(t<A["abre"])+pad+hook
fx=np.zeros(N)
def put(s,a,g=1):
    i=int(s*SR)
    if i<0 or i>=N: return
    a=a[:N-i]; fx[i:i+len(a)]+=a*g
put(0.02,thud(1.0,40)*1.4); put(0.1,scrape(1.2),0.6)
put(A["desatas"],scrape(0.6),0.5); put(S[6],wind(2.0),0.4)
put(A["golpe"],thud(0.8,55),1.4); put(A["golpe"]+0.2,clang(0.8),0.9); put(A["golpe"]+0.9,step(),1.0)
put(A["salta"],step(),0.8); put(A["arranca"],clang(0.5),0.7)
put(A["cierran"],scrape(0.9),0.7); put(A["cierran"]+0.85,clang(0.9),1.1); put(A["gritando"],thud(0.3,70),0.7); put(A["gritando"]+0.35,thud(0.3,70),0.7)
put(A["giran"],clang(0.4),0.7); put(A["abre"],scrape(1.2),0.7); put(A["abre"]+0.8,wind(2.5),0.6)
sf.write("music.wav",mus.astype(np.float32),SR); sf.write("sfx.wav",fx.astype(np.float32),SR)
def grms(x):
    w=int(0.4*SR); b=x[:len(x)//w*w].reshape(-1,w); r=np.sqrt((b**2).mean(1)); r=r[r>0.1*r.max()]; return np.sqrt((r**2).mean())
vr=grms(v); mus*=0.5*vr/grms(mus); fx*=0.5*vr/grms(fx); pk=0.7*np.abs(v).max()
if np.abs(fx).max()>pk: fx*=pk/np.abs(fx).max()
mix=v+mus+fx; sf.write("mix.wav",(mix/np.abs(mix).max()*0.89).astype(np.float32),SR)
