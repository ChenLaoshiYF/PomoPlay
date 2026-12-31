"""Build the offline 192x192 YuNet inference kernel from the pinned upstream ONNX.
Uses only Python's standard library and rustc with the wasm32-unknown-unknown target.
"""
import hashlib, pathlib, struct, subprocess, sys, tempfile, urllib.request
from collections import defaultdict

ROOT=pathlib.Path(__file__).resolve().parents[1]
COMMIT='48b10fa505aeb51fbd127fc60a5c660040e823b7'
URL=f'https://media.githubusercontent.com/media/opencv/opencv_zoo/{COMMIT}/models/face_detection_yunet/face_detection_yunet_2023mar.onnx'
DIGEST='8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4'
def varint(data,p):
    val=0
    for i in range(10):
        b=data[p];p+=1
        val|=(b&127)<<(7*i)
        if b<128:return val,p
    raise ValueError('bad varint')
def fields(data):
    d=defaultdict(list)
    p=0
    while p<len(data):
        k,p=varint(data,p)
        wire=k&7
        if wire==0:
            value,p=varint(data,p)
        else:
            if wire==2:n,p=varint(data,p)
            else:n={1:8,5:4}[wire]
            value=data[p:p+n];p+=n
        d[k>>3].append(value)
    return d

def read(buf):
    if hashlib.sha256(buf).hexdigest()!=DIGEST:raise ValueError('Unknown model revision')
    graph=fields(fields(buf)[7][0])
    params={}
    for value in graph[5]:
        t=fields(value)
        params[t[8][0].decode()]=(t[1],t[2][0],b''.join(t[9] or t[4]))
    nodes=[]
    for value in graph[1]:
        n=fields(value)
        attributes={}
        for attr in n[5]:
            a=fields(attr)
            attributes[a[1][0].decode()]=a[8] or a[3] or a[4]
        nodes.append((n[4][0].decode(),[s.decode() for s in n[1]],n[2][0].decode(),attributes))
    return params,nodes

def compile_layers(data,dst):
    params,nodes=read(data)
    # The fixed input and model let us transpose to NHWC once, at build time.
    weights=bytearray()
    rust=['fn run(input:Vec<f32>,pred:&mut [f32]) {','let xinput=input;']
    shape={'input':(192,3)}
    heads={}
    last={s:i for i,(_,inputs,*_) in enumerate(nodes) for s in inputs}
    for i,(op,ins,out,attrs) in enumerate(nodes):
        name=ins[0]
        side,channels=shape[name]
        if op in ('Transpose','Sigmoid','Reshape'):
            heads[out]=heads.get(name,name)
            shape[out]=shape[name]
            continue
        if op=='Conv':
            dims,t,w=params[ins[1]]
            outputs,depth,k,_=dims
            b=params[ins[2]][-1]
            assert t==1 and len(w)==outputs*depth*k*k*4 and len(b)==4*outputs
            offset=len(weights)//4
            weights.extend(b)
            # Output channels for one input/coefficient are contiguous for SIMD.
            for ky in range(k):
                for kx in range(k):
                    for c in range(depth):
                        for oc in range(outputs):
                            start=4*(((oc*depth+c)*k+ky)*k+kx)
                            weights.extend(w[start:start+4])
            args=f'&x{name},{side},pack({offset},{len(weights)//4})'
            if i==0:
                assert dims==[16,3,3,3] and attrs['strides']==[2,2]
                expr=f'stem({args})';side//=2
            elif k==1:
                assert channels==depth
                expr=f'point::<{channels},{outputs}>({args})'
            else:
                assert k==3 and depth==1 and outputs==channels and attrs['group']==[channels]
                expr=f'spatial::<{channels}>({args})'
            channels=outputs
        elif op=='Relu':expr=f'positive(x{name})'
        elif op=='Add':
            assert shape[ins[1]]==shape[name]
            expr=f'merge(&x{name},x{ins[1]})'
        elif op=='MaxPool':
            assert attrs['kernel_shape']==[2,2] and attrs['strides']==[2,2]
            expr=f'pool::<{channels}>(&x{name},{side})'
            side//=2
        elif op=='Resize':
            assert attrs['mode']==[b'nearest']
            expr=f'double::<{channels}>(&x{name},{side})';side*=2
        else:raise NotImplementedError(op)
        shape[out]=(side,channels)
        rust.append(f'let x{out}={expr};')
        if op!='Relu' and last[name]==i:rust.append(f'drop(x{name});')
    offset=0
    for step in [8,16,32]:
        args=[]
        for kind,c in [('cls',1),('obj',1),('bbox',4),('kps',10)]:
            s=heads[f'{kind}_{step}']
            assert shape[s]==(192//step,c)
            args.append(f'&x{s}')
        rust.append('output(&mut pred[%d..],%s);'%(offset,','.join(args)))
        offset+=(192//step)**2*16
    rust+=['}',f'const BYTES: usize = {len(weights)};']
    (dst/'weights.bin').write_bytes(weights)
    (dst/'layers.rs').write_text('\n'.join(rust),'utf8')

def build(buf):
    with tempfile.TemporaryDirectory(prefix='pomo-vision-') as tmp:
        dst=pathlib.Path(tmp)
        compile_layers(buf,dst)
        (dst/'eyes.rs').write_bytes((ROOT/'engine/eyes.rs').read_bytes())
        subprocess.run(['rustc','--edition=2021','--target','wasm32-unknown-unknown','--crate-type=cdylib',
            '-C','opt-level=3','-C','panic=abort','-C','lto=fat','-C','strip=symbols',
            '--remap-path-prefix',f'{tmp}=vision','eyes.rs','-o','eyes.wasm'],cwd=dst,check=True)
        result=(dst/'eyes.wasm').read_bytes()
        (ROOT/'assets/eyes.wasm').write_bytes(result)
        print('Offline eye landmarks',len(result),'bytes',hashlib.sha256(result).hexdigest())
if __name__=='__main__':
    build(pathlib.Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urllib.request.urlopen(URL,timeout=45).read())
