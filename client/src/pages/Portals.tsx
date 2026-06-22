/**
 * Página de Gerenciamento de Portais de Notícias
 *
 * Regras de acesso:
 * - Todos os usuários autenticados veem portais públicos
 * - Usuários autenticados podem adicionar portais (sempre públicos)
 * - Admins podem editar/remover qualquer portal e criar portais privados
 * - Usuários comuns podem editar/remover apenas seus próprios portais
 */

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import AppLayout from "@/components/AppLayout";
import {
  Globe, Plus, Trash2, Edit2, Check, X,
  ToggleLeft, ToggleRight, Lock, Users, ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { NEWS_COLLECT_INTERVAL_LABEL } from "@shared/collectionSchedule";

export default function Portals() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editUrl, setEditUrl] = useState("");

  const utils = trpc.useUtils();
  const { data: portals = [], isLoading } = trpc.portals.list.useQuery();

  const createMutation = trpc.portals.create.useMutation({
    onSuccess: () => {
      utils.portals.list.invalidate();
      setNewName("");
      setNewUrl("");
      toast.success("Portal adicionado com sucesso! Agora é visível para todos os usuários.");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateMutation = trpc.portals.update.useMutation({
    onSuccess: () => {
      utils.portals.list.invalidate();
      setEditingId(null);
      toast.success("Portal atualizado!");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = trpc.portals.delete.useMutation({
    onSuccess: () => {
      utils.portals.list.invalidate();
      toast.success("Portal removido.");
    },
    onError: (e) => toast.error(e.message),
  });

  const handleAdd = () => {
    if (!newName.trim() || !newUrl.trim()) {
      toast.error("Preencha nome e URL do portal.");
      return;
    }
    createMutation.mutate({ name: newName.trim(), url: newUrl.trim(), isPublic: true });
  };

  const startEdit = (p: { id: number; name: string; url: string }) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditUrl(p.url);
  };

  const saveEdit = () => {
    if (!editingId) return;
    updateMutation.mutate({ id: editingId, name: editName, url: editUrl });
  };

  const toggleActive = (id: number, active: boolean) => {
    updateMutation.mutate({ id, active: !active });
  };

  // Verifica se o usuário pode editar/remover um portal
  const canEdit = (portal: { createdBy?: string | null }) =>
    isAdmin || portal.createdBy === user?.openId;

  // Contadores
  const publicCount = portals.filter((p) => p.isPublic).length;
  const privateCount = portals.filter((p) => !p.isPublic).length;

  return (
    <AppLayout activeItem="fontes" title="Fontes">
      <div className="bg-white border-b border-gray-200 px-4 md:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Portais de Notícias</h1>
            <p className="text-sm text-gray-500">
              Fontes monitoradas pelo sistema · Portais públicos são compartilhados com todos os usuários
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1.5">
              <Users size={15} className="text-green-600" />
              <span>{publicCount} público(s)</span>
            </span>
            {isAdmin && privateCount > 0 && (
              <span className="flex items-center gap-1.5">
                <Lock size={15} className="text-gray-400" />
                <span>{privateCount} privado(s)</span>
              </span>
            )}
          </div>
        </div>

      <div className="p-4 md:p-8">

          {/* Banner de permissão */}
          {isAdmin ? (
            <div className="mb-6 bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-3 flex items-center gap-3">
              <ShieldCheck size={18} className="text-indigo-600 flex-shrink-0" />
              <p className="text-sm text-indigo-800">
                <strong>Modo Administrador:</strong> Você pode gerenciar todos os portais e eles ficam visíveis para todos os usuários do sistema.
              </p>
            </div>
          ) : (
            <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 flex items-center gap-3">
              <Users size={18} className="text-blue-600 flex-shrink-0" />
              <p className="text-sm text-blue-800">
                Portais adicionados por você ficam <strong>visíveis para todos os usuários</strong> do sistema como fontes de monitoramento.
              </p>
            </div>
          )}

          {/* Formulário de Adição */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
              <Plus size={16} className="text-blue-600" />
              Adicionar Novo Portal
            </h2>
            <div className="flex flex-col md:flex-row gap-4 md:items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Nome do Portal
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Gazeta Digital"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex-[2]">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  URL do Portal
                </label>
                <input
                  type="url"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://gazetadigital.com.br"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={handleAdd}
                disabled={createMutation.isPending}
                className="w-full md:w-auto bg-blue-700 hover:bg-blue-800 text-white px-6 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                <Plus size={16} />
                {createMutation.isPending ? "Adicionando..." : "Adicionar"}
              </button>
            </div>
          </div>

          {/* Lista de Portais */}
          <div className="bg-white border border-gray-200 rounded-lg">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                Portais Cadastrados
              </h2>
              <span className="text-xs text-gray-400">{portals.length} total</span>
            </div>

            {isLoading ? (
              <div className="p-8 text-center text-gray-500 text-sm">Carregando portais...</div>
            ) : portals.length === 0 ? (
              <div className="p-12 text-center">
                <Globe size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 text-sm">Nenhum portal cadastrado ainda.</p>
                <p className="text-gray-400 text-xs mt-1">
                  Adicione portais acima para começar o monitoramento.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {portals.map((portal) => (
                  <div key={portal.id} className="px-4 md:px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                    {editingId === portal.id ? (
                      <>
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 border border-gray-300 rounded px-2 py-1 text-sm"
                        />
                        <input
                          value={editUrl}
                          onChange={(e) => setEditUrl(e.target.value)}
                          className="flex-[2] border border-gray-300 rounded px-2 py-1 text-sm"
                        />
                        <button onClick={saveEdit} className="text-green-600 hover:text-green-700 p-1">
                          <Check size={18} />
                        </button>
                        <button onClick={() => setEditingId(null)} className="text-red-500 hover:text-red-600 p-1">
                          <X size={18} />
                        </button>
                      </>
                    ) : (
                      <>
                        {/* Ícone do portal */}
                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                          <Globe size={16} className="text-blue-600" />
                        </div>

                        {/* Informações do portal */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-gray-900">{portal.name}</p>
                            {/* Badge público/privado */}
                            {portal.isPublic ? (
                              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
                                <Users size={10} />
                                Público
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 font-medium">
                                <Lock size={10} />
                                Privado
                              </span>
                            )}
                          </div>
                          <a
                            href={portal.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:underline truncate block"
                          >
                            {portal.url}
                          </a>
                          {/* Autor do portal */}
                          {portal.authorName && (
                            <p className="text-xs text-gray-400 mt-0.5">
                              Adicionado por: <span className="font-medium text-gray-500">{portal.authorName}</span>
                            </p>
                          )}
                        </div>

                        {/* Status ativo/inativo */}
                        <span
                          className={`text-xs px-2 py-1 rounded font-semibold flex-shrink-0 ${
                            portal.active
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {portal.active ? "Ativo" : "Inativo"}
                        </span>

                        {/* Ações — apenas para admin ou autor */}
                        {canEdit(portal) ? (
                          <div className="flex items-center gap-1 self-end sm:self-auto">
                            <button
                              onClick={() => toggleActive(portal.id, portal.active)}
                              className="text-gray-400 hover:text-blue-600 p-1 transition-colors"
                              title={portal.active ? "Desativar" : "Ativar"}
                            >
                              {portal.active
                                ? <ToggleRight size={20} className="text-green-500" />
                                : <ToggleLeft size={20} />}
                            </button>
                            <button
                              onClick={() => startEdit(portal)}
                              className="text-gray-400 hover:text-blue-600 p-1 transition-colors"
                              title="Editar"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => deleteMutation.mutate({ id: portal.id })}
                              className="text-gray-400 hover:text-red-600 p-1 transition-colors"
                              title="Remover"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ) : (
                          /* Usuário sem permissão vê apenas o ícone de somente leitura */
                          <span className="text-xs text-gray-300 px-2 py-1 flex items-center gap-1" title="Somente leitura">
                            <Lock size={12} />
                          </span>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Informação sobre coleta automática */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4 flex gap-3">
            <Globe size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-blue-900">Como funciona o monitoramento?</p>
              <p className="text-xs text-blue-700 mt-1">
                O sistema coleta notícias dos portais <strong>ativos e públicos</strong> {NEWS_COLLECT_INTERVAL_LABEL} e usa
                inteligência artificial para classificar automaticamente cada notícia como{" "}
                <strong>Positiva</strong>, <strong>Neutra</strong> ou <strong>Negativa</strong> em relação à
                candidatura da Dra. Natasha. Qualquer usuário autorizado pode adicionar portais e eles ficam
                disponíveis para todos.
              </p>
            </div>
          </div>
      </div>
    </AppLayout>
  );
}
