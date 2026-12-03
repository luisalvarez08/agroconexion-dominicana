import os
import tempfile

import pytest
from fastapi.testclient import TestClient

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()

os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["APP_ENV"] = "test"
os.environ["JWT_SECRET_KEY"] = "test-only-ephemeral-signing-key-32-bytes-minimum"

from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed_database_if_empty  # noqa: E402


@pytest.fixture(scope="module")
def client():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database_if_empty(db)
    finally:
        db.close()

    with TestClient(app) as test_client:
        yield test_client

    Base.metadata.drop_all(bind=engine)
    # Windows mantiene el archivo SQLite bloqueado hasta dispose() del engine.
    engine.dispose()
    if os.path.exists(_tmp_db.name):
        try:
            os.unlink(_tmp_db.name)
        except PermissionError:
            pass


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_seeded_products(client: TestClient):
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    products = client.get("/api/v1/products/")
    assert products.status_code == 200
    assert len(products.json()) >= 7


def test_register_login_and_rbac(client: TestClient):
    register_res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "comerciante.prueba@demanoenmano.do",
            "password": "ClaveSegura2026!",
            "name": "Ana María Rojas",
            "role": "comprador",
            "province": "Santiago",
        },
    )
    assert register_res.status_code == 201
    buyer_token = register_res.json()["accessToken"]

    # Buyer cannot publish agricultural lots
    forbidden = client.post(
        "/api/v1/products/",
        headers=_auth_header(buyer_token),
        json={
            "name": "Yuca Moca",
            "category": "platanos",
            "province": "Espaillat",
            "municipality": "Moca",
            "priceRD": 950,
            "unit": "Quintal",
            "availableQty": 20,
            "minOrderQty": 2,
            "imageUrl": "/src/assets/images/product_platanos_barahona_1795139746024.jpg",
        },
    )
    assert forbidden.status_code == 403

    # Buyer cannot access admin overview
    admin_forbidden = client.get(
        "/api/v1/admin/overview", headers=_auth_header(buyer_token)
    )
    assert admin_forbidden.status_code == 403


def test_producer_publish_and_multiproducer_checkout_with_incident(client: TestClient):
    login_prod = client.post(
        "/api/v1/auth/login",
        json={"email": "productor@demanoenmano.do", "password": "DeMano2026!"},
    )
    assert login_prod.status_code == 200
    prod_token = login_prod.json()["accessToken"]

    created_lot = client.post(
        "/api/v1/products/",
        headers=_auth_header(prod_token),
        json={
            "name": "Batata Roja de San Juan",
            "category": "platanos",
            "province": "San Juan",
            "municipality": "San Juan de la Maguana",
            "priceRD": 1200,
            "unit": "Saco (100 lb)",
            "availableQty": 40,
            "minOrderQty": 2,
            "imageUrl": "/src/assets/images/product_platanos_barahona_1795139746024.jpg",
            "truckOption": "ambos",
            "freightMode": "por_km",
            "freightRatePerKmRD": 50,
        },
    )
    assert created_lot.status_code == 201
    lot_id = created_lot.json()["id"]

    # Buyer checks out from two different producers in one request
    login_buyer = client.post(
        "/api/v1/auth/login",
        json={"email": "carlos.jimenez@demanoenmano.do", "password": "DeMano2026!"},
    )
    assert login_buyer.status_code == 200
    buyer_token = login_buyer.json()["accessToken"]

    checkout = client.post(
        "/api/v1/orders/checkout",
        headers=_auth_header(buyer_token),
        json={
            "items": [
                {"lotId": lot_id, "quantity": 5},
                {"lotId": "lot-mango-chinola-bani", "quantity": 4},
            ],
            "dispatchByProducer": {
                "Ramón Féliz Cuevas::San Juan": {
                    "deliveryMethod": "camion_productor",
                    "freightPricing": "por_km",
                    "distanceKm": 195,
                },
                "Luisa Peña Pimentel::Peravia": {
                    "deliveryMethod": "comprador_lleva",
                    "freightPricing": "gratis_incluido",
                    "distanceKm": 0,
                },
            },
            "paymentMethod": "contra_entrega",
            "destination": "Mercado Nuevo Duarte, Santo Domingo",
        },
    )
    assert checkout.status_code == 201
    created_orders = checkout.json()
    assert len(created_orders) == 2

    order_id = created_orders[0]["id"]
    incident = client.post(
        f"/api/v1/orders/{order_id}/incident",
        headers=_auth_header(prod_token),
        json={
            "title": "Retraso por derrumbe menor",
            "detail": "Paso regulado en carretera Sánchez.",
            "location": "Azua Km 112",
            "delayMinutes": 40,
            "severity": "demora",
        },
    )
    assert incident.status_code == 200
    assert incident.json()["routeIncident"]["resolved"] is False

    notifs = client.get("/api/v1/notifications/", headers=_auth_header(buyer_token))
    assert notifs.status_code == 200
    assert any(n["category"] == "percance" for n in notifs.json())


