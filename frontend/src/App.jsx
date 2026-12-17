import { useState, useEffect } from 'react';
import {Timer, RefreshCw, Sun, Moon } from 'lucide-react'

export default function App() {
  const [servers, setServers] = useState([]);
  const [selected, setSelected] = useState(0);
  
  const getCurrentTime = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  const [logs, setLogs] = useState([{ time: getCurrentTime(), text: 'Supervision démarrée.' }]);
  const [modalOpen, setModalOpen] = useState(false);
  const [serverToManage, setServerToManage] = useState(null);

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

  if (servers.length === 0) return <div className="text-white bg-[#1b1a3a] h-screen p-10 font-sans">Chargement des données...</div>;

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
                <circle cx="150" cy="150" r={d.radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="16" />
                <circle 
                  cx="150" cy="150" r={d.radius} fill="none" stroke={d.color} strokeWidth="16" strokeLinecap="round"
                  strokeDasharray={strokeDasharray} transform="rotate(-90 150 150)"
                  className={isCritical ? 'animate-pulse' : ''} 
                />
              </g>
            );
          })}
        </svg>

        <div className="absolute flex flex-col items-center justify-center text-center font-mono">
          <div className={`text-[#ff7fa0] text-sm font-semibold mb-1 tracking-tight ${srv.ram > 85 ? 'animate-pulse text-white font-bold' : ''}`}>
            RAM {srv.ram}%
          </div>
          <div className={`text-[#ffb27a] text-sm font-semibold mb-1 tracking-tight ${srv.cpu > 85 ? 'animate-pulse text-white font-bold' : ''}`}>
            Processeur {srv.cpu}%
          </div>
          <div className={`text-[#8fdcab] text-sm font-semibold tracking-tight ${srv.disk > 85 ? 'animate-pulse text-white font-bold' : ''}`}>
            Disque {srv.disk}%
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-gradient-to-br from-[#1b1a3a] to-[#5b5aa6] text-[#f2f3fb] p-4 font-sans flex flex-col">
      
      <header className="mb-3 flex-shrink-0">
        <h1 className="text-xl font-semibold">Supervision de l’état de santé des serveurs</h1>
        <p className="text-gray-300 text-xs">Suivi et gestion automatisés des serveurs <span className="text-[#7fd8a0] ml-2">● Connecté au backend</span></p>
      </header>

      <div className="grid grid-cols-5 gap-3 mb-4 flex-shrink-0">
        <div className="bg-[#12142c]/80 px-4 py-2 rounded-lg border border-white/10 flex justify-between items-center"><span className="text-gray-400 text-xs">Serveurs surveillés</span><b className="text-xl font-mono">{servers.length}</b></div>
        <div className="bg-[#12142c]/80 px-4 py-2 rounded-lg border border-white/10 flex justify-between items-center"><span className="text-gray-400 text-xs">Statut normal</span><b className="text-xl font-mono text-[#7fd8a0]">{countStatus('NORMAL')}</b></div>
        <div className="bg-[#12142c]/80 px-4 py-2 rounded-lg border border-white/10 flex justify-between items-center"><span className="text-gray-400 text-xs">Avertissement</span><b className="text-xl font-mono text-[#ffd27a]">{countStatus('AVERTISSEMENT')}</b></div>
        <div className="bg-[#12142c]/80 px-4 py-2 rounded-lg border border-white/10 flex justify-between items-center"><span className="text-gray-400 text-xs">Statut critique</span><b className={`text-xl font-mono text-[#ff8fa8] ${countStatus('CRITIQUE') > 0 ? 'animate-pulse' : ''}`}>{countStatus('CRITIQUE')}</b></div>
        
        <div className="bg-[#12142c]/80 px-4 py-2 rounded-lg border border-white/10 flex flex-col justify-center text-xs text-gray-400">
          <span>Dernière actualisation</span>
          <span className="text-white font-mono mt-0.5">{dateString} à {timeString}</span>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-12 gap-4">
        
        {/* COLONNE GAUCHE */}
        <div className="col-span-8 flex flex-col gap-3 h-full min-h-0">
          
          {/* Liste des serveurs */}
          <div className="grid grid-rows-3 gap-3 flex-1 min-h-0">
            {servers.map((s, i) => (
              <div key={i} onClick={() => setSelected(i)} className={`bg-[#12142c]/80 p-4 rounded-lg border cursor-pointer grid grid-cols-5 gap-4 items-center ${selected === i ? 'border-white/50 shadow-lg bg-[#1b1a3a]' : 'border-white/10'}`}>
                
                <div className="col-span-1">
                  <div className="flex items-center gap-2">
                    <div className={`w-3.5 h-3.5 rounded-full ${s.s === 'NORMAL' ? 'bg-[#7fd8a0]' : 'bg-[#ff8fa8] animate-pulse'}`}></div>
                    <div className="font-semibold text-base truncate">{s.n}</div>
                  </div>
                  <div className="text-gray-400 text-xs mt-1">Système : {s.os}</div>
                  <div className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold mt-2 ${s.s === 'NORMAL' ? 'bg-[#7fd8a0]/20 text-[#7fd8a0]' : s.s === 'CRITIQUE' ? 'bg-[#ff8fa8]/20 text-[#ff8fa8]' : 'bg-[#ffd27a]/20 text-[#ffd27a]'} ${s.s === 'CRITIQUE' ? 'animate-pulse' : ''}`}>
                    {s.s}
                  </div>
                </div>
                
                <div className="col-span-1">
                  <div className="flex justify-between text-xs mb-1.5"><span className="text-gray-400">RAM</span><b>{s.ram_used ? `${s.ram_used}/${s.ram_total} Go` : `${s.ram}%`}</b></div>
                  <div className="h-2 bg-white/10 rounded"><div className="h-full bg-[#ff7fa0] rounded" style={{width: `${s.ram}%`}}></div></div>
                </div>
                <div className="col-span-1">
                  <div className="flex justify-between text-xs mb-1.5"><span className="text-gray-400">Processeur</span><b>{s.cpu}%</b></div>
                  <div className="h-2 bg-white/10 rounded"><div className="h-full bg-[#ffb27a] rounded" style={{width: `${s.cpu}%`}}></div></div>
                </div>
                <div className="col-span-1">
                  <div className="flex justify-between text-xs mb-1.5"><span className="text-gray-400">Disque</span><b>{s.disk_used ? `${s.disk_used}/${s.disk_total} Go` : `${s.disk}%`}</b></div>
                  <div className="h-2 bg-white/10 rounded"><div className="h-full bg-[#8fdcab] rounded" style={{width: `${s.disk}%`}}></div></div>
                </div>
                
                <div className="col-span-1 flex justify-end">
                  <button onClick={(e) => { e.stopPropagation(); setServerToManage(s); setModalOpen(true); }} className="px-4 py-2 border border-[#7fd8a0] text-[#7fd8a0] rounded hover:bg-[#7fd8a0]/10 text-xs font-bold transition-colors">Gérer</button>
                </div>
              </div>
            ))}
          </div>

          {/* Journal des actions */}
          <div className="bg-[#12142c]/80 p-4 rounded-lg border border-white/10 h-40 flex-shrink-0 flex flex-col">
            <h2 className="font-semibold mb-2 text-sm text-gray-300">Journal des actions</h2>
            <ul className="text-xs overflow-y-auto flex-grow pr-2 font-mono">
              {logs.map((log, i) => (
                <li key={i} className="border-b border-white/5 py-1.5 flex gap-3">
                  <span className="text-gray-500">{log.time}</span>
                  <span className="text-gray-200">{log.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* COLONNE DROITE */}
        <div className="col-span-4 h-full min-h-0">
          <div className="bg-[#12142c]/80 rounded-lg border border-white/10 h-full flex flex-col p-4">
            
            <div className="flex justify-between items-center mb-2 flex-shrink-0">
              <h2 className="font-semibold text-sm">Utilisation - {currentServer.n}</h2>
              <div className="flex gap-1 bg-black/20 p-1 rounded">
                {servers.map((s, i) => (
                  <button key={i} onClick={() => setSelected(i)} className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-bold transition-colors ${selected === i ? 'bg-white/20 text-white' : 'text-gray-400 hover:text-white'}`}>
                    <div className={`w-2 h-2 rounded-full ${s.s === 'NORMAL' ? 'bg-[#7fd8a0]' : 'bg-[#ff8fa8] animate-pulse'}`}></div>
                    {String.fromCharCode(65 + i)}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="flex-1 min-h-0 w-full flex items-center justify-center">
              <RingChart srv={currentServer} />
            </div>

            <div className="grid grid-cols-3 text-xs font-mono px-2 py-3 bg-black/20 rounded mt-2 text-center flex-shrink-0">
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

      {/* MODAL DE GESTION (MIS A JOUR) */}
      {modalOpen && serverToManage && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-[#1b1a3a] p-6 rounded-xl border border-white/10 w-96 shadow-2xl">
            <h3 className="font-semibold text-lg border-b border-white/10 pb-3 mb-4">Gérer : {serverToManage.n}</h3>
            
            <div className="flex flex-col gap-3">
              {/* Boutons Update / Upgrade */}
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => { envoyerAction(serverToManage.n, 'Update'); setModalOpen(false); }} className="border border-[#7fd8a0] text-[#7fd8a0] py-2 rounded hover:bg-[#7fd8a0]/10 transition-colors">Update</button>
                <button onClick={() => { envoyerAction(serverToManage.n, 'Upgrade'); setModalOpen(false); }} className="border border-[#7fd8a0] text-[#7fd8a0] py-2 rounded hover:bg-[#7fd8a0]/10 transition-colors">Upgrade</button>
              </div>

              {/* Bouton spécifique Serveur C */}
              {serverToManage.n.includes("C") && (
                <button onClick={() => { envoyerAction(serverToManage.n, 'Check_Windows'); setModalOpen(false); }} className="border border-[#ffd27a] text-[#ffd27a] py-2 rounded hover:bg-[#ffd27a]/10 transition-colors w-full text-sm font-semibold">Vérifier MàJ Windows</button>
              )}

              <hr className="border-white/10 my-1" />
              
              {/* SECTION ALIMENTATION */}
              <div className="flex flex-col gap-2 p-3 border border-[#ff8fa8]/30 bg-[#ff8fa8]/5 rounded-lg">
              <span className="text-[#bfdbfe] text-sm font-semibold mb-1">Gestion de l'alimentation</span>
                
                <button onClick={() => { envoyerAction(serverToManage.n, 'Arret_Immediat'); setModalOpen(false); }} className="bg-[#ff8fa8]/20 text-[#ff8fa8] py-2 rounded font-bold hover:bg-[#ff8fa8]/30 transition-colors">
                  <span className='inline-flex items-center gap-2'>
                    <span className='h-2 w-2 rounded-full bg-red-500'></span>
                    Arret Immédiat
                  </span>
                </button>
                
                
<div className="grid grid-cols-2 gap-2">
  <button
    onClick={() => { envoyerAction(serverToManage.n, 'Arret_5min'); setModalOpen(false); }}
    className="border border-[#93c5fd]/60 text-[#dbeafe] bg-[#1e40af]/20 py-1.5 rounded-lg text-sm font-semibold hover:bg-[#2563eb]/40 transition-all duration-200"
  >
    <Timer size={17} strokeWidth={2} />
  </button>

  <button
    onClick={() => { envoyerAction(serverToManage.n, 'Redemarrer'); setModalOpen(false); }}
    className="border border-[#7dd3fc]/60 text-[#bae6fd] bg-[#0369a1]/20 py-1.5 rounded-lg text-sm font-semibold hover:bg-[#0284c7]/40 transition-all duration-200"
  >
    <RefreshCw size={17} strokeWidth={2} /> Redémarrer
  </button>
</div>


                <button onClick={() => { envoyerAction(serverToManage.n, 'Annuler_Arret'); setModalOpen(false); }} className="text-gray-400 text-xs hover:text-white underline mt-2">
                  Annuler un arrêt programmé
                </button>
              </div>
            </div>

            <button onClick={() => setModalOpen(false)} className="mt-6 w-full text-gray-400 border border-white/10 py-2 rounded hover:bg-white/5 transition-colors">Fermer</button>
          </div>
        </div>
      )}

    </div>
  );
}