"""App entry point: uvicorn app.main:app"""
import asyncio
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.db import Base, SessionLocal, engine
from app.core.errors import AppError
from app.routers import auth, bookings, host, listings, messages, wishlists
from app.seed.run import seed_if_empty
from app.services.bookings import sync_statuses

SWEEP_SECONDS = 300
logger = logging.getLogger("staybnb")


def sweep_once() -> None:
    with SessionLocal() as db:
        sync_statuses(db)


async def sweep_forever() -> None:
    while True:
        try:
            await run_in_threadpool(sweep_once)
        except Exception:  # keep sweeping; reads also sync, so nothing is lost
            logger.exception("Booking sweep failed")
        await asyncio.sleep(SWEEP_SECONDS)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    if settings.seed_on_boot:
        await run_in_threadpool(seed_if_empty)
    else:
        Base.metadata.create_all(engine)
    sweeper = asyncio.create_task(sweep_forever())
    yield
    sweeper.cancel()
    with suppress(asyncio.CancelledError):
        await sweeper


app = FastAPI(title="Staybnb API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware, allow_origins=[settings.frontend_origin], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


def error_body(code: str, message: str, fields: dict[str, str] | None = None) -> dict[str, object]:
    return {"error": {"code": code, "message": message, "fields": fields or {}}}


@app.exception_handler(AppError)
def on_app_error(_: Request, error: AppError) -> JSONResponse:
    return JSONResponse(error_body(error.code, error.message), status_code=error.status)


@app.exception_handler(RequestValidationError)
def on_validation_error(_: Request, error: RequestValidationError) -> JSONResponse:
    fields = {
        ".".join(str(part) for part in item["loc"][1:]) or "request":
            item["msg"].removeprefix("Value error, ")
        for item in error.errors()
    }
    message = next(iter(fields.values()), "Check the form and try again.")
    return JSONResponse(error_body("validation", message, fields), status_code=422)


PREFIX = "/api/v1"
for module in (auth, listings, bookings, messages, wishlists, host):
    app.include_router(module.router, prefix=PREFIX)

settings.upload_dir.mkdir(parents=True, exist_ok=True)
app.mount(f"{PREFIX}/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")


@app.get(f"{PREFIX}/health", tags=["meta"])
def health() -> dict[str, str]:
    return {"status": "ok"}
