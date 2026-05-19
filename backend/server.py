from fastapi import FastAPI, APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import io
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from openpyxl import Workbook

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ============ MODELS ============

class Verema(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: str  # ISO date
    parcela: str
    varietat: str
    kilos: float
    brix: Optional[float] = None
    notes: Optional[str] = ""
    created_at: str = Field(default_factory=now_iso)


class VeremaCreate(BaseModel):
    data: str
    parcela: str
    varietat: str
    kilos: float
    brix: Optional[float] = None
    notes: Optional[str] = ""


class Lot(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    codi: str  # human-readable code
    data_inici: str
    varietat: str
    litres_inicials: float
    diposit: str
    estat: str = "fermentacio"  # fermentacio, malolactica, criança, llest
    notes: Optional[str] = ""
    created_at: str = Field(default_factory=now_iso)


class LotCreate(BaseModel):
    codi: str
    data_inici: str
    varietat: str
    litres_inicials: float
    diposit: str
    estat: str = "fermentacio"
    notes: Optional[str] = ""


class LotUpdate(BaseModel):
    estat: Optional[str] = None
    notes: Optional[str] = None


class Additiu(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lot_id: str
    data: str
    tipus: str  # llevat, nutrient, SO2, clarificant, altres
    producte: str
    dosi: float
    unitat: str  # g/L, mg/L, kg, etc.
    notes: Optional[str] = ""
    created_at: str = Field(default_factory=now_iso)


class AdditiuCreate(BaseModel):
    lot_id: str
    data: str
    tipus: str
    producte: str
    dosi: float
    unitat: str
    notes: Optional[str] = ""


class Moviment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lot_id: str
    data: str
    tipus: str  # trasiego, correccio, merma
    litres_delta: float  # positive or negative
    notes: Optional[str] = ""
    created_at: str = Field(default_factory=now_iso)


class MovimentCreate(BaseModel):
    lot_id: str
    data: str
    tipus: str
    litres_delta: float
    notes: Optional[str] = ""


class Embotellat(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lot_id: str
    data: str
    litres: float
    format_l: float  # 0.75, 1.5
    ampolles: int
    codi_tirada: Optional[str] = ""
    varietat: Optional[str] = ""
    anyada: Optional[str] = ""
    cost_unitari: Optional[float] = 0.0
    created_at: str = Field(default_factory=now_iso)


class EmbotellatCreate(BaseModel):
    lot_id: str
    data: str
    litres: float
    format_l: float
    ampolles: int
    codi_tirada: Optional[str] = ""
    varietat: Optional[str] = ""
    anyada: Optional[str] = ""
    cost_unitari: Optional[float] = 0.0


class Neteja(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: str
    zona: str  # diposits, mangueres, bombes, embotelladora, terra
    tipus: str  # CIP, desinfeccio, alcali, acid, vapor
    producte: Optional[str] = ""
    concentracio: Optional[str] = ""
    responsable: Optional[str] = ""
    ok: bool = True
    notes: Optional[str] = ""
    created_at: str = Field(default_factory=now_iso)


class NetejaCreate(BaseModel):
    data: str
    zona: str
    tipus: str
    producte: Optional[str] = ""
    concentracio: Optional[str] = ""
    responsable: Optional[str] = ""
    ok: bool = True
    notes: Optional[str] = ""


class Venda(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: str
    client: str
    embotellat_id: str  # which bottling/SKU
    quantitat: int  # bottles
    preu_unitari: float
    descompte: float = 0.0
    canal: str = "bodega"  # bodega, horeca, online
    notes: Optional[str] = ""
    created_at: str = Field(default_factory=now_iso)


class VendaCreate(BaseModel):
    data: str
    client: str
    embotellat_id: str
    quantitat: int
    preu_unitari: float
    descompte: float = 0.0
    canal: str = "bodega"
    notes: Optional[str] = ""


# ============ HELPERS ============

def strip_id(doc: dict) -> dict:
    if not doc:
        return doc
    doc.pop("_id", None)
    return doc


async def lot_litres_actuals(lot_id: str) -> float:
    """Compute remaining bulk litres for a lot."""
    lot = await db.lots.find_one({"id": lot_id}, {"_id": 0})
    if not lot:
        return 0.0
    base = float(lot.get("litres_inicials", 0))
    mov_cur = db.moviments.find({"lot_id": lot_id}, {"_id": 0})
    delta = 0.0
    async for m in mov_cur:
        delta += float(m.get("litres_delta", 0))
    emb_cur = db.embotellats.find({"lot_id": lot_id}, {"_id": 0})
    bottled = 0.0
    async for e in emb_cur:
        bottled += float(e.get("litres", 0))
    return base + delta - bottled


async def embotellat_ampolles_actuals(emb_id: str) -> int:
    emb = await db.embotellats.find_one({"id": emb_id}, {"_id": 0})
    if not emb:
        return 0
    sold_cur = db.vendes.find({"embotellat_id": emb_id}, {"_id": 0})
    sold = 0
    async for v in sold_cur:
        sold += int(v.get("quantitat", 0))
    return int(emb.get("ampolles", 0)) - sold


# ============ ROUTES ============

@api_router.get("/")
async def root():
    return {"message": "Finca Bodega API"}


# ----- VEREMA -----
@api_router.post("/veremes", response_model=Verema)
async def create_verema(payload: VeremaCreate):
    obj = Verema(**payload.dict())
    await db.veremes.insert_one(obj.dict())
    return obj


@api_router.get("/veremes", response_model=List[Verema])
async def list_veremes():
    items = await db.veremes.find({}, {"_id": 0}).sort("data", -1).to_list(1000)
    return [Verema(**i) for i in items]


@api_router.delete("/veremes/{item_id}")
async def delete_verema(item_id: str):
    await db.veremes.delete_one({"id": item_id})
    return {"ok": True}


# ----- LOTS -----
@api_router.post("/lots", response_model=Lot)
async def create_lot(payload: LotCreate):
    obj = Lot(**payload.dict())
    await db.lots.insert_one(obj.dict())
    return obj


@api_router.get("/lots", response_model=List[Lot])
async def list_lots():
    items = await db.lots.find({}, {"_id": 0}).sort("data_inici", -1).to_list(1000)
    return [Lot(**i) for i in items]


@api_router.get("/lots/{lot_id}")
async def get_lot(lot_id: str):
    lot = await db.lots.find_one({"id": lot_id}, {"_id": 0})
    if not lot:
        raise HTTPException(404, "Lot not found")
    litres = await lot_litres_actuals(lot_id)
    return {**lot, "litres_actuals": litres}


@api_router.patch("/lots/{lot_id}")
async def update_lot(lot_id: str, payload: LotUpdate):
    update = {k: v for k, v in payload.dict().items() if v is not None}
    if update:
        await db.lots.update_one({"id": lot_id}, {"$set": update})
    lot = await db.lots.find_one({"id": lot_id}, {"_id": 0})
    return lot


@api_router.delete("/lots/{lot_id}")
async def delete_lot(lot_id: str):
    await db.lots.delete_one({"id": lot_id})
    return {"ok": True}


# ----- ADDITIUS -----
@api_router.post("/additius", response_model=Additiu)
async def create_additiu(payload: AdditiuCreate):
    obj = Additiu(**payload.dict())
    await db.additius.insert_one(obj.dict())
    return obj


@api_router.get("/additius", response_model=List[Additiu])
async def list_additius(lot_id: Optional[str] = None):
    q = {"lot_id": lot_id} if lot_id else {}
    items = await db.additius.find(q, {"_id": 0}).sort("data", -1).to_list(1000)
    return [Additiu(**i) for i in items]


@api_router.delete("/additius/{item_id}")
async def delete_additiu(item_id: str):
    await db.additius.delete_one({"id": item_id})
    return {"ok": True}


# ----- MOVIMENTS -----
@api_router.post("/moviments", response_model=Moviment)
async def create_moviment(payload: MovimentCreate):
    obj = Moviment(**payload.dict())
    await db.moviments.insert_one(obj.dict())
    return obj


@api_router.get("/moviments", response_model=List[Moviment])
async def list_moviments(lot_id: Optional[str] = None):
    q = {"lot_id": lot_id} if lot_id else {}
    items = await db.moviments.find(q, {"_id": 0}).sort("data", -1).to_list(1000)
    return [Moviment(**i) for i in items]


@api_router.delete("/moviments/{item_id}")
async def delete_moviment(item_id: str):
    await db.moviments.delete_one({"id": item_id})
    return {"ok": True}


# ----- EMBOTELLATS -----
@api_router.post("/embotellats", response_model=Embotellat)
async def create_embotellat(payload: EmbotellatCreate):
    obj = Embotellat(**payload.dict())
    await db.embotellats.insert_one(obj.dict())
    return obj


@api_router.get("/embotellats", response_model=List[Embotellat])
async def list_embotellats():
    items = await db.embotellats.find({}, {"_id": 0}).sort("data", -1).to_list(1000)
    return [Embotellat(**i) for i in items]


@api_router.delete("/embotellats/{item_id}")
async def delete_embotellat(item_id: str):
    await db.embotellats.delete_one({"id": item_id})
    return {"ok": True}


# ----- NETEJA -----
@api_router.post("/neteja", response_model=Neteja)
async def create_neteja(payload: NetejaCreate):
    obj = Neteja(**payload.dict())
    await db.neteja.insert_one(obj.dict())
    return obj


@api_router.get("/neteja", response_model=List[Neteja])
async def list_neteja():
    items = await db.neteja.find({}, {"_id": 0}).sort("data", -1).to_list(1000)
    return [Neteja(**i) for i in items]


@api_router.delete("/neteja/{item_id}")
async def delete_neteja(item_id: str):
    await db.neteja.delete_one({"id": item_id})
    return {"ok": True}


# ----- VENDES -----
@api_router.post("/vendes", response_model=Venda)
async def create_venda(payload: VendaCreate):
    obj = Venda(**payload.dict())
    await db.vendes.insert_one(obj.dict())
    return obj


@api_router.get("/vendes", response_model=List[Venda])
async def list_vendes():
    items = await db.vendes.find({}, {"_id": 0}).sort("data", -1).to_list(1000)
    return [Venda(**i) for i in items]


@api_router.delete("/vendes/{item_id}")
async def delete_venda(item_id: str):
    await db.vendes.delete_one({"id": item_id})
    return {"ok": True}


# ----- STOCK -----
@api_router.get("/stock/granel")
async def stock_granel():
    """Bulk stock by lot."""
    lots = await db.lots.find({}, {"_id": 0}).to_list(1000)
    result = []
    for lot in lots:
        litres = await lot_litres_actuals(lot["id"])
        result.append({
            "lot_id": lot["id"],
            "codi": lot["codi"],
            "varietat": lot["varietat"],
            "diposit": lot["diposit"],
            "estat": lot["estat"],
            "litres_inicials": lot["litres_inicials"],
            "litres_actuals": round(litres, 2),
        })
    return result


@api_router.get("/stock/embotellat")
async def stock_embotellat():
    """Bottled stock by bottling record / SKU."""
    embs = await db.embotellats.find({}, {"_id": 0}).to_list(1000)
    result = []
    for e in embs:
        actual = await embotellat_ampolles_actuals(e["id"])
        result.append({
            "embotellat_id": e["id"],
            "data": e["data"],
            "varietat": e.get("varietat", ""),
            "anyada": e.get("anyada", ""),
            "format_l": e["format_l"],
            "codi_tirada": e.get("codi_tirada", ""),
            "ampolles_inicials": e["ampolles"],
            "ampolles_actuals": actual,
            "cost_unitari": e.get("cost_unitari", 0.0),
        })
    return result


# ----- DASHBOARD -----
@api_router.get("/dashboard")
async def dashboard():
    # Litres in bulk stock total
    granel = await stock_granel()
    total_litres = sum(g["litres_actuals"] for g in granel)
    lots_actius = sum(1 for g in granel if g["litres_actuals"] > 0)

    # Bottled this month
    now = datetime.now(timezone.utc)
    month_prefix = now.strftime("%Y-%m")
    embs = await db.embotellats.find({}, {"_id": 0}).to_list(1000)
    ampolles_mes = sum(int(e["ampolles"]) for e in embs if e["data"].startswith(month_prefix))

    # Sales this month
    vendes = await db.vendes.find({}, {"_id": 0}).to_list(1000)
    vendes_mes = [v for v in vendes if v["data"].startswith(month_prefix)]
    ingressos_mes = sum(
        (float(v["preu_unitari"]) * int(v["quantitat"]) - float(v.get("descompte", 0)))
        for v in vendes_mes
    )

    # Margin estimate: revenue - (qty * cost_unitari of related embotellat)
    cost_mes = 0.0
    emb_map = {e["id"]: e for e in embs}
    for v in vendes_mes:
        emb = emb_map.get(v["embotellat_id"])
        if emb:
            cost_mes += int(v["quantitat"]) * float(emb.get("cost_unitari", 0))
    marge_mes = ingressos_mes - cost_mes

    # Production by month (last 6 months from veremes kilos)
    veremes = await db.veremes.find({}, {"_id": 0}).to_list(1000)
    prod_map: dict = {}
    for v in veremes:
        key = v["data"][:7]
        prod_map[key] = prod_map.get(key, 0) + float(v["kilos"])
    prod_series = sorted(prod_map.items())[-6:]

    # Bottled per month series (last 6 months)
    emb_map_month: dict = {}
    for e in embs:
        key = e["data"][:7]
        emb_map_month[key] = emb_map_month.get(key, 0) + int(e["ampolles"])
    emb_series = sorted(emb_map_month.items())[-6:]

    # Low stock alerts (bulk < 50L or bottled < 12 bottles)
    alertes_stock_baix = sum(1 for g in granel if 0 < g["litres_actuals"] < 50)
    bot_stock = await stock_embotellat()
    alertes_stock_baix += sum(1 for b in bot_stock if 0 < b["ampolles_actuals"] < 12)

    neteja_pendent = 0  # placeholder

    return {
        "total_litres_granel": round(total_litres, 2),
        "lots_actius": lots_actius,
        "ampolles_aquest_mes": ampolles_mes,
        "ingressos_mes": round(ingressos_mes, 2),
        "marge_mes": round(marge_mes, 2),
        "produccio_mensual": [{"mes": k, "kilos": v} for k, v in prod_series],
        "embotellat_mensual": [{"mes": k, "ampolles": v} for k, v in emb_series],
        "alertes_stock_baix": alertes_stock_baix,
        "neteja_pendent": neteja_pendent,
    }


# ----- EXPORT -----
@api_router.get("/export/excel")
async def export_excel():
    wb = Workbook()
    # Remove default sheet
    wb.remove(wb.active)

    async def write_sheet(name: str, coll_name: str, headers: list, fields: list):
        ws = wb.create_sheet(title=name)
        ws.append(headers)
        items = await db[coll_name].find({}, {"_id": 0}).to_list(10000)
        for it in items:
            ws.append([it.get(f, "") for f in fields])

    await write_sheet(
        "Verema", "veremes",
        ["ID", "Data", "Parcel·la", "Varietat", "Kilos", "Brix", "Notes"],
        ["id", "data", "parcela", "varietat", "kilos", "brix", "notes"],
    )
    await write_sheet(
        "Lots", "lots",
        ["ID", "Codi", "Data Inici", "Varietat", "Litres Inicials", "Dipòsit", "Estat", "Notes"],
        ["id", "codi", "data_inici", "varietat", "litres_inicials", "diposit", "estat", "notes"],
    )
    await write_sheet(
        "Additius", "additius",
        ["ID", "Lot ID", "Data", "Tipus", "Producte", "Dosi", "Unitat", "Notes"],
        ["id", "lot_id", "data", "tipus", "producte", "dosi", "unitat", "notes"],
    )
    await write_sheet(
        "Moviments", "moviments",
        ["ID", "Lot ID", "Data", "Tipus", "Litres Delta", "Notes"],
        ["id", "lot_id", "data", "tipus", "litres_delta", "notes"],
    )
    await write_sheet(
        "Embotellats", "embotellats",
        ["ID", "Lot ID", "Data", "Litres", "Format L", "Ampolles", "Codi Tirada", "Varietat", "Anyada", "Cost Unitari"],
        ["id", "lot_id", "data", "litres", "format_l", "ampolles", "codi_tirada", "varietat", "anyada", "cost_unitari"],
    )
    await write_sheet(
        "Neteja", "neteja",
        ["ID", "Data", "Zona", "Tipus", "Producte", "Concentració", "Responsable", "OK", "Notes"],
        ["id", "data", "zona", "tipus", "producte", "concentracio", "responsable", "ok", "notes"],
    )
    await write_sheet(
        "Vendes", "vendes",
        ["ID", "Data", "Client", "Embotellat ID", "Quantitat", "Preu Unitari", "Descompte", "Canal", "Notes"],
        ["id", "data", "client", "embotellat_id", "quantitat", "preu_unitari", "descompte", "canal", "notes"],
    )

    # Stock summary sheets
    ws = wb.create_sheet(title="Estoc Granel")
    ws.append(["Lot ID", "Codi", "Varietat", "Dipòsit", "Estat", "Litres Inicials", "Litres Actuals"])
    granel = await stock_granel()
    for g in granel:
        ws.append([g["lot_id"], g["codi"], g["varietat"], g["diposit"], g["estat"], g["litres_inicials"], g["litres_actuals"]])

    ws = wb.create_sheet(title="Estoc Embotellat")
    ws.append(["Embotellat ID", "Data", "Varietat", "Anyada", "Format L", "Codi Tirada", "Ampolles Inicials", "Ampolles Actuals", "Cost Unitari"])
    bot = await stock_embotellat()
    for b in bot:
        ws.append([b["embotellat_id"], b["data"], b["varietat"], b["anyada"], b["format_l"], b["codi_tirada"], b["ampolles_inicials"], b["ampolles_actuals"], b["cost_unitari"]])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)

    fname = f"finca_bodega_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{fname}"'},
    )


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
