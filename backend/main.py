from contextlib import asynccontextmanager

from fastapi import UploadFile
from pydantic import BaseModel, Field

from . import cloud, rag


@asynccontextmanager
async def lifespan(app):
    app.state.store = rag.Store()
    try:
        yield
    finally:
        app.state.store.vectors.close()


app = cloud.api("GearTrace", lifespan=lifespan)


class History(BaseModel):
    q: str = Field(max_length=500)
    answer: str = Field(max_length=1500)


class Question(BaseModel):
    q: str = Field(min_length=1, max_length=500, pattern=r"\S")
    history: list[History] = Field(default_factory=list, max_length=3)


@app.get("/api/documents")
def documents():
    return rag.uploads()


@app.post("/api/documents")
async def upload(file: UploadFile):
    from starlette.concurrency import run_in_threadpool

    return await run_in_threadpool(rag.ingest, file.filename or "", await file.read(8 * 1024**2 + 1))


@app.delete("/api/documents/{doc}")
async def delete(doc: str):
    async with rag.LOCK:
        app.state.store.remove(doc)
    return {"ok": True}


@app.post("/api/ask")
async def ask(body: Question):
    return await app.state.store.answer(body.q.strip(), [h.model_dump() for h in body.history])


if __name__ == "__main__":
    cloud.serve(app, 8711)
