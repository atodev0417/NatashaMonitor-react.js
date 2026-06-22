/**
 * Página de Gerenciamento de Usuários
 * Acesso restrito a administradores.
 *
 * Funcionalidades:
 * - Listar todos os usuários com role, e-mail e última atividade
 * - Promover usuário comum a admin
 * - Rebaixar admin a usuário comum
 * - Remover usuário do sistema
 * - Cards de estatísticas (total, admins, usuários comuns)
 */

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import Sidebar from "@/components/Sidebar";
import {
  Users, ShieldCheck, UserX, UserCheck, Trash2,
  Crown, User as UserIcon, AlertTriangle, RefreshCw,
  Mail, Clock, Globe,
} from "lucide-react";
import { toast } from "sonner";

type UserRow = {
  id: number;
  name: string | null;
  email: string | null;
  role: "user" | "admin";
  loginMethod: string | null;
  lastSignedIn: Date;
  createdAt: Date;
  portalsAdded: number;
  openIdShort: string;
};

function RoleBadge({ role }: { role: "user" | "admin" }) {
  return role === "admin" ? (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
      <Crown size={11} />
      Admin
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
      <UserIcon size={11} />
      Usuário
    </span>
  );
}

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmClass,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  confirmClass: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl p-6 max-w-sm w-full mx-4">
        <div className="flex items-start gap-3 mb-4">
          <AlertTriangle size={22} className="text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-gray-900 text-base">{title}</h3>
            <p className="text-sm text-gray-500 mt-1">{description}</p>
          </div>
        </div>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";

  const [confirmAction, setConfirmAction] = useState<{
    type: "promote" | "demote" | "remove";
    userId: number;
    userName: string;
  } | null>(null);

  const utils = trpc.useUtils();
  const { data: userList = [], isLoading, refetch } = trpc.users.list.useQuery(undefined, {
    enabled: isAdmin,
  });
  const { data: stats } = trpc.users.stats.useQuery(undefined, { enabled: isAdmin });

  const setRoleMutation = trpc.users.setRole.useMutation({
    onSuccess: (data) => {
      utils.users.list.invalidate();
      utils.users.stats.invalidate();
      toast.success(
        data.newRole === "admin"
          ? "Usuário promovido a Administrador!"
          : "Usuário rebaixado para nível comum."
      );
      setConfirmAction(null);
    },
    onError: (e) => {
      toast.error(e.message);
      setConfirmAction(null);
    },
  });

  const removeMutation = trpc.users.remove.useMutation({
    onSuccess: () => {
      utils.users.list.invalidate();
      utils.users.stats.invalidate();
      toast.success("Usuário removido do sistema.");
      setConfirmAction(null);
    },
    onError: (e) => {
      toast.error(e.message);
      setConfirmAction(null);
    },
  });

  const handleConfirm = () => {
    if (!confirmAction) return;
    if (confirmAction.type === "remove") {
      removeMutation.mutate({ userId: confirmAction.userId });
    } else {
      setRoleMutation.mutate({
        userId: confirmAction.userId,
        role: confirmAction.type === "promote" ? "admin" : "user",
      });
    }
  };

  const formatDate = (date: Date) =>
    new Date(date).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  // Proteção de rota: redireciona usuários não-admin
  if (!isAdmin) {
    return (
      <div className="flex h-screen bg-gray-50">
        <Sidebar activeItem="usuarios" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <ShieldCheck size={48} className="mx-auto text-gray-300 mb-4" />
            <h2 className="text-lg font-bold text-gray-700">Acesso Restrito</h2>
            <p className="text-sm text-gray-500 mt-1">
              Esta página é exclusiva para administradores do sistema.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const confirmConfig = {
    promote: {
      title: "Promover a Administrador",
      description: `Tem certeza que deseja promover "${confirmAction?.userName}" a Administrador? Ele terá acesso total ao sistema.`,
      confirmLabel: "Promover",
      confirmClass: "bg-indigo-600 hover:bg-indigo-700",
    },
    demote: {
      title: "Rebaixar para Usuário Comum",
      description: `Tem certeza que deseja remover os privilégios de admin de "${confirmAction?.userName}"?`,
      confirmLabel: "Rebaixar",
      confirmClass: "bg-amber-600 hover:bg-amber-700",
    },
    remove: {
      title: "Remover Usuário",
      description: `Tem certeza que deseja remover "${confirmAction?.userName}" do sistema? Esta ação não pode ser desfeita.`,
      confirmLabel: "Remover",
      confirmClass: "bg-red-600 hover:bg-red-700",
    },
  };

  const currentConfig = confirmAction ? confirmConfig[confirmAction.type] : null;

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeItem="usuarios" />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Gerenciamento de Usuários</h1>
            <p className="text-sm text-gray-500">
              Controle de acesso e permissões do sistema
            </p>
          </div>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 transition-colors px-3 py-2 rounded-lg hover:bg-blue-50"
          >
            <RefreshCw size={15} />
            Atualizar
          </button>
        </div>

        <main className="flex-1 overflow-y-auto p-8">

          {/* Cards de estatísticas */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-white border border-gray-200 rounded-xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Users size={22} className="text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.total ?? "—"}</p>
                <p className="text-xs text-gray-500 font-medium">Total de Usuários</p>
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
                <Crown size={22} className="text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.admins ?? "—"}</p>
                <p className="text-xs text-gray-500 font-medium">Administradores</p>
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <UserCheck size={22} className="text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.regular ?? "—"}</p>
                <p className="text-xs text-gray-500 font-medium">Usuários Comuns</p>
              </div>
            </div>
          </div>

          {/* Tabela de usuários */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                Usuários Cadastrados
              </h2>
              <span className="text-xs text-gray-400">{userList.length} usuário(s)</span>
            </div>

            {isLoading ? (
              <div className="p-12 text-center text-gray-500 text-sm">
                <RefreshCw size={24} className="mx-auto mb-3 text-gray-300 animate-spin" />
                Carregando usuários...
              </div>
            ) : userList.length === 0 ? (
              <div className="p-12 text-center">
                <Users size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 text-sm">Nenhum usuário cadastrado ainda.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Usuário
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Nível de Acesso
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Portais Adicionados
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Último Acesso
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Membro desde
                      </th>
                      <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {(userList as UserRow[]).map((u) => {
                      const isSelf = u.id === (currentUser as any)?.id;
                      return (
                        <tr
                          key={u.id}
                          className={`hover:bg-gray-50 transition-colors ${isSelf ? "bg-blue-50/40" : ""}`}
                        >
                          {/* Usuário */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                                {(u.name ?? u.email ?? "?")[0].toUpperCase()}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900">
                                  {u.name ?? "Sem nome"}
                                  {isSelf && (
                                    <span className="ml-2 text-xs text-blue-600 font-medium">(você)</span>
                                  )}
                                </p>
                                {u.email && (
                                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                                    <Mail size={10} />
                                    {u.email}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Role */}
                          <td className="px-4 py-4">
                            <RoleBadge role={u.role} />
                          </td>

                          {/* Portais */}
                          <td className="px-4 py-4">
                            <span className="flex items-center gap-1.5 text-gray-600">
                              <Globe size={13} className="text-gray-400" />
                              {u.portalsAdded}
                            </span>
                          </td>

                          {/* Último acesso */}
                          <td className="px-4 py-4">
                            <span className="flex items-center gap-1.5 text-gray-500 text-xs">
                              <Clock size={12} className="text-gray-400" />
                              {formatDate(u.lastSignedIn)}
                            </span>
                          </td>

                          {/* Membro desde */}
                          <td className="px-4 py-4">
                            <span className="text-xs text-gray-400">
                              {new Date(u.createdAt).toLocaleDateString("pt-BR")}
                            </span>
                          </td>

                          {/* Ações */}
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end gap-2">
                              {!isSelf && (
                                <>
                                  {u.role === "user" ? (
                                    <button
                                      onClick={() =>
                                        setConfirmAction({ type: "promote", userId: u.id, userName: u.name ?? u.email ?? "Usuário" })
                                      }
                                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                                      title="Promover a Admin"
                                    >
                                      <ShieldCheck size={13} />
                                      Tornar Admin
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() =>
                                        setConfirmAction({ type: "demote", userId: u.id, userName: u.name ?? u.email ?? "Usuário" })
                                      }
                                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors"
                                      title="Rebaixar para Usuário"
                                    >
                                      <UserX size={13} />
                                      Remover Admin
                                    </button>
                                  )}
                                  <button
                                    onClick={() =>
                                      setConfirmAction({ type: "remove", userId: u.id, userName: u.name ?? u.email ?? "Usuário" })
                                    }
                                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Remover usuário"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </>
                              )}
                              {isSelf && (
                                <span className="text-xs text-gray-300 italic">sua conta</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Nota informativa */}
          <div className="mt-6 bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3">
            <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800">
              <strong>Atenção:</strong> Administradores têm acesso total ao sistema, incluindo gerenciamento de usuários,
              portais, notícias e configurações de alertas. Promova com responsabilidade.
              Você não pode alterar ou remover sua própria conta.
            </p>
          </div>
        </main>
      </div>

      {/* Modal de confirmação */}
      {confirmAction && currentConfig && (
        <ConfirmDialog
          open={true}
          title={currentConfig.title}
          description={currentConfig.description}
          confirmLabel={currentConfig.confirmLabel}
          confirmClass={currentConfig.confirmClass}
          onConfirm={handleConfirm}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
}
