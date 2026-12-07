import requests
import platform
from datetime import datetime
import time

print("Démarrage de l'agent Serveur B (Linux)...")

# On simule des données Linux
donnees = {
    "server_id": "Serveur_B_Linux",
    "hostname": "srv-linux-ubuntu",
    "os": "Linux",
    "cpu": 45.2,
    "ram": 92.5, # On force la RAM pour déclencher une alerte n8n !
    "disk": 60.0,
    
    # --- Nouvelles données brutes (fictives pour la simulation) ---
    "ram_used": 3.7,
    "ram_total": 4.0,
    "disk_used": 60.0,
    "disk_total": 100.0,
    
    "message": "Rapport automatique - Serveur B"
}

try:
    reponse = requests.post("http://127.0.0.1:8000/ingest", json=donnees)
    print(f"✅ Données du Serveur C envoyées ! Statut : {reponse.status_code}")
except Exception as e:
    print(f"❌ Erreur : {e}")