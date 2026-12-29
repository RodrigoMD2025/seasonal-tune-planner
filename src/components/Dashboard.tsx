import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, Plus, FileSpreadsheet, Loader2, AlertTriangle, ArrowRight, UserCheck, LogOut, RefreshCw, PlayCircle, Settings, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { ScheduleList } from "./ScheduleList";
import { ClientList } from "./ClientList";
import { PlaylistAdoptionCard, type PlaylistFilter } from "./PlaylistAdoptionCard";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { CreateScheduleDialog } from "./CreateScheduleDialog";
import { ImportClientsDialog } from "./ImportClientsDialog";
import { ReportGenerator } from "./ReportGenerator";
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSeason } from '@/contexts/SeasonContext';
import { getAdoptionPlaylist, isAdoptionBroadcast, type SeasonConfig } from '@/config/seasons';
import { ThemeToggle } from './ThemeToggle';

import { collection, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, type TooltipProps } from 'recharts';
import { getStartOfWeek, getEndOfWeek, isDateInCurrentWeek, formatDate } from '@/lib/date-utils';
import { parse, isWithinInterval, endOfDay, isAfter, addDays } from 'date-fns';

interface Schedule {
  id: string;
  client: string;
  clientName?: string;
  startDate: Timestamp | string;
  endDate: Timestamp | string;
  period: string;
  broadcast?: string;
  status?: string;
  validadeTratada?: boolean;
  veiculacaoTratada?: boolean;
  createdAt?: Timestamp | string;
}

interface BarChartClient {
  name: string;
  treated?: boolean;
  period?: string;
  broadcast?: string;
}

interface BarChartDataPoint {
  name: string;
  count: number;
  clients?: BarChartClient[];
}

interface DashboardStat {
  title: string;
  value: string;
  description: string;
  icon: React.ElementType;
  chartData?: { name: string; value: number; }[];
  barChartData?: BarChartDataPoint[];
  progress?: {
    percentage: number;
    served: number;
    total: number;
    pending: number;
    concluded: number;
    active: number;
  };
  // Novas propriedades para a alternância de gráficos
  altTitle?: string;
  altValue?: string;
  altDescription?: string;
  altBarChartData?: BarChartDataPoint[];
  altIcon?: React.ElementType;
}

type WeeklyChartType = 'expiring' | 'broadcasting';

const PIE_COLORS_AGENDADOS = ['#818cf8', '#e5e7eb']; // Roxo e Cinza
const DAYS_OF_WEEK = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const PERIOD_COLLATOR = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

const parseDate = (date: string | Timestamp): Date | null => {
  if (date instanceof Timestamp) return date.toDate();
  if (typeof date === 'string') {
    let parsedDate = parse(date, 'yyyy-MM-dd', new Date());
    if (isNaN(parsedDate.getTime())) { parsedDate = parse(date, 'dd/MM/yyyy', new Date()); }
    return isNaN(parsedDate.getTime()) ? null : parsedDate;
  }
  return null;
};

const getScheduleReferenceTime = (schedule: Schedule): number => {
  const createdAt = schedule.createdAt ? parseDate(schedule.createdAt) : null;
  if (createdAt) return createdAt.getTime();
  const startDate = parseDate(schedule.startDate);
  return startDate ? startDate.getTime() : 0;
};

const calculateAdoptionPercentages = (counts: number[]): number[] => {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) return counts.map(() => 0);

  const rawPercentages = counts.map(count => (count / total) * 100);
  const percentages = rawPercentages.map(Math.floor);
  let remaining = 100 - percentages.reduce((sum, percentage) => sum + percentage, 0);

  const byFraction = rawPercentages
    .map((percentage, index) => ({ index, fraction: percentage - percentages[index] }))
    .sort((a, b) => b.fraction - a.fraction);

  for (let index = 0; index < byFraction.length && remaining > 0; index++) {
    percentages[byFraction[index].index] += 1;
    remaining--;
  }

  return percentages;
};

// Tooltip enxuto dos gráficos de barra: exibe apenas a quantidade de clientes do dia.
// Os detalhes (clientes e períodos) são exibidos no pop-up aberto ao clicar na barra.
const BarChartTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
  if (!active || !payload || payload.length === 0) return null;

  const data = payload[0]?.payload as BarChartDataPoint | undefined;
  const clients = data?.clients ?? [];
  const uniqueClients = new Set(clients.map(client => client.name)).size;
  const count = clients.length > 0 ? uniqueClients : Number(data?.count ?? payload[0]?.value ?? 0);
  const dayLabel = typeof label === 'string' ? label : null;

  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      <div className="font-medium text-foreground">
        {dayLabel && <span>{dayLabel} • </span>}
        {count} {count === 1 ? 'Cliente' : 'Clientes'}
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground">Clique na barra para ver os detalhes.</p>
    </div>
  );
};

