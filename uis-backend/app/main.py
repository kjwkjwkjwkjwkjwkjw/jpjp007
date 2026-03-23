"""
app/main.py — UIS 입학관리시스템 FastAPI 앱
"""
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from app.api.v1 import auth, admission, scoring
from app.api.v1.db3          import router as db3_router
from app.api.v1.suneung      import router as suneung_router
from app.api.v1.registration import (
    reg_router, sch_router, tuition_router, report_router
)
from app.api.v1.notifications import router as notify_router
from app.api.v1.transfer import router as transfer_router
from app.core.config   import settings
from app.core.database import check_db_connection


@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"🚀 UIS v{settings.APP_VERSION} 시작 — {settings.SCHOOL_NAME}")
    db_ok = await check_db_connection()
    print(f"   DB: {'✅' if db_ok else '⚠️ 연결 실패'}")
    yield
    print("👋 종료")


app = FastAPI(
    title="UIS 입학관리시스템 API",
    version=settings.APP_VERSION,
    description="""
## 유이즈소프트 범용 대학 입학관리시스템
모집요강 / 원서접수 / 수능·학생부 / 사정엔진 / 등록 / 장학금 / 학적이관
    """,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1024)

@app.middleware("http")
async def timing(request: Request, call_next):
    t0 = time.perf_counter()
    resp = await call_next(request)
    resp.headers["X-Process-Time"] = f"{(time.perf_counter()-t0)*1000:.1f}ms"
    return resp

@app.exception_handler(404)
async def not_found(request, exc):
    return JSONResponse(404, {"success": False, "message": "리소스를 찾을 수 없습니다"})

@app.exception_handler(500)
async def server_err(request, exc):
    return JSONResponse(500, {"success": False, "message": "서버 오류가 발생했습니다"})


PREFIX = "/api/v1"
app.include_router(auth.router,       prefix=PREFIX)
app.include_router(admission.router,  prefix=PREFIX)
app.include_router(scoring.router,    prefix=PREFIX)
app.include_router(db3_router,        prefix=PREFIX)
app.include_router(suneung_router,    prefix=PREFIX)
app.include_router(reg_router,        prefix=PREFIX)
app.include_router(sch_router,        prefix=PREFIX)
app.include_router(tuition_router,    prefix=PREFIX)
app.include_router(report_router,     prefix=PREFIX)


@app.get("/health", tags=["system"])
async def health():
    db_ok = await check_db_connection()
    return {"status": "healthy" if db_ok else "degraded", "version": settings.APP_VERSION}

@app.get("/", tags=["system"])
async def root():
    return {"app": "UIS 입학관리시스템", "version": settings.APP_VERSION, "docs": "/docs"}
