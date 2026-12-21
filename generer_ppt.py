# -*- coding: utf-8 -*-
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

BG = RGBColor(16, 26, 53)      # #101a35
CARD = RGBColor(27, 26, 58)    # #1b1a3a
CYAN = RGBColor(56, 189, 248)
WHITE = RGBColor(242, 243, 251)
GRAY = RGBColor(170, 175, 205)
PINK = RGBColor(255, 127, 160)
ORANGE = RGBColor(255, 178, 122)
GREEN = RGBColor(127, 216, 160)

def new_slide(title, subtitle=None, notes=""):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    bg = slide.background.fill
    bg.solid()
    bg.fore_color.rgb = BG

    # Barre décorative gauche
    bar = slide.shapes.add_shape(1, Inches(0), Inches(0), Inches(0.18), Inches(7.5))
    bar.fill.solid()
    bar.fill.fore_color.rgb = CYAN
    bar.line.fill.background()

    # Titre
    tb = slide.shapes.add_textbox(Inches(0.6), Inches(0.35), Inches(12), Inches(1))
    tf = tb.text_frame
    p = tf.paragraphs[0]
    p.text = title
    p.font.size = Pt(30)
    p.font.bold = True
    p.font.color.rgb = WHITE

    if subtitle:
        st = slide.shapes.add_textbox(Inches(0.6), Inches(1.15), Inches(12), Inches(0.5))
        sp = st.text_frame.paragraphs[0]
        sp.text = subtitle
        sp.font.size = Pt(16)
        sp.font.color.rgb = CYAN

    if notes:
        slide.notes_slide.notes_text_frame.text = notes
    return slide

def add_bullets(slide, bullets, top=1.8, left=0.8, width=11.8, height=4.8, size=18):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = tb.text_frame
    tf.word_wrap = True
    for i, (text, color) in enumerate(bullets):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = "• " + text
        p.font.size = Pt(size)
        p.font.color.rgb = color
        p.space_after = Pt(10)

# ---------------- DIAPO 1 : Titre ----------------
s = prs.slides.add_slide(prs.slide_layouts[6])
s.background.fill.solid(); s.background.fill.fore_color.rgb = BG
tb = s.shapes.add_textbox(Inches(0.8), Inches(2.0), Inches(11.7), Inches(1.6))
p = tb.text_frame.paragraphs[0]
p.text = "Supervision et remédiation automatisée\nd’un parc de serveurs hétérogènes"
p.font.size = Pt(36); p.font.bold = True; p.font.color.rgb = WHITE

st = s.shapes.add_textbox(Inches(0.8), Inches(3.9), Inches(11.7), Inches(1))
sp = st.text_frame.paragraphs[0]
sp.text = "Collecte Python • FastAPI + SQLite • Orchestration n8n • Dashboard React • SSH"
sp.font.size = Pt(18); sp.font.color.rgb = CYAN

inf = s.shapes.add_textbox(Inches(0.8), Inches(5.4), Inches(11.7), Inches(1.2))
ip = inf.text_frame.paragraphs[0]
ip.text = "Présenté par : IDEALY  |  Licence Informatique  |  Encadrant : [Nom]  |  2025-2026"
ip.font.size = Pt(14); ip.font.color.rgb = GRAY
s.notes_slide.notes_text_frame.text = "Bonjour à tous, je vais vous présenter mon projet de fin de licence portant sur la supervision et la remédiation automatisée d'un parc de serveurs hétérogènes."

# ---------------- DIAPO 2 : Contexte & Problématique ----------------
s = new_slide("Contexte & Problématique", "Pourquoi une solution légère et automatisée ?",
    "Les outils classiques comme Zabbix sont puissants mais lourds et n'intègrent pas facilement les actions correctives. J'ai donc conçu une plateforme légère qui surveille, alerte et agit.")
add_bullets(s, [
    ("Parc hétérogène : Windows Server, Debian (DNS et Web)", WHITE),
    ("Besoin : surveiller en temps réel et agir à distance", WHITE),
    ("Limites des outils lourds : déploiement complexe, coût, peu de remédiation intégrée", PINK),
    ("Objectif : collecter, alerter, visualiser et piloter avec une architecture légère", GREEN),
])

# ---------------- DIAPO 3 : Objectifs ----------------
s = new_slide("Objectifs du projet", "5 axes majeurs",
    "Mon projet couvre cinq objectifs : collecter, traiter, alerter, visualiser et remédier.")
