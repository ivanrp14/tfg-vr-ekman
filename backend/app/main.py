from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.api.routes import (
    analytics,
    auth,
    export,
    form_responses,
    forms,
    health,
    images,
    participants,
    results,
    scenario_orders,
    sessions,
    settings as settings_routes,
)
from app.core.config import get_settings
from app.core.exceptions import (
    AppError,
    app_error_handler,
    http_exception_handler,
    validation_exception_handler,
)
from app.core.limiter import limiter

settings = get_settings()

app = FastAPI(
    title="TFG VR Ekman API",
    version="0.2.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_exception_handler(AppError, app_error_handler)
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)

# CORS must be added before all other middlewares so that every response
# (including 500 errors) carries the Access-Control-Allow-Origin header.
# See: https://fastapi.tiangolo.com/tutorial/cors/
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SlowAPIMiddleware)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(participants.router)
app.include_router(scenario_orders.router)
app.include_router(sessions.router)
app.include_router(form_responses.router)
app.include_router(forms.router)
app.include_router(images.router)
app.include_router(results.router)
app.include_router(analytics.router)
app.include_router(export.router)
app.include_router(settings_routes.router)
