import unittest
from unified.assets import identity, digest
class Assets(unittest.TestCase):
    def test_identity(self):
        a=dict(seed=2,prompt='ridge',orientation='landscape')
        b=dict(a,orientation='portrait')
        self.assertNotEqual(identity(a)[0],identity(b)[0])
        self.assertEqual(identity(a)[1],identity(b)[1][::-1])
        self.assertNotEqual(digest(b'first'),digest(b'other'))