add_bullets(s, [
    ("Collecter les métriques réelles (CPU, RAM, Disque, logs) sur 4 serveurs (A, B, C, D)", WHITE),
    ("Traiter et stocker les données dans SQLite via FastAPI", WHITE),
    ("Alerter automatiquement par e-mail (rouge = critique, vert = normal) avec n8n", ORANGE),
    ("Visualiser le parc en temps réel sur un Dashboard React + Tailwind", CYAN),
    ("Agir à distance : Update, Upgrade, Redémarrage, Arrêt différé/immédiat, Annulation via SSH", GREEN),
])

# ---------------- DIAPO 4 : Architecture ----------------
s = new_slide("Architecture globale", "Flux de données de bout en bout",
    "Chaque agent Python envoie ses métriques au backend FastAPI qui les stocke dans SQLite. Le frontend React interroge l'API toutes les 3 secondes. En cas de seuil dépassé, le backend appelle un webhook n8n qui envoie l'e-mail d'alerte. Les actions passent par le backend puis SSH vers les VMs Linux.")
add_bullets(s, [
    ("Agents Python (A Windows, B Debian DNS, C Debian Web, D Windows simulé)", WHITE),
    ("       ↓  POST /ingest  (JSON)", CYAN),
    ("Backend FastAPI  →  Base SQLite (metriques + logs)", WHITE),
    ("       ↓ /api/servers                    ↓ webhook (si seuil > 85 %)", CYAN),
    ("Dashboard React (5173)             n8n → Interrupteur → E-mail d'alerte", WHITE),
    ("       ↓ POST /action  →  FastAPI  →  SSH (Paramiko) / subprocess Windows", GREEN),
])

# ---------------- DIAPO 5 : Choix techniques ----------------
s = new_slide("Choix techniques", "Une stack open-source, légère et complémentaire",
    "Chaque brique a été choisie pour sa légèreté : psutil pour la collecte, FastAPI pour sa rapidité, SQLite pour le zéro-config, n8n pour l'orchestration visuelle, React+Tailwind pour un rendu moderne, et Paramiko pour le SSH.")
add_bullets(s, [
    ("Agents : Python + psutil (portable Windows / Linux)", WHITE),
    ("Backend : FastAPI + Pydantic + Uvicorn (rapide, typé)", WHITE),
    ("Base : SQLite (fichier unique, zéro serveur SGBD)", WHITE),
    ("Orchestration : n8n (Webhook, Switch, SMTP)", ORANGE),
    ("Frontend : React + Vite + Tailwind CSS + Lucide", CYAN),
    ("Remédiation : Paramiko (SSH) + subprocess Windows", GREEN),
    ("Virtualisation : VirtualBox + Debian 13 netinst (1 Go RAM)", GRAY),
], size=16)

# ---------------- DIAPO 6 : Agents Python ----------------
s = new_slide("Collecte : les agents Python", "4 serveurs supervisés",
    "Les agents lisent les vraies valeurs système avec psutil et envoient un JSON toutes les 5 secondes. Le serveur D est simulé pour économiser la RAM de l'hôte.")
add_bullets(s, [
    ("Serveur A : Windows (PC hôte réel)", WHITE),
    ("Serveur B : Debian 13 — Serveur DNS (192.168.56.10)", WHITE),
    ("Serveur C : Debian 13 — Serveur Web (192.168.56.12)", WHITE),
    ("Serveur D : Windows Server 2019 (simulé)", GRAY),
    ("Métriques : CPU %, RAM %, Disque %, RAM/Disque en Go", CYAN),
    ("Envoi toutes les 5 s vers POST /ingest", GREEN),
    ("👉 Insérer ici la capture de agent_B.py ou supervision_windows.py", PINK),
], size=17)

# ---------------- DIAPO 7 : Backend & BDD ----------------
s = new_slide("Backend FastAPI & Base SQLite", "Traitement et stockage",
    "Le backend expose trois routes principales : /ingest pour recevoir, /api/servers pour alimenter le Dashboard et /action pour déclencher les commandes. Les seuils calculent automatiquement le statut.")
add_bullets(s, [
    ("POST /ingest : réception et insertion dans SQLite", WHITE),
    ("GET /api/servers : dernières métriques par serveur", WHITE),
    ("POST /action : déclenche Update, Upgrade, Arrêt, etc.", WHITE),
    ("Tables : metriques (historique) et logs (traçabilité)", CYAN),
    ("Règles : CRITIQUE si CPU/RAM > 85 % ou Disque > 90 %", PINK),
    ("AVERTISSEMENT si > 70 % ; sinon NORMAL", ORANGE),
    ("👉 Insérer ici la capture du terminal Uvicorn", GREEN),
], size=17)

