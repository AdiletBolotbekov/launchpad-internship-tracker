import tempfile
import unittest
from pathlib import Path
from fastapi.testclient import TestClient
from backend.main import create_app

class TrackerTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.db=Path(self.tmp.name)/'test.sqlite3'
        self.client=TestClient(create_app(self.db))
    def tearDown(self):
        self.client.close()
        self.tmp.cleanup()
    def test_crud_and_persistence(self):
        self.assertEqual(len(self.client.get('/api/applications').json()),6)
        payload={'company':'Example Co','role':'Intern','status':'Applied','deadline':'2027-01-10'}
        resp=self.client.post('/api/applications',json=payload)
        self.assertEqual(resp.status_code,201)
        row=resp.json(); key=row['id']
        self.assertEqual(row['company'],'Example Co')
        payload['status']='Interview'
        self.assertEqual(self.client.put(f'/api/applications/{key}',json=payload).json()['status'],'Interview')
        with TestClient(create_app(self.db)) as later:
            self.assertEqual(len(later.get('/api/applications').json()),7)
            self.assertEqual(later.delete(f'/api/applications/{key}').status_code,204)
            self.assertEqual(later.delete(f'/api/applications/{key}').status_code,404)
    def test_validation_and_export(self):
        self.assertEqual(self.client.post('/api/applications',json={'company':' ','role':'Intern'}).status_code,422)
        self.assertEqual(self.client.post('/api/applications',json={'company':'Test','role':'Intern','status':'Unknown'}).status_code,422)
        self.assertEqual(self.client.post('/api/applications',json={'company':'Test','role':'Intern','deadline':'no'}).status_code,422)
        self.client.post('/api/applications',json={'company':'=1+1','role':'Intern'})
        res=self.client.get('/api/export')
        self.assertIn("'=1+1",res.text)
        self.assertIn('applications.csv',res.headers['content-disposition'])
if __name__=='__main__': unittest.main()
