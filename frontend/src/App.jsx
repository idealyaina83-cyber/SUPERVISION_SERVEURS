import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Timer, RefreshCw, Sun, Moon, Search, Trash2, Menu, X, LayoutDashboard, Server, Bell, FileText, Settings } from 'lucide-react';

const API = 'http://localhost:8000';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tableau de bord', icone: LayoutDashboard },
  { id: 'servers', label: 'Serveurs', icone: Server },
  { id: 'alerts', label: 'Alertes', icone: Bell },
  { id: 'logs', label: 'Journal', icone: FileText },
  { id: 'settings', label: 'Paramètres', icone: Settings },
];

const THEMES = {
  sombre: {
    bg: '#0b0f17', panel: '#111827', aside: '#0f172a', border: '#1f2a3d', text: '#e5e7eb',
    muted: '#7c8aa5', accent: '#6366f1', navActive: '#1b2440', ringBg: '#1f2a3d',
  },
  clair: {
    bg: '#f1f5f9', panel: '#ffffff', aside: '#e2e8f0', border: '#cbd5e1', text: '#0f172a',
    muted: '#475569', accent: '#4f46e5', navActive: '#dbeafe', ringBg: '#e2e8f0',
  },
};

const STATUS_COLORS = { CRITIQUE: '#ef4444', AVERTISSEMENT: '#f59e0b', NORMAL: '#10b981', 'HORS LIGNE': '#6b7280' };
const LOG_COLORS = { INFO: '#818cf8', WARN: '#f59e0b', ERROR: '#ef4444' };

const maintenant = () => {
  const now = new Date();
  return { date: now.toLocaleDateString('fr-FR'), time: now.toLocaleTimeString('fr-FR') };
};

const niveau = (pct, r) =>
  pct >= r.seuilCrit ? 'CRITIQUE' : pct >= r.seuilAvert ? 'AVERTISSEMENT' : 'NORMAL';

const normaliser = (s, reglages) => {
  const pct = (valeur, used, total) =>
    typeof valeur === 'number' ? valeur : total ? (used / total) * 100 : 0;
  const ramPct = pct(s.ram, s.ram_used, s.ram_total);
  const diskPct = pct(s.disk, s.disk_used, s.disk_total);
  const cpuPct = Number(s.cpu ?? 0);

  return {
    ...s,
    ramPct,
    cpuPct,
    diskPct,
    status: s.s || niveau(Math.max(ramPct, cpuPct, diskPct), reglages),
    ramUsed: s.ram_used ?? s.r?.[0] ?? 0,
    ramTotal: s.ram_total ?? s.r?.[1] ?? 0,
    diskUsed: s.disk_used ?? s.d?.[0] ?? 0,
    diskTotal: s.disk_total ?? s.d?.[1] ?? 0,
  };
};

function Ring({ label, pct, reglages, theme }) {
  const r = 32;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(Math.max(pct, 0), 100);

  return (
    <div className="text-center text-xs" style={{ color: theme.text }}>
      <div className="relative inline-flex items-center justify-center">
        <svg viewBox="0 0 76 76" className="w-[76px] h-[76px] -rotate-90">
          <circle cx="38" cy="38" r={r} fill="none" stroke={theme.ringBg} strokeWidth="8" />
          <circle
            cx="38" cy="38" r={r} fill="none" strokeWidth="8" strokeLinecap="round"
            stroke={STATUS_COLORS[pct > (label === 'Disque' ? 90 : 85) ? 'CRITIQUE' : label !== 'Disque' && pct > 70 ? 'AVERTISSEMENT' : 'NORMAL']}
            strokeDasharray={c}
            strokeDashoffset={c * (1 - clamped / 100)}
            className="transition-all duration-500"
          />
        </svg>
        <b className="absolute inset-0 flex items-center justify-center text-sm" style={{ color: theme.text }}>
          {Math.round(pct)}%
        </b>
      </div>
      <div className="mt-1">{label}</div>
    </div>
  );
}

const REGLAGES_PAR_DEFAUT = { seuilAvert: 75, seuilCrit: 90, intervalle: 3, confirmer: true };

function chargerReglages() {
  try {
    return { ...REGLAGES_PAR_DEFAUT, ...JSON.parse(localStorage.getItem('reglages')) };
  } catch {
    return REGLAGES_PAR_DEFAUT;
  }
}

