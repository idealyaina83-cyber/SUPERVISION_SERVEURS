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

# --- INITIALISATION DE LA BASE DE DONNÉES ---
def init_db():
    conn = sqlite3.connect("supervision.db")
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS metriques (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            server_id TEXT,
            timestamp TEXT,
            cpu REAL,
            ram REAL,
            disk REAL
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
    message: str

class ActionRequest(BaseModel):
    server_id: str
    action: str

@app.post("/ingest")
def recevoir_donnees(rapport: RapportServeur):
    print(f"\n📥 Données reçues de {rapport.server_id} - CPU: {rapport.cpu}% | RAM: {rapport.ram}%")
    
    # 1. Sauvegarde dans la base de données
    conn = sqlite3.connect("supervision.db")
    cursor = conn.cursor()
    temps = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    cursor.execute("INSERT INTO metriques (server_id, timestamp, cpu, ram, disk) VALUES (?, ?, ?, ?, ?)",
                   (rapport.server_id, temps, rapport.cpu, rapport.ram, rapport.disk))
    conn.commit()
    conn.close()

    # 2. Alerte n8n
    if rapport.cpu > 85 or rapport.ram > 85:
        print("🚨 ALERTE : Envoi vers n8n...")
        donnees_alerte = rapport.dict()
        donnees_alerte["statut"] = "CRITIQUE"
        donnees_alerte["couleur"] = "rouge"
        try:
            url_n8n = "http://localhost:5678/webhook-test/4dd28234-d4e8-46d3-a029-88cd0836e18c" 
            requests.post(url_n8n, json=donnees_alerte)
            print("✅ Alerte n8n envoyée !")
        except Exception as e:
            print(f"❌ Erreur n8n : {e}")

    return {"status": "ok"}

# --- NOUVELLE ROUTE POUR LE DASHBOARD (Dernières données) ---
@app.get("/dashboard")
def voir_dashboard():
    conn = sqlite3.connect("supervision.db")
    cursor = conn.cursor()
    # On récupère la dernière ligne pour chaque serveur
    cursor.execute("""
        SELECT server_id, cpu, ram, disk, timestamp 
        FROM metriques 
        WHERE id IN (SELECT MAX(id) FROM metriques GROUP BY server_id)
    """)
    lignes = cursor.fetchall()
    conn.close()
    
    resultat = {}
    for ligne in lignes:
        # CORRECTION ICI : On devine l'OS en fonction du nom du serveur
        os_detecte = "Linux" if "Linux" in ligne[0] else "Windows"
        
        resultat[ligne[0]] = {
            "server_id": ligne[0],
            "os": os_detecte, 
            "cpu": ligne[1],
            "ram": ligne[2],
            "disk": ligne[3],
            "derniere_maj": ligne[4]
        }
    return resultat

# --- NOUVELLE ROUTE POUR L'HISTORIQUE (Pour les graphiques) ---
@app.get("/history/{server_id}")
def voir_historique(server_id: str):
    conn = sqlite3.connect("supervision.db")
    cursor = conn.cursor()
    cursor.execute("SELECT timestamp, cpu, ram FROM metriques WHERE server_id = ? ORDER BY id DESC LIMIT 20", (server_id,))
    lignes = cursor.fetchall()
    conn.close()
    
    # On renvoie les données dans l'ordre chronologique
    historique = [{"timestamp": l[0][11:], "cpu": l[1], "ram": l[2]} for l in reversed(lignes)]
    return historique

# --- ROUTE POUR LES ACTIONS (Boutons) ---
@app.post("/action")
def declencher_action(req: ActionRequest):
    print(f"🔧 Action : {req.action} sur {req.server_id}")
    if req.action == "update":
        subprocess.Popen(["notepad.exe"]) 
    return {"status": "success"}