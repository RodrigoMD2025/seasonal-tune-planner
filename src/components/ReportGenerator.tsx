import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Download, FileSpreadsheet, Filter, Loader2, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { collection, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { formatDate } from "@/lib/date-utils";
import { useSeason } from '@/contexts/SeasonContext';
import { getAdoptionPlaylist, type PlaylistFilter, type SeasonConfig } from '@/config/seasons';
import { parse, endOfDay, isBefore, isAfter } from 'date-fns';
import * as XLSX from 'xlsx';

interface Schedule {
  id: string;
  client?: string;
  clientName: string;
  musicStyle: string;
  startDate: string | Timestamp;
  endDate: string | Timestamp;
  playlistTypes: string[];
  broadcast: string;
  period: string;
  status: "draft" | "scheduled" | "active" | "completed" | "cancelled";
  createdAt?: Timestamp | string | Date;
  observation?: string;
}

interface Client {
  id: string;
  name: string;
  musicStyle: string;
  status?: 'active' | 'inactive';
  phone?: string;
  email?: string;
  contact?: string;
  createdAt?: Timestamp | string | Date;
}

interface AdoptionRecord {
  client: Client;
  adopted: boolean;
  playlist: PlaylistFilter | null;
  scheduleCount: number;
  lastStartDate: Date | null;
}

type ReportType = 'schedules' | 'adoption' | 'complete';
type AdoptionFilter = 'all' | 'adopted' | 'not-adopted';

interface ReportOptions {
  includeAll: boolean;
  includeActive: boolean;
  includeScheduled: boolean;
  includeCompleted: boolean;
  includeCancelled: boolean;
  format: 'xlsx' | 'csv';
  sortBy: 'client' | 'startDate' | 'status';
}

const parseDate = (date: string | Timestamp | Date): Date | null => {
  if (date instanceof Timestamp) return date.toDate();
  if (date instanceof Date) return date;
  if (typeof date === 'string') {
    let parsedDate = parse(date, 'yyyy-MM-dd', new Date());
    if (isNaN(parsedDate.getTime())) { 
      parsedDate = parse(date, 'dd/MM/yyyy', new Date()); 
    }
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

const getDynamicStatus = (schedule: Schedule): Schedule['status'] => {
  const today = new Date();
  const startDate = parseDate(schedule.startDate);
  const endDate = parseDate(schedule.endDate);
  
  if (!startDate || !endDate) return schedule.status;
  
  const endOfLastDay = endOfDay(endDate);
  const isActive = !isBefore(today, startDate) && !isAfter(today, endOfLastDay);
  const isPastPeriod = isAfter(today, endOfLastDay);
  
  if (isPastPeriod) {
    return 'completed';
  }
  
  if (schedule.status === 'scheduled' && isActive) {
    return 'active';
  }
  
  return schedule.status;
};

const getStatusText = (status: string) => {
  switch (status) {
    case "active": return "Em Veiculação";
    case "scheduled": return "Agendado";
    case "completed": return "Concluída";
    case "cancelled": return "Cancelado";
    case "draft": return "Rascunho";
    default: return status;
  }
};

const getAdoptionRuleDescription = (season: SeasonConfig) =>
  `Cliente sem agendamento não cancelado com playlist Mesclada ou ${season.fullPlaylist} é considerado não adotante.`;

const REPORT_TYPE_DESCRIPTIONS: Record<ReportType, string> = {
  schedules: 'Exporta os agendamentos com status, datas, transmissão e observações.',
  adoption: 'Exporta o resumo e a adesão por cliente. Os não adotantes são identificados automaticamente.',
  complete: 'Gera um arquivo Excel com as abas Resumo, Adesão por Cliente e Agendamentos.',
};

const SCHEDULE_COLUMN_WIDTHS = [
  { wch: 5 },
  { wch: 25 },
  { wch: 20 },
  { wch: 15 },
  { wch: 12 },
  { wch: 12 },
  { wch: 15 },
  { wch: 15 },
  { wch: 30 },
  { wch: 40 },
  { wch: 15 },
];

const ADOPTION_COLUMN_WIDTHS = [
  { wch: 5 },
  { wch: 28 },
  { wch: 15 },
  { wch: 15 },
  { wch: 14 },
  { wch: 14 },
  { wch: 10 },
  { wch: 14 },
  { wch: 18 },
  { wch: 28 },
  { wch: 20 },
  { wch: 15 },
];

const SUMMARY_COLUMN_WIDTHS = [
  { wch: 32 },
  { wch: 80 },
];

const buildScheduleReportData = (schedules: Schedule[]) =>
  schedules.map((schedule, index) => ({
    'Nº': index + 1,
    'Cliente': schedule.clientName,
    'Período': schedule.period,
    'Estilo Musical': schedule.musicStyle,
    'Data Início': formatDate(schedule.startDate),
    'Data Término': formatDate(schedule.endDate),
    'Status': getStatusText(getDynamicStatus(schedule)),
    'Transmissão': schedule.broadcast,
    'Tipos de Playlist': schedule.playlistTypes.join(', '),
    'Observação': schedule.observation?.trim() || '',
    'Criado em': schedule.createdAt ? formatDate(schedule.createdAt) : 'N/A'
  }));

const buildAdoptionReportData = (records: AdoptionRecord[]) =>
  records.map((record, index) => ({
    'Nº': index + 1,
    'Cliente': record.client.name,
    'Estilo Musical': record.client.musicStyle,
    'Status do Cliente': record.client.status === 'inactive' ? 'Inativo' : 'Ativo',
    'Adesão': record.adopted ? 'Adotou' : 'Não adotou',
    'Playlist': record.playlist ?? '—',
    'Períodos': record.scheduleCount,
    'Último Início': record.lastStartDate ? formatDate(record.lastStartDate) : '—',
    'Telefone': record.client.phone?.trim() || '',
    'E-mail': record.client.email?.trim() || '',
    'Contato': record.client.contact?.trim() || '',
    'Cadastrado em': record.client.createdAt ? formatDate(record.client.createdAt) : '—',
  }));

const buildAdoptionSummaryData = (
  records: AdoptionRecord[],
  detailCount: number,
  season: SeasonConfig,
) => {
  const total = records.length;
  const adopted = records.filter(record => record.adopted).length;
  const mesclada = records.filter(record => record.playlist === 'Mesclada').length;
  const full = records.filter(record => record.playlist === season.fullPlaylist).length;
  const adoptionRate = total > 0 ? Math.round((adopted / total) * 100) : 0;

  return [
    { 'Indicador': 'Período sazonal', 'Valor': season.name },
    { 'Indicador': 'Total de clientes cadastrados', 'Valor': total },
    { 'Indicador': 'Clientes que adotaram', 'Valor': adopted },
    { 'Indicador': 'Clientes que não adotaram', 'Valor': total - adopted },
    { 'Indicador': 'Taxa de adesão', 'Valor': `${adoptionRate}%` },
    { 'Indicador': 'Playlist Mesclada', 'Valor': mesclada },
    { 'Indicador': `Playlist ${season.fullPlaylist}`, 'Valor': full },
    { 'Indicador': 'Clientes na aba de detalhe', 'Valor': detailCount },
    { 'Indicador': 'Base do cálculo', 'Valor': 'Todos os clientes cadastrados' },
    { 'Indicador': 'Regra de classificação', 'Valor': getAdoptionRuleDescription(season) },
  ];
};

const appendSheet = (
  workbook: ReturnType<typeof XLSX.utils.book_new>,
  name: string,
  data: object[],
  widths?: { wch: number }[],
) => {
  const worksheet = XLSX.utils.json_to_sheet(data);
  if (widths) worksheet['!cols'] = widths;
  XLSX.utils.book_append_sheet(workbook, worksheet, name);
};

const downloadCsv = (data: object[], fileName: string) => {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const ReportGenerator = () => {
  const { season } = useSeason();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [reportType, setReportType] = useState<ReportType>('schedules');
  const [adoptionFilter, setAdoptionFilter] = useState<AdoptionFilter>('all');
  const { toast } = useToast();

  const [reportOptions, setReportOptions] = useState<ReportOptions>({
    includeAll: true,
    includeActive: true,
    includeScheduled: true,
    includeCompleted: true,
    includeCancelled: false,
    format: 'xlsx',
    sortBy: 'client'
  });

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const fetchReportData = async () => {
      try {
        setLoading(true);
        const [scheduleSnapshot, clientSnapshot] = await Promise.all([
          getDocs(collection(db, season.schedulesCollection)),
          getDocs(collection(db, "clients")),
        ]);

        const schedulesList: Schedule[] = scheduleSnapshot.docs.map(doc =>
          ({ id: doc.id, ...doc.data() } as Schedule)
        );
        const clientsList: Client[] = clientSnapshot.docs.map(doc =>
          ({ id: doc.id, ...doc.data() } as Client)
        );

        if (!cancelled) {
          setSchedules(schedulesList);
          setClients(clientsList);
        }
      } catch (err) {
        console.error("Erro ao buscar agendamentos:", err);
        if (!cancelled) {
          toast({
            title: "Erro",
            description: "Não foi possível carregar os dados.",
            variant: "destructive"
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchReportData();

    return () => {
      cancelled = true;
    };
  }, [isOpen, toast, season]);

  const filterSchedules = (schedules: Schedule[]): Schedule[] => {
    return schedules.filter(schedule => {
      const dynamicStatus = getDynamicStatus(schedule);
      
      if (reportOptions.includeAll) return true;
      
      switch (dynamicStatus) {
        case 'active':
          return reportOptions.includeActive;
        case 'scheduled':
          return reportOptions.includeScheduled;
        case 'completed':
          return reportOptions.includeCompleted;
        case 'cancelled':
          return reportOptions.includeCancelled;
        default:
          return false;
      }
    });
  };

  const sortSchedules = (schedules: Schedule[]): Schedule[] => {
    return [...schedules].sort((a, b) => {
      switch (reportOptions.sortBy) {
        case 'client':
          return a.clientName.localeCompare(b.clientName);
        case 'startDate':
          {
            const dateA = parseDate(a.startDate)?.getTime() || 0;
            const dateB = parseDate(b.startDate)?.getTime() || 0;
            return dateB - dateA;
          }
        case 'status':
          {
            const statusA = getDynamicStatus(a);
            const statusB = getDynamicStatus(b);
            return statusA.localeCompare(statusB);
          }
        default:
          return 0;
      }
    });
  };

  const adoptionRecords = useMemo<AdoptionRecord[]>(() => {
    const normalizeKey = (value?: string) => (value ?? '').trim().toLowerCase();

    const qualifyingSchedules = schedules.filter(schedule =>
      getAdoptionPlaylist(schedule.broadcast, season) !== null && schedule.status !== 'cancelled'
    );

    const latestByClient = new Map<string, Schedule>();
    qualifyingSchedules.forEach(schedule => {
      const clientKey = normalizeKey(schedule.client || schedule.clientName);
      if (!clientKey) return;

      const current = latestByClient.get(clientKey);
      if (!current || getScheduleReferenceTime(schedule) > getScheduleReferenceTime(current)) {
        latestByClient.set(clientKey, schedule);
      }
    });

    return clients.map(client => {
      const latestPlaylist =
        latestByClient.get(normalizeKey(client.id)) ??
        latestByClient.get(normalizeKey(client.name));

      const clientSchedules = qualifyingSchedules.filter(schedule => {
        if (schedule.client) return schedule.client === client.id;
        return normalizeKey(schedule.clientName) === normalizeKey(client.name);
      });

      const lastStartDate = clientSchedules.reduce<Date | null>((latestDate, schedule) => {
        const startDate = parseDate(schedule.startDate);
        if (!startDate) return latestDate;
        if (!latestDate || startDate.getTime() > latestDate.getTime()) return startDate;
        return latestDate;
      }, null);

      const playlist: AdoptionRecord['playlist'] = latestPlaylist
        ? getAdoptionPlaylist(latestPlaylist.broadcast, season)
        : null;

      return {
        client,
        adopted: !!playlist,
        playlist,
        scheduleCount: clientSchedules.length,
        lastStartDate,
      };
    });
  }, [clients, schedules, season]);

  const filteredAdoptionRecords = useMemo(
    () => adoptionRecords.filter(record => {
      if (adoptionFilter === 'adopted') return record.adopted;
      if (adoptionFilter === 'not-adopted') return !record.adopted;
      return true;
    }),
    [adoptionRecords, adoptionFilter],
  );

  const sortedFilteredSchedules = sortSchedules(filterSchedules(schedules));
  const adoptionRecordsForExport = reportType === 'adoption' ? filteredAdoptionRecords : adoptionRecords;
  const filteredCount = reportType === 'adoption'
    ? filteredAdoptionRecords.length
    : reportType === 'complete'
      ? adoptionRecords.length + sortedFilteredSchedules.length
      : sortedFilteredSchedules.length;
  const availableDescription = reportType === 'adoption'
    ? `${clients.length} clientes encontrados`
    : reportType === 'complete'
      ? `${clients.length} clientes e ${schedules.length} agendamentos`
      : `${schedules.length} agendamentos encontrados`;

  const generateReport = () => {
    if (reportType === 'complete' && reportOptions.format === 'csv') {
      toast({
        title: "Formato incompatível",
        description: "O relatório completo está disponível apenas em Excel (.xlsx).",
        variant: "destructive",
      });
      return;
    }

    setExporting(true);

    try {
      const scheduleReportData = buildScheduleReportData(sortedFilteredSchedules);
      const adoptionReportData = buildAdoptionReportData(adoptionRecordsForExport);
      const summaryData = buildAdoptionSummaryData(adoptionRecords, adoptionReportData.length, season);
      const datePart = new Date().toISOString().split('T')[0];
      let exportedCount = 0;

      if (reportOptions.format === 'xlsx') {
        const workbook = XLSX.utils.book_new();
        let fileName = `relatorio-${season.id}-${datePart}.xlsx`;

        if (reportType === 'schedules') {
          appendSheet(workbook, 'Agendamentos', scheduleReportData, SCHEDULE_COLUMN_WIDTHS);
          fileName = `relatorio-${season.id}-agendamentos-${datePart}.xlsx`;
          exportedCount = scheduleReportData.length;
        } else if (reportType === 'adoption') {
          appendSheet(workbook, 'Resumo', summaryData, SUMMARY_COLUMN_WIDTHS);
          appendSheet(workbook, 'Adesão por Cliente', adoptionReportData, ADOPTION_COLUMN_WIDTHS);
          fileName = `relatorio-${season.id}-adesao-clientes-${datePart}.xlsx`;
          exportedCount = adoptionReportData.length;
        } else {
          appendSheet(workbook, 'Resumo', summaryData, SUMMARY_COLUMN_WIDTHS);
          appendSheet(workbook, 'Adesão por Cliente', adoptionReportData, ADOPTION_COLUMN_WIDTHS);
          appendSheet(workbook, 'Agendamentos', scheduleReportData, SCHEDULE_COLUMN_WIDTHS);
          fileName = `relatorio-${season.id}-completo-${datePart}.xlsx`;
          exportedCount = adoptionReportData.length + scheduleReportData.length;
        }

        XLSX.writeFile(workbook, fileName);
      } else {
        const csvData = reportType === 'adoption' ? adoptionReportData : scheduleReportData;
        const fileName = reportType === 'adoption'
          ? `relatorio-${season.id}-adesao-clientes-${datePart}.csv`
          : `relatorio-${season.id}-agendamentos-${datePart}.csv`;

        downloadCsv(csvData, fileName);
        exportedCount = csvData.length;
      }

      toast({
        title: "Relatório gerado com sucesso!",
        description: `${exportedCount} registro(s) exportado(s) em formato ${reportOptions.format.toUpperCase()}.`,
      });

      setIsOpen(false);

    } catch (error) {
      console.error("Erro ao gerar relatório:", error);
      toast({
        title: "Erro",
        description: "Não foi possível gerar o relatório.",
        variant: "destructive"
      });
    } finally {
      setExporting(false);
    }
  };

  const handleReportTypeChange = (value: ReportType) => {
    setReportType(value);
    if (value === 'complete') {
      setReportOptions(prev => ({ ...prev, format: 'xlsx' }));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="shadow-sm">
          <FileSpreadsheet className="w-4 h-4 mr-2" />
          Gerar Relatório
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Gerar Relatório
          </DialogTitle>
          <DialogDescription>
            Escolha o tipo de relatório, configure os filtros e exporte os dados de {season.name}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status dos dados */}
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="font-medium">
                {loading ? "Carregando..." : availableDescription}
              </span>
            </div>
            <Badge variant="secondary">
              {filteredCount} serão exportados
            </Badge>
          </div>

          {/* Tipo de relatório */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Tipo de relatório</label>
            <Select
              value={reportType}
              onValueChange={(value) => handleReportTypeChange(value as ReportType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="schedules">Agendamentos</SelectItem>
                <SelectItem value="adoption">Adesão de Clientes</SelectItem>
                <SelectItem value="complete">Completo (3 abas)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{REPORT_TYPE_DESCRIPTIONS[reportType]}</p>
          </div>

          {/* Filtros de Status */}
          {reportType !== 'adoption' ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Filter className="w-4 h-4" />
                Filtrar por Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="includeAll"
                  checked={reportOptions.includeAll}
                  onCheckedChange={(checked) => 
                    setReportOptions(prev => ({ ...prev, includeAll: !!checked }))
                  }
                />
                <label htmlFor="includeAll" className="font-medium">
                  Incluir todos os status
                </label>
              </div>

              {!reportOptions.includeAll && (
                <div className="grid grid-cols-2 gap-3 pl-6">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="includeActive"
                      checked={reportOptions.includeActive}
                      onCheckedChange={(checked) => 
                        setReportOptions(prev => ({ ...prev, includeActive: !!checked }))
                      }
                    />
                    <label htmlFor="includeActive" className="text-sm">Em Veiculação</label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="includeScheduled"
                      checked={reportOptions.includeScheduled}
                      onCheckedChange={(checked) => 
                        setReportOptions(prev => ({ ...prev, includeScheduled: !!checked }))
                      }
                    />
                    <label htmlFor="includeScheduled" className="text-sm">Agendado</label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="includeCompleted"
                      checked={reportOptions.includeCompleted}
                      onCheckedChange={(checked) => 
                        setReportOptions(prev => ({ ...prev, includeCompleted: !!checked }))
                      }
                    />
                    <label htmlFor="includeCompleted" className="text-sm">Concluída</label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="includeCancelled"
                      checked={reportOptions.includeCancelled}
                      onCheckedChange={(checked) => 
                        setReportOptions(prev => ({ ...prev, includeCancelled: !!checked }))
                      }
                    />
                    <label htmlFor="includeCancelled" className="text-sm">Cancelado</label>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  Filtrar por Adesão
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select
                  value={adoptionFilter}
                  onValueChange={(value) => setAdoptionFilter(value as AdoptionFilter)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os clientes</SelectItem>
                    <SelectItem value="adopted">Somente adotantes</SelectItem>
                    <SelectItem value="not-adopted">Somente não adotantes</SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-3 text-xs text-muted-foreground">
                  A adesão é calculada automaticamente: clientes sem agendamento não cancelado com playlist Mesclada ou {season.fullPlaylist} são considerados não adotantes.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Opções de Exportação */}
          <div className={`grid gap-4 ${reportType === 'adoption' ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div className="space-y-2">
              <label className="text-sm font-medium">Formato</label>
              <Select 
                value={reportOptions.format} 
                onValueChange={(value) => {
                  if (reportType === 'complete' && value === 'csv') return;
                  setReportOptions(prev => ({ ...prev, format: value as 'xlsx' | 'csv' }));
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="xlsx">Excel (.xlsx)</SelectItem>
                  <SelectItem value="csv" disabled={reportType === 'complete'}>CSV (.csv)</SelectItem>
                </SelectContent>
              </Select>
              {reportType === 'complete' && (
                <p className="text-xs text-muted-foreground">
                  O relatório completo está disponível apenas em Excel.
                </p>
              )}
            </div>

            {reportType !== 'adoption' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Ordenar agendamentos por</label>
                <Select
                  value={reportOptions.sortBy}
                  onValueChange={(value) =>
                    setReportOptions(prev => ({ ...prev, sortBy: value as 'client' | 'startDate' | 'status' }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="client">Nome do Cliente</SelectItem>
                    <SelectItem value="startDate">Data de Início</SelectItem>
                    <SelectItem value="status">Status</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Botões */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={generateReport} 
              disabled={loading || exporting || filteredCount === 0}
              className="bg-gradient-christmas shadow-christmas"
            >
              {exporting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Gerando...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Gerar Relatório
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};