"""Async PostgreSQL persistence for the application's nested domain records.

Each domain has its own table. JSONB keeps existing API models intact; SQL
parameters and a fixed table allowlist prevent request values becoming SQL.
An explicit unconfigured development mode uses copied in-memory records.
"""
import copy
import json
import logging
import uuid
from datetime import date, datetime
from pathlib import Path

from psycopg import sql
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import AsyncConnectionPool

logger = logging.getLogger("studentpulse.storage")
TABLES = frozenset({"users", "student_profiles", "skill_analyses", "mock_interviews", "action_plans", "chat_sessions", "quiz_sessions"})
SINGLE_PER_USER = frozenset({"student_profiles", "action_plans"})


def _encode(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    raise TypeError(f"Unsupported record value: {type(value).__name__}")


def _json(value):
    return json.dumps(value, default=_encode)


class RecordStore:
    def __init__(self):
        self.pool = None
        self.memory = {table: {} for table in TABLES}

    def _table(self, table):
        if table not in TABLES:
            raise ValueError("Unknown record table")
        return sql.Identifier("studentpulse", table)

    def _where(self, filters):
        parts, params = [], []
        for field, value in filters.items():
            if field == "id":
                parts.append(sql.SQL("id = %s"))
                params.append(str(value))
            else:
                parts.append(sql.SQL("data ->> %s = %s"))
                params.extend([field, str(value)])
        return sql.SQL(" AND ").join(parts) if parts else sql.SQL("TRUE"), params

    async def connect(self, database_url):
        if not database_url:
            logger.warning("DATABASE_URL is not set; using temporary in-memory development storage.")
            return
        pool = AsyncConnectionPool(database_url, min_size=1, max_size=5,
                                   open=False, kwargs={"row_factory": dict_row, "connect_timeout": 10})
        try:
            await pool.open(wait=True, timeout=15)
            async with pool.connection() as conn:
                migration = Path(__file__).parents[1] / "migrations" / "001_postgresql.sql"
                await conn.execute(migration.read_text(encoding="utf-8"), prepare=False)
        except Exception:
            await pool.close()
            # Do not expose the connection URL/password in the error or silently
            # switch to ephemeral storage when a configured database is broken.
            raise RuntimeError("PostgreSQL startup failed. Check DATABASE_URL, connectivity, and schema permissions.") from None
        self.pool = pool
        logger.info("Connected to PostgreSQL; domain tables are ready.")

    async def close(self):
        if self.pool:
            await self.pool.close()
            self.pool = None

    async def find_many(self, table, filters=None, sort=None, descending=False, limit=None):
        table_sql = self._table(table)
        filters = filters or {}
        if not self.pool:
            rows = [copy.deepcopy(d) for d in self.memory[table].values()
                    if all(str(d.get(k)) == str(v) for k, v in filters.items())]
            if sort:
                rows.sort(key=lambda d: str(d.get(sort) or ""), reverse=descending)
            return rows if limit is None else rows[:limit]
        where, params = self._where(filters)
        query = sql.SQL("SELECT data FROM {} WHERE {}").format(table_sql, where)
        if sort:
            query += sql.SQL(" ORDER BY data ->> %s {} NULLS LAST").format(sql.SQL("DESC" if descending else "ASC"))
            params.append(sort)
        if limit is not None:
            query += sql.SQL(" LIMIT %s")
            params.append(limit)
        async with self.pool.connection() as conn:
            cur = await conn.execute(query, params)
            return [row["data"] for row in await cur.fetchall()]

    async def find_one(self, table, filters, sort=None, descending=False):
        rows = await self.find_many(table, filters, sort, descending, limit=1)
        return rows[0] if rows else None

    async def insert(self, table, document):
        table_sql = self._table(table)
        doc = copy.deepcopy(document)
        doc["id"] = doc.get("id") or str(uuid.uuid4())
        # Normalize dates in both storage modes so all callers get the same shape.
        doc = json.loads(_json(doc))
        if not self.pool:
            self.memory[table][doc["id"]] = doc
        else:
            async with self.pool.connection() as conn:
                await conn.execute(sql.SQL("INSERT INTO {} (id, data) VALUES (%s, %s)").format(table_sql), [doc["id"], Jsonb(doc)])
        return copy.deepcopy(doc)

    async def replace(self, table, filters, document):
        table_sql = self._table(table)
        existing = await self.find_one(table, filters)
        doc = {**copy.deepcopy(document), **filters}
        doc["id"] = existing["id"] if existing else (doc.get("id") or str(uuid.uuid4()))
        doc = json.loads(_json(doc))
        if not self.pool:
            self.memory[table][doc["id"]] = doc
        else:
            conflict = sql.SQL("((data ->> 'user_id'))") if table in SINGLE_PER_USER else sql.SQL("(id)")
            # Keep the database identity on concurrent per-user profile/plan creation.
            query = sql.SQL("""INSERT INTO {} AS existing (id, data) VALUES (%s, %s)
                ON CONFLICT {} DO UPDATE SET
                data = EXCLUDED.data || jsonb_build_object('id', existing.id), updated_at = now()
                RETURNING data""").format(table_sql, conflict)
            async with self.pool.connection() as conn:
                cur = await conn.execute(query, [doc["id"], Jsonb(doc)])
                doc = (await cur.fetchone())["data"]
        return copy.deepcopy(doc)

    async def delete(self, table, filters):
        table_sql = self._table(table)
        if not self.pool:
            ids = [d["id"] for d in await self.find_many(table, filters)]
            for record_id in ids:
                del self.memory[table][record_id]
            return len(ids)
        where, params = self._where(filters)
        async with self.pool.connection() as conn:
            cur = await conn.execute(sql.SQL("DELETE FROM {} WHERE {}").format(table_sql, where), params)
            return cur.rowcount


store = RecordStore()
