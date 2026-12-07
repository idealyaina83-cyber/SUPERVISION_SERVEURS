import sqlite3
import requests
import subprocess
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime

app = FastAPI(title="API Supervision")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def init_db():
    conn = sqlite3.connect("supervision.db")
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS metriques (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            server_id TEXT, timestamp TEXT, 
            cpu REAL, ram REAL, disk REAL,
            ram_used REAL, ram_total REAL, disk_used REAL, disk_total REAL
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT, server_id TEXT, action TEXT, statut TEXT
        )
    """)
    conn.commit()
    conn.close()

init_db()

class RapportServeur(BaseModel):
    server_id: str
    hostname: str
    os: str
    cpu: float
    ram: float
    disk: float
    # ON AJOUTE LES CHAMPS ICI POUR QUE FASTAPI LES ACCEPTE
    ram_used: float
    ram_total: float
    disk_used: float
    disk_total: float
    message: str

class ActionRequest(BaseModel):
    serveur: str
    action: str

@app.post("/ingest")
def recevoir_donnees(rapport: RapportServeur):
    print(f"\n📥 Données reçues de {rapport.server_id} - RAM: {rapport.ram_used}/{rapport.ram_total} Go")
    
    conn = sqlite3.connect("supervision.db")
    cursor = conn.cursor()
    temps = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # ON INSERE TOUTES LES NOUVELLES DONNEES
    cursor.execute("""INSERT INTO metriques 
        (server_id, timestamp, cpu, ram, disk, ram_used, ram_total, disk_used, disk_total) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (rapport.server_id, temps, rapport.cpu, rapport.ram, rapport.disk, 
         rapport.ram_used, rapport.ram_total, rapport.disk_used, rapport.disk_total))
    conn.commit()
    conn.close()

    if rapport.cpu > 85 or rapport.ram > 85:
        print("🚨 ALERTE : Envoi vers n8n...")
        donnees_alerte = rapport.dict()
        donnees_alerte["statut"] = "CRITIQUE"
        try:
            url_n8n = "http://localhost:5678/webhook-test/4dd28234-d4e8-46d3-a029-88cd0836e18c" 
            requests.post(url_n8n, json=donnees_alerte)
        except Exception as e:
            pass

    return {"status": "ok"}

@app.get("/api/servers")
def voir_dashboard_moderne():
    conn = sqlite3.connect("supervision.db")
    cursor = conn.cursor()
    # ON RECUPERE LES NOUVELLES DONNEES
    cursor.execute("""
        SELECT server_id, cpu, ram, disk, ram_used, ram_total, disk_used, disk_total 
        FROM metriques WHERE id IN (SELECT MAX(id) FROM metriques GROUP BY server_id)
    """)
    lignes = cursor.fetchall()
    conn.close()
    
    resultat = []
    for ligne in lignes:
        nom, cpu, ram, disk, r_used, r_total, d_used, d_total = ligne
        os_detecte = "Linux" if "Linux" in nom else "Windows"
        
        statut = "NORMAL"
        if cpu > 85 or ram > 85 or disk > 90: statut = "CRITIQUE"
        elif cpu > 70 or ram > 70: statut = "AVERTISSEMENT"

        resultat.append({
            "n": nom, "os": os_detecte, "s": statut, "cpu": cpu, "ram": ram, "disk": disk,
            "ram_used": r_used, "ram_total": r_total, "disk_used": d_used, "disk_total": d_total
        })
    return resultat

@app.post("/action")
def declencher_action(req: ActionRequest):
    return {"status": "success"}