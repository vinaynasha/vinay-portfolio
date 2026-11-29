"""Integration checks against the running API and real PostgreSQL database.
Run only against a local/test deployment; this creates clearly marked test enquiries.
"""
import json, os, time, urllib.request, urllib.error, uuid

BASE = os.getenv('TEST_API_URL', 'http://127.0.0.1:5080')
def call(path, body=None, origin=None):
    headers = {'Content-Type': 'application/json'}
    if origin: headers['Origin'] = origin
    req=urllib.request.Request(BASE+path,data=json.dumps(body).encode() if body is not None else None,headers=headers)
    try:
        with urllib.request.urlopen(req,timeout=20) as res: return res.status,json.load(res)
    except urllib.error.HTTPError as exc:
        try: value=json.load(exc)
        except Exception: value={}
        return exc.code,value
for attempt in range(60):
    try:
        if call('/api/health')[0] == 200: break
    except Exception: pass
    time.sleep(.5)
else: raise RuntimeError('API/database did not become healthy')

status, challenge=call('/api/contact/challenge'); assert status==200
time.sleep(2.1)
payload={'name':'Portfolio integration test','email':'integration@example.invalid','phone':'+91 00000 00000','company':'Local test only','service':'Custom Software Development','description':'TEST ONLY: Verify that an enquiry persists in the PostgreSQL database.','consent':True,'website':'','token':challenge['token'],'requestId':str(uuid.uuid4())}
status,result=call('/api/enquiries',payload); assert status==200,(status,result)
reference=result['reference']
assert reference==payload['requestId']
assert call('/api/enquiries',payload)==(200,result), 'Idempotent retry changed the result'
assert call('/api/enquiries',{**payload,'requestId':str(uuid.uuid4())})[0]==400,'Verification token was replayed'
assert call('/api/enquiries',{**payload,'consent':False})[0]==400,'Missing consent was accepted'
assert call('/api/enquiries',{**payload,'email':'invalid'})[0]==400,'Invalid email was accepted'
assert call('/api/enquiries',{**payload,'website':'spam.invalid'})[0]==400,'Honeypot was accepted'
assert call('/api/enquiries',{**payload,'token':'tampered'})[0]==400,'Invalid signature was accepted'
assert call('/api/enquiries',payload,origin='https://untrusted.invalid')[0]==403,'Untrusted origin was accepted'
assert call('/api/private-enquiries')[0]==404,'Private read route was exposed'
with urllib.request.urlopen(urllib.request.Request(BASE+'/api/health',method='HEAD')) as head:
    assert head.status==200 and 'application/json' in head.headers['Content-Type'],'HEAD health route fell through to the SPA'
try:
    urllib.request.urlopen(urllib.request.Request(BASE+'/api/private-enquiries',method='HEAD'))
    raise AssertionError('Unknown API HEAD route fell through to the SPA')
except urllib.error.HTTPError as head_error: assert head_error.code==404
print('PASS: database-backed save, idempotency, replay protection, consent, email, honeypot, signed challenge, origin and route protection.')
print('Local test reference:',reference)
