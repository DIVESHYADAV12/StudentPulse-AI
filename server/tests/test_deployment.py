import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import httpx
from fastapi import FastAPI, HTTPException
from pydantic import ValidationError
from app.web import mount_frontend
from app.config import Settings, settings
from app.routes.auth import AIConfigRequest, save_groq_config, save_ai_config


class ProductionSettingsTests(unittest.TestCase):
    def test_production_requires_persistent_database_and_unique_secret(self):
        for database,secret in [('', 's'*48),('postgresql://user:password@host/db','short'),('postgresql://user:password@host/db','dev-secret-key-studentpulse-ai-super-secure-token-2026')]:
            with self.subTest(database=bool(database),secret_length=len(secret)),self.assertRaises(ValidationError):
                Settings(_env_file=None,ENVIRONMENT='production',DATABASE_URL=database,JWT_SECRET=secret)
        config=Settings(_env_file=None,ENVIRONMENT='production',DATABASE_URL='postgresql://user:password@host/db',JWT_SECRET='s'*48)
        self.assertEqual(config.ENVIRONMENT,'production')


class DeploymentTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.directory=tempfile.TemporaryDirectory()
        self.root=Path(self.directory.name)
        (self.root/'assets').mkdir()
        (self.root/'index.html').write_text('<html>StudentPulse SPA</html>',encoding='utf-8')
        (self.root/'assets/app-test.js').write_text('console.log("app")',encoding='utf-8')
        self.app=FastAPI()
        @self.app.get('/api/health')
        async def health(): return {'status':'healthy'}
        mount_frontend(self.app,self.root)
        self.client=httpx.AsyncClient(transport=httpx.ASGITransport(self.app),base_url='http://test')

    async def asyncTearDown(self):
        await self.client.aclose()
        self.directory.cleanup()

    async def test_spa_root_and_deep_link_refresh(self):
        for route in ['/','/dashboard','/career-mentor','/skill-quiz']:
            r=await self.client.get(route)
            self.assertEqual(r.status_code,200)
            self.assertIn('StudentPulse SPA',r.text)
            self.assertEqual(r.headers['cache-control'],'no-cache')

    async def test_api_routes_are_not_shadowed_by_frontend(self):
        r=await self.client.get('/api/health')
        self.assertEqual(r.json(),{'status':'healthy'})
        r=await self.client.get('/api/v1/unknown')
        self.assertEqual(r.status_code,404)
        self.assertNotIn('StudentPulse SPA',r.text)

    async def test_assets_and_missing_files_have_correct_behavior(self):
        r=await self.client.get('/assets/app-test.js')
        self.assertEqual(r.status_code,200)
        self.assertIn('immutable',r.headers['cache-control'])
        for route in ['/assets/missing.js','/missing.svg','/%2e%2e/outside.txt']:
            r=await self.client.get(route)
            self.assertEqual(r.status_code,404)

    async def test_missing_frontend_build_fails_explicitly(self):
        with self.assertRaises(RuntimeError):
            mount_frontend(FastAPI(),self.root/'missing')

    async def test_public_ai_key_mutators_disabled_in_production(self):
        with patch.object(settings,'ENVIRONMENT','production'):
            for fn in [save_groq_config,save_ai_config]:
                with self.assertRaises(HTTPException) as result:
                    await fn(AIConfigRequest(api_key='test-key'))
                self.assertEqual(result.exception.status_code,404)


if __name__=='__main__':unittest.main()
