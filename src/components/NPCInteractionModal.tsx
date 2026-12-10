import React, { useState } from 'react';
import { NPCData, DialogueNode, ShopItem } from '../types/roblox';
import { X, ShoppingBag, MessageSquare, Award, Coins, CheckCircle, ChevronRight } from 'lucide-react';

interface NPCInteractionModalProps {
  npc: NPCData;
  playerCoins: number;
  playerInventory: string[];
  onClose: () => void;
  onBuyItem: (item: ShopItem) => void;
  onAcceptQuest: () => void;
}

export const NPCInteractionModal: React.FC<NPCInteractionModalProps> = ({
  npc,
  playerCoins,
  playerInventory,
  onClose,
  onBuyItem,
  onAcceptQuest,
}) => {
  const [activeTab, setActiveTab] = useState<'dialog' | 'shop'>('dialog');
  const dialogueList: DialogueNode[] = npc.dialogue || npc.dialogueTree || [];
  const [currentDialogId, setCurrentDialogId] = useState<string>(
    dialogueList.length > 0 ? (dialogueList[0].id || '') : ''
  );
  const [questAccepted, setQuestAccepted] = useState<boolean>(false);
  const [purchaseToast, setPurchaseToast] = useState<string | null>(null);

  const currentDialogueNode: DialogueNode | undefined =
    dialogueList.find((d: DialogueNode) => d.id === currentDialogId) || dialogueList[0];

  const handleOptionClick = (option: { nextDialogId?: string; action?: string }) => {
    if (option.action === 'close') {
      onClose();
    } else if (option.action === 'open_shop') {
      setActiveTab('shop');
    } else if (option.action === 'accept_quest') {
      setQuestAccepted(true);
      onAcceptQuest();
    } else if (option.nextDialogId) {
      setCurrentDialogId(option.nextDialogId);
    } else {
      onClose();
    }
  };

  const handlePurchase = (item: ShopItem) => {
    if (playerCoins < item.price) {
      setPurchaseToast(`Koin tidak cukup! Butuh ${item.price} koin.`);
      setTimeout(() => setPurchaseToast(null), 2500);
      return;
    }
    onBuyItem(item);
    setPurchaseToast(`Berhasil membeli: ${item.name}!`);
    setTimeout(() => setPurchaseToast(null), 2500);
  };

  const getRoleBadgeStyle = (role: string) => {
    switch (role) {
      case 'merchant':
        return 'text-amber-400 bg-amber-950/60 border-amber-500/40';
      case 'guard':
        return 'text-blue-400 bg-blue-950/60 border-blue-500/40';
      case 'guide':
        return 'text-cyan-400 bg-cyan-950/60 border-cyan-500/40';
      case 'enemy':
        return 'text-red-400 bg-red-950/60 border-red-500/40';
      default:
        return 'text-purple-400 bg-purple-950/60 border-purple-500/40';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-slate-900 border border-cyan-500/40 rounded-2xl shadow-2xl shadow-cyan-950/50 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xl">
              {npc.role === 'merchant'
                ? '💰'
                : npc.role === 'guard'
                ? '🛡️'
                : npc.role === 'guide'
                ? '🧭'
                : '👾'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">{npc.name}</h3>
                <span
                  className={`px-2 py-0.5 text-[10px] uppercase font-bold border rounded ${getRoleBadgeStyle(
                    npc.role || npc.archetype || 'guide'
                  )}`}
                >
                  {npc.role || npc.archetype}
                </span>
              </div>
              <p className="text-xs text-slate-400">{npc.title || npc.role || npc.archetype}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (if Merchant has shop) */}
        {npc.role === 'merchant' && npc.shopItems && (
          <div className="flex border-b border-slate-800 bg-slate-950/30">
            <button
              onClick={() => setActiveTab('dialog')}
              className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'dialog'
                  ? 'border-cyan-400 text-cyan-300 bg-cyan-950/20'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Percakapan</span>
            </button>
            <button
              onClick={() => setActiveTab('shop')}
              className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'shop'
                  ? 'border-cyan-400 text-cyan-300 bg-cyan-950/20'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Toko Pedagang ({npc.shopItems.length} Barang)</span>
            </button>
          </div>
        )}

        {/* Body Content */}
        <div className="p-5 max-h-[60vh] overflow-y-auto">
          {purchaseToast && (
            <div className="mb-4 p-3 bg-cyan-950/80 border border-cyan-400 text-cyan-200 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
              <CheckCircle className="w-4 h-4 text-cyan-400" />
              <span>{purchaseToast}</span>
            </div>
          )}

          {activeTab === 'dialog' ? (
            <div className="space-y-4">
              {/* NPC Speech Balloon */}
              <div className="p-4 bg-slate-800/80 border border-slate-700/60 rounded-xl relative">
                <div className="absolute -top-2 left-6 px-2 py-0.5 bg-slate-950 text-[10px] font-mono text-cyan-400 uppercase rounded border border-slate-700">
                  {currentDialogueNode?.speaker || npc.name}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed mt-1">
                  "{currentDialogueNode?.text || currentDialogueNode?.message || 'Salam sejahtera petualang!'}"
                </p>
              </div>

              {/* Quest Section if attached */}
              {npc.quest && (
                <div className="p-3.5 bg-purple-950/30 border border-purple-500/40 rounded-xl">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-purple-400" />
                      <span>Misi Tersedia: {npc.quest.title}</span>
                    </span>
                    <span className="text-[11px] font-mono text-amber-300">
                      +{npc.quest.rewardCoins} Koin · +{npc.quest.rewardExp} EXP
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{npc.quest.objective}</p>
                  {questAccepted && (
                    <div className="mt-2 text-[11px] font-medium text-emerald-400 flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Misi telah diterima! Laporkan kembali saat selesai.</span>
                    </div>
                  )}
                </div>
              )}

              {/* Dialogue Choice Options */}
              <div className="pt-2 space-y-2">
                <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                  Pilih Respon:
                </div>
                {(currentDialogueNode?.options || currentDialogueNode?.choices)?.map((opt: any, idx: number) => (
                  <button
                    key={opt.id || idx}
                    onClick={() => handleOptionClick(opt)}
                    className="w-full p-3 bg-slate-950/80 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/60 rounded-xl text-left text-xs font-medium text-slate-200 hover:text-cyan-300 flex items-center justify-between transition-colors group"
                  >
                    <span>{opt.label || opt.text}</span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Shop View */
            <div className="space-y-4">
              {/* Player Wallet Status */}
              <div className="flex items-center justify-between p-3 bg-slate-950 border border-amber-500/30 rounded-xl">
                <div className="text-xs text-slate-400">Dompet Anda:</div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-amber-300 font-mono">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span>{playerCoins.toLocaleString()} Koin</span>
                </div>
              </div>

              {/* Items Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {npc.shopItems?.map((item: any) => {
                  const isOwned = playerInventory.includes(item.name);
                  const canAfford = playerCoins >= item.price;

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 bg-slate-950/90 border border-slate-800 hover:border-slate-700 rounded-xl flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-2xl">{item.icon}</span>
                          <span className="text-xs font-mono font-bold text-amber-300">
                            {item.price} koin
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-white mt-1.5">{item.name}</h4>
                        <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between">
                        <span className="text-[10px] text-slate-500">Stok: {item.stock}</span>
                        <button
                          onClick={() => handlePurchase(item)}
                          disabled={!canAfford}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                            !canAfford
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          }`}
                        >
                          {isOwned ? 'Beli Lagi' : 'Beli'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors"
          >
            Tutup Dialog
          </button>
        </div>
      </div>
    </div>
  );
};
