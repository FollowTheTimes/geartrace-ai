import json

import pytest
from fastapi import HTTPException
from pypdf import PdfReader

from backend import cloud, rag

cases = json.loads((cloud.ROOT / "src/checks.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("row", cases)
def test_keyword(row):
    hits = rag.rank(row["q"], rag.eligible(row["q"], rag.SEED))
    if row["id"]:
        assert row["id"] in [h["id"] for h in hits]
    else:
        assert not hits


@pytest.mark.parametrize("p", rag.SEED)
def test_source_pages(p):
    doc = PdfReader(cloud.ROOT / "public/manual" / (p["doc"] + ".pdf"))
    page = doc.pages[p["page"] - 1].extract_text().replace("\n", "")
    assert p["title"] in page
    assert p["text"][:10] in page


def test_ingestion(tmp_path, monkeypatch):
    monkeypatch.setattr(cloud, "DATA", tmp_path)
    for name in ["试验.md", "试验.txt"]:
        items = rag.ingest(name, ("生产记录。" * 140).encode())
        assert len(items) > 1
    assert len(rag.uploads()) == len(items)
    pages = rag.ingest("手册.pdf", (cloud.ROOT / "public/manual/guide.pdf").read_bytes())
    assert any(p["page"] == 4 and "偏移" in p["text"] for p in pages)
    for filename, value in [("bad.pdf", b"bad"), ("empty.txt", b""), ("file.bin", b"xx")]:
        with pytest.raises(HTTPException):
            rag.ingest(filename, value)


async def test_cached_vectors_and_unknown_citations(tmp_path, monkeypatch):
    monkeypatch.setattr(cloud, "DATA", tmp_path)
    calls = []

    async def embed(text):
        calls.append(len(text))
        return [[1.0] + [0.0] * (rag.DIM - 1) for _ in text], len(text)

    async def invalid(*args, **kwargs):
        return {"ids": ["fake"], "answer": "unsupported"}, {}

    monkeypatch.setattr(rag, "embed", embed)
    monkeypatch.setattr(cloud, "chat", invalid)
    s = rag.Store()
    try:
        for _ in range(2):
            assert (await s.answer("E17", []))["answer"] == rag.NO_ANSWER
        assert calls[0] > 1 and calls[1] == 1
    finally:
        s.vectors.close()


async def test_missing_citations_never_display(tmp_path, monkeypatch):
    monkeypatch.setattr(cloud, "DATA", tmp_path)

    async def incomplete(*args, **kwargs):
        return {"answer": "未完成的结果"}, {}

    async def semantic(text, pages):
        return {}, 1

    monkeypatch.setattr(cloud, "chat", incomplete)
    s = rag.Store()
    monkeypatch.setattr(s, "semantic", semantic)
    try:
        with pytest.raises(HTTPException, match="证据索引"):
            await s.answer("E17", [])
    finally:
        s.vectors.close()


async def test_incomplete_embeddings(monkeypatch):
    async def partial(*args):
        return {"data": []}

    monkeypatch.setattr(cloud, "call", partial)
    with pytest.raises(HTTPException) as exc:
        await rag.embed(["E17"])
    assert exc.value.status_code == 502


def test_keep_fault_id_and_use_new_edition_on_followup():
    before = [{"q": "为什么 E17 出现偏移？", "answer": "E17 的阈值为 ±1.5 mm。"}]
    assert rag.with_context("旧版阈值是多少？", before) == "E17 旧版阈值是多少？"
    before.append({"q": "旧版阈值是多少？", "answer": "旧版 E17 允许 ±2.0 mm。"})
    q = rag.with_context("新版本呢？", before)
    assert rag.rank(q, rag.eligible(q, rag.SEED))[0]["id"] == "guide-4"
    assert rag.with_context("旧版 E03 的指标", before) == "旧版 E03 的指标"
