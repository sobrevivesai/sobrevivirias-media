import numpy as np, soundfile as sf, json
A=json.load(open("work/anchors.json")); S=A["S"]
SR=48000; v,_=sf.read("voice.wav"); N=len(v); t=np.arange(N)/SR; rng=np.random.default_rng(101)
def noise(d): return rng.standard_normal(int(d*SR))
def lp(x,k): return np.convolve(x,np.ones(k)/k,"same")
def thud(d=0.3,f=60):
    tt=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*f*tt)*np.exp(-tt*14)+0.4*lp(noise(d),25)*np.exp(-tt*25)
def clang(d=0.7):
    tt=np.arange(int(d*SR))/SR; return (np.sin(2*np.pi*180*tt)+0.6*np.sin(2*np.pi*317*tt)+0.4*np.sin(2*np.pi*512*tt))*np.exp(-tt*7)+0.3*lp(noise(d),8)*np.exp(-tt*40)
# music: zumbido del ventilador que se apaga en "detiene"; drone; pulso desde el raspado
fanenv=np.clip(1-(t-A["stop"])/1.2,0,1)
fan=0.14*np.sin(2*np.pi*95*t*(1-0.15*np.clip((t-A["stop"])/1.2,0,1)))*(0.7+0.3*np.sin(2*np.pi*7*t))*fanenv
drone=(0.25*np.sin(2*np.pi*43*t)+0.12*np.sin(2*np.pi*64.5*t+np.sin(2*np.pi*0.1*t)))*(0.6+0.4*np.clip((t-S[1])/8,0,1))*(1-0.6*((t>A["quiet"])&(t<A["stop"])))
pad=sum(np.sin(2*np.pi*f*t) for f in [146.8,155.6,220.0])*0.04*(t>A["ojos"])
pulse=0.35*np.sin(2*np.pi*55*t)*np.exp(-((t*2.4)%1)*5)*(t>A["scrape"])
hook=(0.3*np.sin(2*np.pi*41*t)+0.15*np.sin(2*np.pi*55*t))*(t<S[1])
mus=fan+drone+pad+pulse+hook
fx=np.zeros(N)
def put(s,a,g=1):
    i=int(s*SR)
    if i<0 or i>=N: return
    a=a[:N-i]; fx[i:i+len(a)]+=a*g
def static(d=0.5):
    tt=np.arange(int(d*SR))/SR; return (noise(d)-lp(noise(d),12))*0.35*np.exp(-tt*4)
def tick(): 
    tt=np.arange(int(0.09*SR))/SR; return (np.sin(2*np.pi*1400*tt)+0.6*noise(0.09))*np.exp(-tt*60)
def creak(d=1.2,f=300):
    tt=np.arange(int(d*SR))/SR; ph=2*np.pi*np.cumsum(f*(1+0.25*np.sin(2*np.pi*9*tt))*(1-0.3*tt/d))/SR
    return (np.sign(np.sin(ph))*0.25+0.5*lp(noise(d),6))*np.sin(np.pi*tt/d)
def scrape(d=1.4):
    tt=np.arange(int(d*SR))/SR; return (noise(d)-lp(noise(d),4))*0.5*(0.5+0.5*np.sign(np.sin(2*np.pi*6*tt)))*np.sin(np.pi*tt/d)
def wind_down(d=1.2):
    tt=np.arange(int(d*SR))/SR; ph=2*np.pi*np.cumsum(180*(1-0.8*tt/d))/SR; return 0.4*np.sin(ph)*(1-tt/d)
put(0.02,thud(1.0,40)*1.4); put(0.05,scrape(1.6),0.8)
put(A["smile"],thud(0.6,45),0.6); put(S[5]-0.05,static(0.5),0.9)
put(A["climb"],thud(0.5,55),0.9); put(A["climb"]+0.4,creak(0.9,240),0.6)
put(A["stop"],wind_down(1.3),1.0); put(A["stop"]+1.1,tick(),0.8)
put(A["scrape"],scrape(1.5),1.1); put(A["afuera"],scrape(1.0),0.9); put(A["ojos"],clang(),1.0); put(A["ojos"],thud(0.9,36),1.1)
put(S[12]-0.05,thud(0.6,45),0.8)
sf.write("music.wav",mus.astype(np.float32),SR); sf.write("sfx.wav",fx.astype(np.float32),SR)
def grms(x):
    w=int(0.4*SR); b=x[:len(x)//w*w].reshape(-1,w); r=np.sqrt((b**2).mean(1)); r=r[r>0.1*r.max()]; return np.sqrt((r**2).mean())
vr=grms(v); mus*=0.5*vr/grms(mus); fx*=0.5*vr/grms(fx); pk=0.7*np.abs(v).max()
if np.abs(fx).max()>pk: fx*=pk/np.abs(fx).max()
mix=v+mus+fx; sf.write("mix.wav",(mix/np.abs(mix).max()*0.89).astype(np.float32),SR)
