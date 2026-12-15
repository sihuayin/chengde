import numpy as np
from scipy import signal
from scipy.io import wavfile
sr=44100;length=300
rng=np.random.default_rng(108)
song=np.zeros((length*sr,2))
def add(start,wave,p=.5):
 i=int(start*sr);j=min(i+len(wave),len(song));song[i:j]+=wave[:j-i,None]*np.array([np.cos(p*1.5708),np.sin(p*1.5708)])
def note(start,midi,dur,vol,pad=False,pan=.5):
 t=np.arange(0,dur,1/sr);fq=440*2**((midi-69)/12);a=t*2*np.pi*fq
 if pad:
  v=np.sin(a)*.66+.36*np.sin(a*1.0028)+.19*np.sin(2.001*a)+.186*np.sin(.9979*a)+.045*np.sin(3.001*a)
  v*=(1-np.exp(-t*1.8))*np.exp(-.27*t)*np.clip((dur-t)*.5,0,1)
 else:
  v=np.zeros_like(t)
  for k,strength in enumerate([.79,.39,.235,.134,.072,.042,.021],1):
   v+=strength*np.sin(a*k*(1+.000106*k*k)+.07*np.sin(5.1*t)+k*np.exp(-t*25)*.44)*np.exp(-(.98+k*.34)*t)
  v+=rng.normal(size=len(t))*.08*np.exp(-t*78)
  v*=np.clip(t*89,0,1)*np.clip((dur-t)*5,0,1)
 add(start,v*vol,pan)
theme=[[38,45,54,61],[33,45,52,59],[35,42,50,57],[31,43,50,59],[38,45,54,61],[40,47,55,62],[35,42,50,57],[33,40,52,59],[31,43,50,57],[33,45,52,59],[38,45,54,64],[38,50,57,66],[35,42,50,57],[31,43,50,59],[33,45,52,59],[38,45,54,62]]
bridge=[[35,42,50,62],[31,38,47,59],[38,45,54,62],[33,40,52,59],[40,47,55,62],[35,42,50,57],[31,43,50,59],[33,45,52,61]]
for i,chord in enumerate(theme+bridge+theme[8:]+theme[:4]+theme[-4:]+bridge+theme[:8]+theme[-4:]+theme+bridge+theme):
 for j,n in enumerate(chord):
  note(i*3+.02*j,n,6,.115 if j==0 else .071,True,[.5,.27,.68,.46][j])
 if 16<=i<24:
  note(i*3+.25,chord[2]+12,4,.14,True,.59)
  note(i*3+1.75,chord[1]+12,3,.13,True,.39)
 if 22<=i<37:
  note(i*3,chord[0]-12,3,.115,False,.5)
  note(i*3+1.5,chord[1]-12,2,.078,False,.48)
 for j,k in enumerate([1,2,3,2,1,2] if i<16 else [2,1,3,1,2,3]):
  if 16<=i<24 and j%2:continue
  if j==3 and i%3==1:continue
  note(i*3+j*.5+.035,chord[k]+12,3,.065 if j>0 else .09,False,.52+.2*np.sin(j*.9))
for t,m in [(0,74),(1.5,69),(2,71),(3,76),(4.5,74),(5,71),(6,69),(7,66),(8.5,64),(9,67),(10,71),(11,74),(12,78),(14,76),(14.5,74),(15,71),(16.5,69),(17,66),(18,62),(19,64),(19.5,66),(21,69),(22,71),(22.5,76),(24,79),(25.5,78),(26,74),(27,76),(28.5,71),(29,69),(30,66),(31.5,64),(32,62),(33,74),(36,71),(37,74),(37.5,76),(38,78),(39,79),(40.5,78),(41,74),(42,76),(43,71),(43.5,69),(44.5,66),(45,62),(45.4,74)]:
 note(t+.09,m,5,.162 if t%3 else .215,False,.39)
for n,mel in enumerate([[71,74,78],[79,78,74],[69,66,74],[71,69],[67,71,76],[74,71,66],[67,74],[76,73,69],[62,69,71],[73,76,81],[78,76,74],[76,81],[83,81,78],[79,74,71],[69,71,76],[74,69],[74,78,81],[76,74,71],[69,66,62],[67,71,74],[78,74,71],[79,78,74],[76,73,69],[62,74]]):
 for k,midi in enumerate(mel):
  beat=[0,1.5,2.25] if n%2==0 else [0,1,2]
  note(48+n*3+beat[k],midi,4.2,.158 if k else .209,False,.44+.09*np.cos(n))
  if 8<=n<20 and not k:note(48+n*3+.03,midi-12,3.1,.086,True,.6)
# Answering upper-register motif during the gate passage and slow autumn shots.
for second,n in [(58,62),(60,66),(61.5,69),(63,74),(65,76),(66,74),(68,69),(70,71),(84,74),(85.5,76),(87,78),(89.25,74),(91.5,69),(94,71),(99,66),(101,62)]:
 note(second+.065,n,4.1,.106,True,.68)
 note(second+.39,n+12,2.6,.049,False,.21)
# A sparse struck-bell line over the opening descent and the gilded roofs.
for t0,m in [(1.1,74),(4,69),(6.1,71),(9.7,78),(12,76),(14,74),(89.9,71),(92,74),(94,78),(95.5,81),(98,74),(117,62)]:
 t=np.arange(0,3.7,1/sr)
 w=2*np.pi*440*2**((m-69)/12)*t
 add(t0,.075*(np.sin(w)+.35*np.sin(2.013*w)+.117*np.sin(w*3.94))*np.exp(-1.43*t)*np.minimum(t*60,1),.37+.18*np.cos(t0))
for j,chord in enumerate(bridge+theme[:8]+theme[-4:]):
 for k in range(3):
  n=chord[[2,3,1][k]]+12
  if j<18 or not k:note(120+3*j+[.06,1,2.19][k],n,4,.155 if k==0 else .09,False,.43+.14*k)
 if j%2==0:note(120+3*j+.7,chord[2]+12,5.6,.125,True,.62)
for bar,chord in enumerate(theme+bridge+theme):
 for k in range(3):
  start=180+bar*3+[.04,1.13,2.24][k]
  n=chord[2 if (bar+k)%3==0 else 3]+(12 if bar<36 else 0)
  note(start,n,3.8,.137 if not k else .086,bar%4==0,.44+.11*k)
 if bar%2==0:note(180+bar*3+.69,chord[2],5.32,.136,True,.28)
for k in range(2):
 t=np.arange(0,2.9,1/sr)
 ir=rng.normal(0,1,len(t))*np.exp(-2.04*t)*np.clip(t*20,0,1)
 ir=signal.sosfilt(signal.butter(2,4900,fs=sr,output='sos'),ir);ir/=np.linalg.norm(ir)
 song[:,k]+=signal.fftconvolve(song[:,k],ir)[:len(song)]*.26
for t in range(15,length,5):
 if t==95 or 130<t<170:continue
 x=np.arange(-1.5,1.5,1/sr)
 sw=signal.sosfilt(signal.butter(3,[100,1380],fs=sr,btype='bandpass',output='sos'),rng.normal(0,1,len(x)))
 add(t-1.5,.053*sw*np.exp(-x*x*4),.5)
t=np.arange(len(song))/sr;song*=np.minimum(1,t*3)[:,None]*np.clip((length-t)/2.8,0,1)[:,None]
song/=np.max(np.abs(song))*1.22
wavfile.write('score.wav',sr,(song*32760).astype(np.int16))
