import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { z } from 'zod';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { laboratoriosService } from '@/services/laboratorios';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const schema = z.object({
  descripcion: z.string().trim().min(1, 'La descripción es obligatoria'),
  emailContacto: z.union([z.literal(''), z.email('Ingresá un email válido')]),
});

type FormValues = z.infer<typeof schema>;

export function LaboratorioPage() {
  const { user, token } = useAuth();
  const [nombre, setNombre] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: standardSchemaResolver(schema),
    mode: 'onChange',
    defaultValues: { descripcion: '', emailContacto: '' },
  });
  const { reset } = form;
  const laboratorioId = user?.laboratorioId;

  useEffect(() => {
    if (!laboratorioId) return;
    laboratoriosService
      .findOne(laboratorioId)
      .then((lab) => {
        setNombre(lab.nombre);
        reset({
          descripcion: lab.descripcion,
          emailContacto: lab.emailContacto ?? '',
        });
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Error al cargar el laboratorio',
        );
      })
      .finally(() => setIsLoading(false));
  }, [laboratorioId, reset]);

  async function onSubmit(values: FormValues) {
    if (!token) return;
    try {
      const lab = await laboratoriosService.updateMine(token, {
        descripcion: values.descripcion,
        emailContacto: values.emailContacto || null,
      });
      reset({
        descripcion: lab.descripcion,
        emailContacto: lab.emailContacto ?? '',
      });
      toast.success('Datos del laboratorio actualizados');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    }
  }

  if (isLoading) {
    return (
      <p className="py-24 text-center text-muted-foreground animate-pulse">
        Cargando laboratorio...
      </p>
    );
  }

  if (error) {
    return <p className="py-24 text-center text-destructive">{error}</p>;
  }

  return (
    <div className="max-w-2xl">
      <header className="mb-8">
        <h2 className="text-3xl font-extrabold tracking-tight text-primary">
          Mi laboratorio
        </h2>
        <p className="mt-1 text-muted-foreground">
          Esta información la ven los alumnos al explorar {nombre}.
        </p>
      </header>

      <Card className="shadow-card">
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="descripcion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl>
                      <Textarea className="min-h-36 bg-muted/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="emailContacto"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email de contacto (opcional)</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="laboratorio@frlp.utn.edu.ar"
                        className="bg-muted/50"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                disabled={
                  form.formState.isSubmitting || !form.formState.isDirty
                }
              >
                {form.formState.isSubmitting
                  ? 'Guardando...'
                  : 'Guardar cambios'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
