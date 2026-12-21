"""Storage contract checks. Real PostgreSQL end-to-end tests live in artifacts/verify_postgresql.py."""
import unittest
from datetime import datetime
from app.storage import RecordStore


class StorageContractTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.store = RecordStore()

    async def test_dates_and_snapshots_are_consistent(self):
        created = await self.store.insert("chat_sessions", {"user_id": "a", "timestamp": datetime(2026, 1, 1), "content": "original"})
        self.assertEqual(created["timestamp"], "2026-01-01T00:00:00")
        created["content"] = "changed outside store"
        saved = await self.store.find_one("chat_sessions", {"id": created["id"]})
        self.assertEqual(saved["content"], "original")

    async def test_replace_keeps_per_user_identity(self):
        first = await self.store.replace("student_profiles", {"user_id": "a"}, {"education": {"degree": "CS"}})
        second = await self.store.replace("student_profiles", {"user_id": "a"}, {"id": "different", "education": {"degree": "IT"}})
        self.assertEqual(first["id"], second["id"])
        self.assertEqual(len(await self.store.find_many("student_profiles")), 1)
        self.assertEqual(second["education"]["degree"], "IT")

    async def test_filters_and_deletes_are_user_scoped(self):
        await self.store.insert("chat_sessions", {"user_id": "a", "conversation_id": "same"})
        await self.store.insert("chat_sessions", {"user_id": "b", "conversation_id": "same"})
        self.assertEqual(await self.store.delete("chat_sessions", {"user_id": "a", "conversation_id": "same"}), 1)
        remaining = await self.store.find_many("chat_sessions", {"conversation_id": "same"})
        self.assertEqual([row["user_id"] for row in remaining], ["b"])

    async def test_sort_and_limit(self):
        for day in (3, 1, 2):
            await self.store.insert("chat_sessions", {"timestamp": datetime(2026, 1, day)})
        latest = await self.store.find_many("chat_sessions", sort="timestamp", descending=True, limit=2)
        self.assertEqual([d["timestamp"] for d in latest], ["2026-01-03T00:00:00", "2026-01-02T00:00:00"])

    async def test_unknown_table_rejected(self):
        with self.assertRaises(ValueError):
            await self.store.find_many("not_a_table")

    async def test_missing_record_is_none(self):
        self.assertIsNone(await self.store.find_one("users", {"id": "missing"}))


if __name__ == "__main__":
    unittest.main()
