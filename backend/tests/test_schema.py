from sqlalchemy import inspect, text

import app.models  # noqa: F401  (registers tables)
from app.core.db import Base, build_engine


def test_schema_builds_with_foreign_keys_and_wal(tmp_path):
    engine = build_engine(f"sqlite:///{(tmp_path / 't.db').as_posix()}")
    Base.metadata.create_all(engine)
    tables = set(inspect(engine).get_table_names())
    assert {"listings", "bookings", "payments", "reviews", "wishlist_items"} <= tables
    with engine.connect() as conn:
        assert conn.execute(text("PRAGMA foreign_keys")).scalar() == 1
        assert conn.execute(text("PRAGMA journal_mode")).scalar() == "wal"
    engine.dispose()
