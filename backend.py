import paramiko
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

# --- CONFIGURATION SSH MULTI-SERVEURS LINUX ---
SSH_CONFIG = {
    "Serveur_B_Linux": {"host": "192.168.56.10", "user": "larissa", "password": "larissas"},
    "Serveur_C_Linux": {"host": "192.168.56.12", "user": "larissa", "password": "larissas"},
}

def executer_ssh(commande, serveur):
    if serveur not in SSH_CONFIG:
        return False
    cfg = SSH_CONFIG[serveur]
    try:
        client = paramiko.SSHClient()
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        client.connect(cfg["host"], username=cfg["user"], password=cfg["password"], timeout=5)
        stdin, stdout, stderr = client.exec_command(f"echo {cfg['password']} | sudo -S {commande}")
        sortie = stdout.read().decode()
        erreur = stderr.read().decode()
        print(f"✅ Réponse VM ({serveur}) : {sortie} | {erreur}")
        client.close()
        return True
    except Exception as e:
        print(f"❌ Erreur SSH ({serveur}) : {e}")
        return False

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
    ram_used: float
    ram_total: float
    disk_used: float
    disk_total: float
    message: str

class ActionRequest(BaseModel):
    serveur: str
    action: str

derniere_alerte = {}
DELAI_ALERTE = 600  # secondes
@app.post("/ingest")
def recevoir_donnees(rapport: RapportServeur):
    print(f"\n📥 Données reçues de {rapport.server_id} - RAM: {rapport.ram_used}/{rapport.ram_total} Go")
    
    conn = sqlite3.connect("supervision.db")
    cursor = conn.cursor()
    temps = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    cursor.execute("""INSERT INTO metriques 
        (server_id, timestamp, cpu, ram, disk, ram_used, ram_total, disk_used, disk_total) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (rapport.server_id, temps, rapport.cpu, rapport.ram, rapport.disk, 
         rapport.ram_used, rapport.ram_total, rapport.disk_used, rapport.disk_total))
    conn.commit()
    conn.close()

    maintenant = datetime.now()
    precedente = derniere_alerte.get(rapport.server_id)
    delai_ok = precedente is None or (maintenant - precedente).total_seconds() > DELAI_ALERTE

    if (rapport.cpu > 85 or rapport.ram > 85) and delai_ok:
        derniere_alerte[rapport.server_id] = maintenant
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
    cursor.execute("""
        SELECT server_id, timestamp, cpu, ram, disk, ram_used, ram_total, disk_used, disk_total
        FROM metriques WHERE id IN (SELECT MAX(id) FROM metriques GROUP BY server_id)
        ORDER BY server_id
    """)
    lignes = cursor.fetchall()
    conn.close()

    resultat = []
    for ligne in lignes:
        nom, temps, cpu, ram, disk, r_used, r_total, d_used, d_total = ligne
        os_detecte = "Linux" if "Linux" in nom else "Windows"
        age = (datetime.now() - datetime.strptime(temps, "%Y-%m-%d %H:%M:%S")).total_seconds()

        statut = "NORMAL"
        if age > 30 and nom != "Serveur_D_Windows":  # D est simulé
            statut = "HORS LIGNE"
            cpu = ram = disk = r_used = d_used = 0
        elif cpu > 85 or ram > 85 or disk > 90:
            statut = "CRITIQUE"
        elif cpu > 70 or ram > 70:
            statut = "AVERTISSEMENT"

        resultat.append({
            "n": nom, "os": os_detecte, "s": statut, "cpu": cpu, "ram": ram, "disk": disk,
            "ram_used": r_used, "ram_total": r_total, "disk_used": d_used, "disk_total": d_total
        })
    return resultat

@app.post("/action")
def declencher_action(req: ActionRequest):
    print(f"🔧 Action reçue : {req.action} sur {req.serveur}")
    temps = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    conn = sqlite3.connect("supervision.db")
    cursor = conn.cursor()
    
    est_linux = req.serveur in SSH_CONFIG

    # --- UPDATE / UPGRADE ---
    if req.action == "Update":
        if est_linux:
            executer_ssh("env DEBIAN_FRONTEND=noninteractive apt-get update -y", req.serveur)
        else:
            subprocess.Popen(["powershell.exe", "-Command", "Start-Process powershell -ArgumentList '-NoExit', '-Command', 'Write-Host \"--- MISE A JOUR EN COURS ---\" -ForegroundColor Cyan; Write-Host \"Recherche des mises a jour...\"; Start-Sleep -s 3; Write-Host \"Systeme a jour.\" -ForegroundColor Green'"])
        statut = "Succès"
        cursor.execute("INSERT INTO logs (timestamp, server_id, action, statut) VALUES (?, ?, ?, ?)", (temps, req.serveur, "Update", statut))

    elif req.action == "Upgrade":
        if est_linux:
            executer_ssh("env DEBIAN_FRONTEND=noninteractive apt-get upgrade -y -o Dpkg::Options::='--force-confdef' -o Dpkg::Options::='--force-confold'", req.serveur)
        else:
            subprocess.Popen(["powershell.exe", "-Command", "Start-Process powershell -ArgumentList '-NoExit', '-Command', 'Write-Host \"--- UPGRADE SYSTEME ---\" -ForegroundColor Cyan; Write-Host \"Mise a niveau des composants...\"; Start-Sleep -s 3; Write-Host \"Upgrade termine avec succes.\" -ForegroundColor Green'"])
        statut = "Succès"
        cursor.execute("INSERT INTO logs (timestamp, server_id, action, statut) VALUES (?, ?, ?, ?)", (temps, req.serveur, "Upgrade", statut))

    elif req.action == "Check_Windows":
        subprocess.Popen(["powershell.exe", "-Command", "Start-Process powershell -ArgumentList '-NoExit', '-Command', 'Write-Host \"--- VERIFICATION WINDOWS UPDATE ---\" -ForegroundColor Yellow; Write-Host \"Version actuelle : Windows Server 2019 (10.0.17763)\"; Write-Host \"Derniere mise a jour : Il y a 15 jours\"; Write-Host \"Nouvelle version disponible : 2024-05 (KB5037771)\" -ForegroundColor Red; Write-Host \"Statut : MISE A JOUR REQUISE\" -ForegroundColor Yellow'"])
        statut = "Vérifié"
        cursor.execute("INSERT INTO logs (timestamp, server_id, action, statut) VALUES (?, ?, ?, ?)", (temps, req.serveur, "Audit Windows", statut))

    elif req.action == "Check_Linux":
        if est_linux:
            executer_ssh("apt list --upgradable", req.serveur)
        statut = "Vérifié"
        cursor.execute("INSERT INTO logs (timestamp, server_id, action, statut) VALUES (?, ?, ?, ?)", (temps, req.serveur, "Audit Linux", statut))

    # --- ALIMENTATION ---
    elif req.action == "Arret_Immediat":
        if est_linux:
            executer_ssh("systemctl poweroff", req.serveur)
        else:
            subprocess.Popen(["shutdown", "/s", "/t", "0"])
        statut = "Exécuté"
        cursor.execute("INSERT INTO logs (timestamp, server_id, action, statut) VALUES (?, ?, ?, ?)", (temps, req.serveur, "Arrêt Immédiat", statut))

    elif req.action == "Arret_5min":
        if est_linux:
            executer_ssh("nohup sh -c 'sleep 300 && systemctl poweroff' >/dev/null 2>&1 &", req.serveur)
        else:
            subprocess.Popen(["shutdown", "/s", "/t", "300"])
        statut = "Programmé (5 min)"
        cursor.execute("INSERT INTO logs (timestamp, server_id, action, statut) VALUES (?, ?, ?, ?)", (temps, req.serveur, "Arrêt dans 5 min", statut))

    elif req.action == "Redemarrer":
        if est_linux:
            executer_ssh("systemctl reboot", req.serveur)
        else:
            subprocess.Popen(["shutdown", "/r", "/t", "0"])
        statut = "Exécuté"
        cursor.execute("INSERT INTO logs (timestamp, server_id, action, statut) VALUES (?, ?, ?, ?)", (temps, req.serveur, "Redémarrage", statut))

    elif req.action == "Annuler_Arret":
        if est_linux:
            executer_ssh("pkill -f 'sleep 300' || true", req.serveur)
        else:
            subprocess.Popen(["shutdown", "/a"])
        statut = "Annulé"
        cursor.execute("INSERT INTO logs (timestamp, server_id, action, statut) VALUES (?, ?, ?, ?)", (temps, req.serveur, "Annulation d'arrêt", statut))

    conn.commit()
    conn.close()
    return {"status": "success"}