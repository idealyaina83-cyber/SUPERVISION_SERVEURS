import { useState, useEffect } from 'react';
import { Timer, RefreshCw, Sun, Moon } from 'lucide-react';

export default function App() {
  const [servers, setServers] = useState([]);
  const [selected, setSelected] = useState(0);

  const getCurrentTime = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  const [logs, setLogs] = useState([{ time: getCurrentTime(), text: 'Supervision démarrée.' }]);
  const [modalOpen, setModalOpen] = useState(false);
  const [serverToManage, setServerToManage] = useState(null);
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/servers');
        const data = await res.json();
        setServers(data);
      } catch (e) {
        console.error("Erreur de connexion au backend");
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  const addLog = (text) => setLogs(prev => [{ time: getCurrentTime(), text }, ...prev]);

  const envoyerAction = async (nom, action) => {
    try {
      await fetch('http://localhost:8000/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serveur: nom, action })
      });
      addLog(`Commande « ${action} » envoyée à ${nom}.`);
    } catch (e) {
      addLog(`Échec de la commande sur ${nom}.`);
    }
  };

  if (servers.length === 0) return (
    <div className={`h-screen p-10 font-sans transition-colors duration-300 ${
      darkMode ? 'text-white bg-[#101a35]' : 'text-[#18345f] bg-[#f4f8ff]'
    }`}>
      Chargement des données...
    </div>
  );

  const currentServer = servers[selected] || servers[0];
  const countStatus = (status) => servers.filter(s => s.s === status).length;

  const now = new Date();
  const dateString = now.toLocaleDateString('fr-FR');
  const timeString = getCurrentTime();

  const RingChart = ({ srv }) => {
    const data = [
      { label: 'RAM', val: srv.ram, color: '#ff7fa0', radius: 135 },
      { label: 'Processeur', val: srv.cpu, color: '#ffb27a', radius: 105 },
      { label: 'Disque', val: srv.disk, color: '#8fdcab', radius: 75 }
    ];

    return (
      <div className="relative flex justify-center items-center w-full h-full">
        <svg viewBox="0 0 300 300" className="w-full h-full max-w-[340px] max-h-[340px] drop-shadow-2xl">
          {data.map((d, i) => {
            const c = 2 * Math.PI * d.radius;
            const strokeDasharray = `${(c * d.val) / 100} ${c}`;
            const isCritical = d.val > 85;
            return (
              <g key={i}>
                <circle cx="150" cy="150" r={d.radius} fill="none"
                  stroke={darkMode ? "rgba(255,255,255,0.16)" : "rgba(30,80,150,0.28)"} strokeWidth="16" />
                <circle
                  cx="150" cy="150" r={d.radius} fill="none" stroke={d.color} strokeWidth="17" strokeLinecap="round"
                  strokeDasharray={strokeDasharray} transform="rotate(-90 150 150)"
                  className={isCritical ? 'animate-pulse' : ''}
                />
              </g>
            );
          })}
        </svg>

        <div className="absolute flex flex-col items-center justify-center text-center font-mono">
          <div className={`text-[#ff7fa0] text-sm font-semibold mb-1 tracking-tight ${srv.ram > 85 ? 'animate-pulse font-bold' : ''}`}>
            RAM {srv.ram}%
          </div>
          <div className={`text-[#ffb27a] text-sm font-semibold mb-1 tracking-tight ${srv.cpu > 85 ? 'animate-pulse font-bold' : ''}`}>
            Processeur {srv.cpu}%
          </div>
          <div className={`text-[#8fdcab] text-sm font-semibold tracking-tight ${srv.disk > 85 ? 'animate-pulse font-bold' : ''}`}>
            Disque {srv.disk}%
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`h-screen w-screen overflow-hidden p-4 font-sans flex flex-col transition-colors duration-300 ${
      darkMode
        ? 'bg-gradient-to-br from-[#1b1a3a] to-[#5b5aa6] text-[#f2f3fb]'
        : 'bg-gradient-to-br from-[#e8f0ff] to-[#b8d0f0] text-[#102b60]'
    }`}>

      {/* HEADER */}
      <header className="mb-3 flex-shrink-0 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Supervision de l’état de santé des serveurs</h1>
          <p className={`text-xs ${darkMode ? 'text-gray-300' : 'text-blue-800'}`}>
            Suivi et gestion automatisés des serveurs
            <span className="text-[#7fd8a0] ml-2">● Connecté au backend</span>
          </p>
        </div>

        <button
          onClick={() => setDarkMode(!darkMode)}
          title={darkMode ? "Passer en mode clair" : "Passer en mode sombre"}
          className={`p-2.5 rounded-full border transition-all duration-300 ${
            darkMode
              ? 'bg-blue-900/60 border-cyan-400 text-cyan-300 hover:bg-blue-700'
              : 'bg-white border-blue-200 text-blue-700 hover:bg-blue-100'
          }`}
        >
          {darkMode ? <Sun size={21} /> : <Moon size={21} />}
        </button>
      </header>

      {/* KPI */}
      <div className="grid grid-cols-5 gap-3 mb-4 flex-shrink-0">
        <div className={`px-4 py-2 rounded-lg border flex justify-between items-center ${darkMode ? 'bg-[#12142c]/80 border-white/10' : 'bg-white/80 border-blue-200'}`}>
          <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-blue-700'}`}>Serveurs surveillés</span>
          <b className="text-xl font-mono">{servers.length}</b>
        </div>
        <div className={`px-4 py-2 rounded-lg border flex justify-between items-center ${darkMode ? 'bg-[#12142c]/80 border-white/10' : 'bg-white/80 border-blue-200'}`}>
          <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-blue-700'}`}>Statut normal</span>
          <b className="text-xl font-mono text-[#7fd8a0]">{countStatus('NORMAL')}</b>
        </div>
        <div className={`px-4 py-2 rounded-lg border flex justify-between items-center ${darkMode ? 'bg-[#12142c]/80 border-white/10' : 'bg-white/80 border-blue-200'}`}>
          <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-blue-700'}`}>Avertissement</span>
          <b className="text-xl font-mono text-[#ffd27a]">{countStatus('AVERTISSEMENT')}</b>
        </div>
        <div className={`px-4 py-2 rounded-lg border flex justify-between items-center ${darkMode ? 'bg-[#12142c]/80 border-white/10' : 'bg-white/80 border-blue-200'}`}>
          <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-blue-700'}`}>Statut critique</span>
          <b className={`text-xl font-mono text-[#ff8fa8] ${countStatus('CRITIQUE') > 0 ? 'animate-pulse' : ''}`}>{countStatus('CRITIQUE')}</b>
        </div>
        <div className={`px-4 py-2 rounded-lg border flex flex-col justify-center text-xs ${darkMode ? 'bg-[#12142c]/80 border-white/10 text-gray-400' : 'bg-white/80 border-blue-200 text-blue-700'}`}>
          <span>Dernière actualisation</span>
          <span className={`font-mono mt-0.5 ${darkMode ? 'text-white' : 'text-[#102b60]'}`}>{dateString} à {timeString}</span>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-12 gap-4">

        {/* COLONNE GAUCHE */}
        <div className="col-span-8 flex flex-col gap-3 h-full min-h-0">
        <div className="grid gap-2 flex-1 min-h-0 overflow-y-auto pr-1" style={{ gridTemplateRows: `repeat(${servers.length}, minmax(0, 1fr))` }}>
            {servers.map((s, i) => (
              <div key={i} onClick={() => setSelected(i)}
                className={`p-4 rounded-lg border cursor-pointer grid grid-cols-5 gap-4 items-center transition-colors ${
                  selected === i
                    ? (darkMode ? 'border-white/50 shadow-lg bg-[#1b1a3a]' : 'border-blue-400 shadow-lg bg-blue-100')
                    : (darkMode ? 'bg-[#12142c]/80 border-white/10' : 'bg-white/80 border-blue-200')
                }`}>

                <div className="col-span-1">
                  <div className="flex items-center gap-2">
                    <div className={`w-3.5 h-3.5 rounded-full ${s.s === 'NORMAL' ? 'bg-[#7fd8a0]' : 'bg-[#ff8fa8] animate-pulse'}`}></div>
                    <div className="font-semibold text-base truncate">{s.n}</div>
                  </div>
                  <div className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-blue-700'}`}>Système : {s.os}</div>
                  <div className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold mt-2 ${
                    s.s === 'NORMAL' ? 'bg-[#7fd8a0]/20 text-[#7fd8a0]'
                    : s.s === 'CRITIQUE' ? 'bg-[#ff8fa8]/20 text-[#ff8fa8]'
                    : 'bg-[#ffd27a]/20 text-[#ffd27a]'
                  } ${s.s === 'CRITIQUE' ? 'animate-pulse' : ''}`}>
                    {s.s}
                  </div>
                </div>

                <div className="col-span-1">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className={darkMode ? 'text-gray-400' : 'text-blue-700'}>RAM</span>
                    <b>{s.ram_used ? `${s.ram_used}/${s.ram_total} Go` : `${s.ram}%`}</b>
                  </div>
                  <div className={`h-2 rounded ${darkMode ? 'bg-white/10' : 'bg-blue-100'}`}>
                    <div className="h-full bg-[#ff7fa0] rounded" style={{width: `${s.ram}%`}}></div>
                  </div>
                </div>
                <div className="col-span-1">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className={darkMode ? 'text-gray-400' : 'text-blue-700'}>Processeur</span>
                    <b>{s.cpu}%</b>
                  </div>
                  <div className={`h-2 rounded ${darkMode ? 'bg-white/10' : 'bg-blue-100'}`}>
                    <div className="h-full bg-[#ffb27a] rounded" style={{width: `${s.cpu}%`}}></div>
                  </div>
                </div>
                <div className="col-span-1">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className={darkMode ? 'text-gray-400' : 'text-blue-700'}>Disque</span>
                    <b>{s.disk_used ? `${s.disk_used}/${s.disk_total} Go` : `${s.disk}%`}</b>
                  </div>
                  <div className={`h-2 rounded ${darkMode ? 'bg-white/10' : 'bg-blue-100'}`}>
                    <div className="h-full bg-[#8fdcab] rounded" style={{width: `${s.disk}%`}}></div>
                  </div>
                </div>

                <div className="col-span-1 flex justify-end">
                  <button onClick={(e) => { e.stopPropagation(); setServerToManage(s); setModalOpen(true); }}
                    className="px-4 py-2 border border-[#7fd8a0] text-[#7fd8a0] rounded hover:bg-[#7fd8a0]/10 text-xs font-bold transition-colors">
                    Gérer
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* JOURNAL */}
          <div className={`p-4 rounded-lg border h-40 flex-shrink-0 flex flex-col ${darkMode ? 'bg-[#12142c]/80 border-white/10' : 'bg-white/80 border-blue-200'}`}>
            <h2 className={`font-semibold mb-2 text-sm ${darkMode ? 'text-gray-300' : 'text-blue-800'}`}>Journal des actions</h2>
            <ul className="text-xs overflow-y-auto flex-grow pr-2 font-mono">
              {logs.map((log, i) => (
                <li key={i} className={`border-b py-1.5 flex gap-3 ${darkMode ? 'border-white/5' : 'border-blue-100'}`}>
                  <span className={darkMode ? 'text-gray-500' : 'text-blue-500'}>{log.time}</span>
                  <span className={darkMode ? 'text-gray-200' : 'text-blue-900'}>{log.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* COLONNE DROITE */}
        <div className="col-span-4 h-full min-h-0">
          <div className={`rounded-lg border h-full flex flex-col p-4 ${darkMode ? 'bg-[#12142c]/80 border-white/10' : 'bg-white/80 border-blue-200'}`}>
            <div className="flex justify-between items-center mb-2 flex-shrink-0">
              <h2 className="font-semibold text-sm">Utilisation - {currentServer.n}</h2>
              <div className={`flex gap-1 p-1 rounded ${darkMode ? 'bg-black/20' : 'bg-blue-100'}`}>
                {servers.map((s, i) => (
                  <button key={i} onClick={() => setSelected(i)}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-bold transition-colors ${
                      selected === i
                        ? (darkMode ? 'bg-white/20 text-white' : 'bg-white text-blue-900')
                        : (darkMode ? 'text-gray-400 hover:text-white' : 'text-blue-600 hover:text-blue-900')
                    }`}>
                    <div className={`w-2 h-2 rounded-full ${s.s === 'NORMAL' ? 'bg-[#7fd8a0]' : 'bg-[#ff8fa8] animate-pulse'}`}></div>
                    {String.fromCharCode(65 + i)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-0 w-full flex items-center justify-center">
              <RingChart srv={currentServer} />
            </div>

            <div className={`grid grid-cols-3 text-xs font-mono px-2 py-3 rounded mt-2 text-center flex-shrink-0 ${darkMode ? 'bg-black/20' : 'bg-blue-50'}`}>
              <div className="flex flex-col items-center text-[#ff7fa0]">
                <span>RAM</span>
                <span className="font-bold mt-1">{currentServer.ram_used} / {currentServer.ram_total} Go</span>
              </div>
              <div className="flex flex-col items-center text-[#ffb27a]">
                <span>Processeur</span>
                <span className="font-bold mt-1">{currentServer.cpu}%</span>
              </div>
              <div className="flex flex-col items-center text-[#8fdcab]">
                <span>Disque</span>
                <span className="font-bold mt-1">{currentServer.disk_used} / {currentServer.disk_total} Go</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL DE GESTION */}
      {modalOpen && serverToManage && (
        <div className={`fixed inset-0 flex items-center justify-center z-50 backdrop-blur-sm p-4 ${
          darkMode ? 'bg-[#020817]/80' : 'bg-slate-900/40'
        }`}>
          <div className={`p-6 rounded-2xl border w-96 max-w-full shadow-2xl transition-colors duration-300 ${
            darkMode
              ? 'bg-[#06142f] border-[#168bff] text-white shadow-[0_0_25px_rgba(0,140,255,0.25)]'
              : 'bg-[#f0f6ff] border-[#a8ccff] text-[#102b60] shadow-[0_8px_30px_rgba(30,100,200,0.20)]'
          }`}>

            <h3 className={`font-bold text-lg border-b pb-3 mb-4 ${darkMode ? 'border-blue-500/30' : 'border-blue-200'}`}>
              Gérer : {serverToManage.n}
            </h3>

            <div className="flex flex-col gap-3">
              {/* UPDATE / UPGRADE */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => { envoyerAction(serverToManage.n, 'Update'); setModalOpen(false); }}
                  className={`border py-2 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 ${
                    darkMode
                      ? 'border-[#00bfff] text-[#8beaff] bg-blue-700/30 hover:bg-blue-600/50'
                      : 'border-blue-200 text-blue-800 bg-white/80 hover:bg-blue-100'
                  }`}>
                  <RefreshCw size={17} /> Update
                </button>

                <button
                  onClick={() => { envoyerAction(serverToManage.n, 'Upgrade'); setModalOpen(false); }}
                  className={`border py-2 rounded-lg font-semibold transition-all ${
                    darkMode
                      ? 'border-[#168bff] text-[#8beaff] bg-blue-700/20 hover:bg-blue-600/40'
                      : 'border-blue-200 text-blue-800 bg-white/80 hover:bg-blue-100'
                  }`}>
                  <span className="inline-flex items-center justify-center gap-2">↑ Upgrade</span>
                </button>
              </div>

              {/* Vérifier MàJ */}
              {(serverToManage.n.includes("A") || serverToManage.n.includes("B") || serverToManage.n.includes("C")) && (
                <button
                  onClick={() => {
                    const action = serverToManage.n.includes("Linux") ? 'Check_Linux' : 'Check_Windows';
                    envoyerAction(serverToManage.n, action);
                    setModalOpen(false);
                  }}
                  className={`w-full border py-2 rounded-lg text-sm font-semibold transition-all ${
                    darkMode
                      ? 'border-cyan-400/70 text-cyan-300 bg-cyan-900/30 hover:bg-cyan-800/50'
                      : 'border-blue-200 text-blue-800 bg-white hover:bg-blue-100'
                  }`}>
                  <span className="inline-flex items-center justify-center gap-2">
                    <RefreshCw size={16} /> Vérifier les mises à jour
                  </span>
                </button>
              )}

              <hr className={darkMode ? 'border-blue-500/30' : 'border-blue-200'} />

              {/* ALIMENTATION */}
              <div className={`flex flex-col gap-3 p-3 rounded-xl border ${
                darkMode ? 'border-cyan-400/40 bg-blue-950/60' : 'border-blue-200 bg-white/70'
              }`}>
                <span className={`text-sm font-bold mb-1 ${darkMode ? 'text-cyan-300' : 'text-blue-800'}`}>
                  ⚡ Gestion de l'alimentation
                </span>

                <button
                  onClick={() => { envoyerAction(serverToManage.n, 'Arret_Immediat'); setModalOpen(false); }}
                  className={`py-2 rounded-xl font-bold border transition-all ${
                    darkMode
                      ? 'bg-red-950/70 border-red-500 text-red-100 hover:bg-red-900'
                      : 'bg-red-100 border-red-300 text-red-800 hover:bg-red-200'
                  }`}>
                  <span className="inline-flex items-center justify-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500"></span>
                    Arrêt Immédiat
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => { envoyerAction(serverToManage.n, 'Arret_5min'); setModalOpen(false); }}
                    className={`border py-2 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      darkMode
                        ? 'border-cyan-400 text-cyan-100 bg-blue-900/60 hover:bg-blue-700/70'
                        : 'border-blue-200 text-blue-900 bg-white hover:bg-blue-100'
                    }`}>
                    <Timer size={17} strokeWidth={2} /> Arrêt (5 min)
                  </button>

                  <button
                    onClick={() => { envoyerAction(serverToManage.n, 'Redemarrer'); setModalOpen(false); }}
                    className={`border py-2 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      darkMode
                        ? 'border-cyan-400 text-cyan-100 bg-blue-900/60 hover:bg-blue-700/70'
                        : 'border-blue-200 text-blue-900 bg-white hover:bg-blue-100'
                    }`}>
                    <RefreshCw size={17} strokeWidth={2} /> Redémarrer
                  </button>
                </div>

                <button
                  onClick={() => { envoyerAction(serverToManage.n, 'Annuler_Arret'); setModalOpen(false); }}
                  className={`text-xs underline mt-1 transition-colors ${
                    darkMode ? 'text-cyan-300 hover:text-white' : 'text-blue-700 hover:text-blue-950'
                  }`}>
                  Annuler un arrêt programmé
                </button>
              </div>
            </div>

            <button
              onClick={() => setModalOpen(false)}
              className={`mt-5 w-full py-2.5 rounded-xl font-bold border transition-all ${
                darkMode
                  ? 'bg-blue-900/70 border-cyan-500 text-white hover:bg-blue-800'
                  : 'bg-blue-600 border-blue-500 text-white hover:bg-blue-700'
              }`}>
              Fermer
            </button>
          </div>
        </div>
      )}

    </div>
  );
}