function Parametres({ reglages, setReglages, theme }) {
  const changer = (cle, valeur) => setReglages((r) => ({ ...r, [cle]: valeur }));
  const champ = { background: theme.bg, borderColor: theme.border, color: theme.text };

  const Ligne = (titre, aide, controle) => (
    <label className="flex items-center justify-between gap-4 py-3 border-b" style={{ borderColor: theme.border }}>
      <span>
        <span className="block font-medium">{titre}</span>
        <span className="block text-xs" style={{ color: theme.muted }}>{aide}</span>
      </span>
      {controle}
    </label>
  );

  return (
    <section className="rounded-xl border p-4 max-w-xl" style={{ background: theme.panel, borderColor: theme.border }}>
      <h2 className="text-sm font-semibold mb-1">Paramètres</h2>

      {Ligne(
        `Seuil d’avertissement : ${reglages.seuilAvert} %`,
        'RAM, processeur ou disque',
        <input
          type="range" min="50" max={reglages.seuilCrit - 1} value={reglages.seuilAvert}
          onChange={(e) => changer('seuilAvert', Number(e.target.value))}
        />
      )}

      {Ligne(
        `Seuil critique : ${reglages.seuilCrit} %`,
        'Au-delà, le serveur passe en rouge',
        <input
          type="range" min={reglages.seuilAvert + 1} max="100" value={reglages.seuilCrit}
          onChange={(e) => changer('seuilCrit', Number(e.target.value))}
        />
      )}

      {Ligne(
        'Actualisation automatique',
        'Fréquence de lecture du backend',
        <select
          className="rounded-lg border px-2 py-1"
          style={champ}
          value={reglages.intervalle}
          onChange={(e) => changer('intervalle', Number(e.target.value))}
        >
          {[3, 5, 10, 30].map((s) => (
            <option key={s} value={s}>{s} secondes</option>
          ))}
        </select>
      )}

      {Ligne(
        'Confirmer les actions sensibles',
        'Avant un arrêt ou un redémarrage',
        <input
          type="checkbox"
          checked={reglages.confirmer}
          onChange={(e) => changer('confirmer', e.target.checked)}
        />
      )}

      <button onClick={() => setReglages(REGLAGES_PAR_DEFAUT)} className="mt-3 px-3 py-1.5 rounded-lg border text-xs" style={champ}>
        Rétablir les valeurs par défaut
      </button>
    </section>
  );
}

