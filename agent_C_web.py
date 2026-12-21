import socket
import time

import psutil
import requests

# --- Réglages ---
URL_BACKEND = "http://10.0.2.2:8000/ingest"  # le PC Windows qui héberge le backend, vu depuis la VM
SERVER_ID = "Serveur_C_Linux"  # le mot "Linux" permet au dashboard d'afficher le bon système
INTERVALLE = 5  # secondes entre deux envois
FORCER_ALERTE_RAM = False  # True = fausse RAM à 92,5 % pour tester l'alerte n8n

GO = 1024 ** 3


def apache_actif():
    """Vrai si le serveur web Apache tourne sur cette machine."""
    for processus in psutil.process_iter(["name"]):
        if (processus.info["name"] or "") in ("apache2", "httpd"):
            return True
    return False


def collecter():
    """Lit les vraies valeurs du serveur avec psutil."""
    ram = psutil.virtual_memory()
    disque = psutil.disk_usage("/")

    if apache_actif():
        message = "Rapport automatique - Serveur C - Apache actif"
    else:
        message = "Rapport automatique - Serveur C - Apache ARRETE"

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
        "message": message,
    }

    if FORCER_ALERTE_RAM:
        donnees["ram"] = 92.5
        donnees["ram_used"] = round(donnees["ram_total"] * 0.925, 2)

    return donnees


print("Démarrage de l'agent Serveur C (serveur web Linux)...")

while True:
    try:
        reponse = requests.post(URL_BACKEND, json=collecter(), timeout=5)
        print(f"✅ Données du Serveur C envoyées ! Statut : {reponse.status_code}")
    except Exception as e:
        print(f"❌ Erreur : {e}")
    time.sleep(INTERVALLE)
