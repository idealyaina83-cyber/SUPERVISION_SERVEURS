import socket
import time

import psutil
import requests

# --- Réglages ---
URL_BACKEND = "http://192.168.56.1:8000/ingest"  # IP du PC Windows (serveur A) qui héberge le backend
SERVER_ID = "Serveur_B_Linux"
INTERVALLE = 5  # secondes entre deux envois
FORCER_ALERTE_RAM = False  # True = fausse RAM à 92,5 % pour tester l'alerte n8n

GO = 1024 ** 3


def collecter():
    """Lit les vraies valeurs du serveur avec psutil."""
    ram = psutil.virtual_memory()
    disque = psutil.disk_usage("/")

    donnees = {
        "server_id": SERVER_ID,
        "hostname": socket.gethostname(),
        "os": "Linux",
        "cpu": psutil.cpu_percent(interval=1),
        "ram": ram.percent,
        "disk": disque.percent,
        "ram_used": round(ram.used / GO, 2),
        "ram_total": round(ram.total / GO, 2),
        "disk_used": round(disque.used / GO, 2),
        "disk_total": round(disque.total / GO, 2),
        "message": "Rapport automatique - Serveur B",
    }

    if FORCER_ALERTE_RAM:
        donnees["ram"] = 92.5
        donnees["ram_used"] = round(donnees["ram_total"] * 0.925, 2)

    return donnees


print("Démarrage de l'agent Serveur B (Linux)...")

while True:
    try:
        reponse = requests.post(URL_BACKEND, json=collecter(), timeout=5)
        print(f"✅ Données du Serveur B envoyées ! Statut : {reponse.status_code}")
    except Exception as e:
        print(f"❌ Erreur : {e}")
    time.sleep(INTERVALLE)