type DayDialogMode = 'expiring' | 'broadcasting' | 'newSchedules';

type DisplayClient = {
  name: string;
  count: number;
  periods: string[];
  playlists: string[];
  treatedCount: number;
};

const getPlaylistBadgeClass = (playlist: string, season: SeasonConfig) => {
  if (playlist === season.fullPlaylist) return 'border-transparent bg-christmas-red text-christmas-white hover:bg-christmas-red';
  if (playlist === 'Mesclada') return 'border-transparent bg-indigo-600 text-white hover:bg-indigo-600';
  return 'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80';
};

const groupClientsByName = (clients: BarChartClient[]): DisplayClient[] =>
  Array.from(
    clients.reduce((map, client) => {
      const playlist = client.broadcast?.trim();
      const existing = map.get(client.name);
      if (existing) {
        existing.count += 1;
        if (client.period) existing.periods.push(client.period);
        if (playlist && !existing.playlists.includes(playlist)) existing.playlists.push(playlist);
        if (client.treated) existing.treatedCount += 1;
      } else {
        map.set(client.name, {
          name: client.name,
          count: 1,
          periods: client.period ? [client.period] : [],
          playlists: playlist ? [playlist] : [],
          treatedCount: client.treated ? 1 : 0,
        });
      }
      return map;
    }, new Map<string, DisplayClient>()).values(),
  );

const DAY_DIALOG_DESCRIPTIONS: Record<DayDialogMode, string> = {
  expiring: 'Clientes com playlists vencendo neste dia.',
  broadcasting: 'Clientes que iniciarão a veiculação neste dia.',
  newSchedules: 'Agendamentos criados neste dia.',
};

type DayPlaylistFilter = 'all' | PlaylistFilter;

interface DayClientsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: BarChartDataPoint | null;
  mode: DayDialogMode;
}

