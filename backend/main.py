"""Launchpad API. SQLite is isolated per configured database file."""
from contextlib import contextmanager
from datetime import date, timedelta
from pathlib import Path
from typing import Literal
import os
import sqlite3
from fastapi import FastAPI, HTTPException, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
import csv
import io

Status = Literal["Saved", "Applied", "Interview", "Offer", "Closed"]

class Application(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    company: str = Field(min_length=1, max_length=120)
    role: str = Field(min_length=1, max_length=120)
    location: str = Field(default="", max_length=150)
    status: Status = "Saved"
    applied: date | None = None
    deadline: date | None = None
    notes: str = Field(default="", max_length=3000)

def create_app(db_path: str | Path | None = None) -> FastAPI:
    path = str(db_path or os.environ.get("TRACKER_DB", Path(__file__).with_name("tracker.sqlite3")))
    @contextmanager
    def connect():
        con = sqlite3.connect(path, timeout=5)
        con.row_factory = sqlite3.Row
        try:
            with con:
                yield con
        finally:
            con.close()

    with connect() as con:
        con.execute("""CREATE TABLE IF NOT EXISTS applications(
          id INTEGER PRIMARY KEY, company TEXT NOT NULL, role TEXT NOT NULL, location TEXT NOT NULL,
          status TEXT NOT NULL CHECK(status IN ('Saved','Applied','Interview','Offer','Closed')),
          applied TEXT, deadline TEXT, notes TEXT NOT NULL)""")
        con.execute("CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY)")
        if not con.execute("SELECT 1 FROM metadata WHERE key='seeded'").fetchone():
            today=date.today()
            records=[
              ("Northstar Labs","Frontend Engineering Intern","San Francisco, CA","Interview",today-timedelta(days=10),today+timedelta(days=2),"Prepare React component examples."),
              ("Pebble Systems","Software Engineering Intern","Remote","Applied",today-timedelta(days=5),today+timedelta(days=5),"Follow up after reviewing the job description."),
              ("Orbitline","Full-Stack Intern","San Jose, CA","Saved",None,today+timedelta(days=3),"Tailor résumé to API experience."),
              ("Maplewave","Backend Engineering Intern","Oakland, CA","Applied",today-timedelta(days=2),None,"Submitted through career page."),
              ("Aster Cloud","Software Intern","Mountain View, CA","Offer",today-timedelta(days=25),today+timedelta(days=7),"Review offer and ask about mentorship."),
              ("Fable Robotics","Web Engineering Intern","Palo Alto, CA","Closed",today-timedelta(days=20),None,"Application closed.")]
            con.executemany("INSERT INTO applications(company,role,location,status,applied,deadline,notes) VALUES(?,?,?,?,?,?,?)", [tuple(v.isoformat() if isinstance(v,date) else v for v in r) for r in records])
            con.execute("INSERT INTO metadata VALUES ('seeded')")
    app=FastAPI(title="Launchpad API")
    @app.get('/api/applications')
    def list_applications():
        with connect() as con:
            return [dict(r) for r in con.execute("SELECT * FROM applications ORDER BY id DESC")]
    def values(item):
        return tuple(item.model_dump(mode="json").values())
    @app.post('/api/applications',status_code=201)
    def create(item: Application):
        with connect() as con:
            rowid=con.execute("INSERT INTO applications(company,role,location,status,applied,deadline,notes) VALUES(?,?,?,?,?,?,?)",values(item)).lastrowid
            return dict(con.execute("SELECT * FROM applications WHERE id=?",(rowid,)).fetchone())
    @app.put('/api/applications/{item_id}')
    def update(item_id:int,item: Application):
        with connect() as con:
            cur=con.execute("UPDATE applications SET company=?,role=?,location=?,status=?,applied=?,deadline=?,notes=? WHERE id=?",(*values(item),item_id))
            if not cur.rowcount: raise HTTPException(404,"Application not found")
            return dict(con.execute("SELECT * FROM applications WHERE id=?",(item_id,)).fetchone())
    @app.delete('/api/applications/{item_id}',status_code=204)
    def delete(item_id:int):
        with connect() as con:
            if not con.execute("DELETE FROM applications WHERE id=?",(item_id,)).rowcount: raise HTTPException(404,"Application not found")
        return Response(status_code=204)
    @app.get('/api/export')
    def export():
        # Spreadsheet formula injection prevention for user-entered cells.
        def safe(value):
            s=str(value or "")
            return "'" + s if s.lstrip().startswith(("=","+","-","@")) else s
        data=io.StringIO()
        writer=csv.writer(data)
        cols=["company","role","location","status","applied","deadline","notes"]
        writer.writerow(cols)
        for item in list_applications():
            writer.writerow([safe(item[c]) for c in cols])
        return Response(data.getvalue(),media_type="text/csv",headers={"Content-Disposition":'attachment; filename="applications.csv"'})
    dist=Path(__file__).resolve().parents[1] / "dist"
    if dist.is_dir(): app.mount("/",StaticFiles(directory=dist,html=True),name="frontend")
    return app
app = create_app()