# ---------------- DIAPO 8 : n8n & e-mail ----------------
s = new_slide("Automatisation avec n8n", "Webhook → Interrupteur → E-mail HTML",
    "n8n reçoit l'alerte envoyée par le backend, choisit la branche CRITIQUE ou NORMAL, et envoie un e-mail HTML coloré contenant les vraies valeurs.")
add_bullets(s, [
    ("Nœud Webhook : reçoit le JSON du backend", WHITE),
    ("Nœud Interrupteur : aiguille selon le champ statut", WHITE),
    ("Branche 0 : e-mail ROUGE (CRITIQUE)", PINK),
    ("Branche 1 : e-mail VERT (NORMAL)", GREEN),
    ("Contenu : nom du serveur + CPU / RAM / Disque en %", CYAN),
    ("👉 Insérer ici la capture du workflow n8n + l'e-mail reçu sur téléphone", ORANGE),
], size=17)

# ---------------- DIAPO 9 : Dashboard React ----------------
s = new_slide("Dashboard React + Tailwind", "Visualisation temps réel",
    "Le Dashboard React affiche les 4 serveurs avec un système de cartes, trois anneaux SVG concentriques, le journal des actions, et un mode sombre/clair.")
add_bullets(s, [
    ("4 cartes serveurs avec statut coloré et jauges en Go", WHITE),
    ("Graphique SVG : 3 anneaux (RAM rouge, CPU orange, Disque vert)", CYAN),
    ("Rafraîchissement automatique toutes les 3 secondes", WHITE),
    ("Journal des actions en temps réel", WHITE),
    ("Mode sombre / clair (bouton Sun/Moon)", GREEN),
    ("👉 Insérer ici la capture du Dashboard avec les 4 serveurs", PINK),
], size=17)

# ---------------- DIAPO 10 : Remédiation SSH ----------------
s = new_slide("Remédiation à distance (SSH & Windows)", "Piloter le parc depuis le Dashboard",
    "La fenêtre Gérer permet de lancer de vraies commandes : apt update/upgrade, arrêt immédiat, arrêt différé de 5 minutes, redémarrage, annulation. Sur Linux, tout passe par SSH avec Paramiko.")
add_bullets(s, [
    ("Update / Upgrade : apt-get sur Linux, PowerShell sur Windows", WHITE),
    ("Arrêt immédiat : systemctl poweroff / shutdown /s", PINK),
    ("Arrêt différé : sleep 300 && systemctl poweroff (en arrière-plan)", ORANGE),
    ("Redémarrer : systemctl reboot / shutdown /r", CYAN),
    ("Annuler arrêt : pkill -f 'sleep 300' / shutdown /a", GREEN),
    ("👉 Insérer ici la capture de la fenêtre Gérer + le terminal SSH", WHITE),
], size=17)

# ---------------- DIAPO 11 : Limites & Perspectives ----------------
s = new_slide("Limites & Perspectives", "Ce qui peut être amélioré",
    "J'ai identifié plusieurs limites : le serveur D est simulé, le SSH utilise un mot de passe, il n'y a pas encore d'authentification sur le Dashboard, et tout tourne en local. En perspective : Docker, JWT, clés SSH, alertes Slack/SMS et vraies VMs cloud.")
add_bullets(s, [
    ("Limite : Serveur D simulé (RAM limitée de l'hôte)", PINK),
    ("Limite : SSH par mot de passe (pas encore de clés)", PINK),
    ("Limite : pas d'authentification sur le Dashboard", PINK),
    ("Perspective : Docker Compose + redémarrage auto", GREEN),
    ("Perspective : clés SSH + JWT + rôles utilisateurs", GREEN),
    ("Perspective : Slack / Teams / SMS + historique graphique", GREEN),
], size=17)

# ---------------- DIAPO 12 : Conclusion ----------------
s = new_slide("Conclusion", "Merci de votre attention",
    "En conclusion, j'ai conçu et déployé une plateforme complète : 4 serveurs supervisés, collecte réelle, alertes e-mail automatiques par n8n, Dashboard React temps réel, et remédiation SSH réelle. Merci de votre attention, je suis prêt pour vos questions.")
add_bullets(s, [
    ("✅ 4 serveurs supervisés (Windows + Debian)", GREEN),
    ("✅ Collecte réelle via psutil + stockage SQLite", GREEN),
    ("✅ Alertes automatiques e-mail via n8n", GREEN),
    ("✅ Dashboard React + Tailwind temps réel", GREEN),
    ("✅ Remédiation SSH réelle (arrêt, redémarrage, update)", GREEN),
    ("✅ Journalisation complète des actions", GREEN),
    ("Merci ! Questions ?", CYAN),
], size=18)

prs.save("soutenance.pptx")
print("✅ Fichier soutenance.pptx généré avec succès !")