const DayClientsDialog = ({ open, onOpenChange, data, mode }: DayClientsDialogProps) => {
  const { season } = useSeason();
  const [searchTerm, setSearchTerm] = useState('');
  const [playlistFilter, setPlaylistFilter] = useState<DayPlaylistFilter>('all');
  const playlistFilterName = useId();
  const dayPlaylistFilterOptions: { value: DayPlaylistFilter; label: string; dotClass?: string }[] = [
    { value: 'all', label: 'Todas' },
    { value: 'Mesclada', label: 'Mesclada', dotClass: 'bg-indigo-600' },
    { value: season.fullPlaylist, label: season.fullPlaylist, dotClass: 'bg-christmas-red' },
  ];

  useEffect(() => {
    if (!open) {
      setSearchTerm('');
      setPlaylistFilter('all');
    }
  }, [open]);

  const displayClients = groupClientsByName(data?.clients ?? []);
  const dayLabel = data?.name ?? '';
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const hasActiveFilters = normalizedSearch !== '' || playlistFilter !== 'all';
  const filteredClients = displayClients.filter(client => {
    if (playlistFilter !== 'all' && !client.playlists.includes(playlistFilter)) return false;
    if (!normalizedSearch) return true;

    return (
      client.name.toLowerCase().includes(normalizedSearch) ||
      client.periods.some(period => period.toLowerCase().includes(normalizedSearch)) ||
      client.playlists.some(playlist => playlist.toLowerCase().includes(normalizedSearch))
    );
  });
  const filteredPendingClients = filteredClients.filter(client => client.treatedCount < client.count).length;
  const showTreatmentStats = mode === 'broadcasting' && filteredClients.length > 0;
  const clientCountLabel = hasActiveFilters && displayClients.length > 0
    ? `${filteredClients.length} de ${displayClients.length} ${displayClients.length === 1 ? 'Cliente' : 'Clientes'}`
    : `${displayClients.length} ${displayClients.length === 1 ? 'Cliente' : 'Clientes'}`;

  const clearFilters = () => {
    setSearchTerm('');
    setPlaylistFilter('all');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <DialogTitle className="text-xl">
              {dayLabel && <>{dayLabel} • </>}
              {clientCountLabel}
            </DialogTitle>
            {showTreatmentStats && (
              <span className={`mr-8 inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${filteredPendingClients > 0 ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400' : 'bg-green-500/15 text-green-700 dark:text-green-400'}`}>
                {filteredPendingClients > 0
                  ? `${filteredPendingClients}/${filteredClients.length} Clientes Pendentes`
                  : '100% • Processo Concluído'}
              </span>
            )}
          </div>
          <DialogDescription className="text-base leading-relaxed text-justify">
            {DAY_DIALOG_DESCRIPTIONS[mode]}
          </DialogDescription>
        </DialogHeader>

        {displayClients.length > 0 && (
          <div className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                aria-label="Filtrar clientes ou períodos"
                placeholder="Filtrar por cliente ou período..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="bg-background pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Playlist:</span>
              <div role="radiogroup" aria-label="Filtrar por playlist" className="inline-flex flex-wrap gap-1 rounded-lg border border-border/60 bg-background p-1">
                {dayPlaylistFilterOptions.map(option => {
                  const isActive = playlistFilter === option.value;

                  return (
                    <label
                      key={option.value}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-within:ring-2 focus-within:ring-ring ${
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <input
                        type="radio"
                        name={playlistFilterName}
                        value={option.value}
                        checked={isActive}
                        onChange={() => setPlaylistFilter(option.value)}
                        className="sr-only"
                      />
                      {option.dotClass && <span className={`h-2 w-2 rounded-full ${option.dotClass}`} aria-hidden="true" />}
                      {option.label}
                    </label>
                  );
                })}
              </div>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="h-8 gap-1 px-2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar
                </Button>
              )}
            </div>
          </div>
        )}

        {displayClients.length === 0 ? (
          <p className="text-base text-muted-foreground">Nenhum cliente encontrado para este dia.</p>
        ) : filteredClients.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border/60 px-4 py-8 text-center">
            <p className="text-sm text-muted-foreground">Nenhum cliente encontrado com os filtros aplicados.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {filteredClients.map((client, index) => {
              const allTreated = client.treatedCount > 0 && client.treatedCount === client.count;
              const someTreated = client.treatedCount > 0 && client.treatedCount < client.count;
              const sortedPeriods = [...client.periods].sort((a, b) => PERIOD_COLLATOR.compare(a, b));

              return (
                <li key={`${client.name}-${index}`} className="rounded-lg border border-border/60 bg-muted/20 px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className={`min-w-0 text-base leading-relaxed text-justify ${allTreated ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                      <span className="font-medium">{client.name}</span>
                      {sortedPeriods.length > 0 && (
                        <span className="font-normal text-muted-foreground"> • {sortedPeriods.join(' • ')}</span>
                      )}
                    </p>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {client.playlists.map(playlist => (
                        <Badge key={playlist} className={getPlaylistBadgeClass(playlist, season)}>
                          {playlist}
                        </Badge>
                      ))}
                      {client.count > 1 && (
                        <Badge variant="secondary">{client.count} períodos</Badge>
                      )}
                      {allTreated && (
                        <span className="inline-flex items-center rounded-full bg-green-500/15 px-3 py-1 text-sm font-medium text-green-700 dark:text-green-400">
                          Tratativa Concluída
                        </span>
                      )}
                      {someTreated && (
                        <Badge className="bg-amber-500 text-white hover:bg-amber-500">
                          {client.treatedCount}/{client.count} OK
                        </Badge>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
};

const Dashboard = () => {
  const { logout } = useAuth();
  const { season } = useSeason();
  const [activeTab, setActiveTab] = useState("schedules");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [weeklyChartType, setWeeklyChartType] = useState<WeeklyChartType>('expiring');
  const [weekReferenceDate, setWeekReferenceDate] = useState(() => new Date());
  const [allSchedules, setAllSchedules] = useState<Schedule[]>([]);
  const [clientNamesById, setClientNamesById] = useState<Map<string, string>>(() => new Map());
  const [dayDialog, setDayDialog] = useState<{ data: BarChartDataPoint; mode: DayDialogMode } | null>(null);
  const [playlistFilter, setPlaylistFilter] = useState<PlaylistFilter | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const schedulesSectionRef = useRef<HTMLDivElement | null>(null);

  const refreshData = useCallback(() => {
    setDataVersion((current) => current + 1);
  }, []);

  const initialStats: DashboardStat[] = [
    { title: "Validade Próxima (Semana)", value: "0", description: "Carregando...", icon: AlertTriangle },
    { title: "Clientes Agendados", value: "0", description: "Carregando...", icon: Users, chartData: [] },
    { title: "Novo(s) Agendamento(s) esta Semana", value: "0", description: "De Domingo a Sábado", icon: Calendar },
    { title: "Progresso da Veiculação", value: "0%", description: "Carregando...", icon: UserCheck },
  ];

  const [dashboardStats, setDashboardStats] = useState<DashboardStat[]>(initialStats);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setStatsLoading(true);
        const clientsSnapshot = await getDocs(collection(db, "clients"));
        const clientsCount = clientsSnapshot.size;
        const clientNameMap = new Map(
          clientsSnapshot.docs.map(clientDoc => [
            clientDoc.id,
            String(clientDoc.data().name || '').trim(),
          ]),
        );
        const getClientName = (schedule: Schedule) =>
          schedule.clientName?.trim() || clientNameMap.get(schedule.client) || 'Cliente sem nome';

        const schedulesSnapshot = await getDocs(collection(db, season.schedulesCollection));
        const allSchedules: Schedule[] = schedulesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Schedule));
        setAllSchedules(allSchedules);
        setClientNamesById(clientNameMap);

        const today = new Date();

        const todayEnd = endOfDay(today);

        const normalizeKey = (value?: string) => (value ?? '').trim().toLowerCase();
        const getScheduleReferenceTime = (schedule: Schedule) => {
          const createdAt = schedule.createdAt ? parseDate(schedule.createdAt) : null;
          if (createdAt) return createdAt.getTime();
          const startDate = parseDate(schedule.startDate);
          return startDate ? startDate.getTime() : 0;
        };

        const clientIdsByName = new Map<string, string>();
        clientNameMap.forEach((name, id) => {
          const normalizedName = normalizeKey(name);
          if (normalizedName) clientIdsByName.set(normalizedName, id);
        });

        // Base do indicador: clientes que aderiram à estação (Mesclada ou 100% da estação).
        const latestAdoptionByClient = new Map<string, Schedule>();
        allSchedules.forEach(s => {
          if (!isAdoptionBroadcast(s.broadcast, season)) return;
          if (s.status === 'cancelled') return;

          const clientKey = normalizeKey(s.client || s.clientName || s.id);
          if (!clientKey) return;

          const current = latestAdoptionByClient.get(clientKey);
          if (!current || getScheduleReferenceTime(s) > getScheduleReferenceTime(current)) {
            latestAdoptionByClient.set(clientKey, s);
          }
        });

        const adopterClientIds = new Set<string>();
        if (clientNameMap.size > 0) {
          clientNameMap.forEach((name, id) => {
            const schedule =
              latestAdoptionByClient.get(normalizeKey(id)) ??
              latestAdoptionByClient.get(normalizeKey(name));
            if (schedule) adopterClientIds.add(id);
          });
        } else {
          latestAdoptionByClient.forEach((_, clientKey) => adopterClientIds.add(clientKey));
        }
        const adopterClientsCount = adopterClientIds.size;

        // Já veiculados: clientes aderentes com pelo menos um período iniciado.
        const servedClientIds = new Set<string>();
        const activeClientIds = new Set<string>();
        allSchedules.forEach(s => {
          if (s.status === 'cancelled' || s.status === 'draft') return;
          if (!isAdoptionBroadcast(s.broadcast, season)) return;

          const startDate = parseDate(s.startDate);
          if (!startDate || isAfter(startDate, todayEnd)) return;

          const clientId = clientNameMap.size > 0
            ? (s.client || clientIdsByName.get(normalizeKey(s.clientName)))
            : normalizeKey(s.client || s.clientName || s.id);

          if (!clientId || !adopterClientIds.has(clientId)) return;

          servedClientIds.add(clientId);

          const endDate = parseDate(s.endDate);
          if (endDate && !isAfter(today, endOfDay(endDate))) {
            activeClientIds.add(clientId);
          }
        });
        const servedClientsCount = servedClientIds.size;
        const activeClientsCount = activeClientIds.size;
        const concludedClientsCount = Math.max(servedClientsCount - activeClientsCount, 0);

        const clientsWithAnySchedule = new Set(allSchedules.map(s => s.client));
        const scheduledClientsCount = clientsWithAnySchedule.size;

        const startOfWeekDate = getStartOfWeek(today);
        const endOfWeekDate = getEndOfWeek(today);
        const weekRange = `${formatDate(startOfWeekDate, 'dd/MM')} - ${formatDate(endOfWeekDate, 'dd/MM')}`;

        // Dados para "Novo(s) Agendamento(s) esta Semana"
        const newSchedulesThisWeek = allSchedules.filter(s => {
          if (!s.createdAt) return false;
          const createdAtDate = s.createdAt instanceof Timestamp ? s.createdAt.toDate() : parseDate(s.createdAt as string);
          return createdAtDate && isDateInCurrentWeek(createdAtDate);
        });

        const newSchedulesPerDayOfWeek = DAYS_OF_WEEK.map((dayName) => ({ name: dayName, count: 0, clients: [] as BarChartClient[] }));
        newSchedulesThisWeek.forEach(schedule => {
          const createdAtDate = schedule.createdAt instanceof Timestamp ? schedule.createdAt.toDate() : parseDate(schedule.createdAt as string);
          if (createdAtDate) {
            const dayIndex = createdAtDate.getDay();
            newSchedulesPerDayOfWeek[dayIndex].count++;
            newSchedulesPerDayOfWeek[dayIndex].clients.push({
              name: getClientName(schedule),
              period: schedule.period,
              broadcast: schedule.broadcast?.trim(),
            });
          }
        });

        setDashboardStats(prevStats => prevStats.map(stat => {
          switch (stat.title) {
            case "Clientes Agendados":
              return { ...stat, value: scheduledClientsCount.toString(), description: `De ${clientsCount} clientes totais`, chartData: [{ name: 'Agendados', value: scheduledClientsCount }, { name: 'Não Agendados', value: clientsCount - scheduledClientsCount }] };
            case "Novo(s) Agendamento(s) esta Semana":
              return { ...stat, value: newSchedulesThisWeek.length.toString(), description: `De Domingo a Sábado (${weekRange})`, barChartData: newSchedulesPerDayOfWeek };
            case "Progresso da Veiculação": {
              const servedPercentage = adopterClientsCount > 0
                ? (servedClientsCount >= adopterClientsCount
                  ? 100
                  : Math.min(99, Math.round((servedClientsCount / adopterClientsCount) * 100)))
                : 0;
              const pendingClientsCount = Math.max(adopterClientsCount - servedClientsCount, 0);

              return {
                ...stat,
                value: `${servedPercentage}%`,
                description: adopterClientsCount > 0
                  ? `${servedClientsCount} de ${adopterClientsCount} ${adopterClientsCount === 1 ? 'cliente aderente' : 'clientes aderentes'} com veiculação iniciada`
                  : `Nenhum cliente aderente ao ${season.name}`,
                progress: {
                  percentage: servedPercentage,
                  served: servedClientsCount,
                  total: adopterClientsCount,
                  pending: pendingClientsCount,
                  concluded: concludedClientsCount,
                  active: activeClientsCount,
                },
              };
            }
            default: return stat;
          }
        }));
      } catch (err) {
        console.error("Erro ao buscar estatísticas:", err);
        setStatsError("Não foi possível carregar as estatísticas.");
      } finally { setStatsLoading(false); }
    };

    fetchDashboardStats();
  }, [season, dataVersion]);

  const selectedWeek = useMemo(() => {
    const start = getStartOfWeek(weekReferenceDate);
    const end = getEndOfWeek(weekReferenceDate);
    return {
      start,
      end,
      range: `${formatDate(start, 'dd/MM')} - ${formatDate(end, 'dd/MM')}`,
    };
  }, [weekReferenceDate]);

  const weeklyCardStat = useMemo<DashboardStat>(() => {
    const { start, end } = selectedWeek;
    const getClientName = (schedule: Schedule) =>
      schedule.clientName?.trim() || clientNamesById.get(schedule.client) || 'Cliente sem nome';

    const expiringSchedules = allSchedules.filter(schedule => {
      if (schedule.validadeTratada || !schedule.endDate) return false;
      const endDate = parseDate(schedule.endDate);
      return endDate ? isWithinInterval(endDate, { start, end }) : false;
    });

    const expirationsPerDayOfWeek = DAYS_OF_WEEK.map((dayName) => ({ name: dayName, count: 0, clients: [] as BarChartClient[] }));
    expiringSchedules.forEach(schedule => {
      const endDate = parseDate(schedule.endDate);
      if (endDate) {
        const dayIndex = endDate.getDay();
        expirationsPerDayOfWeek[dayIndex].count++;
        expirationsPerDayOfWeek[dayIndex].clients.push({
          name: getClientName(schedule),
          period: schedule.period,
          broadcast: schedule.broadcast?.trim(),
        });
      }
    });

    const broadcastingInWeek = allSchedules.filter(schedule => {
      const startDate = parseDate(schedule.startDate);
      const endDate = parseDate(schedule.endDate);

      if (!startDate || !endDate) return false;

      const weekInterval = { start, end };
      const scheduleInterval = { start: startDate, end: endOfDay(endDate) };

      return isWithinInterval(start, scheduleInterval) ||
             isWithinInterval(end, scheduleInterval) ||
             isWithinInterval(startDate, weekInterval) ||
             isWithinInterval(endDate, weekInterval);
    });

    const broadcastsPerDayOfWeek = DAYS_OF_WEEK.map((dayName) => ({ name: dayName, count: 0, clients: [] as BarChartClient[] }));
    broadcastingInWeek.forEach(schedule => {
      const startDate = parseDate(schedule.startDate);
      if (startDate && isWithinInterval(startDate, { start, end })) {
        const dayIndex = startDate.getDay();
        broadcastsPerDayOfWeek[dayIndex].count++;
        broadcastsPerDayOfWeek[dayIndex].clients.push({
          name: getClientName(schedule),
          period: schedule.period,
          broadcast: schedule.broadcast?.trim(),
          treated: !!schedule.veiculacaoTratada,
        });
      }
    });

    const newBroadcastsCount = broadcastsPerDayOfWeek.reduce((total, day) => total + day.count, 0);

    return {
      title: "Validade Próxima (Semana)",
      value: expiringSchedules.length.toString(),
      description: "Clientes pendentes",
      icon: AlertTriangle,
      barChartData: expirationsPerDayOfWeek,
      altTitle: "Em Veiculação esta Semana",
      altValue: newBroadcastsCount.toString(),
      altDescription: "Com início na semana",
      altBarChartData: broadcastsPerDayOfWeek,
      altIcon: PlayCircle,
    };
  }, [allSchedules, clientNamesById, selectedWeek]);

  const playlistAdoption = useMemo(() => {
    const normalizeKey = (value?: string) => (value ?? '').trim().toLowerCase();
    const latestByClient = new Map<string, Schedule>();

    allSchedules.forEach(schedule => {
      if (!isAdoptionBroadcast(schedule.broadcast, season)) return;
      if (schedule.status === 'cancelled') return;

      const clientKey = normalizeKey(schedule.client || schedule.clientName || schedule.id);
      if (!clientKey) return;

      const current = latestByClient.get(clientKey);
      if (!current || getScheduleReferenceTime(schedule) > getScheduleReferenceTime(current)) {
        latestByClient.set(clientKey, schedule);
      }
    });

    let mescladaCount = 0;
    let fullCount = 0;
    const nonAdoptedClients: string[] = [];

    if (clientNamesById.size > 0) {
      clientNamesById.forEach((name, id) => {
        const schedule =
          latestByClient.get(normalizeKey(id)) ??
          latestByClient.get(normalizeKey(name));

        if (!schedule) {
          nonAdoptedClients.push(name || 'Cliente sem nome');
          return;
        }

        const playlist = getAdoptionPlaylist(schedule.broadcast, season);
        if (playlist === 'Mesclada') mescladaCount += 1;
        else if (playlist === season.fullPlaylist) fullCount += 1;
      });
    } else {
      latestByClient.forEach(schedule => {
        const playlist = getAdoptionPlaylist(schedule.broadcast, season);
        if (playlist === 'Mesclada') mescladaCount += 1;
        else if (playlist === season.fullPlaylist) fullCount += 1;
      });
    }

    nonAdoptedClients.sort((a, b) => a.localeCompare(b, 'pt-BR'));

    const nonAdoptedCount = nonAdoptedClients.length;
    const totalClients = clientNamesById.size > 0
      ? clientNamesById.size
      : mescladaCount + fullCount;
    const totalAdopters = mescladaCount + fullCount;
    const [mescladaPercentage, fullPercentage, nonAdoptedPercentage] = calculateAdoptionPercentages([
      mescladaCount,
      fullCount,
      nonAdoptedCount,
    ]);

    return {
      mescladaCount,
      fullCount,
      nonAdoptedCount,
      nonAdoptedClients,
      totalClients,
      mescladaPercentage,
      fullPercentage,
      nonAdoptedPercentage,
      adoptionRate: totalClients > 0 ? Math.round((totalAdopters / totalClients) * 100) : 0,
    };
  }, [allSchedules, clientNamesById, season]);

  const handlePreviousWeek = () => {
    setWeekReferenceDate(prev => addDays(prev, -7));
  };

  const handleNextWeek = () => {
    setWeekReferenceDate(prev => addDays(prev, 7));
  };

  const toggleWeeklyChart = () => {
    setWeeklyChartType(prev => prev === 'expiring' ? 'broadcasting' : 'expiring');
  };

  const handleBarClick = (entry: BarChartDataPoint, mode: DayDialogMode) => {
    setDayDialog({ data: entry, mode });
  };

  const handlePlaylistFilterSelect = (filter: PlaylistFilter) => {
    setPlaylistFilter(current => current === filter ? null : filter);
    setActiveTab("schedules");
    requestAnimationFrame(() => {
      schedulesSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex flex-col items-start gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-foreground">{season.systemTitle}</h1>
              <p className="text-muted-foreground mt-1">Gerencie agendamentos de playlists sazonais</p>
            </div>
            <div className="flex gap-3 flex-shrink-0 items-center">
              <ReportGenerator />
              <Button variant="outline" onClick={() => setIsImportDialogOpen(true)} className="shadow-sm"><FileSpreadsheet className="w-4 h-4 mr-2" />Importar Clientes</Button>
              <Button onClick={() => setIsCreateDialogOpen(true)} className="bg-gradient-christmas shadow-christmas"><Plus className="w-4 h-4 mr-2" />Novo Agendamento</Button>
              <Link to="/configuracoes">
                <Button variant="ghost" size="icon" title="Configurações">
                  <Settings className="w-4 h-4" />
                </Button>
              </Link>
              <ThemeToggle />
              <Button variant="ghost" size="icon" onClick={logout} title="Logout">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statsLoading ? (
            <div className="col-span-full text-center py-4"><Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" /><p className="text-muted-foreground mt-2">Carregando...</p></div>
          ) : statsError ? (
            <div className="col-span-full text-center py-4 text-destructive"><p>{statsError}</p></div>
          ) : (
            dashboardStats.map((stat) => {
              const displayStat = stat.title === "Validade Próxima (Semana)" ? weeklyCardStat : stat;
              const isWeeklyCard = displayStat.title === "Validade Próxima (Semana)";
              const isNewSchedulesCard = displayStat.title === "Novo(s) Agendamento(s) esta Semana";
              const displayExpiring = isWeeklyCard && weeklyChartType === 'expiring';
              const displayBroadcasting = isWeeklyCard && weeklyChartType === 'broadcasting';

              const cardTitle = displayBroadcasting ? displayStat.altTitle : displayStat.title;
              const cardValue = displayBroadcasting ? displayStat.altValue : displayStat.value;
              const cardDescription = displayBroadcasting ? displayStat.altDescription : displayStat.description;
              const cardBarData = displayBroadcasting ? displayStat.altBarChartData : displayStat.barChartData;
              const CardIcon = displayBroadcasting ? displayStat.altIcon : displayStat.icon;
              const barColor = displayExpiring ? '#ef4444' : '#22c55e'; // Vermelho para validade, Verde para veiculação
              const progress = displayStat.progress;
              const progressSegments = progress && progress.total > 0
                ? [
                  { key: 'concluded', label: 'Concluídos', count: progress.concluded, color: 'bg-green-600' },
                  { key: 'active', label: 'Em veiculação', count: progress.active, color: 'bg-green-400' },
                  { key: 'pending', label: 'A iniciar', count: progress.pending, color: 'bg-muted-foreground/20' },
                ].map(segment => ({
                  ...segment,
                  width: (segment.count / progress.total) * 100,
                }))
                : [];

              return (
                <Card key={stat.title} className="shadow-sm border-border/50 hover:shadow-md transition-shadow flex flex-col">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">{cardTitle}</CardTitle>
                    {CardIcon && <CardIcon className={`h-4 w-4 text-muted-foreground`} />}
                  </CardHeader>
                  <CardContent className="flex-grow flex flex-col justify-start">
                    <div>
                      <div className="text-2xl font-bold text-foreground">{cardValue}</div>
                      <p className="text-xs text-muted-foreground mt-1">{cardDescription}</p>
                    </div>

                    {isWeeklyCard && (
                      <div className="mt-3 flex items-center justify-between gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                          onClick={handlePreviousWeek}
                          title="Semana anterior"
                          aria-label="Ver semana anterior"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <span className="min-w-0 text-center text-xs font-medium text-foreground" aria-live="polite">
                          {selectedWeek.range}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                          onClick={handleNextWeek}
                          title="Próxima semana"
                          aria-label="Ver próxima semana"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    
                    {displayStat.barChartData && (
                      <div className="h-[100px] w-full mt-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={cardBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} style={{ fontSize: '12px' }} />
                            <YAxis axisLine={false} tickLine={false} allowDecimals={false} width={20} />
                            <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} content={<BarChartTooltip />} />
                            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                              {cardBarData.map((entry, index) => (
                                <Cell
                                  key={`cell-${index}`}
                                  fill={barColor}
                                  className={(isWeeklyCard || isNewSchedulesCard) ? 'cursor-pointer' : undefined}
                                  onClick={(isWeeklyCard || isNewSchedulesCard)
                                    ? () => handleBarClick(entry, isWeeklyCard ? weeklyChartType : 'newSchedules')
                                    : undefined}
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    {displayStat.title === "Progresso da Veiculação" && displayStat.progress && (
                      <div className="mt-4 space-y-2.5">
                        <div
                          className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={displayStat.progress.percentage}
                          aria-label={`${displayStat.progress.served} de ${displayStat.progress.total} clientes aderentes com veiculação iniciada`}
                        >
                          {progressSegments.map(segment => (
                            segment.count > 0 ? (
                              <div
                                key={segment.key}
                                className={`h-full shrink-0 transition-all duration-500 ${segment.color}`}
                                style={{ width: `${segment.width}%` }}
                                title={`${segment.label}: ${segment.count}`}
                              />
                            ) : null
                          ))}
                        </div>
                        <div className="flex flex-col gap-1 text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden="true" />
                            <span className="font-medium text-foreground">{displayStat.progress.concluded}</span> {displayStat.progress.concluded === 1 ? 'concluído' : 'concluídos'}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-green-400" aria-hidden="true" />
                            <span className="font-medium text-foreground">{displayStat.progress.active}</span> em veiculação
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-muted-foreground/30" aria-hidden="true" />
                            <span className="font-medium text-foreground">{displayStat.progress.pending}</span> a iniciar
                          </span>
                        </div>
                      </div>
                    )}

                    {displayStat.title === "Clientes Agendados" && displayStat.chartData && (
                      <div className="h-[120px] w-full mt-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={displayStat.chartData} cx="50%" cy="50%" innerRadius={38} outerRadius={58} fill="#8884d8" paddingAngle={5} dataKey="value">
                              {displayStat.chartData.map((entry, index) => (<Cell key={`cell-${index}`} fill={PIE_COLORS_AGENDADOS[index % PIE_COLORS_AGENDADOS.length]} />))}
                            </Pie>
                            <Tooltip formatter={(value) => `${value} ${Number(value) === 1 ? 'cliente' : 'clientes'}`} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="flex justify-center gap-4 text-xs mt-2">
                          <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS_AGENDADOS[0] }} /><span>Agendados</span></div>
                          <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS_AGENDADOS[1] }} /><span>Não Agendados</span></div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                  {isWeeklyCard && (
                    <div className="p-4 pt-0 mt-auto flex items-center gap-2">
                      <Button variant="outline" size="sm" className="flex-grow !px-2 !text-xs !gap-1" onClick={toggleWeeklyChart}>
                        <RefreshCw className="w-3 h-3 mr-1" />
                        {weeklyChartType === 'expiring' ? 'Ver Veiculações' : 'Ver Validades'}
                      </Button>
                      <Link to={`/validade-semanal?week=${formatDate(selectedWeek.start, 'yyyy-MM-dd')}`} className="flex-grow">
                        <Button variant="outline" size="sm" className="w-full !px-2 !text-xs !gap-1">
                          Ver Detalhes <ArrowRight className="w-3 h-3 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  )}
                </Card>
              )
            })
          )}
        </div>

        {!statsLoading && !statsError && (
          <PlaylistAdoptionCard
            mescladaCount={playlistAdoption.mescladaCount}
            fullCount={playlistAdoption.fullCount}
            nonAdoptedCount={playlistAdoption.nonAdoptedCount}
            totalClients={playlistAdoption.totalClients}
            mescladaPercentage={playlistAdoption.mescladaPercentage}
            fullPercentage={playlistAdoption.fullPercentage}
            nonAdoptedPercentage={playlistAdoption.nonAdoptedPercentage}
            adoptionRate={playlistAdoption.adoptionRate}
            nonAdoptedClients={playlistAdoption.nonAdoptedClients}
            activeFilter={playlistFilter}
            onSelect={handlePlaylistFilterSelect}
          />
        )}

        <div ref={schedulesSectionRef} className="flex space-x-1 mb-6 bg-muted p-1 rounded-lg w-fit scroll-mt-6">
          <Button variant={activeTab === "schedules" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("schedules")} className="px-6"><Calendar className="w-4 h-4 mr-2" />Agendamentos</Button>
          <Button variant={activeTab === "clients" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("clients")} className="px-6"><Users className="w-4 h-4 mr-2" />Clientes</Button>
        </div>

        <div className="scroll-mt-6 bg-card rounded-lg shadow-sm border border-border/50">
          {activeTab === "schedules" && (
            <ScheduleList
              playlistFilter={playlistFilter}
              onClearPlaylistFilter={() => setPlaylistFilter(null)}
              refreshKey={dataVersion}
              onSchedulesChanged={refreshData}
            />
          )}
          {activeTab === "clients" && (
            <ClientList
              refreshKey={dataVersion}
              onClientsChanged={refreshData}
            />
          )}
        </div>
      </main>

      <DayClientsDialog
        open={dayDialog !== null}
        onOpenChange={(open) => { if (!open) setDayDialog(null); }}
        data={dayDialog?.data ?? null}
        mode={dayDialog?.mode ?? 'expiring'}
      />

      <CreateScheduleDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onScheduleCreated={refreshData}
      />
      <ImportClientsDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onClientsImported={refreshData}
      />
    </div>
  );
};

export default Dashboard;
