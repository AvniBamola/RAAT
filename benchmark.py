from engine import new,add,plan
import random
rng=random.Random(17)
out=[]
for _ in range(500):
    s=new(False)
    for i in range(6):
        add(s,rng.randint(1,3),rng.random()<.25,480)
    out.append(plan(s))
print('500 synthetic batches / 6 families / seed 17')
print('First fit:',sum(p['baseline'] for p in out),'Optimised:',sum(p['total'] for p in out))
print('Improved batches:',sum(p['total']>p['baseline'] for p in out))
