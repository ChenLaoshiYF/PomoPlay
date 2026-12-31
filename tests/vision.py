"""Optional numeric regression for the compiled inference graph against OpenCV.
Run with the original verified model file. NASA sample comes from scikit-image.
No cameras, network or photos in the repository are required.
"""
import pathlib,sys,subprocess,json
import cv2,numpy as np
from skimage import data
ROOT=pathlib.Path(__file__).resolve().parents[1]
def samples():
    a=data.astronaut()
    scale=lambda x,n:cv2.resize(x,(n,n),interpolation=cv2.INTER_AREA)
    small=a[:242,106:348]
    pair=np.zeros((192,192,3),np.uint8)
    pair[48:144,:96]=pair[48:144,96:]=scale(small,96)
    return [scale(a,192),scale(small,192),scale(a[:294,130:424],192),scale(a[30:300,68:338],192),np.zeros_like(pair),pair]
if __name__=='__main__':
    path=sys.argv[1]
    net=cv2.dnn.readNetFromONNX(path)
    names=[f'{name}_{step}' for step in (8,16,32) for name in ('cls','obj','bbox','kps')]
    comparisons=[]
    for i,rgb in enumerate(samples()):
        rgba=cv2.cvtColor(rgb,cv2.COLOR_RGB2RGBA)
        proc=subprocess.run(['node','--input-type=module','-e',"""
import fs from 'node:fs'
import {decode} from './src/eyes/inference.js'
const {instance:{exports:w}}=await WebAssembly.instantiate(fs.readFileSync('assets/eyes.wasm'))
const bytes=fs.readFileSync(0)
let start=performance.now(),pos
for(let i=0;i<10;i++){
  new Uint8Array(w.memory.buffer,w.pixels(),bytes.length).set(bytes)
  pos=w.landmarks()
}
if(new Uint8Array(w.memory.buffer,w.pixels(),bytes.length).some(Boolean))throw Error("stale input")
const f=new Float32Array(w.memory.buffer,pos,12096)
console.error(JSON.stringify({...decode(f),ms:(performance.now()-start)/10}))
process.stdout.write(Buffer.from(f.buffer,f.byteOffset,f.byteLength))
"""],input=rgba.tobytes(),capture_output=True,cwd=ROOT)
        if proc.returncode:raise ValueError(proc.stderr.decode()[:300])
        out=np.frombuffer(proc.stdout,np.float32).reshape(-1,16).copy()
        out[:,:2]=1/(1+np.exp(-np.clip(out[:,:2],-50,50)))
        decoded=json.loads(proc.stderr)
        net.setInput(cv2.dnn.blobFromImage(rgb,swapRB=True))
        tensors=net.forward(names)
        ref=np.concatenate([np.concatenate(tensors[k:k+4],axis=2)[0] for k in (0,4,8)])
        delta=np.abs(ref-out)
        print(i,decoded,'max',round(float(delta.max()),7),'mean',round(float(delta.mean()),8))
        comparisons.append((delta.max(),delta.mean(),decoded))
    assert all(a<.001 and b<.00001 for a,b,_ in comparisons)
    assert [d['status'] for _,_,d in comparisons]==['ready']*4+['lost','many']
    assert comparisons[2][2]['x']<comparisons[3][2]['x'] and comparisons[1][2]['span']>comparisons[0][2]['span']
