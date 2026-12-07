import requests
import subprocess
from datetime import datetime

import psutil
import platform

print("===== SUPERVISION DU SERVEUR =====")
print("\n--- INFORMATIONS DU SYSTEME ---")
print("Système :", platform.system())
print("Version :", platform.version())

print("\n--- PROCESSEUR ---")
print("Nom :", platform.processor())
print("Utilisation CPU :", psutil.cpu_percent(interval=1), "%")
print("\n--- MEMOIRE RAM ---")
ram = psutil.virtual_memory()

print("RAM totale:", round(ram.total / (1024**3), 2), "Go")
print("RAM utilisée:", round(ram.used / (1024**3), 2), "Go")
print("RAM disponible:", round(ram.available / (1024**3), 2), "Go")
print("Utilisation RAM :", ram.percent, "%")

print("\n--- ESPACE DISQUE ---")
disque = psutil.disk_usage("C:\\")

print("Espace total :", round(disque.total / (1024**3),2), "Go")
print("Espace utilisé :", round(disque.used / (1024**3),2), "Go")
print("Espace libre :", round(disque.free / (1024**3),2), "Go")
print("Utilisation disque :", disque.percent, "%")

print("\n--- TEMPERATURE ---")
try:
    temperatures = psutil.sensors_temperatures()
    if temperatures:
        for nom, capteurs in temperatures.items():
            for  capteur in capteurs:
                print(nom, ";", capteur.current, "°C")
    else:
        print("Inforamtions de température indisponibles.")
except (AttributeError, NotADirectoryError): print("Mesure de température non prise en charge.")

print("\n--- SURVEILLANCE DES SERVICES ---")
services = ["EventLog", "Winmgmt", "Spooler"]

etat_services = []
service_arrete = False

for nom in services:
    try:
        service = psutil.win_service_get(nom)
        informations = service.as_dict()
        etat = informations["status"]
        print(informations["display_name"], ":", etat)
        if etat == "running":
            print("NORMAL : Service en fonctionnement")
        elif etat == "stopped":
            print("CRITIQUE : service arrêté !")
            service_arrete = True
        else:
            print("AVERTISSEMENT : état du service :", etat)
    except psutil.NoSuchProcess:
        print(nom, ": Service introuvable")

print("\n--- EVENEMENTS WINDOWS ---")
command = [
    "wevtutil", "qe", "System", "/c:5", "/rd:true", "/f:text"
]
resultat = subprocess.run(
    command,
    capture_output=True,
    text=True,
    encoding="utf-8",
    errors="replace"
)
if resultat.returncode == 0:
    print(resultat.stdout)
else:
    print("Erreur de récupération :", resultat.stderr)

print("\n--- ANALYSE DE L'ETAT DU SERVEUR ---")
cpu = psutil.cpu_percent(interval=1)

if cpu < 70:
    print("NORMAL : utilisation CPU acceptable.")
elif cpu < 85:
    print("AVERTISSEMENT : utilisation CPU élevée.")
else:
    print("CRITIQUE : utilisation CPU très élevée !")

print("\n--- ANALYSE DE LA MEMOIRE RAM ---")
ram = psutil.virtual_memory()

if ram.percent < 70:
    print("NORAML : utilisation RAM acceptable.")
elif ram.percent < 85:
    print("AVERTISSEMENT : utilisation RAM élevée.")
else:
    print("CRITIQUE : mémoire RAM presque saturée !")

print("\n--- ANALYSE DE L'ESPACE DISQUE ---")
disque = psutil.disk_usage("C:\\")

if disque.percent < 70:
    print("NORAML : espace disque suffisant .")
elif ram.percent < 85:
    print("AVERTISSEMENT : espace disque bientôt suffisant.")
else:
    print("CRITIQUE : espace disque presque saturée !")

print("\n--- ETAT GENERAL DU SERVEUR ---")
if cpu >= 85 or ram.percent >= 85 or disque.percent >= 85: 
    print("ETAT GLOBAL : CRITIQUE")
elif cpu >= 70 or ram.percent >= 70 or disque.percent >= 70:
    print("ETAT GLOBAL : NORMAL")

print("\n--- ENREGISTREMENT DES RESULTATS ---")
date_heure = datetime.now().strftime("%d/%m/%Y %H:%M:%S")

if cpu >= 85 or ram.percent >= 85 or disque.percent >= 85:
    etat_global = "CRITIQUE"
elif cpu >= 70 or ram.percent >= 70 or disque.percent >= 70:
    etat_global = "AVERTISSEMENT"
else:
    etat_global = "NORMAL"

with open("rapport_serveur_A.txt", "a", encoding="utf-8") as fichier:
    fichier.write("\n===== NOUVELLE VERIFICATION =====\n")
    fichier.write(f"Date et heure : {date_heure}\n")
    fichier.write(f"CPU : {cpu}%\n")
    fichier.write(f"RAM : {ram.percent}%\n")
    fichier.write(f"Etat general : {etat_global}\n")

print("Résultats enregistrés dans rapport_serveur_A.txt")

# --- ENVOI DES DONNEES AU BACKEND ---
print("\n--- ENVOI AU BACKEND ---")

# 1. On récupère les données brutes AVANT de créer le dictionnaire
mem = psutil.virtual_memory()
disk = psutil.disk_usage("C:\\")

# 2. On ajoute les nouvelles données dans le dictionnaire
donnees_a_envoyer = {
    "server_id": "Serveur_A_Windows",
    "hostname": platform.node(),
    "os": platform.system(),
    "cpu": psutil.cpu_percent(interval=1),
    "ram": mem.percent,
    "disk": disk.percent,
    # Nouvelles données brutes (en Go)
    "ram_used": round(mem.used / (1024**3), 2),
    "ram_total": round(mem.total / (1024**3), 2),
    "disk_used": round(disk.used / (1024**3), 2),
    "disk_total": round(disk.total / (1024**3), 2),
    "message": "Rapport automatique"
}

try:
    reponse = requests.post("http://127.0.0.1:8000/ingest", json=donnees_a_envoyer)
    print(f"✅ Envoi réussi ! Statut : {reponse.status_code}")
    print(reponse.json())
except Exception as e:
    print(f"❌ Erreur d'envoi : {e}")
    
# ... (le reste du try/except ne change pas)