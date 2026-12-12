"""Engine, sessions and the write-transaction helper.

SQLite's Python driver normally delays BEGIN until the first write. That leaves
a gap between "are these dates free?" and "insert booking". We turn the driver's
own transaction handling off and emit BEGIN ourselves, so a booking can ask for
BEGIN IMMEDIATE and hold the single write lock for check + insert.
"""
from collections.abc import Iterator

from fastapi import Request
from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


def build_engine(url: str) -> Engine:
    engine = create_engine(url, connect_args={"check_same_thread": False, "timeout": 15})

    @event.listens_for(engine, "connect")
    def on_connect(dbapi_connection, _record) -> None:
        dbapi_connection.isolation_level = None  # we control BEGIN below
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.close()

    @event.listens_for(engine, "begin")
    def on_begin(connection) -> None:
        immediate = connection.get_execution_options().get("immediate", False)
        connection.exec_driver_sql("BEGIN IMMEDIATE" if immediate else "BEGIN")

    return engine


engine = build_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def get_db(request: Request) -> Iterator[Session]:
    """One session per request. Anything but a GET takes the write lock up front,
    because SQLite can't upgrade a read transaction once another writer commits."""
    with SessionLocal() as session:
        if request.method != "GET":
            session.connection(execution_options={"immediate": True})
        yield session


def begin_immediate(db: Session) -> None:
    """End the current read transaction and start one that owns the write lock.

    Cached objects are expired so that checks made after this see fresh rows.
    """
    db.commit()
    db.expire_all()
    db.connection(execution_options={"immediate": True})
