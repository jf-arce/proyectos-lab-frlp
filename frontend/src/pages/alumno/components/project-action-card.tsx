import { ArrowRight, CalendarDays, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

function formatDate(dateStr: string, timeZone?: string): string {
  return new Date(dateStr).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  });
}

// fechaCierre es una fecha sin hora (YYYY-MM-DD) y la convocatoria incluye ese día
function isExpired(fechaCierre: string | null): boolean {
  if (!fechaCierre) return false;
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(new Date());
  return fechaCierre < today;
}

interface ProjectActionCardProps {
  cupos: number;
  cuposOcupados: number;
  createdAt: string;
  isClosed: boolean;
  hasApplied: boolean;
  isApplying: boolean;
  fechaCierre: string | null;
  onApply: () => void;
}

export function ProjectActionCard({
  cupos,
  cuposOcupados,
  createdAt,
  isClosed,
  hasApplied,
  isApplying,
  fechaCierre,
  onApply,
}: ProjectActionCardProps) {
  const cuposDisponibles = cupos - cuposOcupados;
  const pct = cupos > 0 ? Math.round((cuposOcupados / cupos) * 100) : 0;

  return (
    <Card>
      <CardContent className="pt-6 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">
              Cupos ocupados
            </span>
            <span className="text-2xl font-black text-foreground">
              {cuposOcupados}
              <span className="text-base font-semibold text-muted-foreground">
                {' '}
                / {cupos}
              </span>
            </span>
          </div>
          <Progress value={pct} className="h-2" />
          <span className="text-[10px] mt-4 font-semibold text-muted-foreground uppercase tracking-widest">
            {cuposDisponibles} disponibles
          </span>
        </div>

        <div className="border-t border-border" />

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <CalendarDays className="size-4" />
            <span>Publicado</span>
          </div>
          <span className="font-semibold">{formatDate(createdAt)}</span>
        </div>

        <div className="space-y-2 pt-1">
          {isClosed ? (
            <Button disabled variant="outline" className="w-full h-12">
              Proyecto cerrado
            </Button>
          ) : hasApplied ? (
            <Button disabled variant="secondary" className="h-12 w-full gap-2">
              <CheckCircle2 className="size-4" />
              Ya postulado
            </Button>
          ) : isExpired(fechaCierre) ? (
            <Button disabled variant="outline" className="w-full h-12">
              Convocatoria cerrada
            </Button>
          ) : (
            <Button
              className="w-full h-12 group"
              onClick={onApply}
              disabled={isApplying}
            >
              {isApplying ? (
                'Enviando...'
              ) : (
                <div className="flex justify-center items-center gap-2">
                  Postularse ahora{' '}
                  <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
                </div>
              )}
            </Button>
          )}

          {fechaCierre && (
            <p className="text-center mt-4 text-[11px] text-muted-foreground uppercase font-semibold tracking-wider">
              Cierre de inscripciones: {formatDate(fechaCierre, 'UTC')}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
