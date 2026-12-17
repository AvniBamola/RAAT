"""Small-batch shelter allocation for the RAAT simulation."""
from functools import lru_cache
import secrets

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def add(s, size, access, minute):
    require(type(size) is int and 1 <= size <= 6, 'Enter 1–6 people.')
    require(type(access) is bool and type(minute) is int and 0 <= minute < 1440, 'Check the return time.')
    require(len(s['requests']) < 50, 'Demo limit reached. Start a new shift.')
    f = dict(id='R-'+str(101+len(s['requests'])), key=secrets.token_hex(8),
             size=size, access=access, minute=minute, bed=None, helped=False, back=False)
    s['requests'].append(f)
    return f['id']

def new(sample=True):
    s = dict(sites=[dict(name=name, capacity=n, accessible=a, walk=w, open=True)
                    for name,n,a,w in [('Asha',2,True,15),('Kiran',3,False,8),('Noor',2,False,12)]],
             requests=[])
    if sample:
        for n,a,t in [(2,False,480),(2,True,495),(3,False,510),(1,False,540)]:
            add(s,n,a,t)
    return s

def free(s):
    return tuple((p['capacity'] if p['open'] else 0) -
                 sum(f['size'] for f in s['requests'] if f['bed']==i)
                 for i,p in enumerate(s['sites']))

def options(s, f, cap):
    return [i for i,c in enumerate(cap) if c >= f['size'] and
            (not f['access'] or s['sites'][i]['accessible'])]

def plan(s):
    pending=[f for f in s['requests'] if f['bed'] is None and not f['back']]
    def take(cap,i,n):
        return tuple(c-(n if j==i else 0) for j,c in enumerate(cap))
    @lru_cache(None)
    def solve(k,cap):
        if k==len(pending):
            return 0,(),0,()
        f=pending[k]
        def score(i):
            yes=i is not None
            n,priority,cost,path=solve(k+1,take(cap,i,f['size']))
            return (n+yes*f['size'],(yes,)+priority,
                    cost-(s['sites'][i]['walk']*f['size'] if yes else 0),(i,)+path)
        return max((score(i) for i in options(s,f,cap)+[None]),key=lambda a:a[:3])
    cap=free(s)
    total,_,_,path=solve(0,cap)
    baseline=0
    for f in pending:
        choices=options(s,f,cap)
        if choices:
            cap=take(cap,choices[0],f['size'])
            baseline+=f['size']
    return dict(baseline=baseline,total=total,assign=dict(zip([f['id'] for f in pending],path)))

def update(s,d):
    op=d['op']
    if op=='register':
        return add(s,d.get('size'),d.get('access'),d.get('minute'))
    if op=='apply':
        assignment=plan(s)['assign']
        for f in s['requests']:
            if f['id'] in assignment:
                f['bed']=assignment[f['id']]
    elif op=='toggle':
        i=d.get('index')
        require(type(i) is int and 0<=i<len(s['sites']), 'Invalid shelter.')
        p=s['sites'][i]
        p['open']=not p['open']
        for f in s['requests']:
            if f['bed']==i:
                f['bed']=None
    elif op in ('blanket','return','earlier','reserve'):
        f=next((x for x in s['requests'] if x['id']==d.get('id')),None)
        require(f and not f['back'],'Request is no longer active.')
        if op=='reserve':
            i=d.get('index')
            require(f['bed'] is None and type(i) is int and i in options(s,f,free(s)), 'No suitable space left.')
            f['bed']=i
        elif op=='earlier':
            require(f['minute']>=30,'Cannot move into the previous day.')
            f['minute']-=30
        else:
            require(f['key']==d.get('key'),'Check the ticket code.')
            if op=='blanket':
                require(f['bed'] is None and not f['helped'],'Already helped or accommodated.')
                f['helped']=True
            else:
                require(f['bed'] is not None,'No current shelter placement.')
                f.update(back=True,bed=None)
    else:
        raise ValueError('Unknown action.')
    require(min(free(s))>=0,'Capacity exceeded.')

def view(s):
    return dict(**s,free=free(s),proposal=plan(s))
