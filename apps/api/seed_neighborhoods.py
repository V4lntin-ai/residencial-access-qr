"""
Inserta los fraccionamientos iniciales si no existen.
Uso: .venv/bin/python seed_neighborhoods.py
"""
import asyncio
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.shared.models import Neighborhood

NEIGHBORHOODS = [
    {"name": "Valle Verde",    "address": "Blvd. Valle Verde s/n"},
    {"name": "Los Olivos",     "address": "Av. Los Olivos s/n"},
    {"name": "Real del Valle", "address": "Calz. Real del Valle s/n"},
]


async def main() -> None:
    async with AsyncSessionLocal() as db:
        for data in NEIGHBORHOODS:
            existing = await db.execute(
                select(Neighborhood).where(Neighborhood.name == data["name"])
            )
            if existing.scalar_one_or_none():
                print(f"  ya existe: {data['name']}")
                continue
            db.add(Neighborhood(**data))
            print(f"  creado:    {data['name']}")
        await db.commit()
    print("Listo.")


if __name__ == "__main__":
    asyncio.run(main())
