import asyncio
import sys

import uvicorn
from app.config import settings

if __name__ == "__main__":
    config = uvicorn.Config("app.main:app", host="0.0.0.0", port=settings.PORT, reload=False)
    server = uvicorn.Server(config)
    if sys.platform == "win32":
        # Psycopg async sockets require SelectorEventLoop on Windows.
        # Supplying the factory directly also supports Uvicorn versions which
        # choose their own loop and ignore a global event-loop policy.
        asyncio.run(server.serve(), loop_factory=asyncio.SelectorEventLoop)
    else:
        asyncio.run(server.serve())
