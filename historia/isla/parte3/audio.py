import numpy as np, soundfile as sf, json
A=json.load(open("work/anchors.json")); S=A["S"]
SR=48000; v,_=sf.read("voice.wav"); N=len(v); t=np.arange(N)/SR; rng=np.random.default_rng(162)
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
def whistle(f0=1500,d=0.28):
    tt=np.arange(int(d*SR))/SR; f=f0+500*tt/d; return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*tt/d)
def horn(d=1.8):
    tt=np.arange(int(d*SR))/SR; return (np.sin(2*np.pi*98*tt)+0.6*np.sin(2*np.pi*147*tt)+0.3*np.sin(2*np.pi*196*tt))*np.minimum(1,tt*5)*np.minimum(1,(d-tt)*4)
def gull(d=0.45):
    tt=np.arange(int(d*SR))/SR; f=1900-900*tt/d+120*np.sin(2*np.pi*14*tt); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*tt/d)
surf=lp(noise(N/SR),18)[:N]; surf=np.pad(surf,(0,N-len(surf))); surf=surf/np.abs(surf).max()*(0.35+0.65*np.sin(np.pi*t/4.2)**2)
drone=(0.18*np.sin(2*np.pi*55*t)+0.1*np.sin(2*np.pi*82.4*t+np.sin(2*np.pi*0.12*t)))*(t>S[3])*np.clip((t-S[3])/4,0,1)
heart=0.4*np.sin(2*np.pi*50*t)*(np.exp(-((t*1.5)%1)*9)+0.7*np.exp(-(((t*1.5)-0.25)%1)*9))*(t>S[10])
pad=sum(np.sin(2*np.pi*f*t) for f in [146.8,174.6,220.0])*0.05*((t>S[1])&(t<S[6]))
hook=(0.3*np.sin(2*np.pi*41*t)+0.15*np.sin(2*np.pi*58*t))*(t<S[1])
mus=drone+heart+pad+hook+0.25*surf
fx=np.zeros(N)
def put(s,a,g=1):
    i=int(s*SR)
    if i<0 or i>=N: return
    a=a[:N-i]; fx[i:i+len(a)]+=a*g
put(0.02,thud(1.0,40)*1.4); put(S[1]+0.2,gull(),0.3); put(S[3],wind(2.5),0.6)
for k in range(5): put(S[3]+0.4+k*0.55,step(),0.5)
put(A["silba"],thud(0.6,45),0.9)
put(S[8]+0.2,scrape(0.4),0.35); put(A["balde"],scrape(1.2),0.55); put(A["sube"],scrape(0.8),0.45); put(A["balde"]+0.3,clang(0.5),0.3)
put(A["grita"],thud(0.4,70),0.7)
put(A["machete"],clang(0.9),0.9); put(A["machete"],thud(0.8,55),1.1)
sf.write("music.wav",mus.astype(np.float32),SR); sf.write("sfx.wav",fx.astype(np.float32),SR)
def grms(x):
    w=int(0.4*SR); b=x[:len(x)//w*w].reshape(-1,w); r=np.sqrt((b**2).mean(1)); r=r[r>0.1*r.max()]; return np.sqrt((r**2).mean())
vr=grms(v); mus*=0.5*vr/grms(mus); fx*=0.5*vr/grms(fx); pk=0.7*np.abs(v).max()
if np.abs(fx).max()>pk: fx*=pk/np.abs(fx).max()
mix=v+mus+fx; sf.write("mix.wav",(mix/np.abs(mix).max()*0.89).astype(np.float32),SR)
