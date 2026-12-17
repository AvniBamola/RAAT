import unittest, tempfile, random, itertools
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import app, engine

class Test(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        app.DB=Path(self.temp.name)/'test.sqlite'
        app.TABLE=None
    def call(self,op,rev=None,**kw):
        return app.api(dict(pin=app.PIN,op=op,rev=rev,**kw))
    def test_last_bed(self):
        s=engine.new(False)
        s['sites']=s['sites'][:1]
        s['sites'][0]['capacity']=1
        for _ in range(2):engine.add(s,1,False,480)
        app.load()
        app.save(0,s)
        with ThreadPoolExecutor(2) as pool:
            codes=list(pool.map(lambda f:self.call('reserve',1,id=f['id'],index=0)[0],s['requests']))
        self.assertEqual(sorted(codes),[200,409])
        self.assertEqual(self.call('read')[1]['free'],(0,))
    def test_demo(self):
        v=self.call('read')[1]
        self.assertEqual((v['proposal']['baseline'],v['proposal']['total']),(6,7))
        v=self.call('apply',1)[1]
        self.assertEqual(v['requests'][1]['bed'],0)
        v=self.call('toggle',2,index=0)[1]
        f=v['requests'][1]
        self.assertIsNone(f['bed'])
        self.assertEqual(self.call('blanket',3,id=f['id'],key='junk')[0],400)
        for rev,code in [(3,200),(4,400)]:
            self.assertEqual(self.call('blanket',rev,id=f['id'],key=f['key'])[0],code)
        self.assertEqual(self.call('toggle',4,index=0)[0],200)
        self.assertEqual(self.call('apply',5)[1]['requests'][1]['bed'],0)
        self.assertEqual(self.call('earlier',6,id=f['id'])[1]['requests'][1]['minute'],465)
        self.assertEqual(self.call('return',7,id=f['id'],key=f['key'])[1]['free'][0],2)
        self.assertEqual(self.call('return',8,id=f['id'],key=f['key'])[0],400)
    def test_kiosk(self):
        self.assertEqual(app.api({'pin':'wrong'})[0],403)
        self.call('read')
        self.call('empty',1)
        v=self.call('register',2,size=2,access=True,minute=500)[1]
        self.assertEqual(self.call('ticket',id=v['created'],origin='http://localhost:8080')[1]['rows'][0][:7],'1111111')
    def test_exhaustive(self):
        rng=random.Random(10)
        for _ in range(60):
            s=engine.new(False)
            for i in range(5):engine.add(s,rng.randint(1,4),rng.choice([True,False]),480)
            best=0
            for path in itertools.product([-1,0,1,2],repeat=5):
                beds=[0]*3
                for f,i in zip(s['requests'],path):
                    if i<0:continue
                    if f['access'] and i>0:break
                    beds[i]+=f['size']
                    if beds[i]>s['sites'][i]['capacity']:break
                else:best=max(best,sum(beds))
            self.assertEqual(engine.plan(s)['total'],best)

if __name__=='__main__':unittest.main()
