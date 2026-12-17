import json, os, secrets, sqlite3, sys
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from engine import new, update, view, require

ROOT=Path(__file__).parent
DB=ROOT/'demo.sqlite'
TABLE=os.getenv('RAAT_TABLE')
PIN=os.getenv('RAAT_PIN') or secrets.token_hex(4)
class Conflict(Exception): pass

def load():
    if TABLE:
        import boto3
        item=boto3.resource('dynamodb').Table(TABLE).get_item(Key={'id':'night'},ConsistentRead=True).get('Item')
        return (int(item['rev']),json.loads(item['body'])) if item else (0,None)
    with sqlite3.connect(DB) as con:
        con.execute('CREATE TABLE IF NOT EXISTS night (id INTEGER PRIMARY KEY, rev INTEGER, body TEXT)')
        row=con.execute('SELECT rev,body FROM night WHERE id=1').fetchone()
        return (row[0],json.loads(row[1])) if row else (0,None)

def save(rev,s):
    body=json.dumps(s)
    if TABLE:
        import boto3
        from botocore.exceptions import ClientError
        t=boto3.resource('dynamodb').Table(TABLE)
        try:
            args=dict(ConditionExpression='attribute_not_exists(id)') if not rev else dict(
                ConditionExpression='rev = :old',ExpressionAttributeValues={':old':rev})
            t.put_item(Item={'id':'night','rev':rev+1,'body':body},**args)
        except ClientError as e:
            if e.response['Error']['Code']=='ConditionalCheckFailedException': raise Conflict
            raise
    else:
        with sqlite3.connect(DB) as con:
            c=con.execute('UPDATE night SET rev=rev+1,body=? WHERE id=1 AND rev=?',(body,rev)) if rev else con.execute(
                'INSERT OR IGNORE INTO night VALUES (1,1,?)',(body,))
            if c.rowcount!=1: raise Conflict

def ticket(s,d):
    from reportlab.graphics.barcode.qrencoder import QRCode
    from urllib.parse import urlsplit
    origin=d.get('origin','')
    u=urlsplit(origin)
    require(u.scheme in ('http','https') and u.hostname and len(origin)<120 and not (u.path or u.query or u.fragment or u.username),'Invalid host.')
    f=next((f for f in s['requests'] if f['id']==d.get('id')),None)
    require(f,'Unknown ticket.')
    q=QRCode(8,1)
    q.addData(origin+'/#ticket='+f['key'])
    q.make()
    return {'rows':[''.join('1' if b else '0' for b in row) for row in q.modules]}

def api(d):
    try:
        require(isinstance(d,dict),'Bad input.')
        if not secrets.compare_digest(str(d.get('pin','')).encode(),PIN.encode()):
            return 403,{'error':'Enter the demo access code printed by the server.'}
        rev,s=load()
        if not rev:
            s=new()
            try: save(0,s)
            except Conflict: pass
            rev,s=load()
        op=d.get('op')
        if op=='ticket': return 200,ticket(s,d)
        created=None
        if op!='read':
            if d.get('rev')!=rev: raise Conflict
            if op in ('reset','empty'): s=new(op=='reset')
            else: created=update(s,d)
            save(rev,s)
            rev+=1
        return 200,dict(view(s),rev=rev,created=created)
    except Conflict:
        return 409,{'error':'Another device changed the shift. Review the updated list and try again.'}
    except (ValueError,TypeError,KeyError) as e:
        return 400,{'error':str(e)}

def route(method,path,body):
    if method=='GET' and path=='/':
        return 200,'text/html; charset=utf-8',(ROOT/'index.html').read_text()
    if method=='POST' and path=='/api' and len(body)<=4096:
        try: code,res=api(json.loads(body))
        except json.JSONDecodeError: code,res=400,{'error':'Invalid JSON'}
        return code,'application/json',json.dumps(res)
    return 404,'text/plain','Not found'

def handler(event,context):
    code,mime,body=route(event['requestContext']['http']['method'],event['rawPath'],event.get('body') or '')
    return dict(statusCode=code,headers={'content-type':mime,'cache-control':'no-store'},body=body)

class Local(BaseHTTPRequestHandler):
    def do_GET(self):
        n=int(self.headers.get('Content-Length',0))
        code,mime,body=route(self.command,self.path.split('?')[0],self.rfile.read(min(4097,max(0,n))).decode())
        self.send_response(code)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(body.encode())
    do_POST=do_GET
    def log_message(self,*args): pass

if __name__=='__main__':
    bind='0.0.0.0' if '--lan' in sys.argv else '127.0.0.1'
    print('Open http://localhost:8080  •  Demo access code:',PIN,flush=True)
    ThreadingHTTPServer((bind,8080),Local).serve_forever()
