from datetime import datetime

serveur = 'serveur A'
ram = 90
cpu = 95
disque = 75
print("SURVEILLANCE DU SERVEUR")
print("Serveur :", serveur)
print("RAM :", ram, "%")
print("CPU :", cpu, "%")
print("Disque :", disque, "%")
if ram >= 80:
    print("ALERTE : consommation RAM élevée")
else:
    print("NORMAL : consommation RAM acceptable")

#Analyse du CPU
if cpu >= 80:
    print("ALERTE : utilisation élevée du CPU")
else:
    print("NORMAL : utilisation du CPU acceptable")

#Analyse du Disque
if disque >= 90:
    print("ALERTE : espace disque presque saturé")
else:
    print("NORMAL : espace disque acceptable")

#Liste des évènements du serveur
logs = [
    "08:00 - Serveur démarré",
    "08:05 - Connexion réussie",
    "08:10 - Erreur disque",
    "08:15 - Service arrêté",
    "08:20 - Avertissement : mémoire élevéé",
    "08:25 - Problème réseau détecté"
]

#Initialisation des compteurs
nombre_alertes_critiques = 0
nombre_avertissements = 0
nombre_evenements_normaux = 0
total_evenements = 0

#Lecture du fichier de logs
print("\n===== LECTURE DU FICHIER =====")
with open("serveur_A.txt", "r", encoding="utf-8") as fichier: contenu= fichier.read()
print(contenu)

#Filtrage des logs
for log in contenu.splitlines():

    total_evenements += 1

    if "Erreur" in log:
        nombre_alertes_critiques += 1
        print("ALERTE CRITIQUE :", log)
    elif "arrêté" in log:
        nombre_alertes_critiques += 1
        print("ALERTE CRITIQUE :", log)
    elif "Avertissement" in log:
        nombre_avertissements += 1
        print("ATTENTION :", log)
    elif "réseau" in log:
        nombre_avertissements += 1
        print("ATTENTION ", log)
    else:
        nombre_evenements_normaux += 1
        print("NORMAL :", log)

#Affichage du bilan print("\n===== BOLAN DE SUPEERVISION =====")
print("Alertes critques :", nombre_alertes_critiques)
print("Avertissements :", nombre_avertissements)
print("Evenements normaux :", nombre_evenements_normaux)
print("Total des evenements :", total_evenements)

#Enregistrement du rapport
date_heure = datetime.now()

with open("rapport_serveur_A.txt", "a", encoding="utf-8") as rapport:
    rapport.write(f"Date et heure : {date_heure}\n")
    rapport.write("===== RAPPORT DE SUPERVISION =====\n")
    rapport.write(f"Alertes critiques : {nombre_alertes_critiques}\n")
    rapport.write(f"Avertissements : {nombre_avertissements}\n")
    rapport.write(f"Evenements normaux : {nombre_evenements_normaux}\n")
    rapport.write(f"Total des évènements : {total_evenements}\n")
    rapport.write("\n")