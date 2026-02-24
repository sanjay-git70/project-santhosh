/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  RotateCcw, 
  Printer, 
  Save, 
  ChevronRight, 
  Scale, 
  Bird, 
  Truck, 
  User, 
  Calendar,
  CheckCircle2,
  Clock,
  UserCheck,
  LayoutGrid,
  List,
  ChevronDown,
  Settings2,
  History,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CageEntry {
  id: string;
  cageNo: number;
  emptyWeight: string;
  loadedWeight: string;
  birdsCount: string;
}

interface BirdBreakdown {
  id: string;
  cages: string;
  birdsPerCage: string;
}

interface BatchInfo {
  farmerName: string;
  traderName: string;
  date: string;
  batchNumber: string;
  vehicleNumber: string;
  supervisorName: string;
  weightmentTime: string;
}

export default function App() {
  const [batchInfo, setBatchInfo] = useState<BatchInfo>({
    farmerName: '',
    traderName: '',
    date: new Date().toISOString().split('T')[0],
    batchNumber: `B-${Date.now().toString().slice(-6)}`,
    vehicleNumber: '',
    supervisorName: '',
    weightmentTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });

  const [entries, setEntries] = useState<CageEntry[]>([
    { id: crypto.randomUUID(), cageNo: 1, emptyWeight: '', loadedWeight: '', birdsCount: '' }
  ]);

  const [breakdowns, setBreakdowns] = useState<BirdBreakdown[]>([
    { id: crypto.randomUUID(), cages: '', birdsPerCage: '' }
  ]);

  const [showSaveToast, setShowSaveToast] = useState(false);
  const [activeTab, setActiveTab] = useState<'weights' | 'breakdown' | 'info'>('weights');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const inputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  useEffect(() => {
    const savedData = localStorage.getItem('poultry_batch_current_v4');
    if (savedData) {
      try {
        const { info, rows, breakdownRows } = JSON.parse(savedData);
        setBatchInfo(info);
        setEntries(rows);
        if (breakdownRows) setBreakdowns(breakdownRows);
      } catch (e) {
        console.error("Failed to load saved data", e);
      }
    }
  }, []);

  const saveToLocal = () => {
    localStorage.setItem('poultry_batch_current_v4', JSON.stringify({ 
      info: batchInfo, 
      rows: entries,
      breakdownRows: breakdowns
    }));
    setShowSaveToast(true);
    setTimeout(() => setShowSaveToast(false), 3000);
  };

  const resetBatch = () => {
    if (window.confirm("Reset entire batch?")) {
      setBatchInfo({
        farmerName: '',
        traderName: '',
        date: new Date().toISOString().split('T')[0],
        batchNumber: `B-${Date.now().toString().slice(-6)}`,
        vehicleNumber: '',
        supervisorName: '',
        weightmentTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      setEntries([{ id: crypto.randomUUID(), cageNo: 1, emptyWeight: '', loadedWeight: '', birdsCount: '' }]);
      setBreakdowns([{ id: crypto.randomUUID(), cages: '', birdsPerCage: '' }]);
      localStorage.removeItem('poultry_batch_current_v4');
    }
  };

  const addEntry = () => {
    const nextCageNo = entries.length > 0 ? entries[entries.length - 1].cageNo + 1 : 1;
    const newId = crypto.randomUUID();
    setEntries([...entries, { id: newId, cageNo: nextCageNo, emptyWeight: '', loadedWeight: '', birdsCount: '' }]);
    setTimeout(() => inputRefs.current[`${newId}-empty`]?.focus(), 0);
  };

  const addBreakdown = () => {
    setBreakdowns([...breakdowns, { id: crypto.randomUUID(), cages: '', birdsPerCage: '' }]);
  };

  const deleteEntry = (id: string) => {
    if (entries.length === 1) {
      setEntries([{ id: crypto.randomUUID(), cageNo: 1, emptyWeight: '', loadedWeight: '', birdsCount: '' }]);
      return;
    }
    const updated = entries.filter(e => e.id !== id).map((e, index) => ({ ...e, cageNo: index + 1 }));
    setEntries(updated);
  };

  const deleteBreakdown = (id: string) => {
    if (breakdowns.length === 1) {
      setBreakdowns([{ id: crypto.randomUUID(), cages: '', birdsPerCage: '' }]);
      return;
    }
    setBreakdowns(breakdowns.filter(b => b.id !== id));
  };

  const updateEntry = (id: string, field: keyof CageEntry, value: string) => {
    if (value !== '' && parseFloat(value) < 0) return;
    setEntries(entries.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const updateBreakdown = (id: string, field: keyof BirdBreakdown, value: string) => {
    setBreakdowns(breakdowns.map(b => b.id === id ? { ...b, [field]: value } : b));
  };

  const handleKeyDown = (e: React.KeyboardEvent, id: string, field: string, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (field === 'emptyWeight') {
        inputRefs.current[`${id}-loaded`]?.focus();
      } else if (field === 'loadedWeight') {
        inputRefs.current[`${id}-birds`]?.focus();
      } else if (field === 'birdsCount') {
        if (index === entries.length - 1) {
          addEntry();
        } else {
          const nextId = entries[index + 1].id;
          inputRefs.current[`${nextId}-empty`]?.focus();
        }
      }
    }
  };

  const totals = useMemo(() => {
    let totalBirdsFromEntries = 0;
    let totalEmpty = 0;
    let totalLoaded = 0;
    let totalBirdWeight = 0;

    entries.forEach(e => {
      const empty = parseFloat(e.emptyWeight) || 0;
      const loaded = parseFloat(e.loadedWeight) || 0;
      const count = parseInt(e.birdsCount) || 0;
      const birdW = Math.max(0, loaded - empty);
      totalBirdsFromEntries += count;
      totalEmpty += empty;
      totalLoaded += loaded;
      totalBirdWeight += birdW;
    });

    let totalCagesFromBreakdown = 0;
    let totalBirdsFromBreakdown = 0;
    breakdowns.forEach(b => {
      const c = parseInt(b.cages) || 0;
      const bpc = parseInt(b.birdsPerCage) || 0;
      totalCagesFromBreakdown += c;
      totalBirdsFromBreakdown += (c * bpc);
    });

    const finalTotalBirds = totalBirdsFromBreakdown || totalBirdsFromEntries;
    const avgWeight = finalTotalBirds > 0 ? totalBirdWeight / finalTotalBirds : 0;

    return {
      totalCages: totalCagesFromBreakdown || entries.length,
      totalBirds: finalTotalBirds,
      totalEmpty: totalEmpty.toFixed(2),
      totalLoaded: totalLoaded.toFixed(2),
      totalBirdWeight: totalBirdWeight.toFixed(2),
      avgWeight: avgWeight.toFixed(3)
    };
  }, [entries, breakdowns]);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans pb-24 md:pb-0">
      {/* Sidebar for Desktop */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-emerald-900 text-white transform transition-transform duration-300 ease-in-out md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="p-6 flex items-center gap-3 border-b border-emerald-800">
            <div className="bg-white/10 p-2 rounded-xl">
              <Bird size={24} className="text-emerald-400" />
            </div>
            <span className="font-bold text-lg tracking-tight">PoultryPro</span>
          </div>
          
          <nav className="flex-1 p-4 space-y-2">
            <SidebarLink icon={<LayoutGrid size={20} />} label="Dashboard" active={activeTab === 'weights'} onClick={() => setActiveTab('weights')} />
            <SidebarLink icon={<List size={20} />} label="Breakdown" active={activeTab === 'breakdown'} onClick={() => setActiveTab('breakdown')} />
            <SidebarLink icon={<Info size={20} />} label="Batch Info" active={activeTab === 'info'} onClick={() => setActiveTab('info')} />
            <div className="pt-4 border-t border-emerald-800 mt-4">
              <SidebarLink icon={<History size={20} />} label="History" onClick={() => {}} />
              <SidebarLink icon={<Settings2 size={20} />} label="Settings" onClick={() => {}} />
            </div>
          </nav>

          <div className="p-4 border-t border-emerald-800">
            <button onClick={resetBatch} className="w-full flex items-center gap-3 p-3 text-emerald-300 hover:text-white hover:bg-white/5 rounded-xl transition-all">
              <RotateCcw size={20} />
              <span className="font-medium">Clear Session</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="md:ml-64 min-h-screen transition-all duration-300">
        {/* Top Header */}
        <header className="bg-white border-b border-stone-200 px-4 md:px-8 py-4 flex justify-between items-center sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="md:hidden p-2 text-stone-500 hover:bg-stone-100 rounded-lg">
              <List size={24} />
            </button>
            <div>
              <h2 className="text-sm font-bold text-stone-400 uppercase tracking-widest">Current Batch</h2>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-stone-800">{batchInfo.batchNumber}</span>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full uppercase">Active</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button onClick={() => window.print()} className="hidden sm:flex items-center gap-2 bg-stone-100 text-stone-600 px-4 py-2 rounded-xl hover:bg-stone-200 transition-all text-sm font-bold">
              <Printer size={18} /> Print
            </button>
            <button onClick={saveToLocal} className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl hover:bg-emerald-500 shadow-lg shadow-emerald-200 transition-all text-sm font-bold">
              <Save size={18} /> <span className="hidden sm:inline">Save Batch</span><span className="sm:hidden">Save</span>
            </button>
          </div>
        </header>

        <div className="p-4 md:p-8 space-y-6">
          {/* Summary Bento Grid */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard label="Net Weight" value={`${totals.totalBirdWeight} kg`} subValue="Total Bird Weight" icon={<Scale size={20} />} color="bg-emerald-600 text-white" />
            <SummaryCard label="Avg Weight" value={`${totals.avgWeight} kg`} subValue="Per Bird Average" icon={<Bird size={20} />} color="bg-stone-800 text-white" />
            <SummaryCard label="Total Birds" value={totals.totalBirds} subValue="Count from Breakdown" icon={<UserCheck size={20} />} color="bg-white text-stone-800 border-stone-200" />
            <SummaryCard label="Total Cages" value={totals.totalCages} subValue="Active Containers" icon={<LayoutGrid size={20} />} color="bg-white text-stone-800 border-stone-200" />
          </section>

          {/* Mobile Tab Navigation */}
          <div className="md:hidden flex bg-stone-200 p-1 rounded-2xl">
            <TabButton active={activeTab === 'weights'} onClick={() => setActiveTab('weights')} label="Weights" />
            <TabButton active={activeTab === 'breakdown'} onClick={() => setActiveTab('breakdown')} label="Count" />
            <TabButton active={activeTab === 'info'} onClick={() => setActiveTab('info')} label="Details" />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Left Column: Main Content */}
            <div className={`xl:col-span-8 space-y-6 ${activeTab !== 'weights' && activeTab !== 'breakdown' ? 'hidden md:block' : ''}`}>
              
              {/* Weights Section */}
              <div className={activeTab === 'weights' || !isMobile() ? 'block' : 'hidden'}>
                <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
                  <div className="p-6 border-b border-stone-100 flex justify-between items-center">
                    <h3 className="font-bold text-stone-800 flex items-center gap-2">
                      <Scale size={18} className="text-emerald-600" /> Weight Entries
                    </h3>
                    <span className="text-xs font-bold text-stone-400 uppercase">{entries.length} Entries</span>
                  </div>
                  
                  {/* Desktop Table View */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-stone-50/50">
                        <tr>
                          <th className="px-6 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest w-16">No</th>
                          <th className="px-6 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Empty (kg)</th>
                          <th className="px-6 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Load (kg)</th>
                          <th className="px-6 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Birds</th>
                          <th className="px-6 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest text-right">Net Weight</th>
                          <th className="px-6 py-4 w-12"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {entries.map((entry, index) => {
                          const birdWt = (parseFloat(entry.loadedWeight) || 0) - (parseFloat(entry.emptyWeight) || 0);
                          return (
                            <tr key={entry.id} className="hover:bg-stone-50/50 transition-colors group">
                              <td className="px-6 py-4 font-mono text-sm text-stone-400">{entry.cageNo}</td>
                              <td className="px-4 py-2">
                                <input 
                                  ref={el => inputRefs.current[`${entry.id}-empty`] = el}
                                  type="number" value={entry.emptyWeight} 
                                  onChange={e => updateEntry(entry.id, 'emptyWeight', e.target.value)}
                                  onKeyDown={e => handleKeyDown(e, entry.id, 'emptyWeight', index)}
                                  placeholder="0.00"
                                  className="w-full bg-stone-50 border-none rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                              </td>
                              <td className="px-4 py-2">
                                <input 
                                  ref={el => inputRefs.current[`${entry.id}-loaded`] = el}
                                  type="number" value={entry.loadedWeight} 
                                  onChange={e => updateEntry(entry.id, 'loadedWeight', e.target.value)}
                                  onKeyDown={e => handleKeyDown(e, entry.id, 'loadedWeight', index)}
                                  placeholder="0.00"
                                  className="w-full bg-stone-50 border-none rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                              </td>
                              <td className="px-4 py-2">
                                <input 
                                  ref={el => inputRefs.current[`${entry.id}-birds`] = el}
                                  type="number" value={entry.birdsCount} 
                                  onChange={e => updateEntry(entry.id, 'birdsCount', e.target.value)}
                                  onKeyDown={e => handleKeyDown(e, entry.id, 'birdsCount', index)}
                                  placeholder="0"
                                  className="w-full bg-stone-50 border-none rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                              </td>
                              <td className="px-6 py-4 text-right">
                                <span className="text-sm font-black text-emerald-600">{birdWt.toFixed(2)}kg</span>
                              </td>
                              <td className="px-4 py-4">
                                <button onClick={() => deleteEntry(entry.id)} className="p-2 text-stone-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100">
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card View */}
                  <div className="md:hidden divide-y divide-stone-100">
                    {entries.map((entry, index) => {
                      const birdWt = (parseFloat(entry.loadedWeight) || 0) - (parseFloat(entry.emptyWeight) || 0);
                      return (
                        <div key={entry.id} className="p-4 space-y-4">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-black text-stone-400 uppercase tracking-widest">Entry #{entry.cageNo}</span>
                            <button onClick={() => deleteEntry(entry.id)} className="text-stone-300 hover:text-red-500 p-1">
                              <Trash2 size={16} />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Empty (kg)</label>
                              <input 
                                ref={el => inputRefs.current[`${entry.id}-empty-mobile`] = el}
                                type="number" value={entry.emptyWeight} 
                                onChange={e => updateEntry(entry.id, 'emptyWeight', e.target.value)}
                                className="w-full bg-stone-50 border-none rounded-xl px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Loaded (kg)</label>
                              <input 
                                type="number" value={entry.loadedWeight} 
                                onChange={e => updateEntry(entry.id, 'loadedWeight', e.target.value)}
                                className="w-full bg-stone-50 border-none rounded-xl px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between bg-emerald-50 p-3 rounded-2xl">
                            <div className="flex items-center gap-2">
                              <Bird size={16} className="text-emerald-600" />
                              <input 
                                type="number" value={entry.birdsCount} 
                                onChange={e => updateEntry(entry.id, 'birdsCount', e.target.value)}
                                placeholder="Qty"
                                className="w-16 bg-white border-none rounded-lg px-2 py-1 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                              />
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block">Net Weight</span>
                              <span className="text-lg font-black text-emerald-700">{birdWt.toFixed(2)}kg</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="p-6 bg-stone-50/50 border-t border-stone-100 flex justify-center">
                    <button onClick={addEntry} className="flex items-center gap-2 bg-white border border-stone-200 px-8 py-3 rounded-2xl hover:border-emerald-500 hover:text-emerald-600 transition-all font-bold shadow-sm">
                      <Plus size={20} /> Add New Row
                    </button>
                  </div>
                </div>
              </div>

              {/* Breakdown Section */}
              <div className={activeTab === 'breakdown' || !isMobile() ? 'block' : 'hidden'}>
                <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
                  <div className="p-6 border-b border-stone-100">
                    <h3 className="font-bold text-stone-800 flex items-center gap-2">
                      <LayoutGrid size={18} className="text-emerald-600" /> Count Breakdown
                    </h3>
                  </div>
                  <div className="p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {breakdowns.map((b) => (
                        <div key={b.id} className="flex items-center gap-3 bg-stone-50 p-4 rounded-2xl border border-stone-100 relative group">
                          <div className="flex-1 space-y-1">
                            <label className="text-[10px] font-bold text-stone-400 uppercase">Cages</label>
                            <input type="number" value={b.cages} onChange={e => updateBreakdown(b.id, 'cages', e.target.value)} className="w-full bg-white border-none rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none" />
                          </div>
                          <div className="text-stone-300 font-bold">×</div>
                          <div className="flex-1 space-y-1">
                            <label className="text-[10px] font-bold text-stone-400 uppercase">Birds / Cage</label>
                            <input type="number" value={b.birdsPerCage} onChange={e => updateBreakdown(b.id, 'birdsPerCage', e.target.value)} className="w-full bg-white border-none rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none" />
                          </div>
                          <div className="pl-4 text-right">
                            <div className="text-[10px] font-bold text-stone-400 uppercase">Total</div>
                            <div className="text-lg font-black text-stone-800">{(parseInt(b.cages) || 0) * (parseInt(b.birdsPerCage) || 0)}</div>
                          </div>
                          <button onClick={() => deleteBreakdown(b.id)} className="absolute -top-2 -right-2 bg-white shadow-md p-1.5 rounded-full text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                      <button onClick={addBreakdown} className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-stone-200 rounded-2xl p-6 text-stone-400 hover:border-emerald-300 hover:text-emerald-500 transition-all">
                        <Plus size={24} />
                        <span className="text-xs font-bold uppercase">Add Breakdown</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Batch Info */}
            <div className={`xl:col-span-4 space-y-6 ${activeTab !== 'info' ? 'hidden xl:block' : ''}`}>
              <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden sticky top-24">
                <div className="p-6 border-b border-stone-100">
                  <h3 className="font-bold text-stone-800 flex items-center gap-2">
                    <Info size={18} className="text-emerald-600" /> Batch Details
                  </h3>
                </div>
                <div className="p-6 space-y-4">
                  <DashboardInput label="Farmer Name" icon={<User size={16} />} value={batchInfo.farmerName} onChange={v => setBatchInfo({...batchInfo, farmerName: v})} />
                  <DashboardInput label="Trader Name" icon={<ChevronRight size={16} />} value={batchInfo.traderName} onChange={v => setBatchInfo({...batchInfo, traderName: v})} />
                  <DashboardInput label="Vehicle Number" icon={<Truck size={16} />} value={batchInfo.vehicleNumber} onChange={v => setBatchInfo({...batchInfo, vehicleNumber: v})} />
                  <DashboardInput label="Supervisor" icon={<UserCheck size={16} />} value={batchInfo.supervisorName} onChange={v => setBatchInfo({...batchInfo, supervisorName: v})} />
                  <div className="grid grid-cols-2 gap-4">
                    <DashboardInput label="Date" icon={<Calendar size={16} />} type="date" value={batchInfo.date} onChange={v => setBatchInfo({...batchInfo, date: v})} />
                    <DashboardInput label="Time" icon={<Clock size={16} />} value={batchInfo.weightmentTime} onChange={v => setBatchInfo({...batchInfo, weightmentTime: v})} />
                  </div>
                </div>
                <div className="p-6 bg-stone-50 border-t border-stone-100">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-xs font-bold text-stone-400 uppercase">Final Summary</span>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">Automated</span>
                  </div>
                  <div className="space-y-2">
                    <SummaryRowItem label="Total Loaded" value={`${totals.totalLoaded} kg`} />
                    <SummaryRowItem label="Total Empty" value={`${totals.totalEmpty} kg`} />
                    <div className="pt-2 mt-2 border-t border-stone-200">
                      <SummaryRowItem label="Net Bird Weight" value={`${totals.totalBirdWeight} kg`} bold />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Sticky Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-stone-200 p-4 flex items-center gap-3 z-50 shadow-[0_-10px_20px_rgba(0,0,0,0.05)]">
        <button onClick={addEntry} className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-200 active:scale-95 transition-transform">
          <Plus size={20} /> Add Cage
        </button>
        <button onClick={saveToLocal} className="bg-stone-800 text-white p-4 rounded-2xl active:scale-95 transition-transform">
          <Save size={20} />
        </button>
      </div>

      {/* Save Toast */}
      <AnimatePresence>
        {showSaveToast && (
          <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 bg-stone-900 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 z-50">
            <CheckCircle2 className="text-emerald-400" size={20} />
            <span className="font-medium">Batch data synced</span>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        body { font-family: 'Plus Jakarta Sans', sans-serif; }
        input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
        @media print {
          aside, nav, header, .fixed, .print\\:hidden { display: none !important; }
          main { margin-left: 0 !important; }
          .bg-stone-50 { background: white !important; }
          .rounded-3xl { border-radius: 0 !important; border: 1px solid #eee !important; }
          .shadow-sm { box-shadow: none !important; }
        }
      `}</style>
    </div>
  );
}

function SidebarLink({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${active ? 'bg-white/10 text-white' : 'text-emerald-300 hover:text-white hover:bg-white/5'}`}>
      {icon}
      <span className="font-bold text-sm">{label}</span>
    </button>
  );
}

function SummaryCard({ label, value, subValue, icon, color }: { label: string, value: string | number, subValue: string, icon: React.ReactNode, color: string }) {
  return (
    <div className={`p-5 rounded-[2rem] border transition-all hover:shadow-xl hover:-translate-y-1 ${color}`}>
      <div className="flex items-center justify-between mb-3 opacity-80">
        <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
        {icon}
      </div>
      <div className="text-2xl md:text-3xl font-black tracking-tight mb-1">{value}</div>
      <div className="text-[10px] font-bold opacity-60 uppercase tracking-wider">{subValue}</div>
    </div>
  );
}

function TabButton({ active, onClick, label }: { active: boolean, onClick: () => void, label: string }) {
  return (
    <button onClick={onClick} className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${active ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-500'}`}>
      {label}
    </button>
  );
}

function DashboardInput({ label, icon, value, onChange, type = "text" }: { label: string, icon: React.ReactNode, value: string, onChange: (v: string) => void, type?: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest flex items-center gap-1.5">
        {icon} {label}
      </label>
      <input 
        type={type} value={value} onChange={e => onChange(e.target.value)} 
        className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm font-bold" 
      />
    </div>
  );
}

function SummaryRowItem({ label, value, bold = false }: { label: string, value: string | number, bold?: boolean }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-xs font-bold text-stone-400 uppercase">{label}</span>
      <span className={`font-black ${bold ? 'text-emerald-600 text-lg' : 'text-stone-800 text-sm'}`}>{value}</span>
    </div>
  );
}

function isMobile() {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}
