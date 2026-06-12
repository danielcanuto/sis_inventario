'use client'

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { api, Document } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"

interface ExtDocument extends Document {
  digital_file_code?: string;
  box?: string;
  notes?: string;
}

export default function ProcessPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id

  const [document, setDocument] = useState<ExtDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [authError, setAuthError] = useState(false)

  // State for Momento 2 fields
  const [isDigitized, setIsDigitized] = useState(false)
  const [digitalFileCode, setDigitalFileCode] = useState("")
  const [box, setBox] = useState("")
  const [location, setLocation] = useState("")
  const [notes, setNotes] = useState("")

  useEffect(() => {
    async function fetchDocument() {
      setError("")
      const token = localStorage.getItem('access_token');
      if (!token) {
        setAuthError(true);
        setLoading(false);
        router.push('/login');
        return;
      }

      try {
        const response = await api.get<ExtDocument>(`inventory/api/v1/documents/${id}/`)
        setDocument(response.data)
        // Prefill if data exists
        setIsDigitized(response.data.is_digitized || false)
        setDigitalFileCode(response.data.digital_file_code || "")
        setBox(response.data.box || "")
        setNotes(response.data.notes || "")
        
        const metadata = response.data.specific_metadata as { localizacao?: string } | undefined
        if (metadata && metadata.localizacao) {
          setLocation(metadata.localizacao)
        }
      } catch {
        setError("Erro ao carregar os dados do documento.")
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchDocument()
    }
  }, [id, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError("")
    setSuccess("")

    const payload = {
      is_digitized: isDigitized,
      digital_file_code: digitalFileCode,
      box: box || null,
      notes: notes,
      specific_metadata: {
        ...document?.specific_metadata,
        localizacao: location
      }
    }

    try {
      await api.patch(`inventory/api/v1/documents/${id}/`, payload)
      setSuccess("Documento atualizado com sucesso!")
      setTimeout(() => {
        router.push('/inventory')
      }, 2000)
    } catch {
      setError("Erro ao atualizar os dados do documento no servidor.")
    } finally {
      setSubmitting(false)
    }
  }

  if (authError) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground font-medium animate-pulse">
        Redirecionando para login...
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground font-medium animate-pulse">
        Carregando interface de processamento...
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Processamento de Documento
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Momento 2: Catalogação física, guarda e upload digital.
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => router.push('/inventory')}
          className="sm:w-auto self-start border-border text-foreground hover:bg-muted"
        >
          Voltar ao Painel
        </Button>
      </div>

      {/* METADADOS DA CATALOGAÇÃO ORIGINAL */}
      {document && (
        <div className="bg-card border border-border/80 p-5 rounded-lg shadow-sm space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-primary">
            Dados da Catalogação Inicial (Momento 1)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-muted-foreground">
            <div>
              <span className="font-semibold text-foreground">Identificador:</span> {document.identifier}
            </div>
            <div>
              <span className="font-semibold text-foreground">Data de Catalogação:</span> {document.date_produced || "Não informada"}
            </div>
            <div className="sm:col-span-2">
              <span className="font-semibold text-foreground">Ementa / Assunto:</span>
              <p className="mt-1 text-foreground/80 leading-relaxed bg-muted/30 p-3 rounded border border-border/50">
                {document.title_or_subject}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* FORMULÁRIO DE ARQUIVAMENTO FÍSICO / DIGITAL */}
      <form onSubmit={handleSubmit}>
        <Card className="border-border shadow-md bg-card">
          <CardHeader className="border-b border-border/50 p-6 bg-muted/10">
            <CardTitle className="text-lg font-bold text-foreground">
              Digitalização e Guarda
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Informe os dados de acondicionamento do suporte físico e referências digitais.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-5">
            
            {error && (
              <div className="bg-destructive/10 text-destructive text-sm p-4 rounded-md border border-destructive/20 font-semibold animate-in slide-in-from-top-2 duration-200">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm p-4 rounded-md border border-emerald-500/20 font-semibold animate-in slide-in-from-top-2 duration-200">
                {success}
              </div>
            )}

            {/* CHECKBOX DIGITALIZADO */}
            <div className="flex items-center gap-3 select-none">
              <input
                type="checkbox"
                id="isDigitized"
                checked={isDigitized}
                onChange={(e) => setIsDigitized(e.target.checked)}
                className="h-4 w-4 rounded border-border bg-background text-primary focus:ring-ring transition-colors duration-200"
              />
              <Label htmlFor="isDigitized" className="text-sm font-semibold cursor-pointer">
                O documento possui cópia digitalizada no repositório?
              </Label>
            </div>

            {/* CÓDIGO DO ARQUIVO DIGITAL */}
            <div className="space-y-1.5">
              <Label htmlFor="digitalFileCode">Código ou Endereço do Arquivo Digital</Label>
              <Input
                id="digitalFileCode"
                type="text"
                value={digitalFileCode}
                onChange={(e) => setDigitalFileCode(e.target.value)}
                placeholder="Ex: URL do PDF ou código indexador corporativo..."
                disabled={!isDigitized}
                className="disabled:opacity-40 disabled:bg-muted/10"
              />
            </div>

            {/* LOCALIZAÇÃO NO ACERVO FÍSICO */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="box">Caixa / Volume Físico</Label>
                <Input
                  id="box"
                  type="text"
                  value={box}
                  onChange={(e) => setBox(e.target.value)}
                  placeholder="Ex: Caixa 42, Lote B"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="location">Localização no Acervo</Label>
                <Input
                  id="location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex: Estante A, Prateleira 4"
                />
              </div>
            </div>

            {/* ANOTAÇÕES */}
            <div className="space-y-1.5">
              <Label htmlFor="notes">Observações e Notas Físicas</Label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors duration-200 placeholder:text-muted-foreground"
                rows={3}
                placeholder="Observações adicionais sobre o estado de conservação do suporte físico..."
              />
            </div>
          </CardContent>
          <CardFooter className="bg-muted/10 border-t border-border p-6">
            <Button 
              type="submit" 
              size="lg" 
              className="w-full bg-primary text-primary-foreground font-semibold text-md shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-transform" 
              disabled={submitting}
            >
              {submitting ? "Processando..." : "Finalizar Processamento"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