def test_admin_overview(client: TestClient):
    login_admin = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@demanoenmano.do", "password": "DeMano2026!"},
    )
    assert login_admin.status_code == 200
    admin_token = login_admin.json()["accessToken"]

    overview = client.get("/api/v1/admin/overview", headers=_auth_header(admin_token))
    assert overview.status_code == 200
    data = overview.json()
    assert data["totalUsers"] >= 4
    assert data["totalProducts"] >= 7
def test_stage_transitions_are_role_restricted(client: TestClient):
    """El productor gestiona el flete (En Proceso → En Camino);
    el comprador solo confirma la entrega (En Camino → Entregado)."""
    prod_token = client.post(
        "/api/v1/auth/login",
        json={"email": "productor@demanoenmano.do", "password": "DeMano2026!"},
    ).json()["accessToken"]
    buyer_token = client.post(
        "/api/v1/auth/login",
        json={"email": "carlos.jimenez@demanoenmano.do", "password": "DeMano2026!"},
    ).json()["accessToken"]

    # El productor publica un lote y el comprador genera un pedido.
    lot = client.post(
        "/api/v1/products/",
        headers={"Authorization": f"Bearer {prod_token}"},
        json={
            "name": "Yuca de Moca Prueba Roles",
            "category": "platanos",
            "province": "Espaillat",
            "municipality": "Moca",
            "priceRD": 900,
            "unit": "Quintal",
            "availableQty": 10,
            "minOrderQty": 1,
            "imageUrl": "/src/assets/images/product_platanos_barahona_1795139746024.jpg",
        },
    ).json()
    order = client.post(
        "/api/v1/orders/checkout",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "items": [{"lotId": lot["id"], "quantity": 2}],
            "dispatchByProducer": {},
            "paymentMethod": "contra_entrega",
            "destination": "Mercado Nuevo Duarte, Santo Domingo",
        },
    ).json()[0]
    order_id = order["id"]
    buyer_hdr = {"Authorization": f"Bearer {buyer_token}"}
    prod_hdr = {"Authorization": f"Bearer {prod_token}"}

    # 1. El comprador NO puede marcar En Camino (eso es del productor/flete).
    forbidden = client.patch(
        f"/api/v1/orders/{order_id}/stage", headers=buyer_hdr
    )
    assert forbidden.status_code == 403

    # 2. El productor sí puede: En Proceso → En Camino.
    ok = client.patch(f"/api/v1/orders/{order_id}/stage", headers=prod_hdr)
    assert ok.status_code == 200
    assert ok.json()["stage"] == "En Camino"

    # 3. Una vez En Camino, el productor NO puede confirmar la entrega.
    forbidden = client.patch(f"/api/v1/orders/{order_id}/stage", headers=prod_hdr)
    assert forbidden.status_code == 403

    # 4. El comprador sí confirma la entrega: En Camino → Entregado.
    ok = client.patch(f"/api/v1/orders/{order_id}/stage", headers=buyer_hdr)
    assert ok.status_code == 200
    assert ok.json()["stage"] == "Entregado"

    # 5. Ya entregado, nadie puede avanzar más.
    done = client.patch(f"/api/v1/orders/{order_id}/stage", headers=prod_hdr)
    assert done.status_code == 400
