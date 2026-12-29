import React, { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Users, Edit, Trash2, Music, Loader2, Phone, Mail, UserRound } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

import { collection, getDocs, Timestamp, deleteDoc, doc, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { formatDate } from '@/lib/date-utils';
import { EditClientDialog } from './EditClientDialog';
import { useSeason } from '@/contexts/SeasonContext';
import {
  SEASON_LIST,
  getAdoptionPlaylist,
  isAdoptionBroadcast,
  type PlaylistFilter,
} from '@/config/seasons';

// Nova interface Client para Firestore
interface Client {
  id: string;
  name: string;
  musicStyle: string;
  activeSchedules: number; // Será calculado
  email?: string; 
  phone?: string;
  contact?: string;
  status?: "active" | "inactive";
  createdAt: Date;
  adoptionPlaylist?: PlaylistFilter | null;
}

interface Schedule {
  client: string; // ID do cliente
  clientName: string; // Nome do cliente
  status: "draft" | "scheduled" | "active" | "completed" | "cancelled";
  broadcast?: string;
  startDate?: string | Timestamp;
  createdAt?: string | Timestamp;
}

type AdoptionFilter = "all" | "adopted" | "not-adopted";

interface ClientListProps {
  refreshKey?: number;
  onClientsChanged?: () => void;
}

const getMusicStyleColor = (style: string) => {
  // Todos os estilos musicais agora serão azuis
  return "bg-blue-500 text-white";
};

const getAdoptionBadgeColor = (
  playlist: Client['adoptionPlaylist'],
  fullPlaylist: PlaylistFilter,
) => {
  if (playlist === fullPlaylist) return "bg-christmas-red text-christmas-white";
  if (playlist === "Mesclada") return "bg-amber-500 text-white";
  return "bg-gray-600 text-white";
};

const getScheduleReferenceTime = (schedule: Schedule): number => {
  const toTime = (value?: string | Timestamp) => {
    if (!value) return 0;
    if (value instanceof Timestamp) return value.toMillis();
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? 0 : parsed.getTime();
  };

  return toTime(schedule.createdAt) || toTime(schedule.startDate);
};

export const ClientList = ({ refreshKey = 0, onClientsChanged }: ClientListProps) => {
  const { season } = useSeason();
  const [clients, setClients] = useState<Client[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [adoptionFilter, setAdoptionFilter] = useState<AdoptionFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null);
  const { toast } = useToast();

  const fetchClientsAndSchedules = useCallback(async () => {
    try {
      setLoading(true);
      
      // 1. Buscar todos os clientes
      const clientsCollection = collection(db, "clients");
      const clientSnapshot = await getDocs(clientsCollection);
      let clientsList: Client[] = clientSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data() as Omit<Client, 'id' | 'createdAt'>,
        createdAt: doc.data().createdAt instanceof Timestamp ? doc.data().createdAt.toDate() : new Date(), // Converte Timestamp
      }));

      // 2. Buscar todos os agendamentos da estação selecionada
      const schedulesCollection = collection(db, season.schedulesCollection);
      const scheduleSnapshot = await getDocs(schedulesCollection);
      const allSchedules: Schedule[] = scheduleSnapshot.docs.map(doc => doc.data() as Schedule);

      // 3. Calcular agendamentos ativos por cliente
      const activeSchedulesMap = new Map<string, number>();
      allSchedules.forEach(schedule => {
        if (schedule.status === 'scheduled' || schedule.status === 'active') {
          activeSchedulesMap.set(schedule.clientName, (activeSchedulesMap.get(schedule.clientName) || 0) + 1);
        }
      });

      // 4. Identificar a playlist sazonal mais recente de cada cliente.
      // Quem não possui agendamento Mesclada/100% da estação é considerado não adotante.
      const normalizeKey = (value?: string) => (value ?? '').trim().toLowerCase();
      const latestPlaylistByClient = new Map<string, Schedule>();

      allSchedules.forEach(schedule => {
        if (!isAdoptionBroadcast(schedule.broadcast, season)) return;
        if (schedule.status === 'cancelled') return;

        const clientKey = normalizeKey(schedule.client || schedule.clientName);
        if (!clientKey) return;

        const current = latestPlaylistByClient.get(clientKey);
        if (!current || getScheduleReferenceTime(schedule) > getScheduleReferenceTime(current)) {
          latestPlaylistByClient.set(clientKey, schedule);
        }
      });

      // 5. Anexar contagem de agendamentos ativos e status de adesão aos clientes
      clientsList = clientsList.map(client => {
        const latestPlaylist =
          latestPlaylistByClient.get(normalizeKey(client.id)) ??
          latestPlaylistByClient.get(normalizeKey(client.name));

        return {
          ...client,
          activeSchedules: activeSchedulesMap.get(client.name) || 0,
          adoptionPlaylist: getAdoptionPlaylist(latestPlaylist?.broadcast, season),
        };
      });

      // 6. Organizar a lista de clientes em ordem alfabética
      clientsList.sort((a, b) => a.name.localeCompare(b.name));

      setClients(clientsList);
    } catch (err) {
      console.error("Erro ao buscar clientes e agendamentos:", err);
      setError("Não foi possível carregar os clientes.");
    } finally {
      setLoading(false);
    }
  }, [season]);

  useEffect(() => {
    fetchClientsAndSchedules();
  }, [fetchClientsAndSchedules, refreshKey]);

  const handleDeleteClient = async (clientId: string, clientName: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o cliente "${clientName}" e todos os seus agendamentos de todas as estações?`)) {
      return;
    }
    try {
      // 1. Excluir agendamentos associados a este cliente em todas as estações
      await Promise.all(
        SEASON_LIST.map(async (seasonConfig) => {
          const schedulesRef = collection(db, seasonConfig.schedulesCollection);
          const q = query(schedulesRef, where("client", "==", clientId));
          const querySnapshot = await getDocs(q);
          await Promise.all(querySnapshot.docs.map(sDoc => deleteDoc(sDoc.ref)));
        }),
      );

      // 2. Excluir o cliente
      await deleteDoc(doc(db, "clients", clientId));
      toast({
        title: "Sucesso!",
        description: `Cliente "${clientName}" e seus agendamentos de todas as estações foram excluídos com sucesso.`,
      });
      fetchClientsAndSchedules(); // Recarrega a lista após a exclusão
      onClientsChanged?.();
    } catch (err) {
      console.error("Erro ao excluir cliente:", err);
      toast({
        title: "Erro",
        description: "Não foi possível excluir o cliente. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleEditClient = (client: Client) => {
    setClientToEdit(client);
    setIsEditDialogOpen(true);
  };

  const nonAdoptedCount = clients.filter(client => !client.adoptionPlaylist).length;

  const filteredClients = clients.filter(client => {
    const matchesSearch =
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.musicStyle.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAdoption =
      adoptionFilter === 'all' ||
      (adoptionFilter === 'adopted' ? !!client.adoptionPlaylist : !client.adoptionPlaylist);

    return matchesSearch && matchesAdoption;
  });

  if (loading) {
    return (
      <div className="p-6 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
        <p className="text-muted-foreground">Carregando clientes...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-destructive">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex flex-col gap-3 mb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-left">
          <h3 className="text-lg font-semibold text-foreground">Clientes Cadastrados</h3>
          <p className="text-sm text-muted-foreground">
            Gerencie a base de clientes e estilos musicais
            {clients.length > 0 && ` • ${nonAdoptedCount} de ${clients.length} não adotaram`}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Select
            value={adoptionFilter}
            onValueChange={(value) => setAdoptionFilter(value as AdoptionFilter)}
          >
            <SelectTrigger className="w-full sm:w-[190px]" aria-label="Filtrar por adesão">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as adesões</SelectItem>
              <SelectItem value="adopted">Adotaram</SelectItem>
              <SelectItem value="not-adopted">Não adotaram</SelectItem>
            </SelectContent>
          </Select>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Buscar clientes ou estilos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {filteredClients.map((client) => (
          <Card key={client.id} className="h-full shadow-sm border-border/50 hover:shadow-md transition-all">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-christmas shadow-sm">
                    <Users className="h-5 w-5 text-christmas-white" />
                  </div>
                  <div className="min-w-0 text-left">
                    <h4 className="break-words font-medium text-foreground">{client.name}</h4>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1">
                        <Music className="h-3 w-3 text-muted-foreground" />
                        <Badge className={getMusicStyleColor(client.musicStyle)}>
                          {client.musicStyle}
                        </Badge>
                      </div>
                      <div className={`text-xs ${client.activeSchedules > 0 ? 'font-bold text-foreground' : 'text-muted-foreground'}`}>
                        {client.activeSchedules} agendamento{client.activeSchedules !== 1 ? 's' : ''} ativo{client.activeSchedules !== 1 ? 's' : ''}
                      </div>
                      <Badge className={getAdoptionBadgeColor(client.adoptionPlaylist, season.fullPlaylist)}>
                        {client.adoptionPlaylist ?? "Não adotou"}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEditClient(client)}
                    title="Editar cliente"
                    aria-label={`Editar cliente ${client.name}`}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDeleteClient(client.id, client.name)}
                    title="Excluir cliente"
                    aria-label={`Excluir cliente ${client.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-t border-border/30 pt-3">
                <div className="min-w-0 space-y-1">
                  {client.phone && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Phone className="h-3 w-3 shrink-0" />
                      <span className="break-words">{client.phone}</span>
                    </div>
                  )}
                  {client.contact && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <UserRound className="h-3 w-3 shrink-0" />
                      <span className="break-words">{client.contact}</span>
                    </div>
                  )}
                  {client.email && (
                    <div className="flex min-w-0 items-center gap-1 text-sm text-muted-foreground">
                      <Mail className="h-3 w-3 shrink-0" />
                      <span className="break-all" title={client.email}>{client.email}</span>
                    </div>
                  )}
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xs text-muted-foreground">Última atualização</div>
                  <div className="text-sm font-medium text-foreground">
                    {formatDate(client.createdAt)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredClients.length === 0 && !loading && (
        <div className="text-center py-12">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">
            {searchTerm || adoptionFilter !== 'all' ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm
              ? "Tente ajustar os termos da busca"
              : adoptionFilter === 'adopted'
                ? `Nenhum cliente com ${season.playlistContextLabel} cadastrada.`
                : adoptionFilter === 'not-adopted'
                  ? `Todos os clientes cadastrados adotaram uma ${season.playlistContextLabel}.`
                  : "Comece importando sua planilha de clientes"}
          </p>
        </div>
      )}

      <EditClientDialog 
        open={isEditDialogOpen} 
        onOpenChange={setIsEditDialogOpen}
        clientToEdit={clientToEdit}
        onClientUpdated={() => {
          fetchClientsAndSchedules();
          onClientsChanged?.();
        }}
      />
    </div>
  );
};