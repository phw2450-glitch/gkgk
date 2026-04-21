from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from analysis_engine import AnalyzeInput, analyze_chart


class AnalyzeRequest(BaseModel):
    symbol: str = Field(..., min_length=1)
    current_price: float = Field(..., gt=0)
    float_shares: float = Field(..., gt=0)
    today_volume: float = Field(..., ge=0)
    recent_5d_volume: float = Field(..., ge=0)
    timeframe: str = Field(default="1분봉")
    trade_style: str = Field(default="혼합형")
    notes: str = Field(default="")
    image_count: int = Field(default=0, ge=0)


app = FastAPI(title="급등주 자리분석 보조도구 API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/analyze")
def analyze(request: AnalyzeRequest) -> dict:
    payload = AnalyzeInput(
        symbol=request.symbol,
        current_price=request.current_price,
        float_shares=request.float_shares,
        today_volume=request.today_volume,
        recent_5d_volume=request.recent_5d_volume,
        timeframe=request.timeframe,
        trade_style=request.trade_style,
        notes=request.notes,
        image_count=request.image_count,
    )
    return analyze_chart(payload)
