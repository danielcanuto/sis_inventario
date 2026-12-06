"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, DocumentSpecies } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function SpeciesListPage() {
  const router = useRouter();
  const [speciesList, setSpeciesList] = useState<DocumentSpecies[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    async function loadSpecies() {
      setErrorMsg("");
      const token = localStorage.getItem("access_token");
      if (!token) {
        setAuthError(true);
        setLoading(false);
        router.push("/login");
        return;
      }

      try {
        const response = await api.get<DocumentSpecies[]>("inventory/api/v1/species/");
        setSpeciesList(response.data || []);
      } catch (err: unknown) {
        console.error("Erro ao carregar espécies", err);
        setErrorMsg("Não foi possível carregar as espécies documentais.");
      } finally {
        setLoading(false);
      }
    }
    loadSpecies();
  }, [router]);

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir esta espécie documental?")) return;
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.delete(`inventory/api/v1/species/${id}/`);
      setSpeciesList(prev => prev.filter(s => s.id !== id));
      setSuccessMsg("Espécie documental excluída com sucesso!");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: unknown) {
      console.error("Erro ao excluir espécie", err);
      setErrorMsg("Erro ao excluir espécie documental. Verifique se existem documentos associados.");
    }
  };

  if (authError) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground font-medium animate-pulse">
        Redirecionando para login...
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* TÍTULO E BOTÃO DE CRIAR */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Espécies Documentais
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm sm:text-base">
            Gerencie as espécies documentais e configure os esquemas de metadados dinâmicos.
          </p>
        </div>
        <Button 
          className="sm:w-auto self-start bg-primary text-primary-foreground font-semibold shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-transform" 
          onClick={() => router.push("/inventory/species/create")}
        >
          + Nova Espécie
        </Button>
      </div>

      {/* FEEDBACKS */}
      {errorMsg && (
        <div className="bg-destructive/10 text-destructive text-sm p-4 rounded-md border border-destructive/20 font-semibold animate-in slide-in-from-top-2 duration-200">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm p-4 rounded-md border border-emerald-500/20 font-semibold animate-in slide-in-from-top-2 duration-200">
          {successMsg}
        </div>
      )}

      {/* PAINEL DE ESPÉCIES */}
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-4 border-b border-border/50">
          <CardTitle className="text-lg font-bold text-foreground">Esquemas de Metadados Ativos</CardTitle>
          <CardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Visualize as espécies documentais registradas no Codex Locus e seus respectivos campos configurados.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="text-muted-foreground text-sm font-medium">Carregando esquemas de metadados...</p>
            </div>
          ) : speciesList.length === 0 ? (
            <p className="text-center text-muted-foreground py-16 text-sm italic">
              Nenhuma espécie documental cadastrada no sistema.
            </p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/50">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="hover:bg-transparent border-b border-border/50">
                    <TableHead className="font-bold text-foreground py-3.5 pl-4 w-1/4">Nome da Espécie</TableHead>
                    <TableHead className="font-bold text-foreground py-3.5 w-1/3">Descrição</TableHead>
                    <TableHead className="font-bold text-foreground py-3.5">Metadados Habilitados</TableHead>
                    <TableHead className="font-bold text-foreground py-3.5 pr-4 text-right w-40">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {speciesList.map((species) => (
                    <TableRow 
                      key={species.id} 
                      className="border-b border-border/40 hover:bg-muted/20 transition-colors"
                    >
                      <TableCell className="font-semibold text-foreground py-3.5 pl-4">{species.name}</TableCell>
                      <TableCell className="text-muted-foreground py-3.5 text-sm">
                        {species.description || <span className="text-muted-foreground/30 italic">Sem descrição</span>}
                      </TableCell>
                      <TableCell className="py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {species.fields && species.fields.length > 0 ? (
                            species.fields.map(field => (
                              <span 
                                key={field.name}
                                className="inline-flex items-center px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border text-[10px] font-medium"
                                title={`Tipo: ${field.field_type}`}
                              >
                                {field.label} ({field.field_type})
                              </span>
                            ))
                          ) : (
                            <span className="text-muted-foreground/30 italic text-xs">Apenas metadados comuns (Sem campos optativos)</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="py-3.5 pr-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/inventory/species/${species.id}/edit`)}
                            className="h-7 px-2.5 text-xs font-semibold border-border text-foreground hover:bg-muted"
                          >
                            Editar
                          </Button>
                          <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(species.id)}
                            className="h-7 px-2.5 text-xs font-semibold border-border text-destructive hover:bg-destructive/10 hover:border-destructive/30"
                          >
                            Excluir
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
