import React, { useState, useEffect } from 'react';
import { Key, Plus, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import { ApiKey, RenderProvider } from './types';
import { getApiKeys, saveApiKey, deleteApiKey } from './db';

export default function ApiKeyManager() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newProvider, setNewProvider] = useState<RenderProvider>('official');
  const [newKey, setNewKey] = useState('');

  useEffect(() => {
    loadKeys();
  }, []);

  const loadKeys = async () => {
    const loadedKeys = await getApiKeys();
    setKeys(loadedKeys);
  };

  const handleAdd = async () => {
    if (!newName || !newKey) return;
    
    const apiKey: ApiKey = {
      id: Date.now().toString(),
      name: newName,
      provider: newProvider,
      key: newKey,
      isActive: true,
      createdAt: Date.now(),
    };
    
    await saveApiKey(apiKey);
    await loadKeys();
    setIsAdding(false);
    setNewName('');
    setNewKey('');
  };

  const handleDelete = async (id: string) => {
    await deleteApiKey(id);
    await loadKeys();
  };

  const handleToggleActive = async (key: ApiKey) => {
    await saveApiKey({ ...key, isActive: !key.isActive });
    await loadKeys();
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold flex items-center gap-2">
          <Key className="w-4 h-4 text-emerald-500" /> مدیریت کلیدهای API
        </h3>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="text-sm px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors flex items-center gap-1"
        >
          <Plus className="w-4 h-4" /> افزودن کلید
        </button>
      </div>

      {isAdding && (
        <div className="bg-zinc-900 p-4 rounded-lg mb-4 border border-zinc-800 space-y-3">
          <input 
            type="text" 
            placeholder="نام کلید (مثلاً: Veo via fal.ai)" 
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 outline-none"
          />
          <select 
            value={newProvider}
            onChange={(e) => setNewProvider(e.target.value as RenderProvider)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 outline-none"
          >
            <option value="official">Official API</option>
            <option value="fal.ai">fal.ai</option>
            <option value="kie.ai">kie.ai</option>
            <option value="krea.ai">krea.ai</option>
          </select>
          <input 
            type="password" 
            placeholder="کلید API (مخفی می‌ماند)" 
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 outline-none"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setIsAdding(false)} className="px-3 py-1.5 text-sm text-zinc-400 hover:text-white">انصراف</button>
            <button onClick={handleAdd} className="px-3 py-1.5 text-sm bg-emerald-600 hover:bg-emerald-500 rounded-lg text-white">ذخیره</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {keys.length === 0 ? (
          <p className="text-sm text-zinc-500 text-center py-4">هیچ کلیدی ثبت نشده است.</p>
        ) : (
          keys.map(k => (
            <div key={k.id} className="flex items-center justify-between bg-zinc-900 p-3 rounded-lg border border-zinc-800/50">
              <div>
                <div className="font-medium text-sm flex items-center gap-2">
                  {k.name}
                  <span className="text-[10px] px-2 py-0.5 bg-zinc-800 rounded-full text-zinc-400">{k.provider}</span>
                </div>
                <div className="text-xs text-zinc-500 mt-1">••••••••••••••••</div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleToggleActive(k)} title={k.isActive ? 'غیرفعال کردن' : 'فعال کردن'}>
                  {k.isActive ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <XCircle className="w-5 h-5 text-zinc-600" />}
                </button>
                <button onClick={() => handleDelete(k.id)} className="text-red-500/70 hover:text-red-500 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
