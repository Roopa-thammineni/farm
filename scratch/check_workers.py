from sqlalchemy import create_engine, MetaData, Table, select
import json

engine = create_engine("sqlite:///./data/app.db")
with engine.connect() as conn:
    metadata = MetaData()
    workers = Table('workers', metadata, autoload_with=engine)
    results = conn.execute(select(workers)).fetchall()
    print(json.dumps([dict(row._mapping) for row in results], default=str))
