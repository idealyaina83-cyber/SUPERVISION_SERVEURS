import requests
from datetime import datetime

print("Démarrage de l'agent Serveur C (Windows)...")

donnees = {
    "server_id": "Serveur_C_Windows",
    "hostname": "srv-windows-dc",
    "os": "Windows Server 2019",
    "cpu": 15.0,
    "ram": 40.0, 
    "disk": 30.0,
    "message": "Rapport automatique - Serveur C"
}

try:
    reponse = requests.post("http://127.0.0.1:8000/ingest", json=donnees)
    print(f"✅ Données du Serveur C envoyées ! Statut : {reponse.status_code}")
except Exception as e:
    print(f"❌ Erreur : {e}")