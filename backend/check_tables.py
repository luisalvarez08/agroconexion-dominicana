from app.core.config import get_settings
from sqlalchemy import create_engine, text

engine = create_engine(get_settings().database_url)
with engine.connect() as conn:
    rows = conn.execute(
        text("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")
    ).fetchall()
    print([r[0] for r in rows])

from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.notification import Notification
from app.core.database import SessionLocal  # si falla, usar sessionmaker

from sqlalchemy.orm import sessionmaker
Session = sessionmaker(bind=engine)
db = Session()
print('users:', db.query(User).count())
print('products:', db.query(Product).count())
print('orders:', db.query(Order).count())
db.close()