export default function App() {
  const [servers, setServers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [backendConnected, setBackendConnected] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [logs, setLogs] = useState(() => [{ ...maintenant(), level: 'INFO', text: 'Supervision démarrée.' }]);
  const [logSearch, setLogSearch] = useState('');
  const [serverToManage, setServerToManage] = useState(null);
  const [darkMode, setDarkMode] = useState(true);
  const [reglages, setReglages] = useState(chargerReglages);
  const anciensStatuts = useRef({});

  const theme = darkMode ? THEMES.sombre : THEMES.clair;

  useEffect(() => {
    document.documentElement.lang = 'fr';
    document.documentElement.setAttribute('translate', 'no');
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('reglages', JSON.stringify(reglages));
    } catch {
      // stockage indisponible
    }
  }, [reglages]);

  const addLog = useCallback((text, level = 'INFO') => {
    setLogs((prev) => [{ ...maintenant(), level, text }, ...prev]);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/servers`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setServers(Array.isArray(data) ? data : []);
      setBackendConnected(true);
      setLastUpdate(maintenant());
    } catch {
      setBackendConnected(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, reglages.intervalle * 1000);
    return () => clearInterval(interval);
  }, [fetchData, reglages.intervalle]);

  const liste = useMemo(() => servers.map((s) => normaliser(s, reglages)), [servers, reglages]);

  useEffect(() => {
    liste.forEach((s) => {
      const avant = anciensStatuts.current[s.n] ?? 'NORMAL';
      if (avant !== s.status) {
        const level = ['CRITIQUE', 'HORS LIGNE'].includes(s.status) ? 'ERROR' : s.status === 'AVERTISSEMENT' ? 'WARN' : 'INFO';
        addLog(`${s.n} : statut ${s.status}.`, level);
      }
      anciensStatuts.current[s.n] = s.status;
    });
  }, [liste, addLog]);

  const envoyerAction = async (nom, action) => {
    setServerToManage(null);
    if (/Arret_|Redemarrer/.test(action) &&
        !window.confirm(`Confirmer « ${action} » sur ${nom} ?`)) return;
    try {
      const res = await fetch(`${API}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serveur: nom, action }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      addLog(`Commande « ${action} » envoyée à ${nom}.`);
    } catch {
      addLog(`Échec de la commande « ${action} » sur ${nom}.`, 'ERROR');
    }
  };

  const handleResetLogs = () => {
    setLogs([{ ...maintenant(), level: 'INFO', text: 'Journal réinitialisé.' }]);
    setLogSearch('');
  };

  const handleRefresh = async () => {
    setLogSearch('');
    await fetchData();
    addLog('Actualisation manuelle.');
  };

  const serveursAffiches = activeNav === 'alerts' ? liste.filter((s) => s.status !== 'NORMAL') : liste;

  const q = logSearch.trim().toLowerCase();
  const journal = logs
    .filter((l) => activeNav !== 'alerts' || l.level !== 'INFO')
    .filter((l) => `${l.date} ${l.time} ${l.level} ${l.text}`.toLowerCase().includes(q));

  const compter = (statut) => liste.filter((s) => s.status === statut).length;
  const nbAlertes = liste.length - compter('NORMAL');
  const kpis = [
    { label: 'Serveurs surveillés', value: liste.length, color: theme.accent },
    { label: 'Statut normal', value: compter('NORMAL'), color: STATUS_COLORS.NORMAL },
    { label: 'Avertissement', value: compter('AVERTISSEMENT'), color: STATUS_COLORS.AVERTISSEMENT },
    { label: 'Statut critique', value: compter('CRITIQUE'), color: STATUS_COLORS.CRITIQUE },
  ];

  const carte = { background: theme.panel, borderColor: theme.border };
  const bouton = { background: theme.bg, borderColor: theme.border, color: theme.text };

  if (liste.length === 0) {
    return (
      <div className="min-h-screen p-10 font-semibold" style={{ background: theme.bg, color: theme.text }}>
        {backendConnected
          ? 'Chargement des données...'
          : 'Backend injoignable. Vérifie que uvicorn est lancé sur le port 8000.'}
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[14px] leading-relaxed" style={{ background: theme.bg, color: theme.text }}>
      {menuOuvert && (
        <div className="fixed inset-0 z-40 bg-black/50" onClick={() => setMenuOuvert(false)}>
          <aside
            className="w-60 h-full p-4 border-r shadow-2xl"
            style={{ background: theme.aside, borderColor: theme.border }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-5">
              <b><span style={{ color: theme.accent }}>◆</span> InfraMonitor</b>
              <button onClick={() => setMenuOuvert(false)} aria-label="Fermer le menu">
                <X size={18} />
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icone = item.icone;
                return (
                  <button
                    key={item.id}
                    onClick={() => { setActiveNav(item.id); setMenuOuvert(false); }}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg text-left"
                    style={{ background: activeNav === item.id ? theme.navActive : 'transparent' }}
                  >
                    <Icone size={17} /> {item.label}
                    {item.id === 'alerts' && nbAlertes > 0 && (
                      <span className="ml-auto text-xs text-white bg-red-500 rounded-full px-2">{nbAlertes}</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      <main className="p-5 md:px-6 min-w-0">
        <header className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setMenuOuvert(true)} className="p-2 rounded-lg border" style={carte} aria-label="Ouvrir le menu">
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-[20px] font-semibold m-0">Supervision des serveurs</h1>
              <small style={{ color: theme.muted }}>
                Suivi et gestion automatisés · dernière actualisation{' '}
                {lastUpdate ? `${lastUpdate.date} à ${lastUpdate.time}` : 'en attente'}
              </small>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-xs px-2.5 py-1 rounded-full font-medium"
              style={{
                color: backendConnected ? '#10b981' : '#ef4444',
                background: backendConnected ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
              }}
            >
              ● {backendConnected ? 'Connecté au backend' : 'Déconnecté'}
            </span>
            <button
              onClick={handleRefresh}
              className="px-3.5 py-1.5 rounded-lg text-[13px] font-medium text-white flex items-center gap-1.5"
              style={{ background: theme.accent }}
            >
              <RefreshCw size={14} /> Actualiser
            </button>
            <button
              onClick={() => setDarkMode((d) => !d)}
              title={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="p-2 rounded-lg border"
              style={carte}
            >
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </header>

        {activeNav === 'settings' && (
          <Parametres reglages={reglages} setReglages={setReglages} theme={theme} />
        )}

        {(activeNav === 'dashboard' || activeNav === 'alerts') && (
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {kpis.map((k) => (
              <div key={k.label} className={`rounded-xl p-3.5 px-4 border border-t-[3px] ${k.label === 'Statut critique' && k.value > 0 ? 'critique' : ''}`} style={{ background: theme.panel, borderColor: `${k.color} ${theme.border} ${theme.border}` }}>
                <small className="block" style={{ color: theme.muted }}>{k.label}</small>
                <b className="block text-[28px] leading-tight mt-0.5">{k.value}</b>
              </div>
            ))}
          </section>
        )}

        {['dashboard', 'servers', 'alerts'].includes(activeNav) && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {serveursAffiches.length === 0 && (
              <p style={{ color: theme.muted }}>Aucune alerte : tous les serveurs sont normaux.</p>
            )}
            {serveursAffiches.map((s) => (
              <article
                key={s.n}
                onClick={() => setSelected(s.n)}
                className={`rounded-xl p-4 border cursor-pointer ${s.status === 'CRITIQUE' ? 'critique' : ''}`}
                style={{ background: theme.panel, borderColor: selected === s.n ? theme.accent : theme.border }}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="font-semibold">{s.n}</div>
                    <div className="text-xs" style={{ color: theme.muted }}>Système : {s.os}</div>
                  </div>
                  <span
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase"
                    style={{ color: STATUS_COLORS[s.status], background: `${STATUS_COLORS[s.status]}22` }}
                  >
                    <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: STATUS_COLORS[s.status] }} />
                    {s.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 justify-items-center my-3.5">
  <Ring label="RAM" pct={s.ramPct} reglages={reglages} theme={theme} />
  <Ring label="CPU" pct={s.cpuPct} reglages={reglages} theme={theme} />
  <Ring label="Disque" pct={s.diskPct} reglages={reglages} theme={theme} />
</div>

<div className="grid grid-cols-3 items-start text-center text-xs pt-2.5 border-t" style={{ color: theme.text, borderColor: theme.border }}>
  <span>RAM : {s.ramUsed}/{s.ramTotal} Go</span>
  <span>CPU : {Math.round(s.cpuPct)} %</span>
  <div className="flex flex-col items-center gap-2.5">
    <span>Disque : {s.diskUsed}/{s.diskTotal} Go</span>
    <button
      onClick={(e) => { e.stopPropagation(); setServerToManage(s); }}
            className="btn-gerer self-end origin-right px-3 py-1 rounded-lg border text-xs font-semibold"
      style={bouton}
    >
      Gérer
    </button>
  </div>
</div>
              </article>
            ))}
          </section>
        )}

        {['dashboard', 'logs', 'alerts'].includes(activeNav) && (
          <section className="mt-4 rounded-xl border overflow-hidden" style={carte}>
            <div className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: theme.border }}>
              <h2 className="m-0 text-sm font-semibold">Journal des actions</h2>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs" style={bouton}>
                  <Search size={13} style={{ color: theme.muted }} />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Filtrer (date, heure, texte)"
                    className="bg-transparent outline-none w-56 font-mono"
                  />
                </div>
                <button onClick={handleResetLogs} className="px-3 py-1 rounded-lg border text-xs flex items-center gap-1.5" style={bouton}>
                  <Trash2 size={13} /> Réinitialiser
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="border-b text-left" style={{ borderColor: theme.border, color: theme.muted }}>
                    <th className="py-2 px-4 font-medium">Horodatage</th>
                    <th className="py-2 px-4 font-medium">Niveau</th>
                    <th className="py-2 px-4 font-medium">Message</th>
                  </tr>
                </thead>
                <tbody>
                  {journal.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-3 px-4" style={{ color: theme.muted }}>Aucune entrée</td>
                    </tr>
                  )}
                  {journal.map((log, idx) => (
                    <tr key={idx} className="border-b last:border-b-0" style={{ borderColor: theme.border }}>
                      <td className="py-2 px-4 font-mono whitespace-nowrap" style={{ color: theme.muted }}>
                        {log.date} {log.time}
                      </td>
                      <td className="py-2 px-4 font-semibold" style={{ color: LOG_COLORS[log.level] }}>{log.level}</td>
                      <td className="py-2 px-4">{log.text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {serverToManage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          style={{ background: 'rgba(2, 8, 23, 0.75)' }}
          onClick={() => setServerToManage(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-5 border shadow-2xl"
            style={{ background: theme.panel, borderColor: theme.accent, color: theme.text }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold pb-3 mb-4 border-b" style={{ borderColor: theme.border }}>
              Gérer : {serverToManage.n}
            </h3>

            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => envoyerAction(serverToManage.n, 'Update')} className="hover-vert py-2 rounded-lg border text-sm font-semibold flex items-center justify-center gap-1.5" style={bouton}>
                  <RefreshCw size={15} /> Update
                </button>
                <button onClick={() => envoyerAction(serverToManage.n, 'Upgrade')} className="hover-vert py-2 rounded-lg border text-sm font-semibold" style={bouton}>
                  ↑ Upgrade
                </button>
              </div>

              <button
                onClick={() => {
                  const linux = serverToManage.os?.toLowerCase().includes('linux');
                  envoyerAction(serverToManage.n, linux ? 'Check_Linux' : 'Check_Windows');
                }}
                className="hover-vert w-full py-2 rounded-lg border text-sm font-semibold flex items-center justify-center gap-1.5"
                style={bouton}
              >
                <RefreshCw size={15} /> Vérifier les mises à jour
              </button>

              <div className="p-3 rounded-xl border flex flex-col gap-2 mt-1" style={bouton}>
                <span className="text-xs font-semibold" style={{ color: theme.muted }}>⚡ Gestion de l’alimentation</span>
                <button
                  onClick={() => envoyerAction(serverToManage.n, 'Arret_Immediat')}
                  className="hover-rouge py-2 rounded-lg border text-sm font-semibold text-red-500 border-red-500/50 bg-red-500/10"
                >
                  Arrêt immédiat
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => envoyerAction(serverToManage.n, 'Arret_5min')} className="hover-bleu py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5" style={carte}>
                    <Timer size={14} /> Arrêt (5 min)
                  </button>
                  <button onClick={() => envoyerAction(serverToManage.n, 'Redemarrer')} className="hover-bleu py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5" style={carte}>
                    <RefreshCw size={14} /> Redémarrer
                  </button>
                </div>
                <button
                  onClick={() => envoyerAction(serverToManage.n, 'Annuler_Arret')}
                  className={`text-xs underline mt-0.5 ${darkMode ? 'hover-blanc' : 'hover-noir'}`}
                  style={{ color: theme.muted }}
                >
                  Annuler un arrêt programmé
                </button>
              </div>
            </div>

            <button onClick={() => setServerToManage(null)} className="hover-bleu mt-4 w-full py-2 rounded-xl border text-sm font-semibold" style={bouton}>
              Fermer
            </button>
          </div>
        </div>
      )}      {serverToManage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 "
          style={{ background: 'rgba(2, 8, 23, 0.75)' }}
          onClick={() => setServerToManage(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-5 border shadow-2xl"
            style={{ background: theme.panel, borderColor: theme.accent, color: theme.text }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold pb-3 mb-4 border-b" style={{ borderColor: theme.border }}>
              Gérer : {serverToManage.n}
            </h3>

            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => envoyerAction(serverToManage.n, 'Update')} className="hover-vert py-2 rounded-lg border text-sm font-semibold flex items-center justify-center gap-1.5" style={bouton}>
                  <RefreshCw size={15} /> Update
                </button>
                <button onClick={() => envoyerAction(serverToManage.n, 'Upgrade')} className="hover-vert py-2 rounded-lg border text-sm font-semibold" style={bouton}>
                  ↑ Upgrade
                </button>
              </div>

              <button
                onClick={() => {
                  const linux = serverToManage.os?.toLowerCase().includes('linux');
                  envoyerAction(serverToManage.n, linux ? 'Check_Linux' : 'Check_Windows');
                }}
                className="hover-vert w-full py-2 rounded-lg border text-sm font-semibold flex items-center justify-center gap-1.5"
                style={bouton}
              >
                <RefreshCw size={15} /> Vérifier les mises à jour
              </button>

              <div className="p-3 rounded-xl border flex flex-col gap-2 mt-1" style={bouton}>
                <span className="text-xs font-semibold" style={{ color: theme.muted }}>⚡ Gestion de l’alimentation</span>
                <button
                  onClick={() => envoyerAction(serverToManage.n, 'Arret_Immediat')}
                  className="hover-rouge py-2 rounded-lg border text-sm font-semibold text-red-500 border-red-500/50 bg-red-500/10"
                >
                  Arrêt immédiat
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => envoyerAction(serverToManage.n, 'Arret_5min')} className="hover-bleu py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5" style={carte}>
                    <Timer size={14} /> Arrêt (5 min)
                  </button>
                  <button onClick={() => envoyerAction(serverToManage.n, 'Redemarrer')} className="hover-bleu py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5" style={carte}>
                    <RefreshCw size={14} /> Redémarrer
                  </button>
                </div>
                <button
                  onClick={() => envoyerAction(serverToManage.n, 'Annuler_Arret')}
                  className={`text-xs underline mt-0.5 ${darkMode ? 'hover-blanc' : 'hover-noir'}`}
                  style={{ color: theme.muted }}
                >
                  Annuler un arrêt programmé
                </button>
              </div>
            </div>

            <button onClick={() => setServerToManage(null)} className="hover-bleu mt-4 w-full py-2 rounded-xl border text-sm font-semibold" style={bouton}>
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}