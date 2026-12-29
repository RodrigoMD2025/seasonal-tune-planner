import { useState } from "react";
import { BarChart3, UserX } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSeason } from "@/contexts/SeasonContext";
import type { PlaylistFilter } from "@/config/seasons";

export type { PlaylistFilter } from "@/config/seasons";

interface PlaylistAdoptionCardProps {
  mescladaCount: number;
  fullCount: number;
  nonAdoptedCount: number;
  totalClients: number;
  mescladaPercentage: number;
  fullPercentage: number;
  nonAdoptedPercentage: number;
  adoptionRate: number;
  nonAdoptedClients: string[];
  activeFilter?: PlaylistFilter | null;
  onSelect?: (filter: PlaylistFilter) => void;
}

interface AdoptionBarProps {
  label: string;
  count: number;
  total: number;
  percentage: number;
  color: string;
  actionTitle: string;
  isActive?: boolean;
  onSelect: () => void;
}

const AdoptionBar = ({
  label,
  count,
  total,
  percentage,
  color,
  actionTitle,
  isActive = false,
  onSelect,
}: AdoptionBarProps) => (
  <div
    role="button"
    tabIndex={0}
    aria-pressed={isActive}
    title={actionTitle}
    onClick={onSelect}
    onKeyDown={(event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect();
      }
    }}
    className={`cursor-pointer rounded-lg border p-4 transition-all focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${
      isActive
        ? "border-primary bg-primary/5 ring-2 ring-primary/20"
        : "border-border/50 bg-muted/20 hover:border-primary/40 hover:bg-muted/40"
    }`}
  >
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <span className="text-2xl font-bold text-foreground">{percentage}%</span>
    </div>
    <div className="mt-3 h-7 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={[{ name: label, value: percentage }]}
          margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
        >
          <XAxis type="number" domain={[0, 100]} hide />
          <YAxis type="category" dataKey="name" hide />
          <Bar
            dataKey="value"
            fill={color}
            background={{ fill: "hsl(var(--muted))" }}
            radius={[0, 6, 6, 0]}
            barSize={20}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <p className="mt-2 text-xs text-muted-foreground">
      {count} de {total} {total === 1 ? 'cliente' : 'clientes'}
    </p>
  </div>
);

export const PlaylistAdoptionCard = ({
  mescladaCount,
  fullCount,
  nonAdoptedCount,
  totalClients,
  mescladaPercentage,
  fullPercentage,
  nonAdoptedPercentage,
  adoptionRate,
  nonAdoptedClients,
  activeFilter = null,
  onSelect,
}: PlaylistAdoptionCardProps) => {
  const { season } = useSeason();
  const [isNonAdoptedOpen, setIsNonAdoptedOpen] = useState(false);
  const totalAdopters = mescladaCount + fullCount;

  return (
    <>
      <Card className="mb-8 shadow-sm border-border/50">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="h-5 w-5 text-primary" />
              Adesão à {season.programLabel}
            </CardTitle>
            {totalClients > 0 && (
              <Badge variant="secondary" className="font-medium">
                {adoptionRate}% de adesão
              </Badge>
            )}
          </div>
          <CardDescription>
            Base: {totalClients} {totalClients === 1 ? 'cliente cadastrado' : 'clientes cadastrados'} • {totalAdopters} adotaram.
            Clique em uma barra para ver os detalhes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {totalClients > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <AdoptionBar
                label="Mesclada"
                count={mescladaCount}
                total={totalClients}
                percentage={mescladaPercentage}
                color="#f59e0b"
                actionTitle="Filtrar agendamentos com playlist Mesclada"
                isActive={activeFilter === "Mesclada"}
                onSelect={() => onSelect?.("Mesclada")}
              />
              <AdoptionBar
                label={season.fullPlaylist}
                count={fullCount}
                total={totalClients}
                percentage={fullPercentage}
                color="#16a34a"
                actionTitle={`Filtrar agendamentos com playlist ${season.fullPlaylist}`}
                isActive={activeFilter === season.fullPlaylist}
                onSelect={() => onSelect?.(season.fullPlaylist)}
              />
              <AdoptionBar
                label="Não adotou"
                count={nonAdoptedCount}
                total={totalClients}
                percentage={nonAdoptedPercentage}
                color="#dc2626"
                actionTitle="Ver clientes que não adotaram a programação"
                onSelect={() => setIsNonAdoptedOpen(true)}
              />
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nenhum cliente cadastrado para calcular a adesão.
            </p>
          )}
        </CardContent>
      </Card>

      <Dialog open={isNonAdoptedOpen} onOpenChange={setIsNonAdoptedOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <UserX className="h-5 w-5 text-destructive" />
              {nonAdoptedCount} {nonAdoptedCount === 1 ? 'Cliente' : 'Clientes'} sem adesão
            </DialogTitle>
            <DialogDescription className="text-base leading-relaxed text-justify">
              Clientes cadastrados sem agendamento com playlist Mesclada ou {season.fullPlaylist}.
              A classificação é automática.
            </DialogDescription>
          </DialogHeader>

          {nonAdoptedClients.length > 0 ? (
            <ul className="space-y-2">
              {nonAdoptedClients.map((clientName, index) => (
                <li
                  key={`${clientName}-${index}`}
                  className="rounded-lg border border-border/60 bg-muted/20 px-4 py-3 text-base text-foreground"
                >
                  {clientName}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-base text-muted-foreground">
              Todos os clientes cadastrados adotaram uma {season.playlistContextLabel}.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
