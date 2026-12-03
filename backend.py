import requests
from fastapi import FastAPI
from pydantic import BaseModel
from datetime import datetime

app = FastAPI(title="API Supervision")

# Un dictionnaire temporaire pour stocker les données des serveurs
# (On mettra une vraie base de données plus tard)
dernieres_donnees = {}

# Le format des données que l'agent va envoyer
class RapportServeur(BaseModel):
    server_id: str
    hostname: str
    os: str
    cpu: float
    ram: float
    disk: float
    message: str

# La route qui reçoit les données
@app.post("/ingest")
def recevoir_donnees(rapport: RapportServeur):
    print(f"\n📥 Données reçues de {rapport.server_id} à {datetime.now().strftime('%H:%M:%S')}")
    print(f"   CPU: {rapport.cpu}% | RAM: {rapport.ram}% | Disque: {rapport.disk}%")
    
    # On sauvegarde les données en mémoire
    dernieres_donnees[rapport.server_id] = rapport.dict()
    
       # Simulation de l'alerte n8n
    if rapport.cpu > 85 or rapport.ram > 85:
        print("🚨 ALERTE : Seuil dépassé ! Envoi vers n8n...")
        try:
            # COLLE TON URL ICI ENTRE LES GUILLEMETS
            url_n8n = "http://localhost:5678/webhook-test/4dd28234-d4e8-46d3-a029-88cd0836e18c" 
            
            requests.post(url_n8n, json=rapport.dict())
            print("✅ Alerte envoyée à n8n avec succès !")
        except Exception as e:
            print(f"❌ Erreur d'envoi à n8n : {e}")

# Une petite route pour voir les données depuis un navigateur
@app.get("/dashboard")
def voir_dashboard():
    return dernieres_donnees